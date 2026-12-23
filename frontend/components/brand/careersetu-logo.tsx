"use client";

import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";
import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib/utils";

type CareerSetuLogoProps = {
  href?: string | null;
  showWordmark?: boolean;
  className?: string;
  interactive?: boolean;
};

export function CareerSetuLogo({
  href = "/",
  showWordmark = true,
  className,
  interactive = true
}: CareerSetuLogoProps) {
  const content = (
    <span
      className={cn(
        "inline-flex items-center gap-2.5",
        interactive && "transition-opacity duration-200 hover:opacity-80",
        className
      )}
    >
      <BrandMark size={34} priority />
      {showWordmark && (
        <span className="text-lg font-semibold tracking-[-0.02em] text-ink dark:text-slate-100">{BRAND_NAME}</span>
      )}
    </span>
  );

  if (href === null) return content;
  return (
    <Link href={href || "/"} className="inline-flex items-center" aria-label={`${BRAND_NAME} home`}>
      {content}
    </Link>
  );
}
