"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "@/components/dashboard/shared/empty-state";
import { JobRow } from "@/components/dashboard/intern/job-agent/job-row";
import { ShortlistBrief } from "@/components/dashboard/intern/job-agent/shortlist-brief";
import { SkeletonList } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AppIcon } from "@/components/icons/app-icon";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  JOB_AGENT_CATEGORY_LABELS,
  JOB_AGENT_SOURCE_LABELS,
  JobAgentPreference,
  JobAgentStatus,
  JobProviderHealth,
  UnifiedJob,
  buildJobSearchLinks,
  fetchJobAgentFeed,
  fetchJobAgentPreferences,
  fetchJobAgentProviderHealth,
  fetchJobAgentStatus,
  pauseJobAgent,
  resumeJobAgent,
  trackJobAgentJob
} from "@/lib/job-agent-portal";

// A sweep older than this is surfaced as a gentle "may be stale" hint
// rather than silently presenting last-run matches as if they were fresh.
const STALE_SWEEP_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 25;

const EMPTY_FILTERS = { role: "", workMode: "", location: "", minSalary: "", source: "", category: "", days: "", entryLevelOnly: false };
type Filters = typeof EMPTY_FILTERS;

const headerLink = "text-sm font-semibold text-[var(--ds-text-secondary)] underline-offset-4 hover:text-[var(--ds-text)] hover:underline";

function isSweepStale(lastSweepAt: string | null): boolean {
  if (!lastSweepAt) return false;
  return Date.now() - new Date(lastSweepAt).getTime() > STALE_SWEEP_MS;
}

