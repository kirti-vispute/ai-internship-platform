import { ROLE_QUESTIONS } from "@/lib/data/mock-interview-role-questions";
import { EXTRA_GENERAL_QUESTIONS } from "@/lib/data/mock-interview-general-extra";
import { EXTRA_ROLE_QUESTIONS } from "@/lib/data/mock-interview-role-questions-extra";
import { MORE_ROLE_QUESTIONS } from "@/lib/data/mock-interview-role-questions-more";
import { STAR } from "@/lib/data/mock-interview-star";
import { TARGET_ROLE_OPTIONS, TARGET_ROLE_PROFILES } from "@/lib/data/role-skill-profiles";

export type InterviewType = "hr" | "behavioral" | "technical";

export type AnswerPoint = {
  /** Shown to the candidate when the answer does not touch it. */
  label: string;
  pattern: RegExp;
};

export type InterviewQuestion = {
  id: string;
  type: InterviewType;
  /** A TARGET_ROLE_PROFILES key. Absent means the question suits any role. */
  role?: string;
  prompt: string;
  /** One line of coaching shown in the report. */
  tip: string;
  points: AnswerPoint[];
};

export const INTERVIEW_TYPES: { key: InterviewType; label: string; description: string }[] = [
  { key: "hr", label: "HR & role fit", description: "Introductions, motivation, strengths and goals." },
  { key: "behavioral", label: "Behavioral", description: "Past situations told in situation, task, action, result order." },
  { key: "technical", label: "Technical Q&A", description: "Core computer science and web fundamentals, explained aloud." }
];

export const QUESTIONS_PER_SESSION = 15;

