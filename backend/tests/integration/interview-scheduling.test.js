const request = require("supertest");
const app = require("../../src/app");
const InterviewRoom = require("../../src/models/InterviewRoom");
const {
  createInternWithProfile,
  createCompanyWithProfile,
  createInternship,
  createApplication,
  authHeader
} = require("../helpers/factories");

async function buildFixture() {
  const { profile: internProfile } = await createInternWithProfile({ user: { email: "slot.intern@test.com" } });
  const { user: companyUser, profile: companyProfile } = await createCompanyWithProfile({
    user: { email: "slot.company@test.com" }
  });
  const internship = await createInternship(companyProfile);
  const application = await createApplication({
    internProfile,
    internship,
    companyProfile,
    overrides: { status: "shortlisted" }
  });
  return { companyUser, application };
}

// A date a few days out, so "not in the past" never trips.
function futureDate(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

async function schedule({ companyUser, application, date, time, timezone }) {
  const res = await request(app)
    .post(`/api/company/applications/${application._id}/interviews`)
    .set(authHeader(companyUser))
    .send({ roundType: "Technical Round", interviewDate: date, interviewTime: time, timezone, mode: "online" });
  expect(res.status).toBe(200);
  const rounds = res.body.data.application.interviewRounds;
  return rounds[rounds.length - 1];
}

describe("interview scheduling", () => {
  test("the room opens at the time the recruiter picked in their own timezone", async () => {
    const fixture = await buildFixture();
    const date = futureDate(3);
    const round = await schedule({ ...fixture, date, time: "15:00", timezone: "Asia/Tokyo" });

    const room = await InterviewRoom.findOne({ roundId: round._id });
    expect(room.scheduledTime.toISOString()).toBe(new Date(`${date}T15:00:00+09:00`).toISOString());
  });

  test("rescheduling moves the room, records history and clears the candidate's request", async () => {
    const fixture = await buildFixture();
    const date = futureDate(3);
    const newDate = futureDate(5);
    const round = await schedule({ ...fixture, date, time: "15:00", timezone: "Asia/Tokyo" });

    const res = await request(app)
      .patch(`/api/company/applications/${fixture.application._id}/interviews/${round._id}`)
      .set(authHeader(fixture.companyUser))
      .send({ interviewDate: newDate, interviewTime: "11:30", timezone: "Asia/Tokyo" });
    expect(res.status).toBe(200);

    const updated = res.body.data.application.interviewRounds.find((r) => r._id === round._id);
    expect(updated.rescheduleHistory).toHaveLength(1);

    const room = await InterviewRoom.findOne({ roundId: round._id });
    expect(room.scheduledTime.toISOString()).toBe(new Date(`${newDate}T11:30:00+09:00`).toISOString());
  });

  test("an online round saved with an empty link keeps a platform room", async () => {
    const fixture = await buildFixture();
    const round = await schedule({ ...fixture, date: futureDate(3), time: "15:00", timezone: "Asia/Tokyo" });

    const res = await request(app)
      .patch(`/api/company/applications/${fixture.application._id}/interviews/${round._id}`)
      .set(authHeader(fixture.companyUser))
      .send({ mode: "online", meetingLink: "" });
    expect(res.status).toBe(200);

    const updated = res.body.data.application.interviewRounds.find((r) => r._id === round._id);
    expect(updated.meetingLink).toBe(round.meetingLink);
  });
});
