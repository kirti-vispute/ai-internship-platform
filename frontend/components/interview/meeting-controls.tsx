"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronUp } from "lucide-react";

type Icon = React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

export function ControlButton({
  label,
  icon: Glyph,
  onClick,
  tone = "default",
  pressed,
  expanded,
  disabled,
  badge,
  className = ""
}: {
  label: string;
  icon: Icon;
  onClick: () => void;
  /** off: muted or camera off. on: a feature that is running. leave: exits the call. */
  tone?: "default" | "off" | "on" | "leave";
  pressed?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  badge?: number;
  className?: string;
}) {
  const tones = {
    default: "text-[var(--ds-text)] hover:bg-white/10",
    off: "text-[var(--ds-danger)] hover:bg-white/10",
    on: "bg-white/10 text-[var(--ds-secondary)] hover:bg-white/15",
    leave: "bg-[#d92d20] text-white hover:bg-[#b42318]"
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={badge ? `${label} (${badge} new)` : label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      title={label}
      className={`relative flex h-14 min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-medium leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-secondary)] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[4.5rem] ${tones[tone]} ${className}`}
    >
      <Glyph className="h-5 w-5" aria-hidden />
      <span className="hidden whitespace-nowrap sm:block">{label}</span>
      {badge ? (
        <span className="absolute right-1 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#d92d20] px-1 text-[10px] font-bold text-white">
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </button>
  );
}

/** A menu that opens above the control bar; closes on Escape or an outside click. */
export function PopupMenu({
  label,
  align = "center",
  className = "",
  trigger,
  children
}: {
  label: string;
  align?: "left" | "center" | "right";
  className?: string;
  trigger: (state: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const position = { left: "left-0", center: "left-1/2 -translate-x-1/2", right: "right-0" }[align];

  return (
    <div ref={rootRef} className={`relative flex ${className}`}>
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      {open ? (
        <div
          role="menu"
          aria-label={label}
          className={`absolute bottom-full z-30 mb-3 max-h-[60vh] w-72 max-w-[90vw] overflow-y-auto rounded-xl border border-[var(--ds-border)] bg-[var(--ds-modal)] p-1.5 text-[var(--ds-text)] shadow-2xl ${position}`}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

/** The small arrow beside Mic and Video that opens device choices. */
export function CaretButton({ label, open, onClick }: { label: string; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={open}
      aria-haspopup="menu"
      title={label}
      className="flex h-14 w-6 items-center justify-center rounded-lg text-[var(--ds-muted)] hover:bg-white/10 hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-secondary)]"
    >
      <ChevronUp className="h-4 w-4" aria-hidden />
    </button>
  );
}

export function MenuItem({
  label,
  hint,
  icon: Glyph,
  onClick,
  checked,
  className = ""
}: {
  label: string;
  hint?: string;
  icon?: Icon;
  onClick: () => void;
  checked?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={checked}
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none ${className}`}
    >
      {Glyph ? <Glyph className="h-4 w-4 shrink-0" aria-hidden /> : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {hint ? <span className="block text-xs text-[var(--ds-muted)]">{hint}</span> : null}
      </span>
      {checked ? <Check className="h-4 w-4 shrink-0 text-[var(--ds-secondary)]" aria-hidden /> : null}
    </button>
  );
}

export function DeviceList({
  title,
  devices,
  selected,
  onSelect
}: {
  title: string;
  devices: { deviceId: string; label: string }[];
  selected: string;
  onSelect: (deviceId: string) => void;
}) {
  return (
    <div role="group" aria-label={title} className="py-1">
      <p className="px-3 pb-1 text-xs font-semibold text-[var(--ds-muted)]">{title}</p>
      {devices.length === 0 ? <p className="px-3 py-1 text-sm text-[var(--ds-muted)]">None found</p> : null}
      {devices.map((device) => (
        <MenuItem key={device.deviceId} label={device.label} checked={device.deviceId === selected} onClick={() => onSelect(device.deviceId)} />
      ))}
    </div>
  );
}
