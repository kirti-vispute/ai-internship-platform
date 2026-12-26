import { apiRequest } from "@/lib/api-client";

export type JobAgentWorkMode = "remote" | "on-site" | "hybrid" | "any";
export type JobAgentExperienceLevel = "intern" | "fresher" | "0-1 years" | "1-3 years" | "3+ years";
export type JobAgentNotificationFrequency = "realtime" | "daily" | "weekly";
export type JobAgentApplicationStatus = "saved" | "interested" | "applied" | "interview" | "rejected";

export type JobAgentPreference = {
  _id: string;
  user: string;
  internProfile: string;
  enabled: boolean;
  desiredRoles: string[];
  locations: string[];
  workMode: JobAgentWorkMode;
  minSalary: number | null;
  salaryCurrency: string;
  experienceLevel: JobAgentExperienceLevel;
  notificationFrequency: JobAgentNotificationFrequency;
  lastSweepAt: string | null;
  lastSweepMatchCount: number;
  pausedAt: string | null;
  pausedReason: string;
};

export type JobAgentStatus = {
  configured: boolean;
  enabled: boolean;
  pausedAt: string | null;
  lastSweepAt: string | null;
  lastSweepMatchCount: number;
  profileCompleteness: { percent: number; missing: string[] };
  trackedApplicationCount: number;
};

export type JobAgentSource = "internal" | "linkedin" | "indeed" | "naukri" | "unstop" | "hiredoor" | "greenhouse" | "lever";

export const JOB_AGENT_SOURCE_LABELS: Record<JobAgentSource, string> = {
  internal: "CareerSetu",
  linkedin: "LinkedIn",
  indeed: "Indeed",
  naukri: "Naukri",
  unstop: "Unstop",
  hiredoor: "HireDoor",
  greenhouse: "Greenhouse",
  lever: "Lever"
};

export type JobAgentExperienceLevelTag = "internship" | "fresher_entry" | "mid_senior" | "unspecified_full_time" | "unspecified";

export const JOB_AGENT_CATEGORY_LABELS: Record<JobAgentExperienceLevelTag, string> = {
  internship: "Internship",
  fresher_entry: "Fresher / Entry-level",
  mid_senior: "Mid / Senior",
  unspecified_full_time: "Full-time",
  unspecified: "Unspecified"
};

export type JobProviderHealth = {
  source: string;
  status: "ok" | "failed" | "partial" | "skipped" | "needs_credentials";
  reason: string;
  jobsFetched: number;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
};

export type UnifiedJob = {
  id: string;
  source: JobAgentSource;
  sourceId: string;
  isInternal: boolean;
  title: string;
  companyName: string;
  location: string;
  workMode: string;
  jobType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  stipendText: string;
  category: string;
  description: string;
  applyUrl: string;
  postedAt: string | null;
  skillsRequired: string[];
  prioritySkills: string[];
  rawEligibilityText: string;
  requiresAttribution?: boolean;
  fitScore: number;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  missingPreferredSkills: string[];
  preferenceMatch: Record<string, boolean | null>;
  eligibilityConcerns: string[];
  explanation: string;
  experienceLevelTag: JobAgentExperienceLevelTag;
  roleRelevance?: { tag: "relevant" | "adjacent" | "unrelated" | "unknown" | "no_preference" | "not_applicable"; score: number };
};

