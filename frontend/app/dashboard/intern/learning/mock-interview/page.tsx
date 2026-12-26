"use client";

import { MockInterviewSimulation } from "@/components/dashboard/intern/mock-interview-simulation";
import { DashboardPageHeader } from "@/components/dashboard/shared/dashboard-page-header";

export default function MockInterviewPage() {
  return (
    <div className="dashboard-stack">
      <DashboardPageHeader
        eyebrow="Learning"
        title="Mock Interview"
        subtitle="Role-based HR, behavioral and technical interviews with on-device eye and phone proctoring."
      />
      <MockInterviewSimulation />
    </div>
  );
}
