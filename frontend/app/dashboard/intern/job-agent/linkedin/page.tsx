import Link from "next/link";
import { HiringPosts } from "@/components/dashboard/intern/job-agent/hiring-posts";

export default function LinkedInScraperPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ds-h1">LinkedIn Scraper</h1>
          <p className="mt-1.5 text-sm text-[var(--ds-muted)]">Tell the chat what you know and want. It finds hiring posts for you.</p>
        </div>
        <Link href="/dashboard/intern/job-agent" className="text-sm font-semibold text-[var(--ds-text-secondary)] underline-offset-4 hover:text-[var(--ds-text)] hover:underline">
          Back to matches
        </Link>
      </header>
      <HiringPosts />
    </div>
  );
}
