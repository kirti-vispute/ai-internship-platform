import { describe, expect, it } from "vitest";
import { intentOf, parseSkills, summarize } from "@/lib/job-chat";

describe("job chat rules", () => {
  it.each(["Recent jobs", "recent", "latest internships", "show me new jobs", "find hiring posts", "any openings?", "jobs please"])(
    "searches from memory for %s",
    (text) => expect(intentOf(text)).toBe("recent")
  );

  it.each(["new", "New search", "start over", "change my details", "reset"])("starts again for %s", (text) =>
    expect(intentOf(text)).toBe("restart")
  );

  it.each(["React internship in Pune", "recent React jobs", "remote internships", "New Delhi internships"])(
    "searches as typed for %s",
    (text) => expect(intentOf(text)).toBe("ask")
  );

  it("splits typed skills and describes an entry", () => {
    expect(parseSkills(" React, SQL ,, ")).toEqual(["React", "SQL"]);
    expect(summarize({ skills: ["React"], role: "", location: "" })).toBe("Skills: React · Work: any · Place: anywhere");
  });
});
