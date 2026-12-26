import { cn } from "@/lib/utils";

type DashboardPageHeaderProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
};

export function DashboardPageHeader({ title, subtitle, actions, className }: DashboardPageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between ds-animate-in", className)}>
      <div className="min-w-0">
        <h1 className="ds-h1">{title}</h1>
        {subtitle && <p className="ds-caption mt-2 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
