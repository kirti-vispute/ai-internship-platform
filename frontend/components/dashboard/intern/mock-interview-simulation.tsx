"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Camera, CameraOff, Check, CircleCheck, Circle, Clock, Eye, ShieldCheck, Target } from "lucide-react";
import { CameraTile } from "@/components/dashboard/intern/mock-interview-camera";
import { GazeCalibration } from "@/components/dashboard/intern/mock-interview-calibration";
import { roleName, TYPE_ICON } from "@/components/dashboard/intern/mock-interview-parts";
import { MockInterviewReport } from "@/components/dashboard/intern/mock-interview-report";
import { MockInterviewSession } from "@/components/dashboard/intern/mock-interview-session";
import { AppIcon } from "@/components/icons/app-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  GENERAL_ROLE,
  INTERVIEW_TYPES,
  isKnownRole,
  loadRecentQuestionIds,
  pickQuestions,
  QUESTIONS_PER_SESSION,
  rememberQuestionIds,
  ROLE_OPTIONS,
  roleQuestionCount,
  type InterviewQuestion,
  type InterviewType
} from "@/lib/data/mock-interview-questions";
import { TARGET_ROLE_PROFILES } from "@/lib/data/role-skill-profiles";
import { GazeSession, type Calibration, type GazeFrame, type GazeReport } from "@/lib/gaze-proctor";
import { fetchInternProfile } from "@/lib/intern-portal";
import type { AnsweredQuestion } from "@/lib/mock-interview-engine";
import { useGazeCamera } from "@/lib/use-gaze-camera";
import { cn } from "@/lib/utils";

type Phase = "setup" | "calibrating" | "interview" | "report";
type Sink = (frame: GazeFrame) => void;
type Result = { answered: AnsweredQuestion[]; gaze: GazeReport | null };

const STEPS = [
  { title: "Camera on", text: "Face and phone detection load in your browser." },
  { title: "Calibrate", text: "Look at five dots so it learns where your screen is. About ten seconds." },
  { title: "Interview", text: `Answer ${QUESTIONS_PER_SESSION} questions. Looking away, phones and tab switches raise warnings.` }
];

const CAMERA_PROBLEM = {
  denied: "Camera access is blocked. Allow it from the address bar, then try again.",
  unsupported: "This browser cannot open a camera here.",
  error: "The camera or the eye-tracking model could not start. Check that no other app is using the camera and try again."
} as const;

function ChecklistItem({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      <AppIcon icon={done ? CircleCheck : Circle} size="sm" className={done ? "!text-[var(--ds-success)]" : undefined} />
      <span className={done ? "text-[var(--ds-text)]" : "text-[var(--ds-muted)]"}>{children}</span>
    </li>
  );
}

