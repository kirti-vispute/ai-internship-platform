const { PLATFORM_CONFIG } = require("../../../shared/config/platform.config");
const ExternalJobListing = require("../models/ExternalJobListing");
const JobProviderHealth = require("../models/JobProviderHealth");
const JobAgentPreference = require("../models/JobAgentPreference");
const jsearchProvider = require("../providers/jsearch.provider");
const greenhouseProvider = require("../providers/greenhouse.provider");
const leverProvider = require("../providers/lever.provider");
const {
  getCanonicalSkillVocabulary,
  textMentionsSkill
} = require("../../../shared/utils/skill-normalizer");
const { isSafeHttpUrl } = require("../../../shared/utils/url-validator");

/**
 * Orchestrates every job-data provider behind one clean interface:
 * discoverExternalJobs() fetches from whichever providers are configured,
 * normalizes + extracts skills, upserts into the shared ExternalJobListing
 * cache, deactivates listings a source no longer reports (so removed/expired
 * postings stop showing up without ever being guessed at), and persists a
 * per-provider health record the dashboard can read directly. A provider
 * that is disabled, missing credentials/config, or failing never stops the
 * others and never fabricates a result -- each provider's own outcome
 * (ok / skipped / jobs fetched) is reported back untouched.
 *
 * Internal CareerSetu internships are intentionally NOT handled here -- they
 * are queried live from the existing Internship collection at serve time
 * (see the matching/feed service), never duplicated into this cache.
 */

const CANONICAL_SKILLS = getCanonicalSkillVocabulary();

const { AGGREGATED_SOURCES } = jsearchProvider;
// Search results differ from query to query, so a listing missing from one
// search proves nothing. Aggregated listings are retired by age instead.
const AGGREGATED_STALE_MS = 14 * 24 * 60 * 60 * 1000;

function extractSkillsFromText(text) {
  if (!text) return [];
  const found = [];
  for (const skill of CANONICAL_SKILLS) {
    if (textMentionsSkill(text, skill)) {
      found.push(skill);
    }
  }
  return found;
}

async function upsertListing(normalizedJob) {
  if (!isSafeHttpUrl(normalizedJob.applyUrl)) {
    throw new Error(`Invalid or unsafe applyUrl protocol: ${normalizedJob.applyUrl}`);
  }

  const searchableText = [
    normalizedJob.title,
    normalizedJob.category,
    normalizedJob.description
  ].join(" ");

  const extractedSkills = extractSkillsFromText(searchableText);

  await ExternalJobListing.findOneAndUpdate(
    { source: normalizedJob.source, sourceId: normalizedJob.sourceId },
    {
      $set: {
        title: normalizedJob.title,
        companyName: normalizedJob.companyName,
        location: normalizedJob.location,
        workMode: normalizedJob.workMode,
        jobType: normalizedJob.jobType,
        salaryMin: normalizedJob.salaryMin,
        salaryMax: normalizedJob.salaryMax,
        salaryCurrency: normalizedJob.salaryCurrency,
        category: normalizedJob.category,
        description: normalizedJob.description,
        extractedSkills,
        applyUrl: normalizedJob.applyUrl,
        postedAt: normalizedJob.postedAt,
        fetchedAt: new Date(),
        isActive: true,
        raw: normalizedJob.raw || null
      }
    },
    { upsert: true, new: true }
  );
}

/**
 * Marks every still-active listing for `source` that was NOT seen in this
 * sweep (its sourceId isn't in `seenSourceIds`) as inactive. This is how
 * removed/expired external postings stop appearing in the feed -- a
 * listing is only ever retired because the provider stopped reporting it,
 * never guessed at from its age.
 */
async function deactivateStaleListings(source, seenSourceIds) {
  if (!seenSourceIds.length) return 0;
  const result = await ExternalJobListing.updateMany(
    { source, isActive: true, sourceId: { $nin: seenSourceIds } },
    { $set: { isActive: false } }
  );
  return result.modifiedCount || 0;
}

async function recordProviderHealth(providerName, { status, reason, jobsFetched }) {
  const now = new Date();
  const update = {
    status,
    reason: reason || "",
    jobsFetched,
    lastRunAt: now
  };
  if (status === "ok") {
    update.lastSuccessAt = now;
  }
  await JobProviderHealth.findOneAndUpdate(
    { source: providerName },
    { $set: update },
    { upsert: true }
  );
}