export type JobAgentApplication = {
  _id: string;
  user: string;
  internProfile: string;
  jobSource: string;
  jobRef: string;
  internshipId: string | null;
  externalJobId: string | null;
  snapshot: {
    title: string;
    companyName: string;
    location: string;
    applyUrl: string;
    skillsRequired?: string[];
    prioritySkills?: string[];
  };
  fitScore: number | null;
  status: JobAgentApplicationStatus;
  statusHistory: { status: JobAgentApplicationStatus; note?: string; changedAt: string }[];
  tailoredResume: { content: string; generatedAt: string | null; source: string };
  coverLetter: { content: string; generatedAt: string | null; source: string };
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export async function fetchJobAgentStatus() {
  const response = await apiRequest<JobAgentStatus>("/api/job-agent/status");
  return response;
}

export async function fetchJobAgentPreferences() {
  const response = await apiRequest<{ preference: JobAgentPreference | null; configured: boolean }>(
    "/api/job-agent/preferences"
  );
  return response;
}

export async function saveJobAgentPreferences(payload: Partial<JobAgentPreference> & { enabled?: boolean }) {
  const response = await apiRequest<{ preference: JobAgentPreference }>("/api/job-agent/preferences", {
    method: "PUT",
    body: JSON.stringify(payload)
  });
  return response.preference;
}

export async function pauseJobAgent(reason?: string) {
  const response = await apiRequest<{ preference: JobAgentPreference }>("/api/job-agent/pause", {
    method: "POST",
    body: JSON.stringify({ reason: reason || "" })
  });
  return response.preference;
}

export async function resumeJobAgent() {
  const response = await apiRequest<{ preference: JobAgentPreference }>("/api/job-agent/resume", {
    method: "POST"
  });
  return response.preference;
}

export type JobAgentFeedFilters = {
  role?: string;
  workMode?: string;
  location?: string;
  source?: string;
  category?: string;
  skills?: string[];
  minSalary?: number;
  entryLevelOnly?: boolean;
  /** Posted within this many days. */
  days?: number;
  page?: number;
  limit?: number;
};

export async function fetchJobAgentFeed(filters: JobAgentFeedFilters = {}) {
  const params = new URLSearchParams();
  if (filters.role) params.set("role", filters.role);
  if (filters.workMode) params.set("workMode", filters.workMode);
  if (filters.location) params.set("location", filters.location);
  if (filters.source) params.set("source", filters.source);
  if (filters.category) params.set("category", filters.category);
  if (filters.skills?.length) params.set("skills", filters.skills.join(","));
  if (filters.minSalary) params.set("minSalary", String(filters.minSalary));
  if (filters.entryLevelOnly) params.set("entryLevelOnly", "true");
  if (filters.days) params.set("days", String(filters.days));
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));

  const query = params.toString();
  const response = await apiRequest<{ jobs: UnifiedJob[]; meta?: { pagination?: Record<string, number> } }>(
    `/api/job-agent/feed${query ? `?${query}` : ""}`
  );
  return response;
}

export type HiringPostsResult = {
  configured: boolean;
  error: string | null;
  posts: Array<{ url: string; title: string; snippet: string; postedAt: string; matchedSkills: string[] }>;
  searches: Array<{ label: string; url: string }>;
};

/** `days` is "1", "7", "30", "90", or "0" for any time. `ask` is what the intern typed, oldest first. */
export async function fetchHiringPosts({ days = "7", apiKey = "", ask = [] }: { days?: string; apiKey?: string; ask?: string[] } = {}) {
  const params = new URLSearchParams({ days });
  ask.forEach((message) => params.append("ask", message));
  // Read from `data`: at the top level the API envelope overwrites `error` with null.
  const response = await apiRequest<{ data: HiringPostsResult }>(`/api/job-agent/hiring-posts?${params}`, {
    headers: apiKey ? { "X-Search-Api-Key": apiKey } : undefined
  });
  return response.data;
}

export type JobChatDetails = { skills: string[]; role: string; location: string };
export type JobChatMemory = JobChatDetails & { _id: string; createdAt: string };

/** Everything the intern has told the job chat, newest first; the first entry is in use. */
export async function fetchJobChatMemory() {
  const response = await apiRequest<{ entries: JobChatMemory[] }>("/api/job-agent/chat/memory");
  return response.entries;
}

export async function saveJobChatMemory(details: JobChatDetails) {
  const response = await apiRequest<{ entry: JobChatMemory }>("/api/job-agent/chat/memory", {
    method: "POST",
    body: JSON.stringify(details)
  });
  return response.entry;
}

export async function fetchJobAgentProviderHealth() {
  const response = await apiRequest<{ providers: JobProviderHealth[] }>("/api/job-agent/providers");
  return response.providers;
}

export async function fetchJobAgentApplications(status?: JobAgentApplicationStatus) {
  const query = status ? `?status=${status}&limit=100` : "?limit=100";
  const response = await apiRequest<{ applications: JobAgentApplication[] }>(`/api/job-agent/applications${query}`);
  return response.applications;
}

