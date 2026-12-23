"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "@/components/ui/skeleton";
import { type JobAgentBrief, fetchJobAgentBrief } from "@/lib/job-agent-portal";

type ShortlistBriefProps = {
  /** Ids of the jobs on screen: only those picks can be jumped to. */
  visibleIds: Set<string>;
  onShowJob: (id: string) => void;
};

export function ShortlistBrief({ visibleIds, onShowJob }: ShortlistBriefProps) {
  const [brief, setBrief] = useState<JobAgentBrief | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    fetchJobAgentBrief()
      .then((result) => live && setBrief(result))
      // The job list below works without the briefing, so a failure just hides it.
      .catch(() => live && setBrief(null))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);

  if (!loading && !brief?.picks.length) return null;

  return (
    <section aria-labelledby="shortlist-title" className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6">
      <h2 id="shortlist-title" className="text-lg font-semibold tracking-tight text-[var(--ds-text)]">
        Act on these first
      </h2>
      {loading || !brief ? (
        <div className="mt-4">
          <SkeletonList rows={2} />
        </div>
      ) : (
        <>
          <p className="mt-1 max-w-[68ch] text-sm text-[var(--ds-text-secondary)]">{brief.headline}</p>
          <ol className="mt-4 divide-y divide-[var(--ds-border)]">
            {brief.picks.map((pick) => (
              <li key={pick.id} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-start">
                <div>
                  <p className="text-sm font-semibold text-[var(--ds-text)]">{pick.title}</p>
                  <p className="text-xs text-[var(--ds-muted)]">
                    {pick.companyName || "Company not listed"}, {pick.fitScore}% match
                  </p>
                </div>
                <div className="text-sm leading-relaxed">
                  <p className="text-[var(--ds-text-secondary)]">{pick.why}</p>
                  <p className="mt-0.5 text-[var(--ds-text)]">Next: {pick.nextStep}</p>
                </div>
                {visibleIds.has(pick.id) && (
                  <button
                    type="button"
                    onClick={() => onShowJob(pick.id)}
                    className="justify-self-start text-sm font-semibold text-[var(--ds-primary-text)] underline-offset-4 hover:underline"
                  >
                    Show job
                  </button>
                )}
              </li>
            ))}
          </ol>
          {brief.skillGaps.length > 0 && (
            <p className="mt-2 text-sm text-[var(--ds-text-secondary)]">
              Worth learning next: <span className="font-semibold text-[var(--ds-text)]">{brief.skillGaps.join(", ")}</span>
            </p>
          )}
        </>
      )}
    </section>
  );
}
