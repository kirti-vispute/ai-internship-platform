"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { EmptyState } from "@/components/dashboard/shared/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppIcon } from "@/components/icons/app-icon";
import { JobAgentMaterialsWorkspace } from "@/components/dashboard/intern/job-agent-materials-workspace";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  JobAgentApplication,
  JobAgentApplicationStatus,
  deleteJobAgentApplication,
  fetchJobAgentApplications,
  generateJobAgentMaterials,
  isSafeExternalUrl,
  updateJobAgentApplication,
  updateJobAgentMaterials
} from "@/lib/job-agent-portal";

const STATUS_OPTIONS: JobAgentApplicationStatus[] = ["saved", "interested", "applied", "interview", "rejected"];

const statusLabel = (status: JobAgentApplicationStatus) => status.charAt(0).toUpperCase() + status.slice(1);

export default function JobAgentTrackerPage() {
  const { pushToast } = useToast();
  const [applications, setApplications] = useState<JobAgentApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<JobAgentApplicationStatus | "">("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draftResume, setDraftResume] = useState<Record<string, string>>({});
  const [draftCoverLetter, setDraftCoverLetter] = useState<Record<string, string>>({});
  // Holds the application pending a regenerate-confirmation -- only set
  // when materials already exist, so regenerating never silently discards
  // a candidate's (or their own prior) edits without an explicit confirm.
  const [pendingRegenerate, setPendingRegenerate] = useState<JobAgentApplication | null>(null);

  async function load() {
    try {
      setError(null);
      const items = await fetchJobAgentApplications(statusFilter || undefined);
      setApplications(items);
    } catch (e) {
      setError((e as Error).message || "Failed to load your application tracker.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function handleStatusChange(application: JobAgentApplication, status: JobAgentApplicationStatus) {
    setBusyId(application._id);
    try {
      const updated = await updateJobAgentApplication(application._id, { status });
      setApplications((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
    } catch (e) {
      pushToast({ title: "Couldn't update status", message: (e as Error).message, variant: "error" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(application: JobAgentApplication) {
    setBusyId(application._id);
    try {
      await deleteJobAgentApplication(application._id);
      setApplications((prev) => prev.filter((a) => a._id !== application._id));
      pushToast({ title: "Removed from tracker", variant: "success" });
    } catch (e) {
      pushToast({ title: "Couldn't remove", message: (e as Error).message, variant: "error" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleGenerateMaterials(application: JobAgentApplication) {
    setBusyId(application._id);
    try {
      const updated = await generateJobAgentMaterials(application._id);
      setApplications((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
      setDraftResume((d) => ({ ...d, [updated._id]: updated.tailoredResume.content }));
      setDraftCoverLetter((d) => ({ ...d, [updated._id]: updated.coverLetter.content }));
      setExpandedId(updated._id);
      pushToast({ title: "Materials generated — review before using them", variant: "success" });
    } catch (e) {
      pushToast({ title: "Couldn't generate materials", message: (e as Error).message, variant: "error" });
    } finally {
      setBusyId(null);
    }
  }

  // "Generate" (no content yet) runs immediately; "Regenerate" (content
  // already exists -- possibly including the candidate's own saved edits)
  // always asks first, so a regeneration can never silently overwrite
  // something they already reviewed, edited and saved.
  function handleGenerateOrConfirmClick(application: JobAgentApplication) {
    if (application.tailoredResume?.content || application.coverLetter?.content) {
      setPendingRegenerate(application);
    } else {
      handleGenerateMaterials(application);
    }
  }

  async function handleConfirmRegenerate() {
    if (!pendingRegenerate) return;
    const application = pendingRegenerate;
    setPendingRegenerate(null);
    await handleGenerateMaterials(application);
  }

  async function handleSaveMaterials(application: JobAgentApplication) {
    setBusyId(application._id);
    try {
      const updated = await updateJobAgentMaterials(application._id, {
        tailoredResumeContent: draftResume[application._id],
        coverLetterContent: draftCoverLetter[application._id]
      });
      setApplications((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
      pushToast({ title: "Your edits were saved", variant: "success" });
    } catch (e) {
      pushToast({ title: "Couldn't save edits", message: (e as Error).message, variant: "error" });
    } finally {
      setBusyId(null);
    }
  }

  // Counts are only knowable for tabs matching the currently-loaded list
  // (the API returns one status at a time) -- shown only while "All" is
  // selected, where that list genuinely covers every status.
  const countsByStatus =
    statusFilter === ""
      ? applications.reduce<Partial<Record<JobAgentApplicationStatus, number>>>((acc, a) => {
          acc[a.status] = (acc[a.status] || 0) + 1;
          return acc;
        }, {})
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ds-text)]">Tracker</h1>
          <p className="mt-1.5 text-sm text-[var(--ds-muted)]">Jobs you saved or applied to.</p>
        </div>
        <Link href="/dashboard/intern/job-agent" className="text-sm font-semibold text-[var(--ds-text-secondary)] underline-offset-4 hover:text-[var(--ds-text)] hover:underline">
          Back to matches
        </Link>
      </header>

      <div aria-label="Filter by status" className="flex flex-wrap gap-x-5 border-b border-[var(--ds-border)]">
        {(["", ...STATUS_OPTIONS] as const).map((s) => (
          <button
            key={s || "all"}
            type="button"
            aria-pressed={statusFilter === s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "-mb-px border-b-2 pb-2.5 pt-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus-ring)]",
              statusFilter === s ? "border-[var(--ds-primary)] text-[var(--ds-text)]" : "border-transparent text-[var(--ds-muted)] hover:text-[var(--ds-text)]"
            )}
          >
            {s ? statusLabel(s) : "All"}
            {countsByStatus && (s === "" || countsByStatus[s]) ? (
              <span aria-hidden="true" className="ml-1.5 font-normal tabular-nums text-[var(--ds-muted)]">
                {s === "" ? applications.length : countsByStatus[s]}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {loading && <SkeletonList rows={4} />}

      {!loading && error && (
        <p role="alert" className="rounded-xl bg-[var(--ds-danger-bg)] px-4 py-3 text-sm text-[var(--ds-danger)]">
          {error}
        </p>
      )}

      {!loading && !error && applications.length === 0 && (
        <EmptyState
          title="No tracked jobs yet"
          description="Save jobs from the AI Job Agent dashboard to track their status here."
          ctaLabel="Browse Job Matches"
          ctaHref="/dashboard/intern/job-agent"
        />
      )}

      {!loading && applications.length > 0 && (
        <ul className="divide-y divide-[var(--ds-border)] rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)]">
          {applications.map((application) => {
            const isExpanded = expandedId === application._id;
            const isBusy = busyId === application._id;
            const facts = [
              application.snapshot?.companyName || "Company not listed",
              application.snapshot?.location,
              application.fitScore != null ? `${application.fitScore}% fit` : ""
            ].filter(Boolean) as string[];
            return (
              <li key={application._id} className="space-y-3 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[0.95rem] font-semibold text-[var(--ds-text)]">{application.snapshot?.title || "Untitled role"}</p>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-[var(--ds-muted)]">
                      {facts.map((fact) => (
                        <span key={fact}>{fact}</span>
                      ))}
                    </p>
                  </div>
                  <Select
                    aria-label={`Change status for ${application.snapshot?.title || "this application"}`}
                    className="h-10 text-sm"
                    value={application.status}
                    disabled={isBusy}
                    onChange={(e) => handleStatusChange(application, e.target.value as JobAgentApplicationStatus)}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
                  {isSafeExternalUrl(application.snapshot?.applyUrl) && (
                    <a
                      href={application.snapshot.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mr-2 inline-flex h-9 items-center gap-1.5 text-sm font-semibold text-[var(--ds-primary-text)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus-ring)]"
                    >
                      Open Listing
                      <AppIcon icon={ArrowUpRight} size="xs" className="text-current" />
                    </a>
                  )}
                  <Button type="button" size="sm" variant="secondary" disabled={isBusy} onClick={() => handleGenerateOrConfirmClick(application)}>
                    {application.tailoredResume?.content ? "Regenerate Materials" : "Generate Materials"}
                  </Button>
                  {application.tailoredResume?.content && (
                    <Button type="button" size="sm" variant="ghost" aria-expanded={isExpanded} onClick={() => setExpandedId(isExpanded ? null : application._id)}>
                      {isExpanded ? "Hide Materials" : "View Materials"}
                    </Button>
                  )}
                  <Button type="button" size="sm" variant="ghost" className="ml-auto" disabled={isBusy} onClick={() => handleDelete(application)}>
                    Remove
                  </Button>
                </div>

                {isExpanded && (
                  <JobAgentMaterialsWorkspace
                    tailoredResumeContent={application.tailoredResume.content}
                    tailoredResumeSource={application.tailoredResume?.source}
                    coverLetterContent={application.coverLetter.content}
                    coverLetterSource={application.coverLetter?.source}
                    draftResume={draftResume[application._id] ?? application.tailoredResume.content}
                    draftCoverLetter={draftCoverLetter[application._id] ?? application.coverLetter.content}
                    onDraftResumeChange={(value) => setDraftResume((d) => ({ ...d, [application._id]: value }))}
                    onDraftCoverLetterChange={(value) => setDraftCoverLetter((d) => ({ ...d, [application._id]: value }))}
                    onSave={() => handleSaveMaterials(application)}
                    saving={isBusy}
                  />
                )}

                {application.notes && <p className="text-xs text-[var(--ds-muted)]">Notes: {application.notes}</p>}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pendingRegenerate)}
        title="Regenerate application materials?"
        description="This will replace the current resume highlights and cover letter, including any edits you've saved, with a freshly generated version."
        confirmLabel="Regenerate"
        cancelLabel="Keep current"
        tone="default"
        busy={busyId === pendingRegenerate?._id}
        onConfirm={handleConfirmRegenerate}
        onCancel={() => setPendingRegenerate(null)}
      />
    </div>
  );
}
