"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Brain, KeyRound, Send, SlidersHorizontal } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ChatStep, OPTIONS, QUESTIONS, intentOf, parseSkills, summarize } from "@/lib/job-chat";
import {
  HiringPostsResult,
  JobChatDetails,
  JobChatMemory,
  fetchHiringPosts,
  fetchJobChatMemory,
  isSafeExternalUrl,
  saveJobChatMemory
} from "@/lib/job-agent-portal";
import { SEARCH_API_KEY_STORAGE } from "@/lib/session";

type Message = { from: "you" | "bot"; text: string; result?: HiringPostsResult };
type Panel = "" | "date" | "key" | "memory";

const WINDOWS: Record<string, string> = { "1": "the past 24 hours", "7": "the past week", "30": "the past month", "90": "the past 3 months" };
const BLANK: JobChatDetails = { skills: [], role: "", location: "" };
const HELP = 'Type "recent jobs" to search with what I remember, "new" to change it, or ask for something specific like "React internship in Pune".';
const PLACEHOLDERS: Record<ChatStep, string> = {
  skills: "Type your skills, for example React, SQL",
  role: "Or type your own",
  location: "Or type a city"
};

function errorMessage(error: string) {
  if (error === "unsupported_key") return "That key isn't a Groq, Gemini, Claude, OpenAI or Serper key.";
  if (error === "bad_key") return "The provider rejected that API key.";
  if (error === "rate_limited") return "The search provider is limiting requests. Try again in a minute; a free key also has a daily limit.";
  if (error === "http_503") return "The search model is busy. Try again in a few minutes.";
  if (error === "timeout") return "The search took too long. Try again.";
  return `The search failed (${error}). If you used your own key, check that its account has credit.`;
}

function replyText(result: HiringPostsResult, days: string) {
  if (result.error) return errorMessage(result.error);
  if (!result.configured) return "I need an API key to search. Add one with the API key button, or use the LinkedIn links below.";
  const when = WINDOWS[days] ? ` from ${WINDOWS[days]}` : "";
  const count = result.posts.length;
  if (!count) return `No matching posts${when}. Try a broader message or a longer date range.`;
  return `Found ${count} hiring ${count === 1 ? "post" : "posts"}${when}.`;
}

const reason = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

