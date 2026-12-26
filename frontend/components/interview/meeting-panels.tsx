"use client";

import { useEffect, useRef } from "react";
import { Camera, CameraOff, Download, Hand, Mic, MicOff, Send, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InterviewApplicationContext, InterviewChatMessage, InterviewOutcome, InterviewRoom } from "@/lib/interview-portal";
import type { SpeechTranscriptionState } from "@/lib/use-speech-transcription";
import type { ConnectionQuality } from "@/lib/use-webrtc";

export type PanelId = "chat" | "people" | "transcript" | "details" | "notes";

export type TranscriptLine = {
  key: string;
  speaker: string;
  self: boolean;
  text: string;
  final: boolean;
  at: number;
};

const PANEL_TITLES: Record<PanelId, string> = {
  chat: "Chat",
  people: "People",
  transcript: "Transcript",
  details: "Details",
  notes: "Notes and decision"
};

function formatClock(at: number | string) {
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function MeetingPanel({ panel, onClose, children }: { panel: PanelId; onClose: () => void; children: React.ReactNode }) {
  return (
    <aside
      aria-label={PANEL_TITLES[panel]}
      className="absolute inset-0 z-20 flex flex-col border-white/10 bg-[var(--ds-ink)] lg:static lg:w-[22rem] lg:shrink-0 lg:border-l"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 pl-4 pr-2">
        <h2 className="text-sm font-semibold">{PANEL_TITLES[panel]}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${PANEL_TITLES[panel]}`}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ds-muted)] hover:bg-white/10 hover:text-[var(--ds-text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </aside>
  );
}

export function ChatPanel({
  messages,
  participantRole,
  draft,
  onDraft,
  onSend,
  disabled
}: {
  messages: InterviewChatMessage[];
  participantRole: "intern" | "company";
  draft: string;
  onDraft: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  return (
    <>
      <div ref={listRef} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <p className="pt-6 text-center text-sm text-[var(--ds-muted)]">No messages yet. Say hello to start the conversation.</p>
        ) : (
          messages.map((message) => {
            const own = message.senderRole === participantRole;
            return (
              <div key={message._id} className={own ? "flex flex-col items-end" : "flex flex-col items-start"}>
                <p className="mb-1 text-[11px] text-[var(--ds-muted)]">
                  <span className="font-semibold">{message.senderName || message.senderRole}</span> · {formatClock(message.createdAt)}
                </p>
                <p
                  className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${
                    own ? "rounded-tr-sm bg-[var(--ds-primary)] text-white" : "rounded-tl-sm bg-[var(--ds-ink-raised)]"
                  }`}
                >
                  {message.body}
                </p>
              </div>
            );
          })
        )}
      </div>
      <form
        className="flex gap-2 border-t border-white/10 p-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <input
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          aria-label="Message"
          placeholder="Message everyone"
          maxLength={2000}
          disabled={disabled}
          className="min-w-0 flex-1 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-input)] px-3 py-2 text-sm outline-none focus:border-[var(--ds-primary)]"
        />
        <Button type="submit" size="sm" aria-label="Send message" disabled={disabled || !draft.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </>
  );
}

export type Person = {
  id: string;
  name: string;
  role: "intern" | "company";
  muted: boolean;
  cameraOff: boolean;
  handRaised: boolean;
  quality: ConnectionQuality;
  isSelf?: boolean;
};

const QUALITY: Record<ConnectionQuality, { dot: string; label: string }> = {
  good: { dot: "bg-[var(--ds-success)]", label: "Good connection" },
  fair: { dot: "bg-[var(--ds-warning)]", label: "Fair connection" },
  poor: { dot: "bg-[var(--ds-danger)]", label: "Poor connection" },
  unknown: { dot: "bg-[var(--ds-muted)]", label: "Connecting" }
};