export function MockInterviewSimulation() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [type, setType] = useState<InterviewType>("technical");
  const [role, setRole] = useState<string>(GENERAL_ROLE);
  const [fromResume, setFromResume] = useState<string | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [faces, setFaces] = useState(0);
  const [phoneInView, setPhoneInView] = useState<boolean>();
  const [session, setSession] = useState<GazeSession | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const roleTouched = useRef(false);
  const sinkRef = useRef<Sink | null>(null);
  const camera = useGazeCamera((frame) => sinkRef.current?.(frame));
  const { start: startCamera, stop: stopCamera } = camera;

  // Start from the role the resume analysis points at, unless the candidate already chose one.
  useEffect(() => {
    let alive = true;
    fetchInternProfile()
      .then((profile) => {
        const key = profile?.resume?.analysis?.skillIntelligence?.targetRoleKey;
        if (!alive || !isKnownRole(key)) return;
        setFromResume(key);
        if (!roleTouched.current) setRole(key);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Children take over the frame stream while they are mounted; setup only needs what the camera check shows.
  const registerSink = useCallback((sink: Sink | null) => {
    sinkRef.current = sink;
  }, []);
  useEffect(() => {
    if (phase !== "setup") return;
    registerSink((frame) => {
      setFaces(frame.faces);
      setPhoneInView(frame.phone);
    });
    return () => registerSink(null);
  }, [phase, registerSink]);

  const beginInterview = (withCamera: boolean) => {
    // Skip questions from recent runs so each interview feels new.
    const picked = pickQuestions(type, role, Math.random, loadRecentQuestionIds());
    rememberQuestionIds(picked.map((question) => question.id));
    setQuestions(picked);
    if (withCamera) return setPhase("calibrating");
    stopCamera();
    setSession(null);
    setPhase("interview");
  };

  const handleCalibrated = useCallback((calibration: Calibration) => {
    setSession(new GazeSession(calibration, performance.now()));
    setPhase("interview");
  }, []);

  const handleFinish = (answered: AnsweredQuestion[], gaze: GazeReport | null) => {
    stopCamera();
    setResult({ answered, gaze });
    setPhase("report");
  };

  const backToSetup = () => {
    setResult(null);
    setSession(null);
    setFaces(0);
    setPhoneInView(undefined);
    setPhase("setup");
  };

  if (phase === "report" && result) {
    return <MockInterviewReport answered={result.answered} gaze={result.gaze} type={type} role={role} onRetry={backToSetup} />;
  }

  if (phase === "interview") {
    return (
      <MockInterviewSession
        questions={questions}
        session={session}
        stream={camera.stream}
        registerSink={registerSink}
        onFinish={handleFinish}
      />
    );
  }

  const running = camera.status === "running";
  const problem = camera.status === "denied" || camera.status === "unsupported" || camera.status === "error" ? CAMERA_PROBLEM[camera.status] : null;
  const profile = isKnownRole(role) ? TARGET_ROLE_PROFILES[role] : null;
  const focusSkills = profile ? [...profile.coreSkills, ...profile.secondarySkills].slice(0, 8) : [];

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <section className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6" aria-labelledby="mock-interview-heading">
          <h2 id="mock-interview-heading" className="text-xl font-bold tracking-tight text-[var(--ds-text)] sm:text-2xl">
            Interview with eye and phone proctoring
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--ds-muted)]">
            Questions written for the role you pick, with a webcam that watches where you look and whether a phone appears, the way a proctored online interview does.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge icon={Target}>{QUESTIONS_PER_SESSION} questions</Badge>
            <Badge icon={Clock}>About 10 minutes</Badge>
            <Badge icon={Eye}>Camera optional</Badge>
          </div>

          <div className="mt-6">
            <label htmlFor="mock-interview-role" className="text-sm font-semibold text-[var(--ds-text)]">
              Target role
            </label>
            <Select
              id="mock-interview-role"
              wrapperClassName="mt-2 max-w-sm"
              value={role}
              onChange={(event) => {
                roleTouched.current = true;
                setRole(event.target.value);
              }}
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </Select>
            {role === fromResume ? <p className="mt-1.5 text-xs text-[var(--ds-muted)]">Picked from your resume analysis. Change it any time.</p> : null}
            {focusSkills.length ? (
              <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-[var(--ds-muted)]">
                Questions focus on
                {focusSkills.map((skill) => (
                  <span key={skill} className="rounded-full border border-[var(--ds-border)] bg-[var(--ds-surface)] px-2 py-0.5 text-[var(--ds-text-secondary)]">
                    {skill}
                  </span>
                ))}
              </p>
            ) : (
              <p className="mt-3 text-xs text-[var(--ds-muted)]">Mixed questions that suit any role. Pick one to get questions written for it.</p>
            )}
          </div>

          <fieldset className="mt-6">
            <legend className="text-sm font-semibold text-[var(--ds-text)]">Interview type</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {INTERVIEW_TYPES.map((item) => {
                const selected = type === item.key;
                const count = roleQuestionCount(item.key, role);
                return (
                  <label
                    key={item.key}
                    className={cn(
                      "relative cursor-pointer rounded-xl border p-3.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ds-primary)]",
                      selected
                        ? "border-[var(--ds-primary)] bg-[color-mix(in_srgb,var(--ds-primary)_8%,var(--ds-card))]"
                        : "border-[var(--ds-border)] hover:border-[var(--ds-border-strong)] hover:bg-[var(--ds-surface)]"
                    )}
                  >
                    <input type="radio" name="interview-type" value={item.key} checked={selected} onChange={() => setType(item.key)} className="sr-only" />
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        selected ? "bg-[var(--ds-primary)]" : "bg-[var(--ds-surface)]"
                      )}
                    >
                      <AppIcon icon={TYPE_ICON[item.key]} size="sm" className={selected ? "!text-[var(--ds-on-primary,#fff)]" : undefined} />
                    </span>
                    {selected ? (
                      <span className="absolute right-3 top-3 text-[var(--ds-primary-text)]">
                        <AppIcon icon={Check} size="sm" className="!text-current" />
                      </span>
                    ) : null}
                    <span className="mt-2.5 block font-semibold text-[var(--ds-text)]">{item.label}</span>
                    <span className="mt-1 block text-xs text-[var(--ds-muted)]">{item.description}</span>
                    <span className="mt-2 block text-xs font-medium text-[var(--ds-text-secondary)]">
                      {count ? `${count} of ${QUESTIONS_PER_SESSION} on ${roleName(role)}` : "General questions"}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <ol className="mt-6 grid gap-2 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-xl bg-[var(--ds-surface)] p-3 text-sm">
                <span className="flex items-center gap-2 font-semibold text-[var(--ds-text)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--ds-border-strong)] text-xs">{i + 1}</span>
                  {step.title}
                </span>
                <span className="mt-1 block text-xs text-[var(--ds-muted)]">{step.text}</span>
              </li>
            ))}
          </ol>

          <p className="mt-5 flex gap-2 text-xs text-[var(--ds-muted)]">
            <AppIcon icon={ShieldCheck} size="sm" className="mt-px !text-[var(--ds-success)]" />
            <span>
              The face and phone models run inside your browser. Video is never uploaded or saved, and the results stay on this page. Answer feedback
              is a keyword check against what a strong answer usually covers.
            </span>
          </p>

          <p className="mt-4 text-xs text-[var(--ds-muted)]">
            Want to prepare first?{" "}
            <Link href="/dashboard/intern/skill-gap" className="font-semibold text-[var(--ds-primary-text)] hover:underline">
              Review your skill gap
            </Link>
            ,{" "}
            <Link href="/dashboard/intern/learning/courses" className="font-semibold text-[var(--ds-primary-text)] hover:underline">
              browse courses
            </Link>{" "}
            or visit{" "}
            <Link href="/dashboard/intern/support" className="font-semibold text-[var(--ds-primary-text)] hover:underline">
              Help / Support
            </Link>
            .
          </p>
        </section>

        <aside className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 lg:sticky lg:top-4" aria-label="Camera check">
          <h3 className="text-sm font-semibold text-[var(--ds-text)]">Camera check</h3>
          {running ? (
            <CameraTile stream={camera.stream} className="mt-3" />
          ) : (
            <div className="mt-3 flex aspect-[4/3] w-full max-w-xs items-center justify-center rounded-xl border border-dashed border-[var(--ds-border-strong)] bg-[var(--ds-surface)]">
              <AppIcon icon={camera.status === "starting" ? Camera : CameraOff} size="lg" />
            </div>
          )}
          <ul className="mt-3 space-y-1.5">
            <ChecklistItem done={running}>Camera on</ChecklistItem>
            <ChecklistItem done={running && faces === 1}>Exactly one face in view</ChecklistItem>
            {running && phoneInView !== undefined ? <ChecklistItem done={!phoneInView}>No phone in view</ChecklistItem> : null}
          </ul>
          {running ? (
            <p role="status" className="mt-2 text-xs text-[var(--ds-muted)]">
              {faces === 1 ? "Face found. You are ready to calibrate." : faces === 0 ? "No face yet. Sit so your face is in view." : "Only you should be in view."}
            </p>
          ) : null}
          {problem ? (
            <p role="alert" className="mt-2 text-sm text-[var(--ds-danger)]">
              {problem}
            </p>
          ) : null}
          {running ? (
            <Button type="button" className="mt-3 w-full" disabled={faces !== 1} onClick={() => beginInterview(true)}>
              Calibrate and start
            </Button>
          ) : (
            <Button type="button" className="mt-3 w-full" disabled={camera.status === "starting"} onClick={() => void startCamera()}>
              {camera.status === "starting" ? "Loading eye tracker…" : "Turn on camera"}
            </Button>
          )}
          <Button type="button" variant="ghost" size="sm" className="mt-2 w-full" onClick={() => beginInterview(false)}>
            Practise without the camera
          </Button>
        </aside>
      </div>

      {phase === "calibrating"
        ? createPortal(
            <GazeCalibration stream={camera.stream} registerSink={registerSink} onDone={handleCalibrated} onCancel={backToSetup} />,
            document.body
          )
        : null}
    </>
  );
}
