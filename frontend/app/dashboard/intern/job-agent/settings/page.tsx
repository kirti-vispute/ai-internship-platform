"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SkeletonList } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import {
  JobAgentExperienceLevel,
  JobAgentNotificationFrequency,
  JobAgentPreference,
  JobAgentWorkMode,
  fetchJobAgentPreferences,
  saveJobAgentPreferences
} from "@/lib/job-agent-portal";

type FormState = {
  enabled: boolean;
  desiredRoles: string;
  locations: string;
  workMode: JobAgentWorkMode;
  minSalary: string;
  salaryCurrency: string;
  experienceLevel: JobAgentExperienceLevel;
  notificationFrequency: JobAgentNotificationFrequency;
};

const DEFAULT_FORM: FormState = {
  enabled: false,
  desiredRoles: "",
  locations: "",
  workMode: "any",
  minSalary: "",
  salaryCurrency: "INR",
  experienceLevel: "intern",
  notificationFrequency: "daily"
};

function preferenceToForm(preference: JobAgentPreference | null): FormState {
  if (!preference) return DEFAULT_FORM;
  return {
    enabled: preference.enabled,
    desiredRoles: (preference.desiredRoles || []).join(", "),
    locations: (preference.locations || []).join(", "),
    workMode: preference.workMode,
    minSalary: preference.minSalary != null ? String(preference.minSalary) : "",
    salaryCurrency: preference.salaryCurrency || "INR",
    experienceLevel: preference.experienceLevel,
    notificationFrequency: preference.notificationFrequency
  };
}

export default function JobAgentSettingsPage() {
  const { pushToast } = useToast();
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const { preference } = await fetchJobAgentPreferences();
        setForm(preferenceToForm(preference));
      } catch (e) {
        setError((e as Error).message || "Failed to load your Job Agent settings.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const minSalaryValue = form.minSalary.trim() ? Number(form.minSalary) : null;
      if (form.minSalary.trim() && (Number.isNaN(minSalaryValue) || (minSalaryValue ?? 0) < 0)) {
        throw new Error("Minimum salary must be a non-negative number.");
      }

      await saveJobAgentPreferences({
        enabled: form.enabled,
        desiredRoles: form.desiredRoles.split(",").map((s) => s.trim()).filter(Boolean),
        locations: form.locations.split(",").map((s) => s.trim()).filter(Boolean),
        workMode: form.workMode,
        minSalary: minSalaryValue,
        salaryCurrency: form.salaryCurrency,
        experienceLevel: form.experienceLevel,
        notificationFrequency: form.notificationFrequency
      });

      pushToast({ title: "Job Agent settings saved", variant: "success" });
    } catch (e) {
      const message = (e as Error).message || "Failed to save settings.";
      setError(message);
      pushToast({ title: "Couldn't save settings", message, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ds-text)]">Preferences</h1>
          <p className="mt-1.5 text-sm text-[var(--ds-muted)]">What the job agent looks for and how often it tells you.</p>
        </div>
        <Link href="/dashboard/intern/job-agent" className="text-sm font-semibold text-[var(--ds-text-secondary)] underline-offset-4 hover:text-[var(--ds-text)] hover:underline">
          Back to matches
        </Link>
      </header>

      {loading ? (
        <SkeletonList rows={5} />
      ) : (
        <div className="divide-y divide-[var(--ds-border)] rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)]">
          {error && (
            <p role="alert" className="m-5 rounded-xl bg-[var(--ds-danger-bg)] px-4 py-3 text-sm text-[var(--ds-danger)]">
              {error}
            </p>
          )}

          <fieldset className="space-y-4 p-5 sm:p-6">
            <legend className="sr-only">What you want</legend>
            <Input
              label="Desired roles, separated by commas"
              placeholder="e.g. Frontend Developer, Data Analyst"
              value={form.desiredRoles}
              onChange={(e) => setForm((f) => ({ ...f, desiredRoles: e.target.value }))}
            />
            <Input
              label="Preferred locations, separated by commas"
              placeholder="e.g. Bangalore, Pune"
              value={form.locations}
              onChange={(e) => setForm((f) => ({ ...f, locations: e.target.value }))}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="ds-input-label">Work mode</span>
                <Select value={form.workMode} onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value as JobAgentWorkMode }))}>
                  <option value="any">Any</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="on-site">On-site</option>
                </Select>
              </label>
              <label className="block">
                <span className="ds-input-label">Experience level</span>
                <Select value={form.experienceLevel} onChange={(e) => setForm((f) => ({ ...f, experienceLevel: e.target.value as JobAgentExperienceLevel }))}>
                  <option value="intern">Intern</option>
                  <option value="fresher">Fresher</option>
                  <option value="0-1 years">0-1 years</option>
                  <option value="1-3 years">1-3 years</option>
                  <option value="3+ years">3+ years</option>
                </Select>
              </label>
              <Input
                label="Minimum salary (optional)"
                type="number"
                min={0}
                placeholder="e.g. 20000"
                value={form.minSalary}
                onChange={(e) => setForm((f) => ({ ...f, minSalary: e.target.value }))}
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4 p-5 sm:p-6">
            <legend className="sr-only">Alerts</legend>
            <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--ds-text)]">
              <input type="checkbox" className="h-4 w-4" checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />
              Enable the AI Job Agent to check for new matches automatically
            </label>
            <label className="block sm:max-w-[16rem]">
              <span className="ds-input-label">Notification frequency</span>
              <Select
                value={form.notificationFrequency}
                onChange={(e) => setForm((f) => ({ ...f, notificationFrequency: e.target.value as JobAgentNotificationFrequency }))}
              >
                <option value="realtime">As soon as found</option>
                <option value="daily">Daily digest</option>
                <option value="weekly">Weekly digest</option>
              </Select>
            </label>
          </fieldset>

          <div className="flex justify-end p-5 sm:px-6">
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