export function PeoplePanel({ people }: { people: Person[] }) {
  // Raised hands first, like any meeting app.
  const ordered = [...people].sort((a, b) => Number(b.handRaised) - Number(a.handRaised));
  return (
    <ul className="space-y-1 overflow-y-auto p-2">
      {ordered.map((person) => (
        <li key={person.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${QUALITY[person.quality].dot}`}
            title={QUALITY[person.quality].label}
            aria-label={QUALITY[person.quality].label}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm">
              {person.name}
              {person.isSelf ? " (You)" : ""}
            </span>
            <span className="block text-xs text-[var(--ds-muted)]">{person.role === "intern" ? "Candidate" : "Interviewer"}</span>
          </span>
          {person.handRaised ? <Hand className="h-4 w-4 text-[var(--ds-warning)]" aria-label="Hand raised" /> : null}
          {person.muted ? (
            <MicOff className="h-4 w-4 text-[var(--ds-danger)]" aria-label="Muted" />
          ) : (
            <Mic className="h-4 w-4 text-[var(--ds-muted)]" aria-label="Microphone on" />
          )}
          {person.cameraOff ? (
            <CameraOff className="h-4 w-4 text-[var(--ds-danger)]" aria-label="Camera off" />
          ) : (
            <Camera className="h-4 w-4 text-[var(--ds-muted)]" aria-label="Camera on" />
          )}
        </li>
      ))}
    </ul>
  );
}

export function captionStatus(state: SpeechTranscriptionState, micMuted: boolean, micReady: boolean) {
  if (state === "unsupported") return "Your browser can't transcribe speech. Use Chrome or Edge.";
  if (state === "denied") return "Microphone permission denied. Allow it to transcribe your speech.";
  if (state === "error") return "Speech recognition hit an error. Retrying when you speak.";
  if (!micReady) return "No microphone: others' speech still shows, yours is not captured.";
  if (micMuted) return "You are muted: your speech is not transcribed.";
  if (state === "listening") return "Listening (English)…";
  return "Starting captions…";
}

/** Live captions over the bottom of the stage: the last two things said. */
export function CaptionsOverlay({ lines, status }: { lines: TranscriptLine[]; status: string }) {
  return (
    <div aria-live="polite" className="flex min-h-[4.5rem] shrink-0 items-center justify-center px-3">
      <div className="max-w-3xl space-y-1 rounded-xl bg-black/80 px-4 py-2 text-center text-sm text-white sm:text-base">
        {lines.length === 0 ? (
          <p className="text-white/70">{status}</p>
        ) : (
          lines.slice(-2).map((line) => (
            <p key={line.key} className={`line-clamp-2 ${line.final ? "" : "text-white/70"}`}>
              <span className="font-semibold text-[#b4a7ff]">{line.speaker}:</span> {line.text}
            </p>
          ))
        )}
      </div>
    </div>
  );
}

export function TranscriptPanel({ lines, onClear }: { lines: TranscriptLine[]; onClear: () => void }) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  useEffect(() => {
    if (listRef.current && stickToBottomRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [lines]);

  const download = () => {
    const body = lines.map((line) => `[${formatClock(line.at)}] ${line.speaker}: ${line.text}`).join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "interview-transcript.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div
        ref={listRef}
        role="log"
        onScroll={(event) => {
          const el = event.currentTarget;
          stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        className="flex-1 space-y-3 overflow-y-auto p-3"
      >
        {lines.length === 0 ? (
          <p className="pt-6 text-center text-sm text-[var(--ds-muted)]">
            Nothing said yet. Turn on captions and speech from everyone appears here.
          </p>
        ) : (
          lines.map((line) => (
            <div key={line.key}>
              <p className="text-[11px] text-[var(--ds-muted)]">
                <span className="font-semibold text-[var(--ds-secondary)]">{line.speaker}</span> · {formatClock(line.at)}
              </p>
              <p className={`text-sm ${line.final ? "" : "italic text-[var(--ds-muted)]"}`}>{line.text}</p>
            </div>
          ))
        )}
      </div>
      <div className="flex gap-2 border-t border-white/10 p-3">
        <Button type="button" size="sm" variant="secondary" onClick={download} disabled={lines.length === 0}>
          <Download className="h-4 w-4" /> Download
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onClear} disabled={lines.length === 0}>
          <Trash2 className="h-4 w-4" /> Clear
        </Button>
      </div>
    </>
  );
}

export function DetailsPanel({
  room,
  application
}: {
  room: InterviewRoom;
  application: InterviewApplicationContext | null;
}) {
  const candidate = application?.intern;
  const facts = [
    ["Role", application?.internship?.role],
    ["Company", application?.company?.companyName],
    ["Round", room.roundType],
    ["Scheduled", room.scheduledTime ? new Date(room.scheduledTime).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : ""]
  ].filter(([, value]) => value);

  return (
    <div className="space-y-5 overflow-y-auto p-4 text-sm">
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-[var(--ds-muted)]">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {candidate ? (
        <section className="space-y-3 border-t border-white/10 pt-4">
          <div>
            <h3 className="text-base font-semibold">{candidate.fullName || "Candidate"}</h3>
            <p className="break-all text-xs text-[var(--ds-muted)]">{candidate.email}</p>
          </div>
          {candidate.summary ? <p className="text-[var(--ds-text-secondary)]">{candidate.summary}</p> : null}
          {candidate.skills?.length ? (
            <ul aria-label="Skills" className="flex flex-wrap gap-1.5">
              {candidate.skills.slice(0, 12).map((skill) => (
                <li key={skill} className="rounded-full bg-[var(--ds-ink-raised)] px-2.5 py-1 text-xs">
                  {skill}
                </li>
              ))}
            </ul>
          ) : null}
          {candidate.education?.length ? (
            <ul aria-label="Education" className="space-y-1 text-[var(--ds-text-secondary)]">
              {candidate.education.slice(0, 4).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

const DECISIONS: { value: Exclude<InterviewOutcome, null>; label: string; active: string }[] = [
  { value: "selected", label: "Selected", active: "bg-[var(--ds-success)] text-black" },
  { value: "on_hold", label: "On hold", active: "bg-[var(--ds-warning)] text-black" },
  { value: "rejected", label: "Rejected", active: "bg-[var(--ds-danger)] text-black" }
];

export function NotesPanel({
  notes,
  syncState,
  saving,
  outcome,
  disabled,
  onChange,
  onFocusChange,
  onSave,
  onOutcome
}: {
  notes: string;
  syncState: "idle" | "pending" | "synced" | "offline";
  saving: boolean;
  outcome: InterviewOutcome;
  disabled: boolean;
  onChange: (value: string) => void;
  onFocusChange: (focused: boolean) => void;
  onSave: () => void;
  onOutcome: (value: Exclude<InterviewOutcome, null>) => void;
}) {
  const sync = {
    idle: "",
    pending: "Saving…",
    synced: "Saved",
    offline: "Saved on this device, will retry"
  }[syncState];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      <fieldset>
        <legend className="mb-2 text-xs font-semibold text-[var(--ds-muted)]">Candidate decision (only interviewers see this)</legend>
        <div className="grid grid-cols-3 gap-2">
          {DECISIONS.map((decision) => (
            <button
              key={decision.value}
              type="button"
              aria-pressed={outcome === decision.value}
              disabled={disabled}
              onClick={() => onOutcome(decision.value)}
              className={`rounded-lg border border-[var(--ds-border)] px-2 py-2 text-xs font-semibold disabled:opacity-50 ${
                outcome === decision.value ? decision.active : "hover:bg-white/10"
              }`}
            >
              {decision.label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-[14rem] flex-1 flex-col gap-2">
        <span className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--ds-muted)]">Private notes</span>
          <span role="status" className={syncState === "offline" ? "text-[var(--ds-warning)]" : "text-[var(--ds-muted)]"}>
            {sync}
          </span>
        </span>
        <textarea
          value={notes}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          disabled={disabled}
          placeholder="Strengths, concerns, follow-ups. Other interviewers see these live."
          className="flex-1 resize-none rounded-xl border border-[var(--ds-border)] bg-[var(--ds-input)] px-3 py-2 text-sm outline-none focus:border-[var(--ds-primary)]"
        />
      </label>
      <Button type="button" variant="secondary" size="sm" disabled={saving || disabled} onClick={onSave}>
        {saving ? "Saving…" : "Save now"}
      </Button>
    </div>
  );
}
