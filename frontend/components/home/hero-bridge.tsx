import "./hero-bridge.css";

// "Setu" means bridge. The opening shows one: interns on the left bank, companies
// on the right, and a resume crossing the three steps the product runs (upload,
// analyze, match). A thin line study; every colour is a theme token, so all
// palettes and both appearances share it. Motion lives in home.css (hb-*).

type Point = { x: number; y: number };

const DECK_Y = 164;
const LEFT_X = 210;
const RIGHT_X = 990;
const SPAN = RIGHT_X - LEFT_X;
// Banks and water run far past the viewBox; the hero section clips them.
const FAR = 1800;

const ARCH: [Point, Point, Point, Point] = [
  { x: LEFT_X, y: DECK_Y },
  { x: 340, y: 34 },
  { x: 860, y: 34 },
  { x: RIGHT_X, y: DECK_Y }
];

function arch(t: number): Point {
  const [p0, p1, p2, p3] = ARCH;
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
  };
}

const HANGERS = Array.from({ length: 23 }, (_, i) => 0.04 + (i * 0.92) / 22);

const STEPS = [
  { p: 0.25, label: "Upload" },
  { p: 0.5, label: "Analyze" },
  { p: 0.75, label: "Match" }
] as const;

// Timing mirrors .hb-traveler in home.css: a 10s loop that starts 2.2s in, with
// the resume crossing the deck between 6% and 86% of every loop.
const LOOP_S = 10;
const START_S = 2.2;
const reaches = (progress: number) => START_S + (0.06 + 0.8 * progress) * LOOP_S;

// Company bank: [x, top, width, window columns, window rows]
const BUILDINGS = [
  [1034, 100, 52, 3, 4],
  [1098, 66, 52, 3, 6],
  [1164, 118, 30, 2, 2]
] as const;

const WINDOWS = BUILDINGS.flatMap(([x, top, , cols, rows]) =>
  Array.from({ length: cols * rows }, (_, i) => [x + 8 + (i % cols) * 14, top + 10 + Math.floor(i / cols) * 14] as const)
);

export function HeroBridge({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 44 1200 206"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="A resume crosses a bridge from the intern bank, through upload, analyze and match, to the company bank"
      className={className}
    >
      {/* water */}
      <g strokeWidth="1.25" strokeLinecap="round" className="hb-soft" opacity="0.55">
        <path className="hb-water" d={`M${-FAR} 226 H${FAR + 1200}`} />
        <path className="hb-water" style={{ animationDelay: "-2.4s" }} d={`M${-FAR} 238 H${FAR + 1200}`} />
      </g>

      {/* banks */}
      <g className="hb-fade hb-ink" strokeWidth="1.25">
        <path d={`M${-FAR} ${DECK_Y} H${LEFT_X} V214 H${-FAR} Z`} style={{ fill: "var(--ds-card)" }} />
        <path d={`M${FAR + 1200} ${DECK_Y} H${RIGHT_X} V214 H${FAR + 1200} Z`} style={{ fill: "var(--ds-card)" }} />
      </g>
      <g className="hb-fade" fontSize="13" textAnchor="middle" style={{ fill: "var(--ds-muted)" }}>
        <text x="100" y="196">
          Interns
        </text>
        <text x="1110" y="196">
          Companies
        </text>
      </g>

      {/* intern: a person and the resume they are about to send */}
      <g className="hb-fade hb-ink" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="86" cy="122" r="8" />
        <path d="M72 164 V148 Q72 135 86 135 Q100 135 100 148 V164" />
        <g transform="translate(116 126)">
          <path d="M0 0 H16 L24 8 V36 H0 Z" style={{ fill: "var(--ds-card)" }} />
          <path d="M16 0 V8 H24" />
          <path d="M6 18 H18 M6 24 H18 M6 30 H13" strokeWidth="1.25" />
        </g>
      </g>

      {/* companies: three buildings, windows light when the resume arrives */}
      <g className="hb-fade hb-ink" strokeWidth="1.5" strokeLinejoin="round">
        {BUILDINGS.map(([x, top, width]) => (
          <rect key={x} x={x} y={top} width={width} height={DECK_Y - top} style={{ fill: "var(--ds-card)" }} />
        ))}
      </g>
      <g className="hb-windows" style={{ animationDelay: `${reaches(1) - 0.1}s`, fill: "var(--ds-lamp)" }}>
        {WINDOWS.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="6" height="8" rx="1" />
        ))}
      </g>

      {/* hangers */}
      <g className="hb-soft" strokeWidth="1" opacity="0.7">
        {HANGERS.map((t, i) => {
          const p = arch(t);
          return (
            <line
              key={t}
              className="hb-hang"
              style={{ animationDelay: `${1.3 + i * 0.04}s` }}
              x1={p.x}
              y1={p.y}
              x2={p.x}
              y2={DECK_Y}
            />
          );
        })}
      </g>

      {/* arch and deck */}
      <g className="hb-ink" strokeLinecap="round">
        <path
          d={`M${ARCH[0].x} ${ARCH[0].y} C${ARCH[1].x} ${ARCH[1].y} ${ARCH[2].x} ${ARCH[2].y} ${ARCH[3].x} ${ARCH[3].y}`}
          className="hb-draw"
          strokeWidth="2.25"
          pathLength={1}
        />
        <line x1="186" y1={DECK_Y} x2="1014" y2={DECK_Y} strokeWidth="2.25" className="hb-draw" pathLength={1} />
        <line x1="200" y1={DECK_Y + 6} x2="1000" y2={DECK_Y + 6} strokeWidth="1" opacity="0.45" className="hb-draw" pathLength={1} />
      </g>

      {/* lamps strung along the arch */}
      <g style={{ fill: "var(--ds-lamp)" }}>
        {HANGERS.filter((_, i) => i % 2 === 0).map((t, i) => {
          const p = arch(t);
          return <circle key={t} className="hb-lamp" style={{ animationDelay: `${(i % 4) * 0.8}s` }} cx={p.x} cy={p.y} r="2.6" />;
        })}
      </g>

      {/* the three steps, as crossings on the deck */}
      {STEPS.map((s) => {
        const x = LEFT_X + SPAN * s.p;
        const delay = reaches(s.p) - 0.1;
        return (
          <g key={s.label} className="hb-fade">
            <circle
              className="hb-ping"
              style={{ animationDelay: `${delay}s`, stroke: "var(--ds-lamp)", fill: "none" }}
              cx={x}
              cy={DECK_Y}
              r="7"
              strokeWidth="1.5"
            />
            <circle
              className="hb-node hb-ink"
              style={{ animationDelay: `${delay}s`, fill: "var(--ds-card)" }}
              cx={x}
              cy={DECK_Y}
              r="7"
              strokeWidth="1.75"
            />
            <text x={x} y="198" fontSize="15" fontWeight="500" textAnchor="middle" style={{ fill: "var(--ds-text)" }}>
              {s.label}
            </text>
          </g>
        );
      })}

      {/* the resume in transit */}
      <g transform={`translate(${LEFT_X} ${DECK_Y})`}>
        <g className="hb-traveler">
          <g className="hb-ink" strokeWidth="1.75" strokeLinejoin="round">
            <path d="M-9 -40 H5 L11 -34 V-12 H-9 Z" style={{ fill: "var(--ds-card)" }} />
            <path d="M5 -40 V-34 H11" />
            <path d="M-4 -26 H6 M-4 -20 H6" strokeWidth="1.25" />
          </g>
        </g>
      </g>
    </svg>
  );
}
