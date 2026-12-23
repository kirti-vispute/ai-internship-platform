import type { InterviewQuestion } from "@/lib/data/mock-interview-questions";
import { STAR } from "@/lib/data/mock-interview-star";

/** More questions that suit any role, same shape as INTERVIEW_QUESTIONS. */

const hr: InterviewQuestion[] = [
  {
    id: "hr-motivation", type: "hr", prompt: "What motivates you to do your best work?",
    tip: "Give one real source of motivation and an example of it showing up in your work.",
    points: [
      { label: "A clear motivator", pattern: /\b(motivat|driven|goal|challenge|learn|growth|impact|recogni|curiosity|solving|improv)\b/i },
      { label: "An example from your work", pattern: /\b(for example|for instance|when i|once|in my|project|semester|team)\b/i },
      { label: "How it shapes your effort", pattern: /\b(keeps me|push(es)? me|so i|that is why|therefore|helps me|focus|consistent)\b/i }
    ]
  },
  {
    id: "hr-feedback-style", type: "hr", prompt: "How do you handle feedback or criticism?",
    tip: "Show that you listen first, separate it from your ego, and act on it.",
    points: [
      { label: "Listening without getting defensive", pattern: /\b(listen|understand|calm|open|not (take|taking) it personally|welcome|accept|ask (questions|for examples))\b/i },
      { label: "Acting on it", pattern: /\b(change|improv|apply|fix|work on|practi[sc]e|adjust|implement|revis)\b/i },
      { label: "A real example", pattern: /\b(for example|for instance|once|when|my (mentor|professor|teammate|manager|senior)|in my)\b/i }
    ]
  },
  {
    id: "hr-proud", type: "hr", prompt: "What are you most proud of outside your academics?",
    tip: "Pick something that shows effort and character, and say what it taught you.",
    points: [
      { label: "What you did", pattern: /\b(volunteer|captain|organi[sz]ed|club|sport|hackathon|event|competition|built|started|led|community|hobby|project)\b/i },
      { label: "Why it matters to you", pattern: /\b(proud|because|meaning|difference|effort|challenge|dedicat|commit)\b/i },
      { label: "What you learned", pattern: /\b(learn(ed|t)|taught|realis|skill|discipline|teamwork|leadership|patience)\b/i }
    ]
  },
  {
    id: "hr-pressure", type: "hr", prompt: "How do you handle stress and pressure?",
    tip: "Describe a method, not a personality trait, and back it with a moment.",
    points: [
      { label: "A way you stay in control", pattern: /\b(prioriti|plan|break (it|things) down|list|schedule|organi[sz]|calm|breathe|step by step|focus)\b/i },
      { label: "Looking after yourself", pattern: /\b(exercise|sleep|walk|music|break|rest|talk to|friends|family|balance)\b/i },
      { label: "A real example", pattern: /\b(for example|for instance|during|exam|deadline|project|once|when i)\b/i }
    ]
  },
  {
    id: "hr-branch", type: "hr", prompt: "Why did you choose your field of study, and would you choose it again?",
    tip: "Give the real reason, say what you enjoy now, and link it to where you are heading.",
    points: [
      { label: "Why you chose it", pattern: /\b(chose|interest|passion|curious|because|inspired|always|influence|scope|career)\b/i },
      { label: "What you enjoy about it now", pattern: /\b(enjoy|love|like|fascinat|favou?rite|subject|course|project)\b/i },
      { label: "Where it is taking you", pattern: /\b(future|career|goal|plan|want to|internship|role|industry)\b/i }
    ]
  },
  {
    id: "hr-team-solo", type: "hr", prompt: "Do you prefer working in a team or alone? Explain with an example.",
    tip: "Be honest, show you can do both, and give one example for each side.",
    points: [
      { label: "A clear preference or balance", pattern: /\b(prefer|both|depends|enjoy|comfortable|team|alone|independent|solo)\b/i },
      { label: "Strengths of working with others", pattern: /\b(ideas|perspectives?|divide|share|support|collaborat|faster|feedback)\b/i },
      { label: "A real example", pattern: /\b(for example|for instance|once|when i|in my|project|assignment)\b/i }
    ]
  },
  {
    id: "hr-disagree-boss", type: "hr", prompt: "What would you do if you disagreed with your manager's decision?",
    tip: "Respectful, private, evidence-based, and then you commit to the decision.",
    points: [
      { label: "Raising it respectfully, in private", pattern: /\b(respect|private|politely|discuss|conversation|talk|raise|express|calmly)\b/i },
      { label: "Backing it with facts", pattern: /\b(data|facts?|evidence|example|reason|explain|numbers|prototype)\b/i },
      { label: "Committing to the final call", pattern: /\b(final (decision|call)|support|commit|follow|accept|disagree and commit|move forward)\b/i }
    ]
  },
  {
    id: "hr-time", type: "hr", prompt: "How do you split your time between studies, projects and personal life?",
    tip: "Describe a routine and one trade-off you made on purpose.",
    points: [
      { label: "A system for planning", pattern: /\b(schedule|timetable|calendar|planner|to-?do|plan|routine|weekly|daily|time[- ]?block)\b/i },
      { label: "Priorities and trade-offs", pattern: /\b(priorit|trade[- ]?off|deadline|important|urgent|say no|cut|first)\b/i },
      { label: "Rest and balance", pattern: /\b(balance|break|sleep|exercise|hobby|rest|family|friends|burn ?out)\b/i }
    ]
  },
  {
    id: "hr-communication", type: "hr", prompt: "What do you do to improve your communication skills?",
    tip: "Name actual habits such as presenting, writing or listening practice.",
    points: [
      { label: "Speaking practice", pattern: /\b(present|speak|speech|debate|practi[sc]e|mock|public speaking|discussion|viva)\b/i },
      { label: "Writing or listening", pattern: /\b(writ|blog|notes|listen|read|documentation|email)\b/i },
      { label: "Feedback and improvement", pattern: /\b(feedback|improv|record|review|mentor|friends|better)\b/i }
    ]
  },
  {
    id: "hr-success", type: "hr", prompt: "What does professional success mean to you?",
    tip: "Make it concrete: learning, impact, people, and a time frame.",
    points: [
      { label: "A clear definition", pattern: /\b(success|mean|learn|grow|impact|contribut|respect|achiev|master)\b/i },
      { label: "Beyond pay or title", pattern: /\b(people|team|mentor|difference|users|product|skills|satisf|fulfil)\b/i },
      { label: "How you measure it", pattern: /\b(measure|goal|milestone|years?|feedback|progress|review)\b/i }
    ]
  },
  {
    id: "hr-remote", type: "hr", prompt: "How would you work in a remote or hybrid team?",
    tip: "Show communication habits, not just that you own a laptop.",
    points: [
      { label: "Clear, written communication", pattern: /\b(communicat|message|update|document|slack|chat|email|written|async)\b/i },
      { label: "Self-discipline and routine", pattern: /\b(discipline|routine|schedule|focus|workspace|time|self[- ]?manage)\b/i },
      { label: "Staying connected with the team", pattern: /\b(call|meeting|stand-?up|check[- ]in|video|camera|connect|stay in touch|collaborat)\b/i }
    ]
  },
  {
    id: "hr-fit", type: "hr", prompt: "How do you decide whether an internship or job is right for you?",
    tip: "Name three or four real criteria and say which matters most.",
    points: [
      { label: "Learning and growth", pattern: /\b(learn|growth|mentor|skills?|exposure|training)\b/i },
      { label: "Work and team", pattern: /\b(work|team|culture|people|project|product|manager|environment)\b/i },
      { label: "Practical criteria", pattern: /\b(stipend|pay|location|duration|flexib|schedule|commute|conversion|full[- ]time)\b/i }
    ]
  },
  {
    id: "hr-stipend", type: "hr", prompt: "What are your stipend expectations, and how did you arrive at that number?",
    tip: "Show you did research, stay flexible, and put learning first.",
    points: [
      { label: "Market research", pattern: /\b(research|market|range|average|glassdoor|similar|comparable|benchmark|industry)\b/i },
      { label: "A reasoned range", pattern: /\b(range|between|around|approximately|expect|lakh|k\b|\d{3,})\b/i },
      { label: "Flexibility and learning first", pattern: /\b(flexib|negotiab|open to|learning|opportunity|experience|depends)\b/i }
    ]
  },
  {
    id: "hr-questions-for-us", type: "hr", prompt: "Do you have any questions for us?",
    tip: "Ask about the work, the mentoring and what success looks like in the first month.",
    points: [
      { label: "A question about the role or team", pattern: /\b(team|role|project|day[- ]to[- ]day|work on|tech stack|tools|responsibilit)\b/i },
      { label: "A question about learning or mentoring", pattern: /\b(mentor|learn|training|feedback|growth|onboard|guidance)\b/i },
      { label: "A question about success or next steps", pattern: /\b(success|expect|first (month|weeks?)|next steps?|process|timeline|evaluate|convert)\b/i }
    ]
  },
  {
    id: "hr-hobbies", type: "hr", prompt: "What are your hobbies, and what do they say about you?",
    tip: "Pick one or two and connect them to a work habit such as patience or teamwork.",
    points: [
      { label: "A specific hobby", pattern: /\b(play|read|music|cricket|football|chess|draw|paint|travel|cook|gaming|photograph|writing|dance|sing|gym|run)\b/i },
      { label: "What it shows about you", pattern: /\b(shows|teaches|taught|patience|discipline|creativ|focus|teamwork|strategy|persever)\b/i },
      { label: "A link to work", pattern: /\b(work|job|project|team|problem|career|apply|similar)\b/i }
    ]
  },
  {
    id: "hr-boring", type: "hr", prompt: "How do you stay focused on a task that is boring but necessary?",
    tip: "Break it up, reward progress, and keep the purpose in sight.",
    points: [
      { label: "Breaking it into small pieces", pattern: /\b(break|small|chunk|step|pomodoro|timer|checklist|part)\b/i },
      { label: "Keeping the purpose in mind", pattern: /\b(purpose|why|important|matters|goal|result|impact|team depends)\b/i },
      { label: "Keeping yourself going", pattern: /\b(reward|music|routine|habit|streak|track|progress|accountab)\b/i }
    ]
  },
  {
    id: "hr-decision", type: "hr", prompt: "What was the most difficult decision you made recently, and how did you make it?",
    tip: "Show the options, how you weighed them, and what you would do the same again.",
    points: [
      { label: "The options you faced", pattern: /\b(option|choice|between|either|decide|dilemma|alternative)\b/i },
      { label: "How you weighed them", pattern: /\b(pros|cons|advice|asked|research|criteria|weigh|compare|consider|think(ing)? about)\b/i },
      { label: "The outcome and reflection", pattern: /\b(result|outcome|glad|regret|learn(ed|t)|worked out|looking back|again)\b/i }
    ]
  }
];

