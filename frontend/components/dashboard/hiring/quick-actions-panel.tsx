"use client";

import { BarChart3, Calendar, CalendarClock, FilePlus2, MessageSquare, UsersRound, Users } from "lucide-react";
import { CompanyDashboardPanelCard, CompanyDashboardSection } from "@/components/dashboard/company/company-dashboard-layout";
import { Button } from "@/components/ui/button";
import { AppIcon } from "@/components/icons/app-icon";
import { ResumeZipDownloadButton } from "./resume-zip-download-button";

type QuickActionsPanelProps = {
  canPostJob: boolean;
  isExecutive?: boolean;
  onViewAllApplications: () => void;
  onScheduleInterviews: () => void;
  /** Lay the actions out in one row instead of a side card. */
  toolbar?: boolean;
  /** Off on pages whose own list already has "Download All Resumes". */
  showDownload?: boolean;
};

export function QuickActionsPanel({ canPostJob, isExecutive, onViewAllApplications, onScheduleInterviews, toolbar = false, showDownload = true }: QuickActionsPanelProps) {
  const itemClass = toolbar ? "" : "w-full !justify-start text-left";

  const actions = (
    <>
      {canPostJob ? (
        <Button href="/dashboard/company/hiring/post" size="sm" className={itemClass}>
          <AppIcon icon={FilePlus2} size="sm" />
          Create Internship
        </Button>
      ) : null}
      <Button type="button" size="sm" variant="ghost" className={itemClass} onClick={onScheduleInterviews}>
        <AppIcon icon={CalendarClock} size="sm" />
        Schedule Interview
      </Button>
      <Button type="button" size="sm" variant="ghost" className={itemClass} onClick={onViewAllApplications}>
        <AppIcon icon={Users} size="sm" />
        Review Candidates
      </Button>
      {showDownload ? (
        <ResumeZipDownloadButton
          label="Download All Resumes"
          variant="ghost"
          size="sm"
          className={toolbar ? undefined : "h-auto min-h-9 w-full !justify-start py-2 text-left"}
        />
      ) : null}
      <Button href="/dashboard/company/chat" size="sm" variant="ghost" className={itemClass}>
        <AppIcon icon={MessageSquare} size="sm" />
        Messages
      </Button>
      <Button href="/dashboard/company/hiring/calendar" size="sm" variant="ghost" className={itemClass}>
        <AppIcon icon={Calendar} size="sm" />
        Calendar
      </Button>
      {isExecutive ? (
        <>
          <Button href="/dashboard/company/analytics/company" size="sm" variant="ghost" className={itemClass}>
            <AppIcon icon={BarChart3} size="sm" />
            View Company Analytics
          </Button>
          <Button href="/dashboard/company/team/recruiters" size="sm" variant="ghost" className={itemClass}>
            <AppIcon icon={UsersRound} size="sm" />
            Manage HR Team
          </Button>
        </>
      ) : null}
    </>
  );

  if (toolbar) {
    // Phones get one swipeable row so the actions don't push the page content down.
    return (
      <div id="hiring-actions" role="group" aria-label="Quick actions" className="-m-1 flex items-center gap-2 overflow-x-auto p-1 sm:flex-wrap sm:overflow-visible [&>*]:shrink-0">
        {actions}
      </div>
    );
  }

  return (
    <CompanyDashboardSection
      id="hiring-actions"
      title="Quick Actions"
    >
      <CompanyDashboardPanelCard>
        <div className="flex flex-col gap-2">{actions}</div>
      </CompanyDashboardPanelCard>
    </CompanyDashboardSection>
  );
}
