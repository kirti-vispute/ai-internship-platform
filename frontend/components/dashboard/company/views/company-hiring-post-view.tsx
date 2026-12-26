"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CompanyDashboardPageIntro, companyDashboardStyles } from "@/components/dashboard/company/company-dashboard-layout";
import { Empty } from "@/components/dashboard/company/company-dashboard-shared";

export type CompanyPostInternshipFormState = {
  role: string;
  department: string;
  internshipType: string;
  mode: string;
  location: string;
  duration: string;
  startDate: string;
  applicationDeadline: string;
  stipend: string;
  perks: string;
  openings: string;
  skillsRequired: string;
  prioritySkills: string;
  description: string;
  responsibilities: string;
  eligibilityCriteria: string;
  educationQualification: string;
  degreePreferences: string;
  minimumCgpa: string;
  experienceRequirement: string;
  selectionProcess: string;
  interviewRoundsInfo: string;
  additionalInstructions: string;
  hrContact: string;
};

type CompanyPostInternshipViewProps = {
  isHrScoped: boolean;
  createInternship: (event: React.FormEvent<HTMLFormElement>) => void;
  postForm: CompanyPostInternshipFormState;
  setPostForm: React.Dispatch<React.SetStateAction<CompanyPostInternshipFormState>>;
  saving: boolean;
};

export function CompanyPostInternshipView({ isHrScoped, createInternship, postForm, setPostForm, saving }: CompanyPostInternshipViewProps) {
  // Value and change handler for one form key, shared by every field below.
  const bind = (key: keyof CompanyPostInternshipFormState) => ({
    value: postForm[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setPostForm((previous) => ({ ...previous, [key]: value }));
    }
  });

  if (isHrScoped) {
    return (
      <div className={companyDashboardStyles.pageStack}>
        <CompanyDashboardPageIntro title="Post Internship" subtitle="HR workspace can manage assigned internships only." />
        <Card>
          <Empty text="Internship creation is restricted to CEO/Company Admin." />
        </Card>
      </div>
    );
  }
  return (
    <div className={companyDashboardStyles.pageStack}>
      <CompanyDashboardPageIntro title="Post Internship" subtitle="Fill in the role details, then publish." />
      <form className="space-y-6" onSubmit={createInternship}>
        <Card title="Basic Internship Information">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Internship Title" {...bind("role")} />
            <Input label="Department / Domain" {...bind("department")} />
            <Input label="Internship Type" {...bind("internshipType")} />
            <Input label="Work Mode (remote/on-site/hybrid)" {...bind("mode")} />
            <Input label="Location" {...bind("location")} />
            <Input label="Duration (e.g. 3 months)" {...bind("duration")} />
            <Input label="Start Date" type="date" {...bind("startDate")} />
            <Input label="Application Deadline" type="date" {...bind("applicationDeadline")} />
          </div>
        </Card>

        <Card title="Compensation & Openings">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Stipend" {...bind("stipend")} />
            <Input label="Perks / Benefits" {...bind("perks")} />
            <Input label="Number of Openings" type="number" min={1} {...bind("openings")} />
          </div>
        </Card>

        <Card title="Role Information">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Textarea label="Job Description" {...bind("description")} /></div>
            <div className="sm:col-span-2"><Textarea label="Roles & Responsibilities" {...bind("responsibilities")} /></div>
            <Input label="Required Skills (comma separated)" {...bind("skillsRequired")} />
            <Input label="Preferred Skills (comma separated)" {...bind("prioritySkills")} />
            <div className="sm:col-span-2"><Textarea label="Eligibility Criteria" {...bind("eligibilityCriteria")} /></div>
          </div>
        </Card>

        <Card title="Candidate Preferences & Process">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Education Qualification" {...bind("educationQualification")} />
            <Input label="Branch / Degree Preferences" {...bind("degreePreferences")} />
            <Input label="Minimum CGPA (if applicable)" {...bind("minimumCgpa")} />
            <Input label="Experience Requirement" {...bind("experienceRequirement")} />
            <div className="sm:col-span-2"><Textarea label="Selection Process" {...bind("selectionProcess")} /></div>
            <div className="sm:col-span-2"><Textarea label="Interview Rounds" {...bind("interviewRoundsInfo")} /></div>
            <div className="sm:col-span-2"><Textarea label="Additional Instructions" {...bind("additionalInstructions")} /></div>
            <div className="sm:col-span-2"><Input label="HR Contact Details" {...bind("hrContact")} /></div>
          </div>
        </Card>

        <Button type="submit" disabled={saving}>{saving ? "Posting..." : "Publish Internship"}</Button>
      </form>
    </div>
  );
}
