"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { DashboardPageHeader } from "@/components/dashboard/shared/dashboard-page-header";
import { SectionPanel } from "@/components/dashboard/shared/section-panel";
import { BrandedEmptyState, EmptyState } from "@/components/dashboard/shared/empty-state";
import { ErrorState, classifyErrorMessage } from "@/components/errors/error-state";
import { BRANDED_EMPTY_STATES } from "@/lib/brand";
import { BarChart3, ClipboardList, LayoutGrid, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonCard, SkeletonList, SkeletonPage } from "@/components/ui/skeleton";
import { shouldBlockPageContent } from "@/lib/instant-load";
import {
  Application,
  InAppNotification,
  InternProfile,
  InternshipListing,
  Recommendation,
  fetchInternApplications,
  fetchInternInterviews,
  fetchInternNotifications,
  fetchInternProfile,
  fetchInternProfileWithScore,
  fetchInternRecommendations,
  fetchSavedInternships,
  peekInternApplications,
  peekInternProfile,
  peekSavedInternships,
  PROFILE_UPDATED_EVENT
} from "@/lib/intern-portal";
import { mapApiInterviewsToRecords, type ScheduledInterviewRecord } from "@/lib/interview-workflow";
import { buildWeaknessOptions, analyzeInternshipWeaknesses } from "@/lib/intern-weakness-analysis";
import { getPlacementReadiness, ReadinessBadge } from "@/components/dashboard/intern/dashboard-overview-cards";
import { QuickActions } from "@/components/dashboard/intern/dashboard-overview-extras";
import { DashboardTabs, type DashboardTabItem } from "@/components/dashboard/shared/dashboard-tabs";
import { getReadinessTier, READINESS_TIERS, TodaysFocusSection } from "@/components/dashboard/intern/career-coach-dashboard";
import { DashboardStage } from "@/components/dashboard/shared/dashboard-stage";

