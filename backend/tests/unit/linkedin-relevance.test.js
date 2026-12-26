const { rankPosts } = require("../../src/modules/job-agent/providers/linkedin-relevance");

const post = (id, title, extra = {}) => ({ url: `https://www.linkedin.com/posts/${id}`, title, snippet: "", postedAt: "2026-12-20", ...extra });
const ids = (posts) => posts.map((p) => p.url.split("/posts/")[1]);

describe("rankPosts", () => {
  it("drops job seekers, paid training and senior roles", () => {
    const found = rankPosts(
      [
        post("a", "I am actively looking for a React internship #OpenToWork"),
        post("b", "Your first React internship - FREE"),
        post("c", "React developer, 5+ years"),
        post("d", "Hiring React intern")
      ],
      { skills: ["React"] }
    );
    expect(ids(found)).toEqual(["d"]);
  });

  it("keeps the wanted place, remote and unnamed places, best first", () => {
    const found = rankPosts(
      [post("a", "Hiring React intern"), post("b", "Hiring React intern in Mumbai"), post("c", "Hiring React intern, Pune"), post("d", "Hiring React intern, work from home")],
      { skills: ["React"], location: "Pune" }
    );
    expect(ids(found)).toEqual(["c", "a", "d"]);
    expect(found[0].matchedSkills).toEqual(["React", "Pune"]);
  });

  it("lets a later message change the place", () => {
    const found = rankPosts([post("a", "React intern, Pune"), post("b", "React intern, remote")], {
      ask: ["React internship in Pune", "only remote ones"]
    });
    expect(ids(found)).toEqual(["b"]);
  });

  it("drops off-subject posts once three fit, reading bold letters and hashtags in the address", () => {
    const found = rankPosts(
      [
        post("x_hiring-reactdeveloper-activity-1", "We are hiring"),
        post("b", "𝗥𝗲𝗮𝗰𝘁𝗝𝗦 internship"),
        post("c", "Front-End intern"),
        post("d", "Data analyst intern")
      ],
      { skills: ["React"], role: "Frontend" }
    );
    expect(ids(found).sort()).toEqual(["b", "c", "x_hiring-reactdeveloper-activity-1"]);
  });

  it("judges by the text of an opened page and does not send that text on", () => {
    const [first] = rankPosts([post("a", "We are hiring", { text: "Skills: Python and SQL" })], { skills: ["Python", "SQL", "Java"] });
    expect(first.matchedSkills).toEqual(["Python", "SQL"]);
    expect(first).not.toHaveProperty("text");
  });
});
