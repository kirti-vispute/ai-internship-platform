import type { AnswerPoint } from "@/lib/data/mock-interview-questions";

// Behavioral answers are checked for the four STAR beats rather than topic words.
export const STAR: AnswerPoint[] = [
  { label: "The situation or context", pattern: /\b(when|while|during|once|last (year|semester|summer)|at (my|the)|in (my|the) (project|team|class|college|internship))\b/i },
  { label: "Your own task or goal", pattern: /\b(my (role|task|goal|responsibility|job)|i was (responsible|asked|supposed|assigned)|i (needed|had) to|the goal was|deadline)\b/i },
  { label: "What you specifically did", pattern: /\bi (decided|built|created|wrote|led|organi[sz]ed|talked|spoke|asked|started|set up|fixed|proposed|worked|reached out|suggested|divided|planned|learn(ed|t)|practi[sc]ed)\b/i },
  { label: "The result or what you learned", pattern: /\b(result|outcome|as a result|in the end|finally|ended up|improved|reduced|increased|delivered|resolved|saved|learn(ed|t)|lesson|\d+ ?%)\b/i }
];
