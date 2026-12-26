// What the job chat asks and how it reads the answers. No React here, so it can be tested alone.

export type ChatStep = "skills" | "role" | "location";

export const QUESTIONS: Record<ChatStep, string> = {
  skills: "Which skills do you have? Pick as many as you like and press Done, or type them with commas.",
  role: "What kind of work do you want?",
  location: "Where do you want to work?"
};

export const OPTIONS: Record<ChatStep, string[]> = {
  skills: ["JavaScript", "React", "Node.js", "Python", "Java", "SQL", "HTML/CSS", "MongoDB", "C++", "UI/UX Design", "Data Analysis", "Machine Learning", "Digital Marketing", "Content Writing"],
  role: ["Frontend", "Backend", "Full stack", "Data analyst", "UI/UX designer", "Machine learning", "Marketing", "Any"],
  location: ["Remote", "Bangalore", "Pune", "Mumbai", "Hyderabad", "Delhi NCR", "Chennai", "Anywhere"]
};

const RESTART = /^\W*(new|restart|reset|start (over|again)|new (search|details|profile)|(change|update)( my)? details)\W*$/i;
// The whole message has to be a plain "show me jobs"; anything more specific is searched as typed.
const RECENT =
  /^\W*((can you |please |pls )?(show|find|get|search|give|list|scrape|fetch|any)( me)?\s+)?((the\s+)?(recent|latest|new|fresh|today'?s)\s+)?(linkedin\s+)?(hiring\s+)?(jobs?|posts?|openings?|internships?)( for me| please)?\W*$|^\W*(recent|latest)\W*$/i;
const SMALL_TALK = /^(hi+|hello|hey|help|thanks|thank you|ok|okay)\W*$/i;

export function intentOf(text: string): "restart" | "recent" | "smalltalk" | "ask" {
  if (RESTART.test(text)) return "restart";
  if (RECENT.test(text)) return "recent";
  if (SMALL_TALK.test(text)) return "smalltalk";
  return "ask";
}

export function parseSkills(text: string) {
  return text.split(",").map((skill) => skill.trim()).filter(Boolean);
}

export function summarize(memory: { skills: string[]; role: string; location: string }) {
  return [
    `Skills: ${memory.skills.join(", ") || "none"}`,
    `Work: ${memory.role || "any"}`,
    `Place: ${memory.location || "anywhere"}`
  ].join(" · ");
}
