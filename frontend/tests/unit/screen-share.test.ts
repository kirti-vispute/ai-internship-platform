import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useInterviewMesh } from "@/lib/use-webrtc";

const screenTrack = () => ({ kind: "video", stop: vi.fn(), onended: null, contentHint: "" });

class FakeStream {
  constructor(private tracks: { kind: string; stop?: () => void }[] = []) {}
  getTracks = () => this.tracks;
  getVideoTracks = () => this.tracks.filter((t) => t.kind === "video");
  getAudioTracks = () => this.tracks.filter((t) => t.kind === "audio");
  addTrack = (track: { kind: string }) => this.tracks.push(track);
}

vi.mock("@/lib/interview-audio-utils", async () => ({
  ...(await vi.importActual<object>("@/lib/interview-audio-utils")),
  // The hard case: this participant joined with no camera at all.
  acquireInterviewMedia: vi.fn(async () => ({ stream: null, mode: "none", warning: "No camera" })),
  acquireScreenShareStream: vi.fn(async () => ({ stream: new FakeStream([screenTrack()]), warning: null }))
}));

class FakeTransceiver {
  receiver: { track: { kind: string } };
  sender = {
    track: null as { kind: string } | null,
    replaceTrack: vi.fn(async (track: { kind: string } | null) => {
      this.sender.track = track;
    })
  };
  constructor(kind: string, public direction: string) {
    this.receiver = { track: { kind } };
  }
}

const connections: FakeConnection[] = [];

class FakeConnection {
  transceivers: FakeTransceiver[] = [];
  offers = 0;
  connectionState = "new";
  remoteDescription: unknown = null;
  constructor() {
    connections.push(this);
  }
  getTransceivers = () => this.transceivers;
  addTrack = (track: { kind: string }) => {
    const item = new FakeTransceiver(track.kind, "sendrecv");
    item.sender.track = track;
    this.transceivers.push(item);
  };
  addTransceiver = (kind: string, init: { direction: string }) => this.transceivers.push(new FakeTransceiver(kind, init.direction));
  createOffer = async () => {
    this.offers += 1;
    return { type: "offer", sdp: "o" };
  };
  createAnswer = async () => ({ type: "answer", sdp: "a" });
  setLocalDescription = async () => {};
  setRemoteDescription = async (description: { type: string }) => {
    this.remoteDescription = description;
    if (description.type === "offer" && !this.transceivers.length) this.transceivers.push(new FakeTransceiver("video", "recvonly"));
  };
  getStats = async () => new Map();
  close = () => {};
}

const member = { socketId: "s1", userId: "u1", role: "company" as const, name: "HR" };

beforeEach(() => {
  connections.length = 0;
  vi.stubGlobal("MediaStream", FakeStream);
  vi.stubGlobal("RTCPeerConnection", FakeConnection);
  vi.stubGlobal("RTCSessionDescription", class {
    constructor(init: object) {
      Object.assign(this, init);
    }
  });
});

describe("screen sharing without a camera", () => {
  test("the joiner can share, stop and share again without renegotiating", async () => {
    const { result } = renderHook(() => useInterviewMesh({ enabled: false, onSignal: vi.fn() }));
    await act(async () => result.current.syncRoster([member]));
    const [video] = connections[0].transceivers;
    expect(video.direction).toBe("sendrecv");

    await act(async () => void (await result.current.toggleScreenShare()));
    expect(video.sender.track?.kind).toBe("video");
    await act(async () => void (await result.current.toggleScreenShare()));
    expect(video.sender.track).toBeNull();
    await act(async () => void (await result.current.toggleScreenShare()));

    expect(video.sender.track?.kind).toBe("video");
    expect(connections[0].transceivers).toHaveLength(1);
    expect(connections[0].offers).toBe(1);
  });

  test("the person already in the room answers with a video line and sends an ongoing share", async () => {
    const { result } = renderHook(() => useInterviewMesh({ enabled: false, onSignal: vi.fn() }));
    await act(async () => result.current.addParticipant(member));
    await act(async () => void (await result.current.toggleScreenShare()));

    await act(async () => result.current.handleRemoteSignal({ fromSocketId: "s1", fromUserId: "u1", signal: { type: "offer", sdp: { type: "offer", sdp: "o" } } }));

    const video = connections[0].transceivers[0];
    expect(video.direction).toBe("sendrecv");
    expect(video.sender.track?.kind).toBe("video");
  });
});
