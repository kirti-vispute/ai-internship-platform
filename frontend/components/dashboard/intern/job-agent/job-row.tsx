"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  JOB_AGENT_CATEGORY_LABELS,
  JOB_AGENT_SOURCE_LABELS,
  type JobAgentAnalysis,
  type UnifiedJob,
  fetchJobAgentAnalysis,
  isSafeExternalUrl
} from "@/lib/job-agent-portal";

const VERDICTS: Record<JobAgentAnalysis["verdict"], string> = {
  apply: "Apply now",
  stretch: "Worth a stretch",
  skip: "Probably skip"
};

function scoreColor(score: number) {
  if (score >= 75) return "var(--ds-success)";
  if (score >= 50) return "var(--ds-warning)";
  return "var(--ds-muted)";
}

function postingAgeLabel(postedAt: string | null): string | null {
  if (!postedAt) return null;
  const posted = new Date(postedAt).getTime();
  if (Number.isNaN(posted)) return null;
  const days = Math.floor((Date.now() - posted) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted 1 day ago";
  return `Posted ${days} days ago`;
}

function AnalysisList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-[var(--ds-text)]">{title}</h4>
      <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-[var(--ds-text-secondary)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

type JobRowProps = {
  job: UnifiedJob;
  open: boolean;
  saving: boolean;
  onToggle: () => void;
  onSave: () => void;
};

export function JobRow({ job, open, saving, onToggle, onSave }: JobRowProps) {
  const [analysis, setAnalysis] = useState<JobAgentAnalysis | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  async function handleAnalyse() {
    setAnalysing(true);
    setAnalysisError("");
    try {
      setAnalysis(await fetchJobAgentAnalysis(job));
    } catch (e) {
      setAnalysisError((e as Error).message || "Couldn't analyse this job. Try again.");
    } finally {
      setAnalysing(false);
    }
  }

  const facts = [
    job.companyName || "Company not listed",
    job.location,
    job.workMode === job.location?.toLowerCase() ? "" : job.workMode,
    job.experienceLevelTag !== "unspecified" ? JOB_AGENT_CATEGORY_LABELS[job.experienceLevelTag] : "",
    postingAgeLabel(job.postedAt),
    JOB_AGENT_SOURCE_LABELS[job.source] || job.source
  ].filter(Boolean) as string[];

  const detailsId = `job-details-${job.id}`;

  return (
    <li id={`job-${job.id}`} className="scroll-mt-24">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detailsId}
        className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--ds-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ds-primary)]"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[0.95rem] font-semibold text-[var(--ds-text)]">{job.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--ds-muted)]">
            {facts.map((fact, index) => (
              <span key={index} className={index === 0 ? "font-medium text-[var(--ds-text-secondary)]" : undefined}>
                {fact}
              </span>
            ))}
          </span>
        </span>
        <span className="w-16 shrink-0 text-right">
          <span className="block text-sm font-semibold tabular-nums text-[var(--ds-text)]">{job.fitScore}% fit</span>
          <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[var(--ds-surface-raised)]">
            <span className="block h-full rounded-full" style={{ width: `${job.fitScore}%`, background: scoreColor(job.fitScore) }} />
          </span>
        </span>
        <AppIcon icon={ChevronDown} size="sm" className={cn("shrink-0 text-[var(--ds-muted)] transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div id={detailsId} className="space-y-4 px-5 pb-5">
          <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--ds-text-secondary)]">{job.explanation}</p>

          {(job.matchedRequiredSkills.length > 0 || job.missingRequiredSkills.length > 0) && (
            <div className="space-y-1 text-sm">
              {job.matchedRequiredSkills.length > 0 && <p className="text-[var(--ds-success)]">Matches: {job.matchedRequiredSkills.join(", ")}</p>}
              {job.missingRequiredSkills.length > 0 && <p className="text-[var(--ds-muted)]">Missing: {job.missingRequiredSkills.join(", ")}</p>}
            </div>
          )}

          {job.eligibilityConcerns.length > 0 && <AnalysisList title="Check before applying" items={job.eligibilityConcerns} />}

          {analysis && (
            <div className="space-y-4 rounded-xl bg-[var(--ds-surface-raised)] p-4">
              <div>
                <p className="text-base font-semibold text-[var(--ds-text)]">{VERDICTS[analysis.verdict]}</p>
                <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-[var(--ds-text-secondary)]">{analysis.summary}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <AnalysisList title="In your favour" items={analysis.strengths} />
                <AnalysisList title="Gaps to close" items={analysis.gaps} />
                <AnalysisList title="Resume changes" items={analysis.resumeTips} />
                <AnalysisList title="Likely interview questions" items={analysis.interviewQuestions} />
              </div>
              <p className="text-xs text-[var(--ds-muted)]">
                {analysis.provider === "rules" ? "AI is unavailable right now, so this comes from your fit score." : "Written by AI from your profile. Check it before relying on it."}
              </p>
            </div>
          )}
          {analysisError && <p role="alert" className="text-sm text-[var(--ds-danger)]">{analysisError}</p>}

          <div className="flex flex-wrap items-center gap-2">
            {isSafeExternalUrl(job.applyUrl) ? (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--ds-primary)] px-4 text-sm font-semibold text-[var(--ds-on-primary)] transition hover:bg-[var(--ds-primary-hover)]"
              >
                View and apply
                <AppIcon icon={ArrowUpRight} size="xs" className="text-current" />
              </a>
            ) : job.isInternal ? (
              <Link href="/dashboard/intern/internships/search" className="text-sm font-semibold text-[var(--ds-primary-text)] underline underline-offset-4">
                View on CareerSetu
              </Link>
            ) : null}
            <Button type="button" size="sm" variant="secondary" onClick={onSave} disabled={saving}>
              Save to Tracker
            </Button>
            {!analysis && (
              <Button type="button" size="sm" variant="ghost" onClick={handleAnalyse} disabled={analysing}>
                {analysing ? "Reading the listing..." : "Analyse my fit"}
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