async function runProvider(providerName, fetchFn, fetchArgs) {
  const result = await fetchFn(fetchArgs).catch((error) => ({
    ok: false,
    skipped: false,
    reason: "provider_threw",
    error: error?.message || String(error),
    jobs: []
  }));

  if (result.skipped || !result.ok) {
    const status = result.skipped
      ? (result.reason === "no_board_tokens_configured" || result.reason === "no_company_slugs_configured"
        ? "needs_credentials"
        : "skipped")
      : "failed";
    await recordProviderHealth(providerName, { status, reason: result.reason, jobsFetched: 0 });
    return {
      provider: providerName,
      ok: Boolean(result.ok),
      skipped: Boolean(result.skipped),
      reason: result.reason || null,
      fetched: 0,
      upserted: 0,
      failed: 0,
      deactivated: 0
    };
  }

  let upserted = 0;
  let failed = 0;
  const seenSourceIds = [];

  for (const job of result.jobs) {
    seenSourceIds.push(job.sourceId);
    try {
      await upsertListing(job);
      upserted += 1;
    } catch (error) {
      failed += 1;
      // A single malformed/duplicate-key failure must never abort the rest
      // of the sweep -- log and move on to the next listing.
      // eslint-disable-next-line no-console
      console.error(`[job-agent] failed to upsert ${providerName} job ${job.sourceId}:`, error.message);
    }
  }

  const deactivated = await deactivateStaleListings(providerName, seenSourceIds);

  await recordProviderHealth(providerName, {
    status: result.partialFailures?.length ? "partial" : "ok",
    reason: result.partialFailures?.length ? result.partialFailures.join("; ") : "",
    jobsFetched: result.jobs.length
  });

  return {
    provider: providerName,
    ok: true,
    skipped: false,
    reason: result.partialFailures?.length ? result.partialFailures.join("; ") : null,
    fetched: result.jobs.length,
    upserted,
    failed,
    deactivated
  };
}

/**
 * One search per run, for one of the roles candidates actually asked for,
 * taking turns when there are several.
 */
async function nextSearchQuery(turn) {
  const roles = (await JobAgentPreference.distinct("desiredRoles", { enabled: true })).filter(Boolean).sort();
  const role = roles.length ? roles[turn % roles.length] : "software developer";
  return `${role} internship in India`;
}

async function discoverAggregated() {
  const { apiKey, minIntervalHours } = PLATFORM_CONFIG.jobAgent.providers.jsearch;
  const intervalMs = Math.max(1, minIntervalHours) * 60 * 60 * 1000;
  const summary = { provider: "jsearch", ok: true, skipped: false, reason: null, fetched: 0, upserted: 0, failed: 0 };

  const expired = await ExternalJobListing.updateMany(
    { source: { $in: AGGREGATED_SOURCES }, isActive: true, fetchedAt: { $lt: new Date(Date.now() - AGGREGATED_STALE_MS) } },
    { $set: { isActive: false } }
  );
  summary.deactivated = expired.modifiedCount || 0;

  // The free key has a small monthly quota: after a good run, wait out the
  // interval (remembered in the database, so restarts do not spend it).
  if (apiKey) {
    const last = await JobProviderHealth.findOne({ source: "jsearch" }).lean();
    if (last?.status === "ok" && Date.now() - new Date(last.lastRunAt).getTime() < intervalMs) {
      return { ...summary, skipped: true, reason: "waiting_for_quota_interval" };
    }
  }

  const query = apiKey ? await nextSearchQuery(Math.floor(Date.now() / intervalMs)) : "";
  const result = await jsearchProvider.fetchJobs({ query }).catch((error) => ({
    ok: false,
    skipped: false,
    reason: error?.message || "provider_threw",
    jobs: []
  }));

  const counts = new Map();
  for (const job of result.jobs) {
    try {
      await upsertListing(job);
      summary.upserted += 1;
      counts.set(job.source, (counts.get(job.source) || 0) + 1);
    } catch (error) {
      summary.failed += 1;
      // eslint-disable-next-line no-console
      console.error(`[job-agent] failed to upsert ${job.source} job ${job.sourceId}:`, error.message);
    }
  }

  const status = result.skipped
    ? (result.reason === "missing_credentials" ? "needs_credentials" : "skipped")
    : (result.ok ? "ok" : "failed");
  const reason = result.reason || "";
  await recordProviderHealth("jsearch", { status, reason, jobsFetched: result.jobs.length });
  for (const source of AGGREGATED_SOURCES) {
    await recordProviderHealth(source, { status, reason, jobsFetched: counts.get(source) || 0 });
  }

  return { ...summary, ok: Boolean(result.ok), skipped: Boolean(result.skipped), reason: result.reason || null, fetched: result.jobs.length };
}

/**
 * Runs one discovery pass across every configured external source.
 * Returns a per-provider summary; never throws, so a scheduler sweep always
 * gets a usable report even if every provider failed.
 */
async function discoverExternalJobs() {
  const limit = PLATFORM_CONFIG.jobAgent.maxJobsPerSweep || 200;

  const results = await Promise.all([
    discoverAggregated(),
    runProvider("greenhouse", greenhouseProvider.fetchJobs, { limit }),
    runProvider("lever", leverProvider.fetchJobs, { limit })
  ]);

  return {
    ranAt: new Date(),
    providers: results
  };
}

module.exports = { discoverExternalJobs, extractSkillsFromText };
