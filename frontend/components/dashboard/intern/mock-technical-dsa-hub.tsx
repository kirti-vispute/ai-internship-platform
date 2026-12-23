"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ExternalLink, Search, Timer } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import { DsaMockRound } from "@/components/dashboard/intern/dsa-mock-round";
import { EmptyState as SharedEmptyState } from "@/components/dashboard/shared/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import {
  DSA_CATEGORIES,
  type DsaCategoryKey,
  type DsaDifficulty,
  type DsaQuestion,
  type DsaQuestionTag
} from "@/lib/data/dsa-interview-meta";
import { loadDsaQuestionBank } from "@/lib/dsa-question-loader";
import { pickMockRound, useSolvedQuestions } from "@/lib/dsa-progress";
import { getAdaptiveTechnicalFocus } from "@/lib/ai-platform/learning-memory";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;
const ROW_HEIGHT_REM = 3.75;
const LIST_MIN_HEIGHT = `${PAGE_SIZE * ROW_HEIGHT_REM}rem`;

type DifficultyFilter = "All" | DsaDifficulty;
type StatusFilter = "all" | "todo" | "solved";

const DIFFICULTY_STYLES: Record<DsaDifficulty, string> = {
  Easy: "text-[var(--ds-success)] bg-[var(--ds-success-bg)]",
  Medium: "text-[var(--ds-warning)] bg-[var(--ds-warning-bg)]",
  Hard: "text-[var(--ds-danger)] bg-[var(--ds-danger-bg)]"
};

const DIFFICULTY_ACCENT: Record<DsaDifficulty, string> = {
  Easy: "border-l-[var(--ds-success)]",
  Medium: "border-l-[var(--ds-warning)]",
  Hard: "border-l-[var(--ds-danger)]"
};

const TAG_LABELS: Record<DsaQuestionTag, string> = {
  "must-do": "Must do",
  frequent: "Frequent",
  advanced: "Advanced"
};

const STATUS_OPTIONS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "Any status" },
  { key: "todo", label: "To do" },
  { key: "solved", label: "Solved" }
];

function isValidQuestion(value: unknown): value is DsaQuestion {
  if (!value || typeof value !== "object") return false;
  const item = value as DsaQuestion;
  return (
    typeof item.title === "string" &&
    item.title.trim().length > 0 &&
    (item.difficulty === "Easy" || item.difficulty === "Medium" || item.difficulty === "Hard")
  );
}

function isValidLeetCodeUrl(url: string | undefined): url is string {
  if (!url || typeof url !== "string") return false;
  return /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/?$/i.test(url.trim());
}

function getCategoryQuestions(
  bank: Record<DsaCategoryKey, DsaQuestion[]> | null,
  category: DsaCategoryKey
): DsaQuestion[] {
  if (!bank) return [];
  const raw = bank[category];
  if (!Array.isArray(raw)) return [];
  return raw.filter(isValidQuestion);
}

function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[12rem] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--ds-border)] bg-[var(--ds-surface)] px-6 py-12 text-center"
    >
      <p className="text-sm font-medium text-[var(--ds-text-secondary)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--ds-muted)]">{message}</p>
    </div>
  );
}