// Non-default-tab content: never needed on first paint (Overview tab shows first),
// only loaded once the user actually switches to the tab that renders it.
const RecentMessagesWidget = dynamic(
  () => import("@/components/dashboard/chat/recent-messages-widget").then((m) => m.RecentMessagesWidget),
  { ssr: false, loading: () => <SkeletonList /> }
);
const UpcomingInterviewsWidget = dynamic(
  () => import("@/components/dashboard/intern/upcoming-interviews-widget").then((m) => m.UpcomingInterviewsWidget),
  { ssr: false, loading: () => <SkeletonList /> }
);
const WeaknessAnalysisPanel = dynamic(
  () => import("@/components/dashboard/intern/weakness-analysis-panel").then((m) => m.WeaknessAnalysisPanel),
  { ssr: false, loading: () => <SkeletonCard /> }
);
const AtsReadinessCard = dynamic(
  () => import("@/components/dashboard/intern/dashboard-overview-cards").then((m) => m.AtsReadinessCard),
  { ssr: false, loading: () => <SkeletonCard /> }
);
const PlacementReadinessCard = dynamic(
  () => import("@/components/dashboard/intern/dashboard-overview-cards").then((m) => m.PlacementReadinessCard),
  { ssr: false, loading: () => <SkeletonCard /> }
);
const SkillGapCard = dynamic(
  () => import("@/components/dashboard/intern/dashboard-overview-cards").then((m) => m.SkillGapCard),
  { ssr: false, loading: () => <SkeletonCard /> }
);
const DashboardCharts = dynamic(
  () => import("@/components/dashboard/intern/dashboard-overview-extras").then((m) => m.DashboardCharts),
  { ssr: false, loading: () => <SkeletonPage /> }
);
const RecommendationsCard = dynamic(
  () => import("@/components/dashboard/intern/dashboard-overview-extras").then((m) => m.RecommendationsCard),
  { ssr: false, loading: () => <SkeletonCard /> }
);
const WeeklyAiInsights = dynamic(
  () => import("@/components/dashboard/intern/weekly-ai-insights").then((m) => m.WeeklyAiInsights),
  { ssr: false, loading: () => <SkeletonCard /> }
);
export default function InternDashboardOverviewPage() {
  const [profile, setProfile] = useState<InternProfile | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviewRecords, setInterviewRecords] = useState<ScheduledInterviewRecord[]>([]);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [savedInternships, setSavedInternships] = useState<InternshipListing[]>([]);
  const [missingSkills, setMissingSkills] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const cachedProfile = peekInternProfile();
    const cachedApps = peekInternApplications();
    const cachedSaved = peekSavedInternships();
    if (cachedProfile) setProfile(cachedProfile);
    if (cachedApps?.length) setApplications(cachedApps);
    if (cachedSaved?.length) setSavedInternships(cachedSaved);
    if (cachedProfile || cachedApps?.length) setLoading(false);
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      setRecommendationsLoading(true);
      const loadedProfile = await fetchInternProfile();
      setProfile(loadedProfile);

      const recommendationSkills =
        loadedProfile.resume?.parsed?.skills?.length ? loadedProfile.resume.parsed.skills : loadedProfile.skills;

      const [apps, interviews, recommendationList, alerts, saved] = await Promise.all([
        fetchInternApplications(),
        fetchInternInterviews().catch(() => []),
        fetchInternRecommendations(recommendationSkills).catch(() => []),
        fetchInternNotifications().catch(() => ({ notifications: [], unreadCount: 0 })),
        fetchSavedInternships().catch(() => [])
      ]);

      void fetchInternProfileWithScore()
        .then((scored) => setProfile(scored))
        .catch(() => undefined);

      setApplications(apps || []);
      setInterviewRecords(mapApiInterviewsToRecords(interviews || []));
      setRecommendations(recommendationList || []);
      setNotifications((alerts.notifications || []).slice(0, 5));
      setSavedInternships(saved || []);

      const missing = new Set<string>();
      (recommendationList || []).forEach((item) => {
        (item.missingRequiredSkills || []).forEach((skill) => missing.add(skill));
      });
      setMissingSkills(Array.from(missing).slice(0, 5));
    } catch (err) {
      setError((err as Error).message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
      setRecommendationsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    // `profile` here is set once by loadDashboard on mount. A resume upload
    // or profile edit elsewhere invalidates the shared cache but doesn't
    // touch this component's local state -- without this listener the hero
    // name/readiness card would keep showing whatever was true at mount
    // until the user navigates away and back.
    const syncProfile = () => {
      fetchInternProfile(true).then(setProfile).catch(() => undefined);
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, syncProfile);
    window.addEventListener("internai-auth-change", syncProfile);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, syncProfile);
      window.removeEventListener("internai-auth-change", syncProfile);
    };
  }, []);

  const interviewCount = useMemo(() => interviewRecords.length, [interviewRecords]);

  const weaknessOptions = useMemo(
    () => buildWeaknessOptions(recommendations, applications),
    [recommendations, applications]
  );

  const topWeakness = useMemo(() => {
    const analysis = analyzeInternshipWeaknesses(profile, weaknessOptions[0] ?? null);
    return analysis?.weaknesses[0] ?? null;
  }, [profile, weaknessOptions]);

  const profileCompletion = useMemo(() => {
    if (!profile) return 0;
    const checks = [
      Boolean(profile.fullName),
      Boolean(profile.mobile),
      (profile.skills || []).length > 0,
      Boolean(profile.summary),
      profile.resumeUploaded
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [profile]);

  const readiness = useMemo(
    () => getPlacementReadiness(profile?.resume?.analysis, profile?.resume?.score ?? 0),
    [profile]
  );

  const recentApplications = applications.slice(0, 5);

  const analysis = profile?.resume?.analysis;
  const tier = getReadinessTier(readiness.score);
  const careerTarget = analysis?.skillIntelligence?.targetRole;
  const resumeScore = Math.round(analysis?.overallScore ?? profile?.resume?.score ?? 0);
  const atsScore = Math.round(analysis?.categoryScores?.ats ?? analysis?.compositeScores?.ats ?? 0);
  const roleMatch = Math.round(
    analysis?.skillIntelligence?.careerMatch?.matchPercent ?? analysis?.skillIntelligence?.overview?.matchPercent ?? 0
  );
  const offers = applications.filter((app) =>
    ["offered", "selected", "hired"].includes(String(app.status || "").toLowerCase())
  ).length;

  const tabs = useMemo(() => {
    const items: DashboardTabItem[] = [
      {
        key: "overview",
        label: "Overview",
        icon: LayoutGrid,
        content: (
          <>
            <QuickActions />

              <TodaysFocusSection
                profile={profile}
                analysis={profile?.resume?.analysis}
                topWeakness={topWeakness}
                missingSkills={missingSkills}
              />

              <SectionPanel title="Recent Notifications">
                {notifications.length === 0 ? (
                  <BrandedEmptyState preset={BRANDED_EMPTY_STATES.notifications} presetKey="notifications" />
                ) : (
                  <>
                    <ul className="divide-y divide-[var(--ds-border)]">
                      {notifications.slice(0, 3).map((item) => (
                        <li key={item._id} className="py-3 first:pt-0">
                          <p className="text-sm font-semibold text-[var(--ds-text)]">{item.title}</p>
                          {item.message ? <p className="mt-0.5 text-xs text-[var(--ds-text-secondary)]">{item.message}</p> : null}
                          <p className="mt-1 text-[11px] text-[var(--ds-muted)]">{new Date(item.createdAt).toLocaleString()}</p>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-3">
                      <Button href="/dashboard/intern/notifications" type="button" size="sm" variant="ghost">
                        View all
                      </Button>
                    </div>
                  </>
                )}
              </SectionPanel>
          </>
        )
      },
      {
        key: "applications",
        label: "Applications & Interviews",
        icon: ClipboardList,
        content: (
          <>
            <SectionPanel title="Recent Applications" titleIcon={ClipboardList}>
              {recentApplications.length === 0 ? (
                <EmptyState
                  title="No applications yet"
                  hint="Search internships and submit your first application."
                  presetKey="applications"
                  action={
                    <Button href="/dashboard/intern/internships/search" type="button" size="sm">
                      Search Internships
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-[var(--ds-border)]">
                        <th className="py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ds-muted)]">Role</th>
                        <th className="py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ds-muted)]">Company</th>
                        <th className="py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ds-muted)]">Applied On</th>
                        <th className="py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ds-muted)]">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentApplications.map((app) => (
                        <tr key={app._id} className="border-b border-[var(--ds-border)] text-sm">
                          <td className="py-2.5 pr-2 font-medium text-[var(--ds-text)]">{app.internship?.role || "Internship"}</td>
                          <td className="py-2.5 pr-2 text-[var(--ds-text-secondary)]">{app.internship?.company?.companyName || "Company"}</td>
                          <td className="py-2.5 pr-2 text-[var(--ds-text-secondary)]">
                            {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : "—"}
                          </td>
                          <td className="py-2.5">
                            <span className="inline-flex rounded-full bg-[color:color-mix(in_srgb,var(--ds-primary)_10%,transparent)] px-2.5 py-1 text-xs font-semibold capitalize text-[var(--ds-primary-text)]">
                              {(app.status || "pending").replace(/_/g, " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="pt-3">
                    <Button href="/dashboard/intern/applications" type="button" size="sm" variant="secondary">
                      View all applications
                    </Button>
                  </div>
                </div>
              )}
            </SectionPanel>

            <UpcomingInterviewsWidget interviewRecords={interviewRecords} applications={applications} />
          </>
        )
      },
      {
        key: "insights",
        label: "Insights & Activity",
        icon: Sparkles,
        content: (
          <>
            <WeeklyAiInsights analysis={profile?.resume?.analysis} applications={applications} topWeakness={topWeakness} />
            <RecommendationsCard recommendations={recommendations} loading={recommendationsLoading} />
            <RecentMessagesWidget role="intern" chatHref="/dashboard/intern/chat" />
          </>
        )
      },
      {
        key: "progress",
        label: "Progress & Analytics",
        icon: BarChart3,
        content: (
          <>
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <AtsReadinessCard profile={profile} analysis={profile?.resume?.analysis} />
              <SkillGapCard analysis={profile?.resume?.analysis} />
              <PlacementReadinessCard readiness={readiness} analysis={profile?.resume?.analysis} />
            </section>

            <DashboardCharts applications={applications} analysis={profile?.resume?.analysis} />
            <WeaknessAnalysisPanel
              profile={profile}
              options={weaknessOptions}
              loading={recommendationsLoading}
              error={error}
              onRetry={loadDashboard}
            />
          </>
        )
      }
    ];
    return items;
  }, [
    profile,
    readiness,
    applications,
    interviewRecords,
    weaknessOptions,
    recommendationsLoading,
    error,
    loadDashboard,
    recentApplications,
    topWeakness,
    recommendations,
    notifications,
    missingSkills
  ]);

  const loadingFirst = shouldBlockPageContent(profile, applications) && loading;

  return (
    <div className="dashboard-stack dash-page">
      {loadingFirst ? <DashboardPageHeader eyebrow="Intern Portal" title="Dashboard Overview" /> : null}

      {error && (
        <ErrorState
          variant={classifyErrorMessage(error)}
          size="inline"
          description={error}
          onRetry={loadDashboard}
        />
      )}

      {loadingFirst ? (
        <div className="stat-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <DashboardStage
            focal={{ label: "Career Readiness", value: readiness.score, caption: tier.tier, tone: tier.colorVar }}
            groups={[
              {
                stats: [
                  { label: "Resume Score", value: resumeScore, suffix: "/100", meter: true },
                  { label: "ATS Score", value: atsScore, suffix: "/100", meter: true },
                  { label: "Role Match", value: roleMatch, suffix: "%", meter: true },
                  { label: "Profile Completion", value: profileCompletion, suffix: "%", meter: true },
                  { label: "Applications", value: applications.length },
                  { label: "Interviews", value: interviewCount },
                  { label: "Offers", value: offers },
                  { label: "Saved Internships", value: savedInternships.length }
                ]
              }
            ]}
          >
            <h1>Dashboard Overview</h1>
            <p className="stage__name">{(profile?.fullName || "Intern").split(" ")[0]}</p>
            <p>
              {careerTarget ? (
                <>
                  Targeting <strong>{careerTarget}</strong> roles
                </>
              ) : (
                <>Here&apos;s your placement readiness snapshot for today.</>
              )}
            </p>
            <ReadinessBadge readiness={readiness} />
            <ol className="stage__tiers" aria-label="Career readiness tiers">
              {READINESS_TIERS.map((item) => (
                <li key={item.tier} aria-current={item.tier === tier.tier ? "step" : undefined}>
                  {item.tier} <span>{item.min}+</span>
                </li>
              ))}
            </ol>
          </DashboardStage>

          <DashboardTabs tabs={tabs} />
        </>
      )}
    </div>
  );
}
