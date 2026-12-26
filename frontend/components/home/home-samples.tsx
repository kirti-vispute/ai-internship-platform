import type { CSSProperties, ReactNode } from "react";
import { User } from "lucide-react";

// Illustrations of the product screens used on the home page. Every one is
// labelled as a sample: the names, scores and companies are made up, only the
// kinds of information shown (ATS score, skill gaps, fit score, tracker stages,
// live transcript, candidate comparison) exist in CareerSetu.

const meter = (level: number) => ({ "--w": `${level}%` }) as CSSProperties;

function SampleWindow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="hm-window" role="group" aria-label={`${title}, sample`}>
      <div className="hm-window__bar">
        <b>{title}</b>
        <span>Sample</span>
      </div>
      {children}
    </div>
  );
}

const SKILLS = [
  { skill: "Python", level: 90, label: "Strong" },
  { skill: "SQL", level: 72, label: "Matched" },
  { skill: "System design", level: 30, label: "Gap", gap: true },
  { skill: "Docker", level: 18, label: "Gap", gap: true }
] as const;

export function ResumeSample() {
  return (
    <SampleWindow title="Resume analysis">
      <div className="hm-metrics">
        <div>
          <p className="hm-metric__v">
            78
            <small>/100</small>
          </p>
          <p className="hm-metric__l">ATS score</p>
        </div>
        <div>
          <p className="hm-metric__v">
            2
          </p>
          <p className="hm-metric__l">Gaps to close</p>
        </div>
      </div>
      <ul className="hm-rows">
        {SKILLS.map((s) => (
          <li key={s.skill} className="hm-skill">
            <span>{s.skill}</span>
            <span className={"gap" in s ? "hm-meter hm-meter--gap" : "hm-meter"} aria-hidden>
              <i style={meter(s.level)} />
            </span>
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
    </SampleWindow>
  );
}

export function InterviewSample() {
  return (
    <div className="hm-room" role="group" aria-label="Interview room, sample">
      <div className="hm-room__stage">
        <div className="hm-tile hm-tile--speaking">
          <span className="hm-avatar" aria-hidden>
            <User className="h-6 w-6" strokeWidth={1.4} />
          </span>
          <span className="hm-tile__name">Interviewer</span>
        </div>
        <div className="hm-tile">
          <span className="hm-avatar" aria-hidden>
            <User className="h-6 w-6" strokeWidth={1.4} />
          </span>
          <span className="hm-tile__name">You</span>
        </div>
      </div>
      <div className="hm-captions">
        <div className="hm-captions__bar">
          <b>Live transcript</b>
          <span>Sample</span>
        </div>
        <p>
          <em>Interviewer</em>
          Walk me through how you would index this table.
        </p>
        <p className="is-interim">
          <em>You</em>
          I would start with the queries that run most often
        </p>
      </div>
    </div>
  );
}

const JOBS = [
  { role: "Backend Intern", company: "Sample Company A", fit: 86 },
  { role: "Data Analyst Intern", company: "Sample Company B", fit: 74 },
  { role: "UI Engineer Intern", company: "Sample Company C", fit: 61 }
] as const;

export function JobAgentSample() {
  return (
    <SampleWindow title="AI Job Agent">
      <ul className="hm-rows">
        {JOBS.map((job) => (
          <li key={job.role} className="hm-job">
            <div>
              <b>{job.role}</b>
              <small>{job.company}</small>
            </div>
            <span className="hm-fit">
              {job.fit}
              <small>fit</small>
            </span>
          </li>
        ))}
      </ul>
    </SampleWindow>
  );
}

const OPTIONS = ["36 minutes", "6 minutes", "1 minute"] as const;

export function PracticeSample() {
  return (
    <SampleWindow title="Aptitude practice">
      <div className="hm-metrics">
        <div>
          <p className="hm-metric__v">12:40</p>
          <p className="hm-metric__l">Time left</p>
        </div>
        <div>
          <p className="hm-metric__v">
            7<small>/20</small>
          </p>
          <p className="hm-metric__l">Question</p>
        </div>
      </div>
      <p className="hm-question">6 machines make 6 parts in 6 minutes. How long do 12 machines take to make 12 parts?</p>
      <ul className="hm-rows">
        {OPTIONS.map((option, i) => (
          <li key={option} className={i === 1 ? "hm-option is-picked" : "hm-option"}>
            <i aria-hidden />
            <span>{option}</span>
            {i === 1 ? <span className="hm-pill">Your answer</span> : null}
          </li>
        ))}
      </ul>
    </SampleWindow>
  );
}

const CANDIDATES = [
  { name: "Candidate A", match: 91, stage: "Shortlisted" },
  { name: "Candidate B", match: 84, stage: "Interview" },
  { name: "Candidate C", match: 72, stage: "Applied" }
] as const;

export function CompareSample() {
  return (
    <SampleWindow title="Candidate comparison">
      <ul className="hm-rows">
        <li className="hm-compare hm-compare--head">
          <span>Candidate</span>
          <span>Match</span>
          <span>Skills covered</span>
          <span>Stage</span>
        </li>
        {CANDIDATES.map((c) => (
          <li key={c.name} className="hm-compare">
            <b>{c.name}</b>
            <span>
              {c.match}%
            </span>
            <span className="hm-meter" aria-hidden>
              <i style={meter(c.match)} />
            </span>
            <span className="hm-pill">{c.stage}</span>
          </li>
        ))}
      </ul>
    </SampleWindow>
  );
}
