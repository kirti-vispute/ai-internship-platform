// Live room roster over sockets. A fake io stands in for socket.io; the room
// service and database are real.
const mockHandlers = {};
const mockIo = {
  emitted: [],
  sockets: { sockets: new Map() },
  on: (event, fn) => {
    mockHandlers[event] = fn;
  },
  to: (target) => ({ emit: (event, payload) => mockIo.emitted.push({ target, event, payload }) })
};
jest.mock("../../src/shared/socket/chat.socket", () => ({ getChatIo: () => mockIo }));

const InterviewRoom = require("../../src/models/InterviewRoom");
const { initInterviewSocket } = require("../../src/shared/socket/interview.socket");
const {
  createInternWithProfile,
  createCompanyWithProfile,
  createInternship,
  createApplication
} = require("../helpers/factories");

function connect(id, user) {
  const handlers = {};
  const socket = {
    id,
    user,
    data: {},
    on: (event, fn) => {
      handlers[event] = fn;
    },
    emit: () => {},
    join: () => {},
    leave: () => {},
    to: (target) => ({ emit: (event, payload) => mockIo.emitted.push({ target, event, payload, from: id }) })
  };
  mockIo.sockets.sockets.set(id, socket);
  mockHandlers.connection(socket);
  return {
    join: (roomId) => new Promise((resolve) => handlers["interview:join"]({ roomId }, resolve)),
    leave: (roomId) => handlers["interview:leave"]({ roomId })
  };
}

const departures = () =>
  mockIo.emitted.filter((e) => e.event === "interview:participant:update" && e.payload.joined === false).map((e) => e.payload.socketId);

async function buildRoom() {
  const intern = await createInternWithProfile({ user: { email: "live.intern@test.com" } });
  const company = await createCompanyWithProfile({ user: { email: "live.company@test.com" } });
  const internship = await createInternship(company.profile);
  const application = await createApplication({
    internProfile: intern.profile,
    internship,
    companyProfile: company.profile,
    overrides: {
      status: "shortlisted",
      interviewRounds: [{ roundType: "Technical Round", interviewDate: new Date(), interviewTime: "10:00", status: "scheduled" }]
    }
  });
  // Unique per test: the socket roster lives for the whole module.
  const room = await InterviewRoom.create({
    roomId: `live-room-${intern.user._id}`,
    applicationId: application._id,
    roundId: application.interviewRounds[0]._id,
    candidateId: intern.profile._id,
    companyId: company.profile._id,
    scheduledTime: new Date()
  });
  return { roomId: room.roomId, intern: intern.user, company: company.user };
}

beforeAll(() => initInterviewSocket());
beforeEach(() => {
  mockIo.emitted.length = 0;
  mockIo.sockets.sockets.clear();
});

test("rejoining from a second tab tells the others the old connection has gone", async () => {
  const { roomId, intern, company } = await buildRoom();
  await connect("hr-1", company).join(roomId);
  await connect("intern-old", intern).join(roomId);

  const again = await connect("intern-new", intern).join(roomId);

  expect(again.ok).toBe(true);
  expect(departures()).toEqual(["intern-old"]);
});

test("a replaced connection that leaves late does not remove the new one", async () => {
  const { roomId, intern, company } = await buildRoom();
  const oldTab = connect("intern-old", intern);
  await oldTab.join(roomId);
  await connect("intern-new", intern).join(roomId);

  oldTab.leave(roomId);

  expect(departures()).not.toContain("intern-new");
  const hr = await connect("hr-1", company).join(roomId);
  expect(hr.participants.map((p) => p.socketId)).toEqual(["intern-new"]);
});
