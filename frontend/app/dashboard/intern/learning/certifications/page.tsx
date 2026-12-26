"use client";

import { SectionPanel } from "@/components/dashboard/shared/section-panel";
import { CertificationsModule } from "@/components/dashboard/intern/certifications-module";
import { DashboardPageHeader } from "@/components/dashboard/shared/dashboard-page-header";

export default function LearningCertificationsPage() {
  return (
    <div className="dashboard-stack">
      <DashboardPageHeader title="Certifications" subtitle="Upload course completion proof. Only admin-approved certifications become Verified." />
      <SectionPanel title="Certifications" hideTitle>
        <CertificationsModule />
      </SectionPanel>
    </div>
  );
}