export default function JobAgentDashboardPage() {
  const { pushToast } = useToast();
  const [status, setStatus] = useState<JobAgentStatus | null>(null);
  const [preference, setPreference] = useState<JobAgentPreference | null>(null);
  const [jobs, setJobs] = useState<UnifiedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [openJobId, setOpenJobId] = useState<string | null>(null);
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [togglingAgent, setTogglingAgent] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);
  const [providers, setProviders] = useState<JobProviderHealth[]>([]);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((prev) => ({ ...prev, [key]: value }));

  // Takes the filters as an argument: Reset clears state and refetches in the
  // same handler, before the cleared state is visible here.
  async function loadAll(targetPage: number, active: Filters = filters) {
    try {
      setError(null);
      const parsedMinSalary = active.minSalary.trim() ? Number(active.minSalary) : undefined;
      const [loadedStatus, feed, providerHealth, saved] = await Promise.all([
        fetchJobAgentStatus(),
        fetchJobAgentFeed({
          role: active.role || undefined,
          workMode: active.workMode || undefined,
          location: active.location || undefined,
          source: active.source || undefined,
          category: active.category || undefined,
          minSalary: Number.isFinite(parsedMinSalary) ? parsedMinSalary : undefined,
          entryLevelOnly: active.entryLevelOnly || undefined,
          days: Number(active.days) || undefined,
          page: targetPage,
          limit: PAGE_SIZE
        }),
        fetchJobAgentProviderHealth().catch(() => [] as JobProviderHealth[]),
        fetchJobAgentPreferences().catch(() => null)
      ]);
      setStatus(loadedStatus);
      setJobs(feed.jobs);
      setOpenJobId(feed.jobs[0]?.id ?? null);
      setProviders(providerHealth);
      setPreference(saved?.preference ?? null);
      const pagination = feed.meta?.pagination;
      setTotalPages(Math.max(1, pagination?.totalPages ?? 1));
      setTotalJobs(pagination?.total ?? feed.jobs.length);
      setPage(targetPage);
    } catch (e) {
      setError((e as Error).message || "Failed to load your AI Job Agent.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A filter change re-scopes the whole result set, so it restarts at page 1.
  async function handleApplyFilters(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    await loadAll(1);
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS);
    setLoading(true);
    loadAll(1, EMPTY_FILTERS);
  }

  async function handleGoToPage(targetPage: number) {
    if (targetPage < 1 || targetPage > totalPages || targetPage === page) return;
    setLoading(true);
    await loadAll(targetPage);
  }

  async function handleToggleAgent() {
    if (!status) return;
    setTogglingAgent(true);
    try {
      const updated = status.enabled ? await pauseJobAgent() : await resumeJobAgent();
      setStatus((prev) => (prev ? { ...prev, enabled: updated.enabled, pausedAt: updated.pausedAt } : prev));
      pushToast({ title: updated.enabled ? "Job Agent enabled" : "Job Agent paused", variant: "success" });
    } catch (e) {
      pushToast({ title: "Couldn't update Job Agent", message: (e as Error).message, variant: "error" });
    } finally {
      setTogglingAgent(false);
    }
  }

  async function handleSaveJob(job: UnifiedJob) {
    setSavingJobId(job.id);
    try {
      await trackJobAgentJob(job, "saved");
      pushToast({ title: "Saved to your tracker", variant: "success" });
    } catch (e) {
      pushToast({ title: "Couldn't save this job", message: (e as Error).message, variant: "error" });
    } finally {
      setSavingJobId(null);
    }
  }

  function handleShowJob(id: string) {
    setOpenJobId(id);
    document.getElementById(`job-${id}`)?.scrollIntoView({ block: "start" });
  }

  const needsProfile = error?.includes("PROFILE_REQUIRED") || error?.toLowerCase().includes("complete your careersetu profile");
  const listingsOff = providers.some((p) => p.status === "needs_credentials" && (p.source === "linkedin" || p.source === "naukri" || p.source === "indeed"));
  const searchLinks = buildJobSearchLinks(filters.role || preference?.desiredRoles?.[0] || "", filters.location || preference?.locations?.[0] || "", Number(filters.days));
  const extraFilterCount = [filters.workMode, filters.minSalary, filters.source, filters.category, filters.days, filters.entryLevelOnly].filter(Boolean).length;

  return (
    <div className="max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="ds-h1">Job agent</h1>
          {status && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ds-muted)]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ds-text-secondary)]">
                <span aria-hidden className={cn("h-2 w-2 rounded-full", status.enabled ? "bg-[var(--ds-success)]" : "bg-[var(--ds-muted)]")} />
                {status.enabled ? "Active" : "Paused"}
              </span>
              {status.lastSweepAt && (
                <span>
                  Checked {new Date(status.lastSweepAt).toLocaleString()}, {status.lastSweepMatchCount} matches
                </span>
              )}
              {isSweepStale(status.lastSweepAt) && <span className="text-[var(--ds-warning)]">may be stale</span>}
            </p>
          )}
        </div>
        <nav aria-label="Job agent" className="flex items-center gap-5">
          <Link href="/dashboard/intern/job-agent/linkedin" className={headerLink}>
            LinkedIn Scraper
          </Link>
          <Link href="/dashboard/intern/job-agent/tracker" className={headerLink}>
            Tracker{status?.trackedApplicationCount ? ` (${status.trackedApplicationCount})` : ""}
          </Link>
          <Link href="/dashboard/intern/job-agent/settings" className={headerLink}>
            Preferences
          </Link>
          {status && (
            <Button type="button" size="sm" variant="secondary" onClick={handleToggleAgent} disabled={togglingAgent}>
              {status.enabled ? "Pause Agent" : "Enable Agent"}
            </Button>
          )}
        </nav>
      </header>

      {status && status.profileCompleteness.percent < 100 && (
        <p className="text-sm text-[var(--ds-text-secondary)]">
          Your profile is {status.profileCompleteness.percent}% complete.{" "}
          <Link href="/dashboard/intern/profile/edit" className="font-semibold text-[var(--ds-primary-text)] underline underline-offset-4">
            {status.profileCompleteness.missing[0] || "Finish it"}
          </Link>{" "}
          to get better matches.
        </p>
      )}

      {status && !needsProfile && <ShortlistBrief visibleIds={new Set(jobs.map((job) => job.id))} onShowJob={handleShowJob} />}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="text-[var(--ds-muted)]">Search this role on</span>
        {searchLinks.map((link) => (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--ds-text)] underline-offset-4 hover:underline"
          >
            {link.label}
            <AppIcon icon={ArrowUpRight} size="xs" className="text-[var(--ds-muted)]" />
          </a>
        ))}
      </div>

      <section aria-labelledby="matches-title" className="overflow-hidden rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)]">
        <form onSubmit={handleApplyFilters} className="space-y-3 border-b border-[var(--ds-border)] p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="matches-title" className="text-lg font-semibold tracking-tight text-[var(--ds-text)]">
              All matches
            </h2>
            {!loading && !error && totalJobs > 0 && <p className="text-xs text-[var(--ds-muted)]">{totalJobs} ranked by fit</p>}
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
            <Input placeholder="e.g. Frontend Engineer" aria-label="Role" value={filters.role} onChange={(e) => setFilter("role", e.target.value)} className="h-10 text-sm" />
            <Input placeholder="e.g. Bangalore" aria-label="Location" value={filters.location} onChange={(e) => setFilter("location", e.target.value)} className="h-10 text-sm" />
            <Button type="button" variant="ghost" size="sm" className="h-10" aria-expanded={showMoreFilters} onClick={() => setShowMoreFilters((v) => !v)}>
              <AppIcon icon={SlidersHorizontal} size="sm" className="text-current" />
              Filters{extraFilterCount ? ` (${extraFilterCount})` : ""}
            </Button>
            <Button type="submit" size="sm" variant="secondary" className="h-10">
              Apply Filters
            </Button>
          </div>
          {showMoreFilters && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Select aria-label="Work mode" value={filters.workMode} onChange={(e) => setFilter("workMode", e.target.value)} className="h-10 text-sm">
                <option value="">Any work mode</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="on-site">On-site</option>
              </Select>
              <Select aria-label="Source" value={filters.source} onChange={(e) => setFilter("source", e.target.value)} className="h-10 text-sm">
                <option value="">All sources</option>
                {Object.entries(JOB_AGENT_SOURCE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
              <Select aria-label="Category" value={filters.category} onChange={(e) => setFilter("category", e.target.value)} className="h-10 text-sm">
                <option value="">All categories</option>
                {Object.entries(JOB_AGENT_CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
              <Select aria-label="Date posted" value={filters.days} onChange={(e) => setFilter("days", e.target.value)} className="h-10 text-sm">
                <option value="">Posted any time</option>
                <option value="1">Past 24 hours</option>
                <option value="7">Past week</option>
                <option value="30">Past month</option>
                <option value="90">Past 3 months</option>
              </Select>
              <Input type="number" min={0} placeholder="Min salary" aria-label="Min salary" value={filters.minSalary} onChange={(e) => setFilter("minSalary", e.target.value)} className="h-10 text-sm" />
              <label className="col-span-2 flex items-center gap-2 text-sm text-[var(--ds-text-secondary)]">
                <input type="checkbox" checked={filters.entryLevelOnly} onChange={(e) => setFilter("entryLevelOnly", e.target.checked)} />
                Entry-level only
              </label>
              <div className="col-span-2 justify-self-end sm:col-span-1">
                <Button type="button" size="sm" variant="ghost" onClick={handleResetFilters}>
                  Reset
                </Button>
              </div>
            </div>
          )}
        </form>

        {loading && (
          <div className="p-5">
            <SkeletonList rows={4} />
          </div>
        )}

        {!loading && error && !needsProfile && (
          <p role="alert" className="m-5 rounded-xl bg-[var(--ds-danger-bg)] px-4 py-3 text-sm text-[var(--ds-danger)]">
            {error}
          </p>
        )}

        {!loading && needsProfile && (
          <EmptyState
            className="m-5"
            title="Complete your profile to get matches"
            description="The AI Job Agent needs your skills, education and resume to score jobs for you."
            ctaLabel="Go to Profile"
            ctaHref="/dashboard/intern/profile/edit"
          />
        )}

        {!loading && !error && jobs.length === 0 && (
          <EmptyState
            className="m-5"
            title="No matching jobs yet"
            description={
              filters.source
                ? `No current matches from ${JOB_AGENT_SOURCE_LABELS[filters.source as keyof typeof JOB_AGENT_SOURCE_LABELS] || filters.source}. Try "All sources" instead.`
                : "New jobs are discovered automatically. Check back soon, or widen your filters."
            }
          />
        )}

        {!loading && jobs.length > 0 && (
          <ul className="divide-y divide-[var(--ds-border)]">
            {jobs.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                open={openJobId === job.id}
                saving={savingJobId === job.id}
                onToggle={() => setOpenJobId((id) => (id === job.id ? null : job.id))}
                onSave={() => handleSaveJob(job)}
              />
            ))}
          </ul>
        )}

        {!loading && !error && jobs.length > 0 && totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ds-border)] px-5 py-4">
            <p className="text-xs text-[var(--ds-muted)]">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => handleGoToPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
                Previous
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => handleGoToPage(page + 1)} disabled={page >= totalPages} aria-label="Next page">
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      {listingsOff && (
        <p className="text-xs text-[var(--ds-muted)]">
          Live listings from LinkedIn, Indeed and Naukri are not connected on this server yet. The search links above work now.
        </p>
      )}
    </div>
  );
}