const CORE_QUESTIONS: InterviewQuestion[] = [
  {
    id: "hr-intro",
    type: "hr",
    prompt: "Tell me about yourself.",
    tip: "Aim for about a minute: background, one or two things you have built, and what you want next.",
    points: [
      { label: "Your education or background", pattern: /\b(student|studying|degree|b\.?tech|b\.?e\b|bca|mca|college|university|semester|graduat|final year|pursuing)\b/i },
      { label: "Skills or projects you have worked on", pattern: /\b(project|built|developed|skills?|internship|experience|react|python|java|web|app|data)\b/i },
      { label: "What you are looking for next", pattern: /\b(looking for|goal|want to|interested in|passion|aspir|opportunit|hope to|excited)\b/i }
    ]
  },
  {
    id: "hr-why",
    type: "hr",
    prompt: "Why do you want this internship, and why should we pick you?",
    tip: "Tie one concrete skill of yours to something the team actually does, then say what you will learn.",
    points: [
      { label: "Interest in the role or company", pattern: /\b(interest|excited|passion|admire|company|team|product|mission|role|opportunit)\b/i },
      { label: "A skill or experience that fits", pattern: /\b(skill|experience|project|built|worked|know|learn(ed|t)|background|strength)\b/i },
      { label: "What you will contribute or learn", pattern: /\b(contribute|add value|help|learn|grow|improve|deliver|support)\b/i }
    ]
  },
  {
    id: "hr-strength",
    type: "hr",
    prompt: "What is your biggest strength, and what is a weakness you are working on?",
    tip: "Back the strength with a short example, and pick a real weakness along with what you are doing about it.",
    points: [
      { label: "A clear strength", pattern: /\b(strength|good at|strong|excel|quick learner|disciplined|consistent|problem[- ]solving|communicat)\b/i },
      { label: "An example that shows it", pattern: /\b(for example|for instance|once|when i|in my|project|example)\b/i },
      { label: "An honest weakness", pattern: /\b(weakness|struggle|used to|tend to|difficult|not good|improv(e|ing)|working on)\b/i },
      { label: "How you are improving it", pattern: /\b(working on|practi[sc]e|started|learn(ed|ing)|schedule|plan|habit|improv(e|ing)|by)\b/i }
    ]
  },
  {
    id: "hr-goals",
    type: "hr",
    prompt: "Where do you see yourself in the next three to five years?",
    tip: "Keep it about skills and responsibility, and connect it to what this internship builds.",
    points: [
      { label: "Skills you want to build", pattern: /\b(skill|learn|master|expert|deep|strong|technolog|domain)\b/i },
      { label: "The kind of work or responsibility", pattern: /\b(lead|own|responsib|role|engineer|developer|analyst|manage|mentor|ownership)\b/i },
      { label: "How this internship helps", pattern: /\b(internship|this role|this company|foundation|start|first step|experience|here)\b/i }
    ]
  },
  {
    id: "hr-project",
    type: "hr",
    prompt: "Walk me through a project you are proud of.",
    tip: "Say what problem it solved, what you personally built, and one number or outcome.",
    points: [
      { label: "The problem or purpose", pattern: /\b(problem|purpose|goal|idea|solve|needed|aim|users?|so that)\b/i },
      { label: "What you personally built", pattern: /\bi (built|developed|wrote|designed|implemented|created|handled|worked on|was responsible)\b/i },
      { label: "Tools or technologies", pattern: /\b(react|node|python|java|sql|mongo|api|database|html|css|javascript|typescript|django|flask|spring|tensorflow|framework)\b/i },
      { label: "The outcome or what you learned", pattern: /\b(result|outcome|users|deployed|launched|learn(ed|t)|improved|working|completed|\d+ ?%)\b/i }
    ]
  },
  {
    id: "hr-priorities",
    type: "hr",
    prompt: "How do you prioritise when several deadlines land at once?",
    tip: "Describe a repeatable method, then give one time you used it.",
    points: [
      { label: "A way of ranking the work", pattern: /\b(priorit|urgent|important|deadline|impact|list|rank|order|first)\b/i },
      { label: "Communicating or asking for help", pattern: /\b(communicat|inform|tell|ask|discuss|update|team|manager|mentor|expectation)\b/i },
      { label: "A real example", pattern: /\b(for example|for instance|once|when i|last|in my|project|semester)\b/i }
    ]
  },
  {
    id: "beh-conflict",
    type: "behavioral",
    prompt: "Tell me about a time you disagreed with someone on your team. What happened?",
    tip: "Show that you listened first and that the outcome served the project, not just your view.",
    points: STAR
  },
  {
    id: "beh-failure",
    type: "behavioral",
    prompt: "Describe a time you made a mistake or something you worked on did not go as planned.",
    tip: "Own the mistake in one sentence, then spend the time on what you changed afterwards.",
    points: STAR
  },
  {
    id: "beh-learn",
    type: "behavioral",
    prompt: "Tell me about a time you had to learn something new quickly.",
    tip: "Name the deadline, how you structured your learning, and what you shipped with it.",
    points: STAR
  },
  {
    id: "beh-pressure",
    type: "behavioral",
    prompt: "Describe a time you worked under a tight deadline. How did you handle it?",
    tip: "Mention what you cut or reordered, not just that you worked harder.",
    points: STAR
  },
  {
    id: "beh-initiative",
    type: "behavioral",
    prompt: "Give me an example of when you took the initiative without being asked.",
    tip: "Explain why you noticed the gap and what changed because you acted.",
    points: STAR
  },
  {
    id: "beh-feedback",
    type: "behavioral",
    prompt: "Tell me about a time you received critical feedback. What did you do with it?",
    tip: "Quote the feedback briefly, then show the specific change you made.",
    points: STAR
  },
  {
    id: "tech-process",
    type: "technical",
    prompt: "What is the difference between a process and a thread?",
    tip: "Contrast memory first (separate vs shared), then cost of creating and switching.",
    points: [
      { label: "A process has its own memory space", pattern: /\b(own (memory|address)|separate (memory|address)|isolated|address space)\b/i },
      { label: "Threads share memory within a process", pattern: /\b(share[sd]?|shared) (memory|data|heap|resources)|same (memory|process|address)\b/i },
      { label: "Cost: creation and context switching", pattern: /\b(context switch|lightweight|heavy|overhead|expensive|cheaper|faster to)\b/i },
      { label: "An example or the risk of sharing", pattern: /\b(example|browser|tab|race condition|deadlock|synchroni[sz]|lock|mutex)\b/i }
    ]
  },
  {
    id: "tech-url",
    type: "technical",
    prompt: "What happens between typing a URL into the browser and the page appearing?",
    tip: "Walk the path in order: DNS, connection, request, response, rendering.",
    points: [
      { label: "DNS lookup", pattern: /\bdns|domain name|ip address\b/i },
      { label: "TCP or TLS connection", pattern: /\b(tcp|tls|ssl|https|handshake|connection)\b/i },
      { label: "HTTP request and server response", pattern: /\b(http|request|response|server|status|get\b)\b/i },
      { label: "Browser rendering", pattern: /\b(render|dom|html|css|parse|javascript|paint|layout)\b/i }
    ]
  },
  {
    id: "tech-sql",
    type: "technical",
    prompt: "When would you choose a SQL database over a NoSQL one, and the other way round?",
    tip: "Tie the choice to data shape and guarantees, not to which one is newer.",
    points: [
      { label: "Structured data, schema and joins", pattern: /\b(schema|structured|table|relation|join|foreign key)\b/i },
      { label: "Transactions and consistency (ACID)", pattern: /\b(acid|transaction|consisten|integrity)\b/i },
      { label: "NoSQL flexibility or horizontal scale", pattern: /\b(flexible|unstructured|document|key[- ]value|horizontal|scal(e|ing)|sharding|mongo|redis)\b/i },
      { label: "A concrete use case", pattern: /\b(for example|for instance|banking|payment|e-?commerce|social|logs?|cache|catalog|use case)\b/i }
    ]
  },
  {
    id: "tech-rest",
    type: "technical",
    prompt: "Explain what a REST API is and how the main HTTP methods are used.",
    tip: "Mention resources and statelessness, then map methods to actions and give one status code each for success and failure.",
    points: [
      { label: "Resources and URLs", pattern: /\b(resource|endpoint|url|uri)\b/i },
      { label: "GET, POST, PUT/PATCH and DELETE", pattern: /\b(get|post|put|patch|delete)\b/i },
      { label: "Stateless requests", pattern: /\bstateless|no state|each request\b/i },
      { label: "Status codes", pattern: /\b(status code|200|201|400|401|404|500)\b/i }
    ]
  },
  {
    id: "tech-hashmap",
    type: "technical",
    prompt: "How does a hash map work, and what happens when two keys collide?",
    tip: "Say the average and worst-case lookup cost, and name one collision strategy.",
    points: [
      { label: "A hash function maps keys to buckets", pattern: /\b(hash function|hash code|bucket|index|array)\b/i },
      { label: "Collision handling", pattern: /\b(collision|chaining|linked list|open addressing|probing)\b/i },
      { label: "Average O(1) lookup", pattern: /\b(o\(?1\)?|constant time|average)\b/i },
      { label: "Worst case or resizing", pattern: /\b(worst case|o\(n\b|resiz|load factor|rehash)\b/i }
    ]
  },
  {
    id: "tech-oop",
    type: "technical",
    prompt: "Explain the four pillars of object-oriented programming with a quick example.",
    tip: "One sentence per pillar is enough, then tie them together with a single example.",
    points: [
      { label: "Encapsulation", pattern: /\bencapsulat|private|getter|setter|data hiding\b/i },
      { label: "Inheritance", pattern: /\binherit|parent class|child class|extends|subclass\b/i },
      { label: "Polymorphism", pattern: /\bpolymorph|overrid|overload\b/i },
      { label: "Abstraction", pattern: /\babstract|interface|hide (the )?(detail|complex)\b/i }
    ]
  },
  {
    id: "hr-environment",
    type: "hr",
    prompt: "What kind of work environment helps you do your best work?",
    tip: "Describe it with a real example, and show you can adapt when it is not ideal.",
    points: [
      { label: "The conditions that suit you", pattern: /\b(collaborat|quiet|structured|feedback|mentor|flexible|fast[- ]paced|supportive|clear goals|team|autonomy)\b/i },
      { label: "Why, with an example", pattern: /\b(because|helps|for example|for instance|when i|i (work|focus|learn)|in my)\b/i },
      { label: "That you can adapt", pattern: /\b(adapt|flexible|comfortable|also|any (environment|setting)|manage|adjust)\b/i }
    ]
  },
  {
    id: "hr-selftaught",
    type: "hr",
    prompt: "Tell me about something you taught yourself outside the classroom.",
    tip: "Say why you started, how you structured your learning, and what you made with it.",
    points: [
      { label: "What you learned", pattern: /\b(learn(ed|t)|taught myself|skill|language|tool|framework|technology|self[- ]taught)\b/i },
      { label: "How you learned it", pattern: /\b(youtube|docs|documentation|course|tutorial|practi[sc]e|project|book|video|forum|exercise)\b/i },
      { label: "What came out of it", pattern: /\b(built|made|result|now i|can now|created|project|deployed|helped|certificate)\b/i }
    ]
  },
  {
    id: "hr-stuck",
    type: "hr",
    prompt: "What do you do when you are stuck on a problem for hours?",
    tip: "Describe a method: narrow it down, search, then ask, with a time limit.",
    points: [
      { label: "Breaking the problem down", pattern: /\b(break|isolate|debug|reproduce|smaller|step by step|narrow|log|print|test)\b/i },
      { label: "Searching and reading", pattern: /\b(search|google|docs|documentation|stack ?overflow|read|research|examples?)\b/i },
      { label: "Asking for help", pattern: /\b(ask|teammate|mentor|friend|senior|forum|discuss|help)\b/i },
      { label: "Time limits or stepping away", pattern: /\b(minutes|hour|time[- ]?box|limit|break|step away|fresh|sleep on|come back)\b/i }
    ]
  },
  {
    id: "hr-teammates",
    type: "hr",
    prompt: "How would your teammates describe working with you?",
    tip: "Pick two real traits, give one example, and include something you are still improving.",
    points: [
      { label: "Specific traits", pattern: /\b(reliable|supportive|punctual|organi[sz]ed|calm|communicat|helpful|curious|responsible|dependable|listen)\b/i },
      { label: "An example that shows it", pattern: /\b(for example|for instance|once|when i|in my|project|team)\b/i },
      { label: "Something you are improving", pattern: /\b(improv|working on|sometimes|tend to|learn(ing)?|feedback|better at)\b/i }
    ]
  },
  {
    id: "hr-mentor",
    type: "hr",
    prompt: "What do you want from a mentor or manager during an internship?",
    tip: "Ask for feedback and stretch work, and show you will do your share.",
    points: [
      { label: "Regular feedback", pattern: /\b(feedback|review|check[- ]in|one[- ]on[- ]one|guidance|direction)\b/i },
      { label: "Learning opportunities", pattern: /\b(learn|grow|challenge|stretch|real (work|project)|exposure|skills?)\b/i },
      { label: "Ownership and trust", pattern: /\b(ownership|responsib|trust|independen|own (a|the)|contribute|accountab)\b/i }
    ]
  },
  {
    id: "hr-company",
    type: "hr",
    prompt: "What do you know about our company, and what interests you about it?",
    tip: "Mention one specific product, value or recent thing, and tie it to your own skills.",
    points: [
      { label: "Something specific about the company", pattern: /\b(product|mission|customers?|culture|recent|values?|launch|platform|clients?|industry|website)\b/i },
      { label: "Why it interests you", pattern: /\b(interest|excited|admire|passion|inspir|align|appeal|drawn|impress)\b/i },
      { label: "How your skills connect", pattern: /\b(skill|experience|project|contribute|i can|my background|fit|help)\b/i }
    ]
  },
  {
    id: "beh-help",
    type: "behavioral",
    prompt: "Tell me about a time you helped a teammate who was struggling.",
    tip: "Show you noticed, offered help without taking over, and what changed for them.",
    points: STAR
  },
  {
    id: "beh-lead",
    type: "behavioral",
    prompt: "Describe a time you led a group or took charge of a task.",
    tip: "Say how you split the work and kept people moving, not only what you decided.",
    points: STAR
  },
  {
    id: "beh-change",
    type: "behavioral",
    prompt: "Tell me about a time the plan changed suddenly. How did you adapt?",
    tip: "Show how quickly you reset priorities and kept everyone informed.",
    points: STAR
  },
  {
    id: "beh-ambiguous",
    type: "behavioral",
    prompt: "Describe a time you had unclear requirements. What did you do?",
    tip: "Explain the questions you asked and how you checked your understanding.",
    points: STAR
  },
  {
    id: "beh-persuade",
    type: "behavioral",
    prompt: "Tell me about a time you convinced someone to try your idea.",
    tip: "Lead with their concern, then the evidence or small demo that changed their mind.",
    points: STAR
  },
  {
    id: "beh-balance",
    type: "behavioral",
    prompt: "Tell me about a time you balanced two big commitments, such as exams and a project.",
    tip: "Describe the schedule or trade-offs you made and how you protected the important one.",
    points: STAR
  },
  {
    id: "tech-bigo",
    type: "technical",
    prompt: "What is Big-O notation? Compare O(1), O(n) and O(n log n) with examples.",
    tip: "Growth as the input grows, then one example for each class.",
    points: [
      { label: "Describes growth as input size grows", pattern: /\b(grow|scale|input size|time complexity|worst case|upper bound|efficien)\b/i },
      { label: "O(1) is constant time", pattern: /\b(o\(?1\)?|constant|hash (map|table)|array index|direct access)\b/i },
      { label: "O(n) is linear, such as a loop", pattern: /\b(o\(n\b|linear|loop|single pass|scan|iterate)\b/i },
      { label: "O(n log n), such as efficient sorting", pattern: /\b(n log n|merge ?sort|quick ?sort|heap ?sort|sorting|divide and conquer)\b/i }
    ]
  },
  {
    id: "tech-stackqueue",
    type: "technical",
    prompt: "What is the difference between a stack and a queue, and where is each used?",
    tip: "Last in first out versus first in first out, then one real use of each.",
    points: [
      { label: "Stack is last in, first out", pattern: /\b(lifo|last in|push|pop|top of (the )?stack)\b/i },
      { label: "Queue is first in, first out", pattern: /\b(fifo|first in|enqueue|dequeue|front|rear)\b/i },
      { label: "Uses of a stack", pattern: /\b(undo|call stack|recursion|dfs|depth[- ]first|parenthes|backtrack|browser history)\b/i },
      { label: "Uses of a queue", pattern: /\b(bfs|breadth[- ]first|scheduling|print|task queue|buffer|message queue|line)\b/i }
    ]
  },
  {
    id: "tech-deadlock",
    type: "technical",
    prompt: "What is a deadlock, and how can you prevent one?",
    tip: "Two parties each hold something the other needs; break one of the four conditions.",
    points: [
      { label: "Processes wait on each other forever", pattern: /\b(wait|each other|stuck|forever|block|circular)\b/i },
      { label: "The four conditions", pattern: /\b(mutual exclusion|hold and wait|no preemption|circular wait)\b/i },
      { label: "Prevention such as lock ordering or timeouts", pattern: /\b(lock order|ordering|timeout|avoid nested|try ?lock|release|preempt|banker)\b/i },
      { label: "An example with two locks or resources", pattern: /\b(example|two (threads|processes|locks)|resource|database|transaction)\b/i }
    ]
  },
  {
    id: "tech-git",
    type: "technical",
    prompt: "What is the difference between git merge and git rebase?",
    tip: "History shape, then when each is safe to use.",
    points: [
      { label: "Merge joins branches with a merge commit", pattern: /\b(merge commit|merge (joins|combines)|preserves? history|non[- ]destructive)\b/i },
      { label: "Rebase replays commits onto a new base", pattern: /\b(replay|new base|reapply|rewrite|linear|on top of)\b/i },
      { label: "Do not rebase shared branches", pattern: /\b(shared|public|force push|already pushed|rewrit(e|ing) history|team)\b/i },
      { label: "Conflicts and when to use each", pattern: /\b(conflict|clean history|feature branch|pull request|squash)\b/i }
    ]
  },
  {
    id: "tech-recursion",
    type: "technical",
    prompt: "What is recursion, and when would you prefer iteration?",
    tip: "A base case and a smaller problem, then the cost of the call stack.",
    points: [
      { label: "A function that calls itself", pattern: /\b(calls itself|itself|self[- ]referen|recursive)\b/i },
      { label: "A base case and a smaller subproblem", pattern: /\b(base case|smaller|subproblem|terminat|stop(s|ping)? condition)\b/i },
      { label: "Examples such as factorial, trees or divide and conquer", pattern: /\b(factorial|fibonacci|tree|traversal|divide and conquer|permutation|backtrack)\b/i },
      { label: "Stack overflow or memory cost, so use iteration", pattern: /\b(stack overflow|call stack|memory|iterat|loop|tail|memoi[sz]|dynamic programming)\b/i }
    ]
  },
  {
    id: "tech-normalize",
    type: "technical",
    prompt: "What is database normalisation, and why do we do it?",
    tip: "Less duplication and fewer update bugs, but more joins.",
    points: [
      { label: "Removes redundant data", pattern: /\b(redundan|duplicat|repeat|single (source|place)|same data)\b/i },
      { label: "Normal forms such as 1NF, 2NF and 3NF", pattern: /\b(1nf|2nf|3nf|bcnf|normal form|first normal|second normal|third normal)\b/i },
      { label: "Avoids update, insert and delete anomalies", pattern: /\b(anomal|inconsisten|update|integrity)\b/i },
      { label: "Trade-off: more joins, so sometimes denormalise", pattern: /\b(denormali[sz]|join|read (speed|performance)|trade[- ]?off|reporting)\b/i }
    ]
  }
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [...CORE_QUESTIONS, ...EXTRA_GENERAL_QUESTIONS];

export const GENERAL_ROLE = "general";

export const ROLE_OPTIONS = [
  { key: GENERAL_ROLE, label: "Any role (general)" },
  ...TARGET_ROLE_OPTIONS
];

export const isKnownRole = (role: string | null | undefined): role is string =>
  !!role && role in TARGET_ROLE_PROFILES;

const shuffle = <T,>(items: T[], random: () => number) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const ALL_ROLE_QUESTIONS = [...ROLE_QUESTIONS, ...EXTRA_ROLE_QUESTIONS, ...MORE_ROLE_QUESTIONS];

/** Most role questions a session aims for. Technical is mostly role; HR and behavioral keep more room for general ones. */
const ROLE_SHARE: Record<InterviewType, number> = { technical: 12, hr: 6, behavioral: 6 };

const forRole = (type: InterviewType, role: string | null | undefined) =>
  isKnownRole(role) ? ALL_ROLE_QUESTIONS.filter((question) => question.type === type && question.role === role) : [];

/** How many of a session's questions are written for the role, the rest are general. */
export const roleQuestionCount = (type: InterviewType, role: string | null | undefined) =>
  Math.min(ROLE_SHARE[type], forRole(type, role).length);

/**
 * Fresh questions for the role come first (up to its share), then fresh general ones fill the
 * rest, then any further fresh role ones. Only when everything has been asked do repeats
 * return, oldest first. The final set is shuffled so the role-specific ones do not always
 * open the interview. `recent` is oldest first.
 */
export function pickQuestions(
  type: InterviewType,
  role: string | null = null,
  random: () => number = Math.random,
  recent: string[] = []
): InterviewQuestion[] {
  const age = (question: InterviewQuestion) => recent.indexOf(question.id);
  const isNew = (question: InterviewQuestion) => age(question) < 0;
  const specific = forRole(type, role);
  const general = INTERVIEW_QUESTIONS.filter((question) => question.type === type);
  const freshSpecific = shuffle(specific.filter(isNew), random);
  const freshGeneral = shuffle(general.filter(isNew), random);
  const seen = [...specific, ...general].filter((question) => !isNew(question)).sort((a, b) => age(a) - age(b));

  const picked = freshSpecific.slice(0, roleQuestionCount(type, role));
  for (const question of [...freshGeneral, ...freshSpecific, ...seen]) {
    if (picked.length >= QUESTIONS_PER_SESSION) break;
    if (!picked.includes(question)) picked.push(question);
  }
  return shuffle(picked, random);
}

const RECENT_KEY = "careersetu:mock-interview:recent";
const RECENT_LIMIT = 200;

/** Ids of the questions asked in earlier sessions on this browser, oldest first. */
export function loadRecentQuestionIds(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function rememberQuestionIds(ids: string[]) {
  try {
    const kept = loadRecentQuestionIds().filter((id) => !ids.includes(id));
    window.localStorage.setItem(RECENT_KEY, JSON.stringify([...kept, ...ids].slice(-RECENT_LIMIT)));
  } catch {
    // Storage can be blocked; the next session just risks a repeat.
  }
}
