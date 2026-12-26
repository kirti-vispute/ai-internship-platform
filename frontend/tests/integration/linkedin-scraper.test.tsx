import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HiringPosts } from "@/components/dashboard/intern/job-agent/hiring-posts";
import * as portal from "@/lib/job-agent-portal";

vi.mock("@/lib/job-agent-portal", async () => ({
  ...(await vi.importActual<typeof import("@/lib/job-agent-portal")>("@/lib/job-agent-portal")),
  fetchJobChatMemory: vi.fn(),
  saveJobChatMemory: vi.fn(),
  fetchHiringPosts: vi.fn()
}));

const mockedLoad = vi.mocked(portal.fetchJobChatMemory);
const mockedSave = vi.mocked(portal.saveJobChatMemory);
const mockedSearch = vi.mocked(portal.fetchHiringPosts);

const saved = { _id: "m1", skills: ["React"], role: "Frontend", location: "Pune", createdAt: "2026-12-25T00:00:00.000Z" };
const found = { configured: true, error: null, searches: [], posts: [{ url: "https://www.linkedin.com/posts/a", title: "Hiring a React intern", snippet: "", postedAt: "", matchedSkills: [] }] };

describe("LinkedIn scraper chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollTo = () => {};
    mockedSearch.mockResolvedValue(found);
  });

  test("asks skills, work and place with options, saves them, then searches on 'recent jobs'", async () => {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue([]);
    mockedSave.mockImplementation(async (details) => ({ ...details, _id: "m1", createdAt: saved.createdAt }));
    render(<HiringPosts />);

    await user.click(await screen.findByRole("button", { name: "React" }));
    await user.click(screen.getByRole("button", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: "Frontend" }));
    await user.click(screen.getByRole("button", { name: "Pune" }));

    expect(mockedSave).toHaveBeenCalledWith({ skills: ["React"], role: "Frontend", location: "Pune" });
    expect(await screen.findByText(/Saved to my memory/)).toBeInTheDocument();
    expect(mockedSearch).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Message the job chat"), "recent jobs{Enter}");

    expect(await screen.findByRole("link", { name: "Hiring a React intern" })).toBeInTheDocument();
    expect(mockedSearch).toHaveBeenCalledWith({ days: "30", apiKey: "", ask: [] });
  });

  test("'new' asks again and keeps the earlier answers", async () => {
    const user = userEvent.setup();
    mockedLoad.mockResolvedValue([saved]);
    mockedSave.mockImplementation(async (details) => ({ ...details, _id: "m2", createdAt: saved.createdAt }));
    render(<HiringPosts />);
    expect(await screen.findByText(/Welcome back/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Message the job chat"), "new{Enter}");
    await user.type(screen.getByLabelText("Message the job chat"), "SQL{Enter}");
    await user.click(screen.getByRole("button", { name: "Any" }));
    await user.click(screen.getByRole("button", { name: "Anywhere" }));

    expect(mockedSave).toHaveBeenCalledWith({ skills: ["SQL"], role: "", location: "" });
    await user.click(screen.getByRole("button", { name: "Memory" }));
    expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  });
});
