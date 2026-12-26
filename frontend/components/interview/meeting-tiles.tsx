"use client";

import { useEffect, useRef, useState } from "react";
import { Hand, MicOff, SignalLow } from "lucide-react";
import { applySinkId } from "@/lib/interview-audio-utils";
import type { MeshPeer } from "@/lib/use-webrtc";

export function displayName(name: string) {
  return (name.includes("@") ? name.split("@")[0] : name) || "Participant";
}

function initials(name: string) {
  return (
    name
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]!.toUpperCase())
      .join("") || "?"
  );
}

// One context for every meter: browsers cap how many can be open.
let audioContext: AudioContext | null = null;

/** True while the stream's audio is loud enough to be someone talking. */
export function useSpeaking(stream: MediaStream | null) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!track || typeof AudioContext === "undefined") return undefined;
    audioContext = audioContext || new AudioContext();
    void audioContext.resume().catch(() => undefined);
    const source = audioContext.createMediaStreamSource(new MediaStream([track]));
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += (sample - 128) ** 2;
      // Speech sits well above this RMS; fan and keyboard noise below it.
      setSpeaking(Math.sqrt(sum / samples.length) > 6);
    }, 200);
    return () => {
      window.clearInterval(timer);
      source.disconnect();
      setSpeaking(false);
    };
  }, [stream]);

  return speaking;
}

/**
 * Remote sound lives outside the video tiles, so moving a tile between layouts
 * never interrupts what you hear.
 */
export function RemoteAudio({ peer, speakerDeviceId }: { peer: MeshPeer; speakerDeviceId?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.srcObject = peer.stream;
    void audioRef.current.play().catch(() => undefined);
  }, [peer.stream]);

  useEffect(() => {
    if (speakerDeviceId) void applySinkId(audioRef.current, speakerDeviceId);
  }, [speakerDeviceId, peer.stream]);

  return <audio ref={audioRef} autoPlay playsInline className="hidden" aria-hidden="true" />;
}

type TileProps = {
  name: string;
  avatarName?: string;
  showAvatar: boolean;
  status?: string | null;
  speaking?: boolean;
  muted?: boolean;
  handRaised?: boolean;
  weakConnection?: boolean;
  className?: string;
  children: React.ReactNode;
};

function Tile({ name, avatarName, showAvatar, status, speaking, muted, handRaised, weakConnection, className = "", children }: TileProps) {
  return (
    <figure
      className={`relative overflow-hidden rounded-xl bg-[var(--ds-card)] ${speaking ? "ring-2 ring-[var(--ds-success)]" : "ring-1 ring-white/10"} ${className}`}
    >
      {children}
      {showAvatar ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--ds-card)]">
          <span className="flex aspect-square h-[clamp(2.5rem,32%,6rem)] items-center justify-center rounded-full bg-[var(--ds-primary)] text-xl font-semibold text-white">
            {initials(avatarName || name)}
          </span>
          {status ? <p className="px-3 text-center text-sm text-[var(--ds-text-secondary)]">{status}</p> : null}
        </div>
      ) : null}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white">
        {muted ? <MicOff className="h-3.5 w-3.5 shrink-0 text-[#f87171]" aria-label="Muted" /> : null}
        <span className="truncate">{name}</span>
        {weakConnection ? <SignalLow className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" aria-label="Weak connection" /> : null}
      </figcaption>
      {handRaised ? (
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-[#fbbf24] px-2 py-1 text-xs font-semibold text-black">
          <Hand className="h-3.5 w-3.5" aria-hidden /> Hand raised
        </span>
      ) : null}
    </figure>
  );
}

export function PeerTile({ peer, className }: { peer: MeshPeer; className?: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const speaking = useSpeaking(peer.muted ? null : peer.stream);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = peer.stream;
  }, [peer.stream]);

  const connecting = peer.connectionState !== "connected";
  const name = displayName(peer.name);

  return (
    <Tile
      name={peer.screenSharing ? `${name} · Presenting` : name}
      avatarName={name}
      showAvatar={connecting || (peer.cameraOff && !peer.screenSharing)}
      status={
        connecting ? (peer.connectionState === "connecting" || peer.connectionState === "new" ? "Connecting…" : "Reconnecting…") : null
      }
      speaking={speaking}
      muted={peer.muted}
      handRaised={peer.handRaised}
      weakConnection={peer.quality === "poor" || peer.quality === "fair"}
      className={className}
    >
      {/* A shared screen is never cropped, so it can be read. */}
      <video ref={videoRef} autoPlay playsInline muted className={`h-full w-full ${peer.screenSharing ? "object-contain" : "object-cover"}`} />
    </Tile>
  );
}

export function SelfTile({
  videoRef,
  selfName,
  cameraOff,
  screenSharing,
  muted,
  handRaised,
  status,
  className
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  selfName: string;
  cameraOff: boolean;
  screenSharing: boolean;
  muted: boolean;
  handRaised: boolean;
  status?: string | null;
  className?: string;
}) {
  return (
    <Tile
      name={screenSharing ? "You · Presenting" : "You"}
      avatarName={selfName}
      showAvatar={cameraOff && !screenSharing}
      status={status}
      muted={muted}
      handRaised={handRaised}
      className={className}
    >
      {/* Mirrored like a mirror, except while it shows your screen. */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`h-full w-full ${screenSharing ? "object-contain" : "-scale-x-100 object-cover"}`}
      />
    </Tile>
  );
}
