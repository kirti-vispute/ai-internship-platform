"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CameraOff,
  Captions,
  Hand,
  Info,
  LogOut,
  Maximize,
  MessageSquare,
  Mic,
  MicOff,
  Minimize,
  MonitorUp,
  MoreHorizontal,
  PhoneOff,
  ScrollText,
  StickyNote,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { getAuthSession } from "@/lib/session";
import { getDashboardPathForRole } from "@/lib/auth-routes";
import {
  endInterviewSession,
  joinInterviewRoom,
  saveInterviewNotes,
  setInterviewOutcome,
  type InterviewChatMessage,
  type InterviewOutcome,
  type InterviewRoomPayload
} from "@/lib/interview-portal";
import { useInterviewSocket, type WebRtcSignal } from "@/lib/use-interview-socket";
import { useInterviewMesh, type MeshPeer } from "@/lib/use-webrtc";
import { FEATURE_FLAGS } from "@/constants/featureFlags";
import { InterviewLobby } from "@/components/interview/interview-lobby";
import { CaretButton, ControlButton, DeviceList, MenuItem, PopupMenu } from "@/components/interview/meeting-controls";
import {
  CaptionsOverlay,
  ChatPanel,
  DetailsPanel,
  MeetingPanel,
  NotesPanel,
  PeoplePanel,
  TranscriptPanel,
  captionStatus,
  type PanelId,
  type Person,
  type TranscriptLine
} from "@/components/interview/meeting-panels";
import { PeerTile, RemoteAudio, SelfTile, displayName } from "@/components/interview/meeting-tiles";
import { useSpeechTranscription, type SpeechSegment } from "@/lib/use-speech-transcription";
import { getInterviewJoinErrorMessage } from "@/lib/interview-join";

type InterviewRoomShellProps = {
  roomId: string;
};

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const OUTCOME_LABELS = { selected: "Selected", on_hold: "On hold", rejected: "Rejected" } as const;

