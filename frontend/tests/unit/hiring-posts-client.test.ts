import { describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api-client";
import { fetchHiringPosts } from "@/lib/job-agent-portal";

vi.mock("@/lib/api-client", () => ({ apiRequest: vi.fn() }));

describe("fetchHiringPosts", () => {
  it("sends the key as a header and keeps the search error the envelope would hide", async () => {
    vi.mocked(apiRequest).mockResolvedValue({ error: null, data: { error: "bad_key" } });

    const result = await fetchHiringPosts({ days: "30", apiKey: "test-key", ask: ["react intern", "remote"] });

    expect(result.error).toBe("bad_key");
    expect(apiRequest).toHaveBeenCalledWith("/api/job-agent/hiring-posts?days=30&ask=react+intern&ask=remote", {
      headers: { "X-Search-Api-Key": "test-key" }
    });
  });
});