export async function trackJobAgentJob(job: UnifiedJob, status: JobAgentApplicationStatus = "saved") {
  const response = await apiRequest<{ application: JobAgentApplication }>("/api/job-agent/applications", {
    method: "POST",
    body: JSON.stringify({
      jobSource: job.source,
      jobRef: job.sourceId,
      internshipId: job.isInternal ? job.id : null,
      externalJobId: job.isInternal ? null : job.id,
      snapshot: {
        title: job.title,
        companyName: job.companyName,
        location: job.location,
        applyUrl: job.applyUrl,
        skillsRequired: job.skillsRequired,
        prioritySkills: job.prioritySkills
      },
      fitScore: job.fitScore,
      status
    })
  });
  return response.application;
}

export async function updateJobAgentApplication(
  id: string,
  payload: { status?: JobAgentApplicationStatus; notes?: string }
) {
  const response = await apiRequest<{ application: JobAgentApplication }>(`/api/job-agent/applications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
  return response.application;
}

export async function deleteJobAgentApplication(id: string) {
  return apiRequest<{ message: string }>(`/api/job-agent/applications/${id}`, { method: "DELETE" });
}

export async function generateJobAgentMaterials(id: string) {
  const response = await apiRequest<{ application: JobAgentApplication }>(
    `/api/job-agent/applications/${id}/materials`,
    { method: "POST" }
  );
  return response.application;
}

export async function updateJobAgentMaterials(
  id: string,
  payload: { tailoredResumeContent?: string; coverLetterContent?: string }
) {
  const response = await apiRequest<{ application: JobAgentApplication }>(
    `/api/job-agent/applications/${id}/materials`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
  return response.application;
}

export type JobAgentPick = {
  id: string;
  source: JobAgentSource;
  sourceId: string;
  title: string;
  companyName: string;
  fitScore: number;
  why: string;
  nextStep: string;
};

/** `provider` is "rules" when the AI was unavailable and the fit scores were used instead. */
export type JobAgentBrief = { provider: string; headline: string; picks: JobAgentPick[]; skillGaps: string[] };

export type JobAgentAnalysis = {
  provider: string;
  verdict: "apply" | "stretch" | "skip";
  summary: string;
  strengths: string[];
  gaps: string[];
  resumeTips: string[];
  interviewQuestions: string[];
};

export async function fetchJobAgentBrief() {
  const response = await apiRequest<{ brief: JobAgentBrief }>("/api/job-agent/insights/brief", { method: "POST" });
  return response.brief;
}

export async function fetchJobAgentAnalysis(job: Pick<UnifiedJob, "source" | "sourceId">) {
  const response = await apiRequest<{ analysis: JobAgentAnalysis }>("/api/job-agent/insights/job", {
    method: "POST",
    body: JSON.stringify({ jobSource: job.source, jobRef: job.sourceId })
  });
  return response.analysis;
}

/** Ready-made searches on the job sites themselves; these need no API key. */
export function buildJobSearchLinks(role: string, location: string, days = 0) {
  const name = role.trim().replace(/\s*\bintern(ship)?\b/gi, "").trim() || "software developer";
  const place = location.trim();
  const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const enc = encodeURIComponent;
  return [
    { label: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${enc(`${name} intern`)}&location=${enc(place || "India")}${days ? `&f_TPR=r${days * 86400}` : ""}` },
    { label: "Indeed", url: `https://in.indeed.com/jobs?q=${enc(`${name} internship`)}&l=${enc(place)}${days ? `&fromage=${days}` : ""}` },
    // Naukri's "-internship-jobs" pages came back empty, so this searches the role itself.
    { label: "Naukri", url: `https://www.naukri.com/${slug(name)}-jobs${place ? `-in-${slug(place)}` : ""}` },
    { label: "Unstop", url: `https://unstop.com/internship?oppstatus=open&searchTerm=${enc(name)}` },
    { label: "HireDoor", url: `https://hiredoor.in/jobs?q=${enc(name)}` }
  ];
}

export function isSafeExternalUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