const behavioral: InterviewQuestion[] = [
  ["miss", "Tell me about a time you missed a deadline.", "Own it quickly, then spend the time on how you recovered and what you changed."],
  ["style", "Describe a time you worked with someone whose working style was very different from yours.", "Show the adjustment you made, not just that you tolerated it."],
  ["incomplete", "Tell me about a time you had to make a decision without all the information.", "Say what you did know, what risk you accepted, and how you checked afterwards."],
  ["spotted", "Tell me about a time you noticed a mistake in someone else's work. What did you do?", "Show tact: you raised it privately and helped fix it."],
  ["from-teammate", "Describe a time you learned something important from a teammate.", "Name what you learned and how you used it afterwards."],
  ["proud-team", "Tell me about your proudest team achievement.", "Describe your own part clearly, and credit the team honestly."],
  ["praise", "Tell me about a time you received praise for your work. What did you do to earn it?", "Focus on the specific effort, not on the compliment."],
  ["pushback", "Describe a time you had to say no or push back on a request.", "Explain the reason, the alternative you offered, and how the relationship held up."],
  ["long-task", "Tell me about a time you stayed motivated on a long and difficult task.", "Show how you broke it down and kept momentum."],
  ["process", "Tell me about a time you improved a process or made something more efficient.", "Give a before and after, even a rough one."],
  ["present", "Describe a time you had to present something to a group.", "Say how you prepared and how you handled the questions."],
  ["mediate", "Tell me about a time you helped resolve a conflict between two other people.", "Show that you listened to both sides before suggesting anything."],
  ["blame", "Tell me about a time you took responsibility for a group's mistake.", "Own it without drama and show the fix."],
  ["comfort", "Describe a time you had to work on something outside your comfort zone.", "Say what scared you, how you prepared, and what changed."],
  ["urgent", "Tell me about a time you had to choose between several urgent tasks.", "Explain how you ranked them and what you told people."],
  ["goal", "Tell me about a time you set a goal and achieved it.", "Make the goal specific and show the steps in between."],
  ["evidence", "Describe a time you used data or evidence to make a decision.", "State the data, the decision, and whether it was right."],
  ["rely", "Tell me about a time you had to rely on others to finish something important.", "Show how you kept things on track without micromanaging."]
].map(([id, prompt, tip]) => ({ id: `beh-${id}`, type: "behavioral" as const, prompt, tip, points: STAR }));

