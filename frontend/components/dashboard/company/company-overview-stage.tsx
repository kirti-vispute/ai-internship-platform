"use client";

import { useMemo } from "react";
import type { CompanyApplication } from "@/lib/company-portal";
import { DashboardStage } from "@/components/dashboard/shared/dashboard-stage";
import { computeHiringProgress, countOffersPending, normalizeRawStatus } from "../hiring/hiring-utils";
import { extractScheduledInterviews } from "@/lib/interview-workflow";

type CompanyOverviewStageProps = {
  title: string;
  applications: CompanyApplication[];
  activeJobs: number;
  interviews: number;
};

function isToday(value?: string) {
  if (!value) return false;
  const date = new Date(value);
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

export function CompanyOverviewStage({ title, applications, activeJobs, interviews }: CompanyOverviewStageProps) {
  const metrics = useMemo(() => {
    const interviewsToday = extractScheduledInterviews(applications).filter((item) =>
      isToday(item.interviewDate)
    ).length;
    const candidatesAppliedToday = applications.filter((app) => {
      const appliedAt = (app as CompanyApplication & { appliedAt?: string; createdAt?: string }).appliedAt;
      const createdAt = (app as CompanyApplication & { createdAt?: string }).createdAt;
      return isToday(appliedAt || createdAt);
    }).length;
    const pendingReviews = applications.filter((app) =>
      ["applied", "reviewed", "under_review", "screening"].includes(normalizeRawStatus(app.status))
    ).length;
    const offersPending = countOffersPending(applications);
    const hiringProgress = computeHiringProgress(applications);

    return {
      interviewsToday,
      candidatesAppliedToday,
      pendingReviews,
      offersPending,
      hiringProgress
    };
  }, [applications]);

  return (
    <DashboardStage
      focal={{ label: "Hiring Progress", value: metrics.hiringProgress, suffix: "%", caption: "Share past Applied" }}
      groups={[
        {
          title: "Today's Hiring Overview",
          stats: [
            { label: "Applied Today", value: metrics.candidatesAppliedToday },
            { label: "Interviews Today", value: metrics.interviewsToday },
            { label: "Pending Reviews", value: metrics.pendingReviews },
            { label: "Offers Pending", value: metrics.offersPending }
          ]
        },
        {
          title: "Roles & Interview Load",
          stats: [
            { label: "Active Jobs", value: activeJobs },
            { label: "Interviews Scheduled", value: interviews }
          ]
        }
      ]}
    >
      <h1>{title}</h1>
    </DashboardStage>
  );
}
