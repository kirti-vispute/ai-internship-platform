jest.mock("../../src/models/InternProfile", () => ({ findOne: jest.fn() }));
jest.mock("../../src/modules/job-agent/models/JobAgentPreference", () => ({
  findOne: jest.fn(),
  WORK_MODES: [],
  EXPERIENCE_LEVELS: []
}));
jest.mock("../../src/modules/job-agent/models/JobChatMemory", () => ({ findOne: jest.fn(), find: jest.fn(), create: jest.fn() }));
jest.mock("../../src/modules/job-agent/providers/linkedin-posts.provider", () => ({ fetchHiringPosts: jest.fn() }));

const InternProfile = require("../../src/models/InternProfile");
const JobAgentPreference = require("../../src/modules/job-agent/models/JobAgentPreference");
const JobChatMemory = require("../../src/modules/job-agent/models/JobChatMemory");
const { fetchHiringPosts } = require("../../src/modules/job-agent/providers/linkedin-posts.provider");
const controller = require("../../src/modules/job-agent/controllers/job-agent.controller");

function run(handler, req) {
  return new Promise((resolve, reject) => {
    const res = { status: jest.fn().mockReturnThis(), json: (body) => resolve(body) };
    handler({ user: { _id: "u1" }, query: {}, body: {}, get: () => "", ...req }, res, reject);
  });
}

describe("job chat memory", () => {
  beforeEach(() => jest.clearAllMocks());

  it("saves cleaned answers as a new entry", async () => {
    JobChatMemory.create.mockImplementation(async (doc) => doc);

    await run(controller.addChatMemory, {
      body: { skills: ['  Re"act ', "React", { $ne: null }, ""], role: "Frontend", location: 7 }
    });

    expect(JobChatMemory.create).toHaveBeenCalledWith({ user: "u1", skills: ["React"], role: "Frontend", location: "" });
  });

  it("refuses an entry with no skill and no kind of work", async () => {
    await expect(run(controller.addChatMemory, { body: { location: "Pune" } })).rejects.toMatchObject({ statusCode: 400 });
    expect(JobChatMemory.create).not.toHaveBeenCalled();
  });

  it("searches with the newest saved answers rather than the profile", async () => {
    InternProfile.findOne.mockResolvedValue({ skills: ["PHP"] });
    JobAgentPreference.findOne.mockReturnValue({ lean: async () => ({ desiredRoles: ["Backend"], locations: ["Delhi"] }) });
    const sort = jest.fn(() => ({ lean: async () => ({ skills: ["React"], role: "Frontend", location: "" }) }));
    JobChatMemory.findOne.mockReturnValue({ sort });
    fetchHiringPosts.mockResolvedValue({ posts: [] });

    await run(controller.getHiringPosts, {});

    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(fetchHiringPosts).toHaveBeenCalledWith(expect.objectContaining({ skills: ["React"], role: "Frontend", location: "" }));
  });
});
