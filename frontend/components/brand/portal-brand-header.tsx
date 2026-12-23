import { BRAND_NAME } from "@/lib/brand";
import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib/utils";

type PortalBrandHeaderProps = {
  portalLabel: string;
  /** Icon-only rail mode: drops the label/name text, keeps the logo centered. */
  collapsed?: boolean;
  action?: React.ReactNode;
};

export function PortalBrandHeader({ portalLabel, collapsed = false, action }: PortalBrandHeaderProps) {
  return (
    <div className={cn("mb-3 px-1 pb-3 pt-1", collapsed && "px-0")}>
      <div className={cn("flex items-center gap-3", collapsed && "flex-col justify-center gap-2")}>
        <BrandMark
          size={36}
          alt={collapsed ? `${BRAND_NAME} — ${portalLabel}` : ""}
          className="rounded-lg"
          aria-hidden={collapsed ? undefined : true}
        />
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="ds-label">{portalLabel}</p>
            <h2 className="ds-h2 mt-1 truncate">{BRAND_NAME}</h2>
          </div>
        ) : null}
        {action}
      </div>
    </div>
  );
}
