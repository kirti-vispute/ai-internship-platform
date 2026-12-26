import type { CSSProperties } from "react";

// "Setu" means bridge: the name set full width, over the bridge that runs through the public pages.

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <svg className={`hm-wordmark ${className}`} viewBox="0 0 1000 158" aria-hidden focusable="false">
      <text x="0" y="148" textLength="1000" lengthAdjust="spacingAndGlyphs">
        CareerSetu
      </text>
    </svg>
  );
}

// Suspension bridge in a 1000 x 120 box: deck at y=100, towers at x=250 and x=750.
// Each cable is a quadratic with its control point midway, so x is linear and the hangers land on it.
const cableY = (x: number) => {
  const [from, control, to, t] =
    x < 250 ? [100, 80, 10, x / 250] : x > 750 ? [10, 80, 100, (x - 750) / 250] : [10, 170, 10, (x - 250) / 500];
  return (1 - t) ** 2 * from + 2 * t * (1 - t) * control + t ** 2 * to;
};

const HANGERS = Array.from({ length: 24 }, (_, i) => (i + 1) * 40)
  .filter((x) => x !== 240 && x !== 760)
  .map((x) => `M${x} ${cableY(x).toFixed(1)}V100`)
  .join("");

const PARTS = [
  "M0 100H1000",
  "M250 118V6M750 118V6",
  "M0 100Q125 80 250 10Q500 170 750 10Q875 80 1000 100",
  HANGERS
];

export function Bridge({ className = "" }: { className?: string }) {
  return (
    <svg className={`hm-bridge ${className}`} viewBox="0 0 1000 120" aria-hidden focusable="false">
      {PARTS.map((d, i) => (
        <path key={i} d={d} pathLength={1} style={{ "--d": `${0.35 + i * 0.18}s` } as CSSProperties} />
      ))}
    </svg>
  );
}
