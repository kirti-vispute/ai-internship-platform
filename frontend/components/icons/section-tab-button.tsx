import type { LucideIcon } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import { cn } from "@/lib/utils";

type SectionTabButtonProps = {
  label: string;
  active: boolean;
  icon?: LucideIcon;
  onClick: () => void;
};

export function SectionTabButton({ label, active, icon, onClick }: SectionTabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={cn(
        "-mb-px inline-flex items-center gap-2 border-b-2 px-0.5 py-2.5 text-sm font-semibold transition-colors",
        active
          ? "border-[var(--ds-primary-text)] text-[var(--ds-text)]"
          : "border-transparent text-[var(--ds-muted)] hover:text-[var(--ds-text)]"
      )}
    >
      {icon ? <AppIcon icon={icon} size="xs" className={active ? "text-[var(--ds-primary-text)]" : undefined} /> : null}
      {label}
    </button>
  );
}
