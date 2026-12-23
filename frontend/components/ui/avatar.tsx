import Image from "next/image";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "h-6 w-6 text-[0.625rem]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base"
} as const;

const SIZE_PX: Record<keyof typeof SIZE_CLASSES, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48
};

function initialsOf(name?: string) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type AvatarProps = {
  name?: string;
  src?: string;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
};

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name || "Avatar"}
        width={SIZE_PX[size]}
        height={SIZE_PX[size]}
        unoptimized
        className={cn("shrink-0 rounded-full border border-[var(--ds-border)] object-cover", SIZE_CLASSES[size], className)}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-[color:color-mix(in_srgb,var(--ds-primary)_10%,transparent)] font-semibold text-[var(--ds-primary-text)] ring-1 ring-inset ring-[color:color-mix(in_srgb,var(--ds-primary)_20%,transparent)]",
        SIZE_CLASSES[size],
        className
      )}
      aria-hidden={!name}
    >
      {initialsOf(name)}
    </span>
  );
}