function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-[var(--ds-border)]", className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-full bg-[var(--ds-primary)] transition-[width] duration-300 ease-out"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange
}: {
  label: string;
  options: Array<{ key: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={value === option.key}
          onClick={() => onChange(option.key)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            value === option.key
              ? "border-[var(--ds-primary)] bg-[var(--ds-primary)] text-[var(--ds-on-primary)]"
              : "border-[var(--ds-border)] text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-hover)]"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function QuestionCard({
  question,
  number,
  isSolved,
  onToggle
}: {
  question: DsaQuestion;
  number: number;
  isSolved: boolean;
  onToggle: () => void;
}) {
  const hasLink = isValidLeetCodeUrl(question.url);

  return (
    <article
      className={cn(
        "group flex items-center gap-3 rounded-xl border border-l-4 border-[var(--ds-border)] px-4 py-3 transition-all hover:-translate-y-px hover:shadow-md",
        isSolved ? "bg-[var(--ds-surface)]" : "bg-[var(--ds-card)]",
        DIFFICULTY_ACCENT[question.difficulty]
      )}
    >
      <button
        type="button"
        aria-pressed={isSolved}
        aria-label={`Mark ${question.title} as solved`}
        onClick={onToggle}
        disabled={!hasLink}
        className={cn(
          "relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors before:absolute before:-inset-2 disabled:cursor-not-allowed disabled:opacity-40",
          isSolved
            ? "border-[var(--ds-primary)] bg-[var(--ds-primary)]"
            : "border-[var(--ds-border-strong)] hover:border-[var(--ds-primary)]"
        )}
      >
        {isSolved ? <Check size={14} strokeWidth={3} className="text-[var(--ds-on-primary)]" aria-hidden /> : null}
      </button>
      <span className="hidden w-7 shrink-0 text-xs font-semibold tabular-nums text-[var(--ds-muted)] sm:block">
        {number}
      </span>
      <h4
        title={question.title}
        className={cn(
          "min-w-0 flex-1 line-clamp-2 text-sm font-medium leading-snug",
          isSolved ? "text-[var(--ds-muted)]" : "text-[var(--ds-text)]"
        )}
      >
        {question.title}
      </h4>
      {question.tag ? (
        <span className="hidden shrink-0 rounded-full border border-[var(--ds-border)] px-2 py-0.5 text-xs font-medium text-[var(--ds-text-secondary)] md:inline">
          {TAG_LABELS[question.tag]}
        </span>
      ) : null}
      <span
        className={cn(
          "shrink-0 rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wide",
          DIFFICULTY_STYLES[question.difficulty]
        )}
      >
        {question.difficulty}
      </span>
      {hasLink ? (
        <a
          href={question.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-card)] px-3 text-xs font-semibold text-[var(--ds-text-secondary)] transition group-hover:border-[var(--ds-primary)] group-hover:bg-[var(--ds-primary)] group-hover:text-[var(--ds-on-primary)]"
        >
          <span className="hidden sm:inline">Solve on LeetCode</span>
          <span className="sm:hidden">Solve</span>
          <AppIcon icon={ExternalLink} size="xs" className="!text-current" />
        </a>
      ) : null}
    </article>
  );
}

function CategoryNav({
  activeCategory,
  onSelect,
  progress
}: {
  activeCategory: DsaCategoryKey;
  onSelect: (key: DsaCategoryKey) => void;
  progress: Record<DsaCategoryKey, { solved: number; total: number }>;
}) {
  return (
    <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="DSA categories">
      {DSA_CATEGORIES.map((category) => {
        const active = activeCategory === category.key;
        const { solved, total } = progress[category.key];
        return (
          <button
            key={category.key}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onSelect(category.key)}
            className={cn(
              "flex shrink-0 items-center justify-between gap-3 rounded-lg border-l-2 py-2.5 pl-3 pr-3 text-left text-sm font-medium transition-colors lg:w-full",
              active
                ? "border-[var(--ds-primary-text)] bg-[var(--ds-surface-hover)] text-[var(--ds-text)] dark:border-[var(--ds-primary)]"
                : "border-transparent text-[var(--ds-muted)] hover:bg-[var(--ds-surface-hover)] hover:text-[var(--ds-text)]"
            )}
          >
            <span>{category.label}</span>
            <span className="text-xs font-normal tabular-nums text-[var(--ds-muted)]">
              {solved}/{total}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function OverallProgress({
  solved,
  total,
  byDifficulty
}: {
  solved: number;
  total: number;
  byDifficulty: Record<DsaDifficulty, { solved: number; total: number }>;
}) {
  const percent = total ? Math.round((solved / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-4 py-3 sm:flex-row sm:items-center sm:gap-6">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-[var(--ds-text)]">Overall progress</p>
          <p className="text-xs tabular-nums text-[var(--ds-muted)]">
            {solved} of {total} solved · {percent}%
          </p>
        </div>
        <ProgressBar value={percent} label="Problems solved overall" className="mt-2" />
      </div>
      <dl className="flex gap-4">
        {(Object.keys(byDifficulty) as DsaDifficulty[]).map((difficulty) => (
          <div key={difficulty}>
            <dd className="text-sm font-semibold tabular-nums text-[var(--ds-text)]">
              {byDifficulty[difficulty].solved}
              <span className="font-normal text-[var(--ds-muted)]">/{byDifficulty[difficulty].total}</span>
            </dd>
            <dt className="text-xs text-[var(--ds-muted)]">{difficulty}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

function PaginationBar({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPrevious,
  onNext
}: {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalItems);

  return (
    <footer className="mt-6 flex shrink-0 items-center justify-between gap-4 border-t border-[var(--ds-border)] pt-4">
      <p className="text-xs text-[var(--ds-muted)]" aria-live="polite">
        {rangeStart}–{rangeEnd} of {totalItems}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-[var(--ds-text-secondary)] transition hover:bg-[var(--ds-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <AppIcon icon={ChevronLeft} size="xs" />
          Previous
        </button>
        <span className="min-w-[3.5rem] text-center text-xs tabular-nums text-[var(--ds-muted)]">
          {currentPage}/{totalPages}
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-[var(--ds-text-secondary)] transition hover:bg-[var(--ds-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <AppIcon icon={ChevronRight} size="xs" />
        </button>
      </div>
    </footer>
  );
}

type Round = { id: number; topicLabel: string; questions: DsaQuestion[] };

export function MockTechnicalDsaHub() {
  const [selectedCategory, setSelectedCategory] = useState<DsaCategoryKey>("arrays");
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [questionBank, setQuestionBank] = useState<Record<DsaCategoryKey, DsaQuestion[]> | null>(null);
  const [bankLoading, setBankLoading] = useState(true);
  const [round, setRound] = useState<Round | null>(null);
  const { solved, setSolvedUrls } = useSolvedQuestions();

  useEffect(() => {
    let active = true;
    loadDsaQuestionBank()
      .then((bank) => {
        if (active) setQuestionBank(bank.dsaQuestions);
      })
      .finally(() => {
        if (active) setBankLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeMeta = DSA_CATEGORIES.find((c) => c.key === selectedCategory) ?? DSA_CATEGORIES[0];
  const categoryQuestions = useMemo(
    () => getCategoryQuestions(questionBank, selectedCategory),
    [questionBank, selectedCategory]
  );

  // Solved state is keyed by URL, so overall totals count each problem once even if listed in two topics.
  const progress = useMemo(() => {
    const byCategory = {} as Record<DsaCategoryKey, { solved: number; total: number }>;
    const unique = new Map<string, DsaQuestion>();
    for (const category of DSA_CATEGORIES) {
      const list = getCategoryQuestions(questionBank, category.key);
      byCategory[category.key] = { solved: list.filter((q) => solved.has(q.url)).length, total: list.length };
      list.forEach((q) => unique.set(q.url, q));
    }
    const byDifficulty: Record<DsaDifficulty, { solved: number; total: number }> = {
      Easy: { solved: 0, total: 0 },
      Medium: { solved: 0, total: 0 },
      Hard: { solved: 0, total: 0 }
    };
    for (const q of unique.values()) {
      byDifficulty[q.difficulty].total += 1;
      if (solved.has(q.url)) byDifficulty[q.difficulty].solved += 1;
    }
    return {
      byCategory,
      byDifficulty,
      total: unique.size,
      solved: [...unique.keys()].filter((url) => solved.has(url)).length
    };
  }, [questionBank, solved]);

  const filteredQuestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return categoryQuestions.filter((q) => {
      if (difficultyFilter !== "All" && q.difficulty !== difficultyFilter) return false;
      if (statusFilter !== "all" && solved.has(q.url) !== (statusFilter === "solved")) return false;
      if (!query) return true;
      return (
        q.title.toLowerCase().includes(query) ||
        q.difficulty.toLowerCase().includes(query) ||
        (q.tag || "").toLowerCase().includes(query)
      );
    });
  }, [categoryQuestions, difficultyFilter, search, solved, statusFilter]);

  const difficultyOptions = useMemo(() => {
    const count = (difficulty: DsaDifficulty) => categoryQuestions.filter((q) => q.difficulty === difficulty).length;
    return [
      { key: "All" as const, label: `All ${categoryQuestions.length}` },
      { key: "Easy" as const, label: `Easy ${count("Easy")}` },
      { key: "Medium" as const, label: `Medium ${count("Medium")}` },
      { key: "Hard" as const, label: `Hard ${count("Hard")}` }
    ];
  }, [categoryQuestions]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedQuestions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, safePage]);

  const handleCategorySelect = useCallback((key: DsaCategoryKey) => {
    setSearch("");
    setDifficultyFilter("All");
    setStatusFilter("all");
    setCurrentPage(1);
    setSelectedCategory(key);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setCurrentPage(1);
  }, []);

  const handleDifficultyChange = useCallback((value: DifficultyFilter) => {
    setDifficultyFilter(value);
    setCurrentPage(1);
  }, []);

  const handleStatusChange = useCallback((value: StatusFilter) => {
    setStatusFilter(value);
    setCurrentPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSearch("");
    setDifficultyFilter("All");
    setStatusFilter("all");
    setCurrentPage(1);
  }, []);

  const handlePrevious = useCallback(() => {
    setCurrentPage((page) => Math.max(1, page - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentPage((page) => Math.min(totalPages, page + 1));
  }, [totalPages]);

  const startRound = useCallback(() => {
    const questions = pickMockRound(categoryQuestions.filter((q) => isValidLeetCodeUrl(q.url)), solved);
    if (questions.length === 0) return;
    setRound({ id: Date.now(), topicLabel: activeMeta.label, questions });
  }, [activeMeta.label, categoryQuestions, solved]);

  const isCategoryEmpty = !bankLoading && categoryQuestions.length === 0;
  const isSearchEmpty = !isCategoryEmpty && filteredQuestions.length === 0;
  const adaptiveFocus = getAdaptiveTechnicalFocus();
  const focusCategory = DSA_CATEGORIES.find((c) => c.key === adaptiveFocus?.category);
  const categoryProgress = progress.byCategory[selectedCategory] ?? { solved: 0, total: 0 };
  const categoryPercent = categoryProgress.total ? Math.round((categoryProgress.solved / categoryProgress.total) * 100) : 0;

  return (
    <div className="ds-test-ui space-y-4">
      {adaptiveFocus ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ds-info)] bg-[var(--ds-info-bg)] px-3 py-2 text-xs text-[var(--ds-info)]">
          <p>AI learning focus: {adaptiveFocus.reason}</p>
          {focusCategory && focusCategory.key !== selectedCategory ? (
            <button
              type="button"
              onClick={() => handleCategorySelect(focusCategory.key)}
              className="rounded-md border border-[var(--ds-info)] px-2 py-1 font-semibold transition hover:bg-[var(--ds-card)]"
            >
              Open {focusCategory.label}
            </button>
          ) : null}
        </div>
      ) : null}

      {!bankLoading && progress.total > 0 ? (
        <OverallProgress solved={progress.solved} total={progress.total} byDifficulty={progress.byDifficulty} />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 hidden text-xs font-semibold uppercase tracking-wider text-[var(--ds-muted)] lg:block">
            Topics
          </p>
          <CategoryNav
            activeCategory={selectedCategory}
            onSelect={handleCategorySelect}
            progress={progress.byCategory}
          />
        </aside>

        <section className="flex min-w-0 flex-col gap-4">
          {round ? (
            <DsaMockRound
              key={round.id}
              topicLabel={round.topicLabel}
              questions={round.questions}
              solved={solved}
              onSetSolved={setSolvedUrls}
              onNewRound={startRound}
              onClose={() => setRound(null)}
            />
          ) : null}

          <header className="shrink-0 space-y-4 border-b border-[var(--ds-border)] pb-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <h3 className="text-lg font-semibold tracking-tight text-[var(--ds-text)]">{activeMeta.label}</h3>
                <p className="text-xs text-[var(--ds-muted)]">{activeMeta.description}</p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="relative min-w-0 flex-1 sm:w-[210px] sm:flex-none">
                  <AppIcon
                    icon={Search}
                    size="xs"
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ds-muted)]"
                  />
                  <input
                    type="search"
                    placeholder="Search in topic..."
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="ds-input h-9 w-full !pl-9 text-sm"
                    aria-label="Search questions in category"
                  />
                </div>
                <button
                  type="button"
                  onClick={startRound}
                  disabled={categoryQuestions.length === 0}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--ds-primary)] px-3 text-xs font-semibold text-[var(--ds-on-primary)] transition hover:brightness-110 disabled:opacity-50"
                >
                  <AppIcon icon={Timer} size="xs" className="!text-current" />
                  Mock round
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between text-xs text-[var(--ds-muted)]">
                <span>
                  {categoryProgress.solved} of {categoryProgress.total} solved
                </span>
                <span className="tabular-nums">{categoryPercent}%</span>
              </div>
              <ProgressBar value={categoryPercent} label={`${activeMeta.label} problems solved`} />
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <FilterChips
                label="Filter by difficulty"
                options={difficultyOptions}
                value={difficultyFilter}
                onChange={handleDifficultyChange}
              />
              <FilterChips label="Filter by status" options={STATUS_OPTIONS} value={statusFilter} onChange={handleStatusChange} />
            </div>
          </header>

          <div key={selectedCategory} className="flex flex-1 flex-col">
            {bankLoading ? (
              <div style={{ minHeight: LIST_MIN_HEIGHT }} aria-busy="true" aria-live="polite">
                <SkeletonList rows={6} />
              </div>
            ) : isCategoryEmpty ? (
              <EmptyState
                title="No questions available"
                message="This category has no questions loaded yet. Please try another topic."
              />
            ) : isSearchEmpty ? (
              <SharedEmptyState
                presetKey="search"
                title="No Matches Found"
                description="Try a different search term or filter within this topic."
                ctaLabel="Clear Filters"
                onCtaClick={clearFilters}
                size="sm"
              />
            ) : (
              <>
                <div
                  className="flex flex-col gap-2"
                  style={{ minHeight: LIST_MIN_HEIGHT }}
                >
                  {paginatedQuestions.map((question, index) => (
                    <QuestionCard
                      key={`${selectedCategory}-${question.url}`}
                      question={question}
                      number={(safePage - 1) * PAGE_SIZE + index + 1}
                      isSolved={solved.has(question.url)}
                      onToggle={() => setSolvedUrls([question.url], !solved.has(question.url))}
                    />
                  ))}
                </div>

                <PaginationBar
                  currentPage={safePage}
                  totalPages={totalPages}
                  pageSize={PAGE_SIZE}
                  totalItems={filteredQuestions.length}
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                />
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
