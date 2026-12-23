const { PLATFORM_CONFIG } = require("../../../shared/config/platform.config");
const { stripHtml, fetchJsonWithRetry } = require("./shared/provider-http");

/**
 * LinkedIn, Indeed, Naukri, Unstop and HireDoor postings.
 *
 * None of these offers a free public listings API: LinkedIn, Indeed and Naukri
 * forbid scraping, HireDoor's terms forbid copying listings, and Unstop refuses
 * automated clients. So their postings are read through JSearch (a Google for
 * Jobs search API) using the operator's own free key, and only a posting with
 * an apply link on one of these sites is kept. Every other job website is
 * dropped.
 */
const TRUSTED_SITES = {
  linkedin: "linkedin.com",
  indeed: "indeed.com",
  naukri: "naukri.com",
  unstop: "unstop.com",
  hiredoor: "hiredoor.in"
};

const AGGREGATED_SOURCES = Object.keys(TRUSTED_SITES);

function siteForUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return AGGREGATED_SOURCES.find((key) => host === TRUSTED_SITES[key] || host.endsWith(`.${TRUSTED_SITES[key]}`)) || null;
  } catch {
    return null;
  }
}

function normalize(job) {
  const links = [job?.job_apply_link, ...(job?.apply_options || []).map((option) => option?.apply_link)];
  const applyUrl = links.find((link) => siteForUrl(link));
  if (!applyUrl || !job.job_id || !job.job_title) return null;

  const types = [job.job_employment_type, ...(job.job_employment_types || [])].join(" ");

  return {
    source: siteForUrl(applyUrl),
    sourceId: String(job.job_id),
    title: job.job_title,
    companyName: job.employer_name || "",
    location: [job.job_city, job.job_state, job.job_country].filter(Boolean).join(", ") || job.job_location || "",
    // Not flagged remote does not mean on-site: left unknown.
    workMode: job.job_is_remote ? "remote" : "",
    jobType: /intern/i.test(types) ? "internship" : /full/i.test(types) ? "full_time" : "",
    salaryMin: job.job_min_salary ?? null,
    salaryMax: job.job_max_salary ?? null,
    salaryCurrency: job.job_salary_currency || "",
    category: "",
    description: stripHtml(job.job_description).slice(0, 8000),
    applyUrl,
    postedAt: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc) : null,
    raw: { publisher: job.job_publisher || "" }
  };
}

async function fetchJobs({ query } = {}) {
  const config = PLATFORM_CONFIG.jobAgent.providers.jsearch;
  if (!config.enabled) return { ok: true, skipped: true, reason: "disabled", jobs: [] };
  if (!config.apiKey) return { ok: true, skipped: true, reason: "missing_credentials", jobs: [] };

  const host = new URL(config.baseUrl).host;
  const headers = host.endsWith("rapidapi.com")
    ? { "X-RapidAPI-Key": config.apiKey, "X-RapidAPI-Host": host }
    : { "x-api-key": config.apiKey };
  const params = new URLSearchParams({ query, page: "1", num_pages: "1", country: config.country, date_posted: "month" });

  // Newer plans serve /search-v2, older ones /search.
  let result;
  for (const path of ["search-v2", "search"]) {
    result = await fetchJsonWithRetry(`${config.baseUrl}/${path}?${params}`, { headers, retries: 0 });
    if (result.ok || result.httpStatus !== 404) break;
  }

  if (!result.ok) {
    return { ok: false, skipped: false, reason: result.httpStatus ? `http_${result.httpStatus}` : result.error, jobs: [] };
  }

  const data = result.data?.data;
  const items = Array.isArray(data) ? data : data?.jobs || [];
  return { ok: true, skipped: false, reason: null, jobs: items.map(normalize).filter(Boolean) };
}

module.exports = { fetchJobs, normalize, siteForUrl, AGGREGATED_SOURCES };