export function InterviewRoomShell({ roomId }: InterviewRoomShellProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const session = getAuthSession();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sendSignalRef = useRef<(targetSocketId: string, signal: WebRtcSignal) => void>(() => {});
  const handleRemoteSignalRef = useRef<(payload: { fromSocketId: string; fromUserId: string; signal: WebRtcSignal }) => void>(
    () => {}
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<InterviewRoomPayload | null>(null);
  const [chatMessages, setChatMessages] = useState<InterviewChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [notes, setNotes] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesSyncState, setNotesSyncState] = useState<"idle" | "pending" | "synced" | "offline">("idle");
  const notesFocusedRef = useRef(false);
  const notesDebounceRef = useRef<number | null>(null);
  const [outcome, setOutcome] = useState<InterviewOutcome>(null);
  const [ending, setEnding] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [seenChatCount, setSeenChatCount] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported] = useState(
    () => typeof document !== "undefined" && Boolean(document.documentElement.requestFullscreen)
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lobbyDone, setLobbyDone] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [joinedName, setJoinedName] = useState("");
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([]);
  const lastInterimSentRef = useRef(0);

  const upsertTranscriptLine = (line: Omit<TranscriptLine, "at"> & { at?: number }) => {
    setTranscriptLines((prev) => {
      const index = prev.findIndex((item) => item.key === line.key);
      if (index >= 0) {
        const next = prev.slice();
        next[index] = { ...prev[index], text: line.text, final: line.final };
        return next;
      }
      return [...prev, { ...line, at: line.at ?? Date.now() }].slice(-300);
    });
  };

  const interviewSocket = useInterviewSocket({
    onJoined: ({ room, participants }) => {
      setPayload((prev) =>
        prev ? { ...prev, room: { ...prev.room, startedAt: room.startedAt || prev.room.startedAt, status: room.status } } : prev
      );
      webrtc.syncRoster(participants);
      setSocketReady(true);
    },
    onSignal: (signalPayload) => handleRemoteSignalRef.current(signalPayload),
    onChat: (message) => {
      setChatMessages((prev) => {
        if (prev.some((item) => item._id === message._id)) return prev;
        return [...prev, message];
      });
    },
    onParticipantUpdate: (update) => {
      if (!update.socketId) return;
      if (update.joined === true && update.role) {
        webrtc.addParticipant({ socketId: update.socketId, userId: update.userId || "", role: update.role, name: update.name || "Participant" });
        return;
      }
      if (update.joined === false) {
        webrtc.removeParticipant(update.socketId);
        return;
      }
      const patch: Partial<MeshPeer> = {};
      if (update.muted !== undefined) patch.muted = update.muted;
      if (update.cameraOff !== undefined) patch.cameraOff = update.cameraOff;
      if (update.screenSharing !== undefined) patch.screenSharing = update.screenSharing;
      if (Object.keys(patch).length) webrtc.patchPeer(update.socketId, patch);
    },
    onHandRaise: (payload) => {
      webrtc.patchPeer(payload.socketId, { handRaised: payload.raised });
    },
    onTranscript: (event) => {
      // Remote participant's speech, transcribed in their own browser.
      const peer = webrtc.peers.find((item) => item.socketId === event.socketId);
      const speaker = peer?.name ? displayName(peer.name) : event.role === "company" ? "Interviewer" : "Candidate";
      upsertTranscriptLine({
        key: `${event.socketId}:${event.id}`,
        speaker,
        self: false,
        text: event.text,
        final: event.final
      });
    },
    onNotesSync: (syncPayload) => {
      // Another HR viewer saved notes. Skip while this user is actively
      // typing so their in-progress edit isn't clobbered mid-keystroke;
      // it will pick up the latest value next time they focus the field.
      if (notesFocusedRef.current) return;
      setNotes(syncPayload.notes);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(`interview-notes-draft-${roomId}`);
      }
    },
    onEnd: () => {
      setSessionEnded(true);
      pushToast({ title: "Interview ended", message: "The session has been closed.", variant: "success" });
    },
    onKicked: () => {
      pushToast({ title: "Disconnected", message: "This room was opened in another tab or window.", variant: "error" });
      router.push(session.role ? getDashboardPathForRole(session.role) : "/");
    },
    onDisconnect: () => setSocketReady(false),
    onReconnect: () => {
      pushToast({ title: "Reconnected", variant: "success" });
    }
  });

  const webrtc = useInterviewMesh({
    enabled: Boolean(payload) && !sessionEnded,
    onSignal: (targetSocketId, signal) => sendSignalRef.current(targetSocketId, signal)
  });

  const handleSpeechSegment = (segment: SpeechSegment) => {
    upsertTranscriptLine({ key: `self:${segment.id}`, speaker: "You", self: true, text: segment.text, final: segment.final });
    if (!socketReady) return;
    // Interim text updates arrive many times a second; throttle what is relayed.
    const now = Date.now();
    if (!segment.final && now - lastInterimSentRef.current < 300) return;
    if (!segment.final) lastInterimSentRef.current = now;
    interviewSocket.sendTranscript(roomId, segment);
  };

  const speech = useSpeechTranscription({
    enabled: captionsOn && lobbyDone && !sessionEnded && webrtc.micReady && !webrtc.muted,
    onSegment: handleSpeechSegment,
    hint: [payload?.application?.internship?.role, payload?.room.roundType].filter(Boolean).join(", ")
  });

  useEffect(() => {
    sendSignalRef.current = (targetSocketId, signal) => interviewSocket.sendSignal(roomId, targetSocketId, signal);
    handleRemoteSignalRef.current = webrtc.handleRemoteSignal;
  }, [interviewSocket, roomId, webrtc.handleRemoteSignal]);

  const isHr = payload?.participantRole === "company";
  const candidate = payload?.application?.intern;
  const jobTitle = payload?.application?.internship?.role || "Interview";
  const companyName = payload?.application?.company?.companyName || "Company";

  useEffect(() => {
    if (!FEATURE_FLAGS.ENABLE_INTERVIEW_ROOMS) {
      setError("Interview rooms are disabled.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function bootstrap() {
      try {
        setLoading(true);
        setError(null);
        const joinedRest = await joinInterviewRoom(roomId);
        if (cancelled) return;

        setPayload({
          room: joinedRest.room,
          application: joinedRest.application,
          participantRole: joinedRest.participantRole
        });
        setChatMessages(joinedRest.room.chatMessages || []);
        setSeenChatCount(joinedRest.room.chatMessages?.length || 0);
        const serverNotes = joinedRest.room.hrNotes || "";
        const draft = typeof window !== "undefined" ? window.localStorage.getItem(`interview-notes-draft-${roomId}`) : null;
        setNotes(draft !== null && draft !== serverNotes ? draft : serverNotes);
        setOutcome(joinedRest.room.outcome || null);
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message || "Unable to load interview room.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [roomId, bootstrapAttempt]);

  useEffect(() => {
    if (!lobbyDone) return;
    let cancelled = false;

    async function connectSocket() {
      const joined = await interviewSocket.joinRoom(roomId);
      if (cancelled) return;
      if (!joined.ok) {
        setError(joined.message || "Unable to connect to interview room");
      }
      setJoinedName(joined.selfName || "");
    }

    void connectSocket();

    return () => {
      cancelled = true;
      interviewSocket.leaveRoom(roomId);
      setSocketReady(false);
    };
    // payload is intentionally excluded: onJoined's setPayload() must not
    // re-trigger this effect, or every join response would immediately
    // leave + rejoin the socket room in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lobbyDone, roomId, interviewSocket, bootstrapAttempt]);

  // Others only learn mic, camera and sharing state from these updates, so send it
  // on join, on every change, and again whenever someone new arrives.
  useEffect(() => {
    if (!socketReady) return;
    interviewSocket.updateParticipantStatus(roomId, {
      muted: webrtc.muted || !webrtc.micReady,
      cameraOff: webrtc.cameraOff,
      screenSharing: webrtc.screenSharing
    });
  }, [socketReady, roomId, interviewSocket, webrtc.muted, webrtc.micReady, webrtc.cameraOff, webrtc.screenSharing, webrtc.peers.length]);

  // Someone who joins later has not seen an earlier raised hand, so say it again.
  useEffect(() => {
    if (socketReady && handRaised) interviewSocket.sendHandRaise(roomId, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webrtc.peers.length]);

  useEffect(() => {
    if (!payload?.room.startedAt || sessionEnded) return undefined;
    const startedAt = new Date(payload.room.startedAt).getTime();
    const tick = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [payload?.room.startedAt, sessionEnded]);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  async function handleToggleFullscreen() {
    if (!fullscreenSupported) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await rootRef.current?.requestFullscreen();
      }
    } catch {
      pushToast({ title: "Fullscreen unavailable", message: "Your browser blocked fullscreen mode.", variant: "error" });
    }
  }

  async function handleSendChat() {
    const body = chatInput.trim();
    if (!body) return;
    const result = await interviewSocket.sendChat(roomId, body);
    if (!result.ok) {
      pushToast({ title: "Message failed", message: result.messageText, variant: "error" });
      return;
    }
    if (result.message) {
      setChatMessages((prev) => {
        if (prev.some((item) => item._id === result.message!._id)) return prev;
        return [...prev, result.message!];
      });
    }
    setChatInput("");
  }

  async function handleSaveNotes() {
    if (!isHr) return;
    try {
      setNotesSaving(true);
      const result = await saveInterviewNotes(roomId, notes);
      setPayload((prev) => (prev ? { ...prev, room: result.room } : prev));
      if (typeof window !== "undefined") window.localStorage.removeItem(`interview-notes-draft-${roomId}`);
      setNotesSyncState("synced");
      pushToast({ title: "Notes saved", variant: "success" });
    } catch (err) {
      pushToast({ title: "Save failed", message: (err as Error).message, variant: "error" });
    } finally {
      setNotesSaving(false);
    }
  }

  function handleNotesChange(value: string) {
    if (!isHr) return;
    setNotes(value);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`interview-notes-draft-${roomId}`, value);
    }
    setNotesSyncState("pending");

    if (notesDebounceRef.current) window.clearTimeout(notesDebounceRef.current);
    notesDebounceRef.current = window.setTimeout(() => {
      void (async () => {
        if (!socketReady) {
          setNotesSyncState("offline");
          return;
        }
        const result = await interviewSocket.sendNotesUpdate(roomId, value);
        if (result.ok) {
          if (typeof window !== "undefined") window.localStorage.removeItem(`interview-notes-draft-${roomId}`);
          setNotesSyncState("synced");
        } else {
          setNotesSyncState("offline");
        }
      })();
    }, 800);
  }

  useEffect(() => {
    return () => {
      if (notesDebounceRef.current) window.clearTimeout(notesDebounceRef.current);
    };
  }, []);

  async function handleOutcome(next: "selected" | "rejected" | "on_hold") {
    if (!isHr) return;
    try {
      const result = await setInterviewOutcome(roomId, next);
      setOutcome(result.room.outcome || next);
      setPayload((prev) => (prev ? { ...prev, room: result.room } : prev));
      pushToast({ title: "Outcome updated", message: `Marked as ${next.replace(/_/g, " ")}`, variant: "success" });
    } catch (err) {
      pushToast({ title: "Update failed", message: (err as Error).message, variant: "error" });
    }
  }

  async function handleEndInterview() {
    if (!isHr || ending) return;
    try {
      setEnding(true);
      await endInterviewSession(roomId);
      setSessionEnded(true);
    } catch (err) {
      pushToast({ title: "End failed", message: (err as Error).message, variant: "error" });
    } finally {
      setEnding(false);
    }
  }

  function handleToggleMute() {
    if (webrtc.micReady) webrtc.toggleMute();
  }

  function handleToggleHandRaise() {
    const next = !handRaised;
    setHandRaised(next);
    if (socketReady) interviewSocket.sendHandRaise(roomId, next);
  }

  const exitToDashboard = () => router.push(session.role ? getDashboardPathForRole(session.role) : "/");

  if (loading) {
    return (
      <div className="ds-force-dark flex min-h-screen items-center justify-center bg-[var(--ds-bg)] text-sm text-[var(--ds-text-secondary)]">
        Preparing interview room and requesting microphone access...
      </div>
    );
  }

  if (error || !payload) {
    const joinError = getInterviewJoinErrorMessage(error || "Interview room unavailable.");
    return (
      <div className="ds-force-dark flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--ds-bg)] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-6 py-5">
          <p className="text-base font-semibold text-[var(--ds-text)]">{joinError.title}</p>
          <p className="mt-2 text-sm text-[var(--ds-muted)]">{joinError.description}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {joinError.kind === "network" || joinError.kind === "unknown" ? (
              <Button type="button" variant="secondary" onClick={() => setBootstrapAttempt((value) => value + 1)}>
                Retry join
              </Button>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push(session.role ? getDashboardPathForRole(session.role) : "/dashboard/intern/interviews")}
            >
              {session.role === "intern" ? "Back to interviews" : "Back to dashboard"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!lobbyDone) {
    return (
      <InterviewLobby
        title={jobTitle}
        subtitle={`${payload.room.roundType || "Interview"} · ${companyName}`}
        localVideoRef={webrtc.localVideoRef}
        muted={webrtc.muted}
        cameraOff={webrtc.cameraOff}
        mediaError={webrtc.mediaError}
        mediaMode={webrtc.mediaMode}
        micReady={webrtc.micReady}
        audioInputDevices={webrtc.audioInputDevices}
        videoInputDevices={webrtc.videoInputDevices}
        selectedAudioDeviceId={webrtc.selectedAudioDeviceId}
        selectedVideoDeviceId={webrtc.selectedVideoDeviceId}
        onToggleMute={handleToggleMute}
        onToggleCamera={webrtc.toggleCamera}
        onSelectAudioDevice={(deviceId) => void webrtc.switchAudioInput(deviceId)}
        onSelectVideoDevice={(deviceId) => void webrtc.switchVideoInput(deviceId)}
        onRetryMedia={() => void webrtc.retryMediaAccess()}
        onJoin={() => setLobbyDone(true)}
        onLeave={exitToDashboard}
      />
    );
  }

  const micOff = webrtc.muted || !webrtc.micReady;
  const selfName = displayName(joinedName || (isHr ? session.email : candidate?.fullName) || "You");
  const selfTile = (className?: string) => (
    <SelfTile
      videoRef={webrtc.localVideoRef}
      selfName={selfName}
      cameraOff={webrtc.cameraOff}
      screenSharing={webrtc.screenSharing}
      muted={micOff}
      handRaised={handRaised}
      className={className}
    />
  );

  const remotePresenter = webrtc.peers.find((peer) => peer.screenSharing);
  const presenting = Boolean(remotePresenter) || webrtc.screenSharing;
  const spotlight = !presenting && webrtc.peers.length === 1;
  const galleryCount = webrtc.peers.length + 1;
  const galleryColumns = galleryCount === 1 ? 1 : galleryCount <= 4 ? 2 : 3;
  const gridSize = (count: number, columns: number) =>
    ({ "--count": count, "--cols": columns, "--rows": Math.ceil(count / columns) }) as React.CSSProperties;

  const people: Person[] = [
    {
      id: "self",
      name: selfName,
      role: payload.participantRole,
      muted: micOff,
      cameraOff: webrtc.cameraOff,
      handRaised,
      quality: "good",
      isSelf: true
    },
    ...webrtc.peers.map((peer) => ({
      id: peer.socketId,
      name: displayName(peer.name),
      role: peer.role,
      muted: peer.muted,
      cameraOff: peer.cameraOff,
      handRaised: peer.handRaised,
      quality: peer.quality
    }))
  ];
  const unreadChat = panel === "chat" ? 0 : Math.max(0, chatMessages.length - seenChatCount);
  // Messages read while the chat was open do not count as unread once it closes.
  const openPanel = (next: PanelId | null) => {
    if (panel === "chat" && next !== "chat") setSeenChatCount(chatMessages.length);
    setPanel(next);
  };
  const togglePanel = (next: PanelId) => openPanel(panel === next ? null : next);

  return (
    <div ref={rootRef} className="meeting-room ds-force-dark relative flex h-dvh flex-col overflow-hidden bg-[var(--ds-bg)] text-[var(--ds-text)]">
      {webrtc.peers.map((peer) => (
        <RemoteAudio key={peer.socketId} peer={peer} speakerDeviceId={webrtc.selectedSpeakerDeviceId} />
      ))}

      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3 sm:px-5">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold sm:text-base">{jobTitle}</h1>
          <p className="truncate text-xs text-[var(--ds-muted)]">{[payload.room.roundType, companyName].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!socketReady && !sessionEnded ? (
            <span role="status" className="rounded-lg bg-[var(--ds-warning-bg)] px-2 py-1 text-xs text-[var(--ds-warning)]">
              Connecting…
            </span>
          ) : null}
          <span className="rounded-lg bg-white/5 px-2.5 py-1 text-sm tabular-nums" aria-label="Time elapsed">
            {formatDuration(elapsedSeconds)}
          </span>
          {fullscreenSupported ? (
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ds-text-secondary)] hover:bg-white/10"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          ) : null}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <main id="main-content" tabIndex={-1} className="relative flex min-w-0 flex-1 flex-col gap-2 p-2 focus:outline-none sm:p-3">
          {webrtc.screenSharing ? (
            <div role="status" className="flex items-center justify-center gap-3 text-sm text-[var(--ds-text-secondary)]">
              You are sharing your screen
              <Button type="button" size="sm" variant="danger" onClick={() => void webrtc.toggleScreenShare()}>
                Stop sharing
              </Button>
            </div>
          ) : null}

          {presenting ? (
            <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
              <div className="meeting-stage min-h-0 flex-1">
                <div className="meeting-grid" style={gridSize(1, 1)}>
                  {remotePresenter ? <PeerTile peer={remotePresenter} /> : selfTile()}
                </div>
              </div>
              <div className="flex shrink-0 gap-2 overflow-auto lg:w-56 lg:flex-col">
                {webrtc.peers
                  .filter((peer) => peer !== remotePresenter)
                  .map((peer) => (
                    <PeerTile key={peer.socketId} peer={peer} className="aspect-video w-40 shrink-0 lg:w-full" />
                  ))}
                {remotePresenter ? selfTile("aspect-video w-40 shrink-0 lg:w-full") : null}
              </div>
            </div>
          ) : spotlight ? (
            <div className="relative flex min-h-0 flex-1">
              <div className="meeting-stage min-h-0 flex-1">
                <div className="meeting-grid" style={gridSize(1, 1)}>
                  <PeerTile peer={webrtc.peers[0]!} />
                </div>
              </div>
              <div className="absolute bottom-2 right-2 z-10 w-[clamp(8.5rem,20vw,17rem)] shadow-2xl">
                {selfTile("aspect-video w-full")}
              </div>
            </div>
          ) : (
            <div className="meeting-stage relative min-h-0 flex-1">
              <div className="meeting-grid" style={gridSize(galleryCount, galleryColumns)}>
                {webrtc.peers.map((peer) => (
                  <PeerTile key={peer.socketId} peer={peer} />
                ))}
                {selfTile()}
              </div>
              {webrtc.peers.length === 0 ? (
                <p role="status" className="absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-black/70 px-4 py-1.5 text-sm text-white">
                  {socketReady || sessionEnded ? "Waiting for others to join…" : "Connecting to the room…"}
                </p>
              ) : null}
            </div>
          )}

          {captionsOn ? <CaptionsOverlay lines={transcriptLines} status={captionStatus(speech.state, webrtc.muted, webrtc.micReady)} /> : null}
        </main>

        {panel ? (
          <MeetingPanel panel={panel} onClose={() => openPanel(null)}>
            {panel === "chat" ? (
              <ChatPanel
                messages={chatMessages}
                participantRole={payload.participantRole}
                draft={chatInput}
                onDraft={setChatInput}
                onSend={() => void handleSendChat()}
                disabled={sessionEnded}
              />
            ) : null}
            {panel === "people" ? <PeoplePanel people={people} /> : null}
            {panel === "transcript" ? <TranscriptPanel lines={transcriptLines} onClear={() => setTranscriptLines([])} /> : null}
            {panel === "details" ? <DetailsPanel room={payload.room} application={payload.application} /> : null}
            {panel === "notes" && isHr ? (
              <NotesPanel
                notes={notes}
                syncState={notesSyncState}
                saving={notesSaving}
                outcome={outcome}
                disabled={sessionEnded}
                onChange={handleNotesChange}
                onFocusChange={(focused) => {
                  notesFocusedRef.current = focused;
                }}
                onSave={() => void handleSaveNotes()}
                onOutcome={(next) => void handleOutcome(next)}
              />
            ) : null}
          </MeetingPanel>
        ) : null}
      </div>

      {webrtc.mediaError || webrtc.screenShareError ? (
        <div role="alert" className="flex shrink-0 flex-wrap items-center justify-center gap-3 bg-[var(--ds-warning-bg)] px-3 py-2 text-center text-xs text-[var(--ds-warning)]">
          <p>{webrtc.mediaError || webrtc.screenShareError}</p>
          {webrtc.mediaError ? (
            <Button type="button" size="sm" variant="secondary" onClick={() => void webrtc.retryMediaAccess()}>
              Retry microphone and camera
            </Button>
          ) : null}
        </div>
      ) : null}

      <footer aria-label="Meeting controls" className="flex shrink-0 items-center justify-between gap-1 border-t border-white/10 bg-[var(--ds-ink)] px-1 py-2 sm:gap-2 sm:px-4">
        <div className="flex items-center gap-1">
          <PopupMenu
            label="Audio devices"
            align="left"
            trigger={({ open, toggle }) => (
              <>
                <ControlButton
                  label={webrtc.muted ? "Unmute" : "Mute"}
                  icon={micOff ? MicOff : Mic}
                  tone={micOff ? "off" : "default"}
                  onClick={handleToggleMute}
                  disabled={!webrtc.micReady || sessionEnded}
                />
                <CaretButton label="Choose microphone and speaker" open={open} onClick={toggle} />
              </>
            )}
          >
            {(close) => (
              <>
                <DeviceList
                  title="Microphone"
                  devices={webrtc.audioInputDevices}
                  selected={webrtc.selectedAudioDeviceId}
                  onSelect={(deviceId) => {
                    void webrtc.switchAudioInput(deviceId);
                    close();
                  }}
                />
                {webrtc.speakerSupported ? (
                  <DeviceList
                    title="Speaker"
                    devices={webrtc.audioOutputDevices}
                    selected={webrtc.selectedSpeakerDeviceId}
                    onSelect={(deviceId) => {
                      webrtc.switchSpeaker(deviceId);
                      close();
                    }}
                  />
                ) : (
                  <p className="px-3 py-2 text-xs text-[var(--ds-muted)]">Choose the speaker in your system sound settings.</p>
                )}
              </>
            )}
          </PopupMenu>
          <PopupMenu
            label="Cameras"
            align="left"
            trigger={({ open, toggle }) => (
              <>
                <ControlButton
                  label={webrtc.cameraOff ? "Start video" : "Stop video"}
                  icon={webrtc.cameraOff ? CameraOff : Camera}
                  tone={webrtc.cameraOff ? "off" : "default"}
                  onClick={webrtc.toggleCamera}
                  disabled={sessionEnded}
                />
                <CaretButton label="Choose camera" open={open} onClick={toggle} />
              </>
            )}
          >
            {(close) => (
              <DeviceList
                title="Camera"
                devices={webrtc.videoInputDevices}
                selected={webrtc.selectedVideoDeviceId}
                onSelect={(deviceId) => {
                  void webrtc.switchVideoInput(deviceId);
                  close();
                }}
              />
            )}
          </PopupMenu>
        </div>

        <div className="flex items-center gap-1">
          <ControlButton
            className="hidden md:flex"
            label={webrtc.screenSharing ? "Stop share" : "Share screen"}
            icon={MonitorUp}
            tone={webrtc.screenSharing ? "on" : "default"}
            pressed={webrtc.screenSharing}
            onClick={() => void webrtc.toggleScreenShare()}
            disabled={sessionEnded}
          />
          <ControlButton
            className="hidden md:flex"
            label={handRaised ? "Lower hand" : "Raise hand"}
            icon={Hand}
            tone={handRaised ? "on" : "default"}
            pressed={handRaised}
            onClick={handleToggleHandRaise}
            disabled={sessionEnded}
          />
          <ControlButton
            className="hidden md:flex"
            label="Captions"
            icon={Captions}
            tone={captionsOn ? "on" : "default"}
            pressed={captionsOn}
            onClick={() => setCaptionsOn((value) => !value)}
          />
          <ControlButton
            label="Chat"
            icon={MessageSquare}
            badge={unreadChat}
            tone={panel === "chat" ? "on" : "default"}
            expanded={panel === "chat"}
            onClick={() => togglePanel("chat")}
          />
          <ControlButton
            className="hidden sm:flex"
            label={`People ${people.length}`}
            icon={Users}
            tone={panel === "people" ? "on" : "default"}
            expanded={panel === "people"}
            onClick={() => togglePanel("people")}
          />
          {isHr ? (
            <ControlButton
              className="hidden md:flex"
              label="Notes"
              icon={StickyNote}
              tone={panel === "notes" ? "on" : "default"}
              expanded={panel === "notes"}
              onClick={() => togglePanel("notes")}
            />
          ) : null}
          <PopupMenu
            label="More"
            align="right"
            trigger={({ open, toggle }) => <ControlButton label="More" icon={MoreHorizontal} expanded={open} onClick={toggle} />}
          >
            {(close) => {
              const pick = (action: () => void) => () => {
                action();
                close();
              };
              return (
                <>
                  <MenuItem
                    className="md:hidden"
                    icon={MonitorUp}
                    label={webrtc.screenSharing ? "Stop sharing" : "Share screen"}
                    onClick={pick(() => void webrtc.toggleScreenShare())}
                  />
                  <MenuItem
                    className="md:hidden"
                    icon={Hand}
                    label={handRaised ? "Lower hand" : "Raise hand"}
                    onClick={pick(handleToggleHandRaise)}
                  />
                  <MenuItem
                    className="md:hidden"
                    icon={Captions}
                    label={captionsOn ? "Turn off captions" : "Turn on captions"}
                    onClick={pick(() => setCaptionsOn((value) => !value))}
                  />
                  <MenuItem className="sm:hidden" icon={Users} label={`People (${people.length})`} onClick={pick(() => openPanel("people"))} />
                  {isHr ? <MenuItem className="md:hidden" icon={StickyNote} label="Notes and decision" onClick={pick(() => openPanel("notes"))} /> : null}
                  <MenuItem icon={ScrollText} label="Transcript" onClick={pick(() => openPanel("transcript"))} />
                  <MenuItem icon={Info} label="Interview details" onClick={pick(() => openPanel("details"))} />
                </>
              );
            }}
          </PopupMenu>
        </div>

        {isHr ? (
          <PopupMenu
            label="End or leave"
            align="right"
            trigger={({ open, toggle }) => <ControlButton label="End" icon={PhoneOff} tone="leave" expanded={open} onClick={toggle} />}
          >
            {(close) => (
              <>
                <MenuItem icon={LogOut} label="Leave meeting" hint="Others stay in the room" onClick={exitToDashboard} />
                <MenuItem
                  icon={PhoneOff}
                  label="End interview for all"
                  hint="Closes the room and records the round"
                  className="text-[var(--ds-danger)]"
                  onClick={() => {
                    close();
                    setConfirmEnd(true);
                  }}
                />
              </>
            )}
          </PopupMenu>
        ) : (
          <ControlButton label="Leave" icon={PhoneOff} tone="leave" onClick={exitToDashboard} />
        )}
      </footer>

      <ConfirmDialog
        open={confirmEnd}
        title="End the interview for everyone?"
        description={
          outcome
            ? `The room closes and the candidate is marked "${OUTCOME_LABELS[outcome]}".`
            : "The room closes and this round is recorded as completed, with no decision yet."
        }
        confirmLabel="End for all"
        busy={ending}
        onConfirm={() => void handleEndInterview().then(() => setConfirmEnd(false))}
        onCancel={() => setConfirmEnd(false)}
      />

      {sessionEnded ? (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 px-4">
          <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-modal)] px-8 py-6 text-center">
            <p className="text-base font-semibold">Interview ended</p>
            <p className="mt-1 text-sm text-[var(--ds-muted)]">The session has been saved.</p>
            <Button type="button" className="mt-5" onClick={exitToDashboard}>
              Go to dashboard
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