// Asks what the intern has and wants, remembers it, then finds "we're hiring" posts for it.
export function HiringPosts() {
  const [messages, setMessages] = useState<Message[]>([]);
  // Newest first; null until loaded.
  const [memory, setMemory] = useState<JobChatMemory[] | null>(null);
  // The question being asked; null once the answers are saved.
  const [step, setStep] = useState<ChatStep | null>(null);
  const [answers, setAnswers] = useState<JobChatDetails>(BLANK);
  const [asks, setAsks] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  // The free search index runs about a week behind, so "past week" often finds nothing.
  const [days, setDays] = useState("30");
  const [panel, setPanel] = useState<Panel>("");
  const [keyInput, setKeyInput] = useState("");
  const [savedKey, setSavedKey] = useState("");
  const log = useRef<HTMLDivElement>(null);

  const say = (message: Message) => setMessages((all) => [...all, message]);
  const reply = (text: string, result?: HiringPostsResult) => say({ from: "bot", text, result });

  useEffect(() => {
    const saved = sessionStorage.getItem(SEARCH_API_KEY_STORAGE) || "";
    setSavedKey(saved);
    setKeyInput(saved);

    let live = true;
    const open = (entries: JobChatMemory[], text: string) => {
      if (!live) return;
      setMemory(entries);
      setStep(entries.length ? null : "skills");
      setMessages([{ from: "bot", text }]);
    };
    fetchJobChatMemory()
      .then((entries) =>
        open(
          entries,
          entries.length
            ? `Welcome back! I remember: ${summarize(entries[0])}. Type "recent jobs" to search, or "new" to change it.`
            : `Hi! I find LinkedIn hiring posts for you. ${QUESTIONS.skills}`
        )
      )
      .catch((error) => open([], `${reason(error)} ${QUESTIONS.skills}`));
    return () => {
      live = false;
    };
  }, []);

  // Keep the question and the start of its answer in view: a long reply is read from the top.
  useEffect(() => {
    const box = log.current;
    const last = box?.lastElementChild as HTMLElement | null;
    const target = (last?.previousElementSibling ?? last) as HTMLElement | null;
    if (box && target) box.scrollTop = target.offsetTop;
  }, [messages, busy]);

  function ask(next: ChatStep, details: JobChatDetails) {
    setAnswers(details);
    setStep(next);
    reply(QUESTIONS[next]);
  }

  function startOver() {
    setAnswers(BLANK);
    setAsks([]);
    setStep("skills");
    reply(`${memory?.length ? "Starting again. Your earlier answers stay in my memory. " : ""}${QUESTIONS.skills}`);
  }

  async function search(nextAsks: string[]) {
    setAsks(nextAsks);
    setBusy(true);
    try {
      const result = await fetchHiringPosts({ days, apiKey: savedKey, ask: nextAsks });
      reply(replyText(result, days), result);
    } catch (error) {
      reply(reason(error));
    } finally {
      setBusy(false);
    }
  }

  async function remember(details: JobChatDetails) {
    setBusy(true);
    try {
      const entry = await saveJobChatMemory(details);
      setMemory((entries) => [entry, ...(entries ?? [])]);
      setStep(null);
      setAsks([]);
      reply(`Saved to my memory. ${summarize(entry)}. Type "recent jobs" whenever you want the newest posts, or "new" to start again.`);
    } catch (error) {
      reply(`I couldn't save that. ${reason(error)} Pick a place again to retry.`);
    } finally {
      setBusy(false);
    }
  }

  function answer(current: ChatStep, text: string) {
    if (current === "skills") {
      const skills = [...new Set([...answers.skills, ...parseSkills(text)])];
      if (skills.length) ask("role", { ...answers, skills });
      else reply(QUESTIONS.skills);
    } else if (current === "role") {
      ask("location", { ...answers, role: /^any$/i.test(text) ? "" : text });
    } else {
      remember({ ...answers, location: /^anywhere$/i.test(text) ? "" : text });
    }
  }

  function send(raw: string) {
    const text = raw.trim();
    if (!text || busy || !memory) return;
    setDraft("");
    say({ from: "you", text });
    const intent = intentOf(text);
    if (intent === "restart") return startOver();
    if (intent === "smalltalk") return reply(step ? QUESTIONS[step] : HELP);
    if (intent === "recent") {
      if (!memory.length) return reply(`First tell me about you. ${QUESTIONS[step ?? "skills"]}`);
      setStep(null);
      return void search([]);
    }
    if (step) return answer(step, text);
    // Earlier messages give context ("only remote ones").
    search([...asks, text].slice(-3));
  }

  const toggleSkill = (skill: string) =>
    setAnswers((current) => ({
      ...current,
      skills: current.skills.includes(skill) ? current.skills.filter((s) => s !== skill) : [...current.skills, skill]
    }));

  function finishSkills() {
    say({ from: "you", text: answers.skills.join(", ") });
    ask("role", answers);
  }

  function handleSaveKey(event: React.FormEvent) {
    event.preventDefault();
    const apiKey = keyInput.trim();
    if (!apiKey) return;
    sessionStorage.setItem(SEARCH_API_KEY_STORAGE, apiKey);
    setSavedKey(apiKey);
    setPanel("");
    reply("Key added. Your next search uses it.");
  }

  function handleRemoveKey() {
    sessionStorage.removeItem(SEARCH_API_KEY_STORAGE);
    setSavedKey("");
    setKeyInput("");
  }

  const toggle = (name: Panel) => setPanel((open) => (open === name ? "" : name));
  const chip = "h-8 px-3 text-xs";

  return (
    <section aria-labelledby="posts-title" className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="posts-title" className="text-lg font-semibold tracking-tight text-[var(--ds-text)]">
          Job chat
        </h2>
        <div className="flex flex-wrap gap-1">
          <Button type="button" variant="ghost" size="sm" aria-expanded={panel === "memory"} onClick={() => toggle("memory")}>
            <AppIcon icon={Brain} size="sm" className="text-current" />
            Memory
          </Button>
          <Button type="button" variant="ghost" size="sm" aria-expanded={panel === "date"} onClick={() => toggle("date")}>
            <AppIcon icon={SlidersHorizontal} size="sm" className="text-current" />
            Filter by date
          </Button>
          <Button type="button" variant="ghost" size="sm" aria-expanded={panel === "key"} onClick={() => toggle("key")}>
            <AppIcon icon={KeyRound} size="sm" className="text-current" />
            API key{savedKey ? " (added)" : ""}
          </Button>
        </div>
      </div>

      {panel === "memory" && (
        <div className="mt-2 text-sm">
          {memory?.length ? (
            <ul className="max-h-40 divide-y divide-[var(--ds-border)] overflow-y-auto">
              {memory.map((entry, index) => (
                <li key={entry._id} className="py-2 text-[var(--ds-text-secondary)]">
                  {summarize(entry)}
                  <span className="ml-2 text-xs text-[var(--ds-muted)]">
                    {new Date(entry.createdAt).toLocaleDateString()}
                    {index === 0 ? " · in use" : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[var(--ds-muted)]">Nothing saved yet.</p>
          )}
        </div>
      )}

      {panel === "date" && (
        <label className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--ds-text-secondary)]">
          Posted within
          <Select value={days} onChange={(e) => setDays(e.target.value)} className="h-10 text-sm">
            <option value="1">24 hours</option>
            <option value="7">1 week</option>
            <option value="30">1 month</option>
            <option value="90">3 months</option>
            <option value="0">Any time</option>
          </Select>
          <span className="text-xs text-[var(--ds-muted)]">Applies to your next search</span>
        </label>
      )}

      {panel === "key" && (
        <form onSubmit={handleSaveKey} className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-2">
            {/* Input wraps itself in a full-width label, so the flex sizing goes here. */}
            <div className="min-w-0 flex-1">
              <Input
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="Enter Your API Key"
                aria-label="Enter Your API Key"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
            <Button type="submit" size="sm" variant="secondary" className="h-10" disabled={!keyInput.trim()}>
              Save key
            </Button>
            {savedKey && (
              <Button type="button" size="sm" variant="ghost" className="h-10" onClick={handleRemoveKey}>
                Remove key
              </Button>
            )}
          </div>
          <p className="text-xs text-[var(--ds-muted)]">
            Groq and Gemini have free keys (Gemini uses Gemma 4); Claude, OpenAI and Serper also work. A paid key is billed for each search.
            The key is kept in this browser tab only; CareerSetu&apos;s server passes it on and does not store it.
          </p>
        </form>
      )}

      <div ref={log} role="log" aria-label="Job chat" className="relative mt-3 max-h-[28rem] min-h-40 space-y-3 overflow-y-auto">
        {messages.map((message, index) => (
          <div key={index} className={message.from === "you" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                message.from === "you"
                  ? "max-w-[85%] rounded-2xl rounded-br-md bg-[rgba(var(--ds-primary-rgb),0.12)] px-4 py-2 text-sm text-[var(--ds-text)]"
                  : "max-w-[92%] rounded-2xl rounded-bl-md border border-[var(--ds-border)] bg-[var(--ds-surface)] px-4 py-2 text-sm text-[var(--ds-text)]"
              }
            >
              <p className="break-words">{message.text}</p>
              {message.result && (
                <>
                  <ul className="divide-y divide-[var(--ds-border)]">
                    {message.result.posts.filter((post) => isSafeExternalUrl(post.url)).map((post) => (
                      <li key={post.url} className="py-2">
                        <a href={post.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-4 hover:underline">
                          {post.title}
                        </a>
                        {post.snippet && <p className="mt-0.5 text-[var(--ds-text-secondary)]">{post.snippet}</p>}
                        <p className="mt-1 text-xs text-[var(--ds-muted)]">
                          {[post.postedAt, post.matchedSkills.length ? `Matches ${post.matchedSkills.join(", ")}` : ""].filter(Boolean).join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span className="text-[var(--ds-muted)]">Search LinkedIn yourself for</span>
                    {message.result.searches.map((link) => (
                      <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">
                        {link.label}
                        <AppIcon icon={ArrowUpRight} size="xs" className="text-[var(--ds-muted)]" />
                      </a>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
        {(busy || !memory) && <p className="text-sm text-[var(--ds-muted)]">{step ? "Saving…" : memory ? "Searching posts…" : "Loading…"}</p>}
      </div>

      <div role="group" aria-label="Quick replies" className="mt-3 flex flex-wrap gap-2">
        {step ? (
          <>
            {OPTIONS[step].map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant={step === "skills" && answers.skills.includes(option) ? "primary" : "secondary"}
                aria-pressed={step === "skills" ? answers.skills.includes(option) : undefined}
                className={chip}
                disabled={busy}
                onClick={() => (step === "skills" ? toggleSkill(option) : send(option))}
              >
                {option}
              </Button>
            ))}
            {step === "skills" && (
              <Button type="button" size="sm" className={chip} disabled={!answers.skills.length} onClick={finishSkills}>
                Done
              </Button>
            )}
          </>
        ) : (
          memory &&
          ["Recent jobs", "New search"].map((option) => (
            <Button key={option} type="button" variant="secondary" size="sm" className={chip} disabled={busy} onClick={() => send(option)}>
              {option}
            </Button>
          ))
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
        className="mt-2 flex gap-2"
      >
        <div className="min-w-0 flex-1">
          <Input
            placeholder={step ? PLACEHOLDERS[step] : 'Type "recent jobs" or ask for a role or place'}
            aria-label="Message the job chat"
            maxLength={200}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-10 text-sm"
          />
        </div>
        <Button type="submit" size="sm" className="h-10" disabled={busy || !memory || !draft.trim()}>
          <AppIcon icon={Send} size="sm" className="text-current" />
          Send
        </Button>
      </form>
      <p className="mt-2 text-xs text-[var(--ds-muted)]">
        It searches public LinkedIn posts on the web and never signs in to LinkedIn. Your skills and messages are sent to the search provider.
      </p>
    </section>
  );
}