const technical: InterviewQuestion[] = [
  {
    id: "tech-tcpudp", type: "technical", prompt: "What is the difference between TCP and UDP, and when would you use each?",
    tip: "Reliable and ordered versus fast and loose, then one real use of each.",
    points: [
      { label: "TCP is reliable and ordered", pattern: /\b(reliab|ordered|handshake|acknowledg|retransmi|connection[- ]oriented|guarantee)\b/i },
      { label: "UDP is connectionless and fast", pattern: /\b(connectionless|no handshake|faster|lightweight|best effort|lossy|low latency)\b/i },
      { label: "Uses of TCP such as web or email", pattern: /\b(http|web|email|file transfer|ftp|ssh|database)\b/i },
      { label: "Uses of UDP such as streaming, gaming or DNS", pattern: /\b(stream|video|gaming|voip|dns|live|broadcast)\b/i }
    ]
  },
  {
    id: "tech-deletetruncate", type: "technical", prompt: "What is the difference between DELETE, TRUNCATE and DROP in SQL?",
    tip: "Rows, all rows, or the table itself, and whether you can roll back.",
    points: [
      { label: "DELETE removes chosen rows, with WHERE", pattern: /\b(delete|where|specific rows|condition)\b/i },
      { label: "TRUNCATE empties the whole table quickly", pattern: /\b(truncate|all rows|empt|faster|reset|identity)\b/i },
      { label: "DROP removes the table itself", pattern: /\b(drop|structure|schema|table (itself|is removed)|entire table)\b/i },
      { label: "Rollback, logging or triggers", pattern: /\b(rollback|transaction|log|trigger|ddl|dml)\b/i }
    ]
  },
  {
    id: "tech-keys", type: "technical", prompt: "What is the difference between a primary key, a foreign key and a unique key?",
    tip: "Identity, relationship, uniqueness; mention NULLs.",
    points: [
      { label: "Primary key identifies each row", pattern: /\b(primary key|identif|unique(ly)? (row|record)|one per table)\b/i },
      { label: "Foreign key links tables", pattern: /\b(foreign key|reference|relationship|link|parent|child)\b/i },
      { label: "Unique key allows only distinct values", pattern: /\b(unique key|unique constraint|distinct|duplicate)\b/i },
      { label: "NULLs, or several unique keys per table", pattern: /\b(null|multiple|more than one|only one|not null|integrity)\b/i }
    ]
  },
  {
    id: "tech-abstract", type: "technical", prompt: "What is the difference between an abstract class and an interface?",
    tip: "Shared code and state versus a pure contract.",
    points: [
      { label: "An abstract class can hold shared code and state", pattern: /\b(abstract class|shared (code|state|implementation)|fields?|constructor|partial implementation)\b/i },
      { label: "An interface defines a contract", pattern: /\b(interface|contract|method signatures?|must implement|only (declare|signatures))\b/i },
      { label: "Single versus multiple inheritance", pattern: /\b(multiple|single inheritance|extend|implement)\b/i },
      { label: "When to choose each", pattern: /\b(is-a|can-do|capabilit|common base|unrelated classes|example)\b/i }
    ]
  },
  {
    id: "tech-binsearch", type: "technical", prompt: "How does binary search work, what is its complexity, and when can you use it?",
    tip: "Halve a sorted range each step.",
    points: [
      { label: "Needs sorted data", pattern: /\b(sorted|order)\b/i },
      { label: "Compare with the middle and halve the range", pattern: /\b(middle|mid|half|halv|divide|left|right|low|high)\b/i },
      { label: "O(log n) time", pattern: /\b(log n|logarithmic|o\(log)\b/i },
      { label: "Compared with linear search, or applied to answers", pattern: /\b(linear|o\(n|compare|faster|search space|first true|bounds?)\b/i }
    ]
  },
  {
    id: "tech-gc", type: "technical", prompt: "What is garbage collection, and why do some languages have it?",
    tip: "Automatic memory clean-up, how it finds garbage, and the cost.",
    points: [
      { label: "Automatically frees memory that is no longer used", pattern: /\b(automatic|free|reclaim|unused|memory|clean[- ]?up)\b/i },
      { label: "Finds garbage by reachability or reference counts", pattern: /\b(reachab|reference count|mark and sweep|generation|root|unreferenced)\b/i },
      { label: "Prevents leaks and dangling pointers", pattern: /\b(leak|dangling|double free|safe|crash)\b/i },
      { label: "Costs such as pauses, versus manual memory management", pattern: /\b(pause|overhead|performance|manual|c\+\+|malloc|rust|ownership)\b/i }
    ]
  },
  {
    id: "tech-compiler", type: "technical", prompt: "What is the difference between a compiler and an interpreter?",
    tip: "Whole program translated first versus line by line, and what that does to speed.",
    points: [
      { label: "A compiler translates the whole program first", pattern: /\b(compiler|whole program|machine code|binary|ahead of time|executable)\b/i },
      { label: "An interpreter runs it step by step", pattern: /\b(interpreter|line by line|at runtime|on the fly|statement by statement)\b/i },
      { label: "Speed and error reporting differences", pattern: /\b(faster|slower|errors?|debug|startup|performance|optimi[sz])\b/i },
      { label: "Examples, or JIT as a mix", pattern: /\b(c\+\+|java|python|javascript|jit|bytecode|vm|example)\b/i }
    ]
  },
  {
    id: "tech-race", type: "technical", prompt: "What is a race condition, and how do you prevent one?",
    tip: "Two threads touch shared data and the result depends on timing.",
    points: [
      { label: "Shared data accessed by several threads", pattern: /\b(shared|multiple threads|concurrent|simultaneous|same (variable|data|resource))\b/i },
      { label: "The outcome depends on timing", pattern: /\b(timing|order|unpredictab|interleav|non[- ]?determin|depends on)\b/i },
      { label: "Locks, mutexes or atomic operations", pattern: /\b(lock|mutex|semaphore|atomic|synchroni[sz]|critical section)\b/i },
      { label: "An example such as a counter or a bank balance", pattern: /\b(counter|increment|balance|example|bank|inventory)\b/i }
    ]
  },
  {
    id: "tech-caching", type: "technical", prompt: "What is caching, and where do you see it used?",
    tip: "Keep the result of expensive work close, and say how it goes stale.",
    points: [
      { label: "Store results so they are faster next time", pattern: /\b(store|save|faster|avoid|repeated|reuse|expensive|quick)\b/i },
      { label: "Where it appears", pattern: /\b(browser|cpu|cdn|redis|database|dns|memory|disk|memoi[sz])\b/i },
      { label: "Invalidation or expiry", pattern: /\b(invalidat|expir|ttl|stale|evict|lru|refresh)\b/i },
      { label: "Trade-offs", pattern: /\b(trade[- ]?off|memory|consisten|complex|hit|miss|cost)\b/i }
    ]
  },
  {
    id: "tech-api", type: "technical", prompt: "What is an API, and why do software systems use APIs?",
    tip: "A contract between programs, with a real example you have used.",
    points: [
      { label: "A defined way for programs to talk", pattern: /\b(interface|contract|communicat|talk|request|expose|endpoint|methods?)\b/i },
      { label: "Hides the internals", pattern: /\b(hide|abstract|internal|implementation|encapsul|without knowing)\b/i },
      { label: "Examples such as REST, payments or maps", pattern: /\b(rest|json|payment|maps?|weather|stripe|google|twitter|example)\b/i },
      { label: "Benefits: reuse, integration, versioning", pattern: /\b(reuse|integrat|version|scal|modular|third[- ]party|partner)\b/i }
    ]
  },
  {
    id: "tech-arraylist", type: "technical", prompt: "What is the difference between an array and a linked list?",
    tip: "Contiguous memory and index access versus pointers and cheap inserts.",
    points: [
      { label: "Arrays use contiguous memory with fast index access", pattern: /\b(contiguous|index|random access|o\(1\)|fixed size|constant time)\b/i },
      { label: "Linked lists use nodes and pointers", pattern: /\b(node|pointer|next|head|dynamic|link)\b/i },
      { label: "Inserting or deleting differences", pattern: /\b(insert|delete|shift|o\(n\)|middle|beginning)\b/i },
      { label: "Memory or cache trade-offs, and when to use each", pattern: /\b(memory|cache|overhead|resiz|when|use case|trade[- ]?off)\b/i }
    ]
  },
  {
    id: "tech-dp", type: "technical", prompt: "What is dynamic programming? Give an example.",
    tip: "Overlapping subproblems plus remembering the answers.",
    points: [
      { label: "Break into overlapping subproblems", pattern: /\b(subproblem|overlapping|break|smaller|divide)\b/i },
      { label: "Store results (memoisation or tabulation)", pattern: /\b(memoi[sz]|tabulat|store|cache|table|remember)\b/i },
      { label: "Optimal substructure", pattern: /\b(optimal substructure|optimal|best|combine)\b/i },
      { label: "An example such as Fibonacci, knapsack or LCS", pattern: /\b(fibonacci|knapsack|lcs|longest common|coin change|edit distance|climbing stairs|example)\b/i }
    ]
  },
  {
    id: "tech-stackheap", type: "technical", prompt: "What is the difference between stack memory and heap memory?",
    tip: "Automatic and ordered versus manual or collected and flexible.",
    points: [
      { label: "Stack holds local variables and function calls", pattern: /\b(stack|local variables?|function calls?|frames?|lifo)\b/i },
      { label: "Heap holds dynamically allocated objects", pattern: /\b(heap|dynamic|allocat|new\b|objects?|malloc)\b/i },
      { label: "Speed and management differences", pattern: /\b(faster|slower|automatic|manual|garbage|fragment|size|limit)\b/i },
      { label: "Stack overflow or leaks", pattern: /\b(overflow|leak|recursion|out of memory)\b/i }
    ]
  },
  {
    id: "tech-solid", type: "technical", prompt: "What are the SOLID principles? Explain two of them.",
    tip: "Name all five briefly, then go deep on two with an example.",
    points: [
      { label: "Single responsibility", pattern: /\b(single responsibility|one reason to change|one job|srp)\b/i },
      { label: "Open/closed", pattern: /\b(open[- ]closed|open for extension|closed for modification|ocp)\b/i },
      { label: "Liskov, interface segregation or dependency inversion", pattern: /\b(liskov|substitut|interface segregation|dependency inversion|depend on abstraction|dip|isp)\b/i },
      { label: "An example or why they help", pattern: /\b(example|maintain|test|flexib|coupling|readab|extend)\b/i }
    ]
  },
  {
    id: "tech-patterns", type: "technical", prompt: "What is a design pattern? Explain Singleton or Observer with a use.",
    tip: "A reusable solution to a common design problem; give one concrete use.",
    points: [
      { label: "A reusable solution to a recurring problem", pattern: /\b(reusable|recurring|common problem|template|solution|best practice)\b/i },
      { label: "Singleton: one instance", pattern: /\b(singleton|one instance|single instance|global access)\b/i },
      { label: "Observer: subscribers are notified", pattern: /\b(observer|subscribe|notify|publish|listener|event)\b/i },
      { label: "A real use or a caution", pattern: /\b(logger|config|database connection|ui|events?|example|testing|overuse|global state)\b/i }
    ]
  },
  {
    id: "tech-testlevels", type: "technical", prompt: "What is the difference between unit, integration and end-to-end testing?",
    tip: "Size of what you test, speed, and where the bugs show up.",
    points: [
      { label: "Unit tests check one small piece", pattern: /\b(unit|single function|small|isolat|mock)\b/i },
      { label: "Integration tests check pieces working together", pattern: /\b(integration|together|modules?|database|api)\b/i },
      { label: "End-to-end tests follow a real user flow", pattern: /\b(end[- ]to[- ]end|e2e|user flow|browser|selenium|cypress|playwright|full flow)\b/i },
      { label: "Speed and cost trade-offs", pattern: /\b(fast|slow|cost|flaky|maintain|pyramid|many|few)\b/i }
    ]
  },
  {
    id: "tech-quicksort", type: "technical", prompt: "How does quicksort work, and what are its best and worst cases?",
    tip: "Pick a pivot, partition, recurse; the worst case is a bad pivot.",
    points: [
      { label: "Choose a pivot and partition around it", pattern: /\b(pivot|partition|smaller|larger|left|right)\b/i },
      { label: "Recurse on both sides", pattern: /\b(recurs|divide and conquer|sub-?arrays?|each side|both halves)\b/i },
      { label: "Average O(n log n)", pattern: /\b(n log n|average|logarithmic)\b/i },
      { label: "Worst case O(n squared) with a bad pivot", pattern: /\b(worst case|n\^?2|n squared|quadratic|already sorted|bad pivot|random pivot|median)\b/i }
    ]
  },
  {
    id: "tech-authz", type: "technical", prompt: "What is the difference between authentication and authorisation?",
    tip: "Who are you versus what may you do, with one example of each.",
    points: [
      { label: "Authentication verifies identity", pattern: /\b(authenticat|identity|who you are|login|log in|credentials|verify)\b/i },
      { label: "Authorisation decides access", pattern: /\b(authori[sz]|permission|access|what you (can|may)|role|allowed)\b/i },
      { label: "Order: authenticate first, then authorise", pattern: /\b(first|then|before|after|order)\b/i },
      { label: "Examples such as passwords, OTP, roles or admin pages", pattern: /\b(password|otp|mfa|token|admin|role|example|jwt|oauth)\b/i }
    ]
  }
];

export const EXTRA_GENERAL_QUESTIONS: InterviewQuestion[] = [...hr, ...behavioral, ...technical];
