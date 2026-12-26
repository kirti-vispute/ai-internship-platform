"use client";

import { useEffect, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

export type StageStat = { label: string; value: number; suffix?: string; hint?: string; meter?: boolean };

export type StageGroup = { title?: string; stats: StageStat[] };

type StageFocal = { label: string; value: number; suffix?: string; caption?: ReactNode; tone?: string };

const TICKS = 54;
// Where each ray ends, measured from the centre of the dial.
const RAYS = [
  "-1200 -420",
  "-1200 -210",
  "-1200 -40",
  "-1200 200",
  "-1200 480",
  "-560 600",
  "-80 600",
  "420 600",
  "560 -600",
  "-240 -600"
];

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reducedMotion()) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown}</>;
}

// Mouse only: the rays slide and the gauge leans towards the pointer.
function lean(event: PointerEvent<HTMLElement>, x: number, y: number) {
  if (event.pointerType !== "mouse" || reducedMotion()) return;
  const rays = event.currentTarget.querySelector<SVGElement>(".stage__rays");
  const gauge = event.currentTarget.querySelector<HTMLElement>(".stage__gauge");
  if (rays) rays.style.transform = `translate(${x * -18}px, ${y * -12}px)`;
  if (gauge) gauge.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${y * -14}deg)`;
}

/** The top of a dashboard: who it is for, one headline number on a dial, then every other number. */
export function DashboardStage({
  focal,
  groups,
  children
}: {
  focal: StageFocal;
  groups: StageGroup[];
  children: ReactNode;
}) {
  const lit = Math.round((Math.max(0, Math.min(100, focal.value)) / 100) * TICKS);
  let order = 0;

  return (
    <section
      className="stage"
      style={focal.tone ? ({ "--tone": focal.tone } as CSSProperties) : undefined}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        lean(event, (event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
      }}
      onPointerLeave={(event) => lean(event, 0, 0)}
    >
      <div className="stage__intro">{children}</div>

      {/* The rays live with the dial, so they always leave from its centre. */}
      <div className="stage__dial">
        <svg className="stage__rays" viewBox="-1200 -600 2400 1200" aria-hidden focusable="false">
          {RAYS.map((end, i) => (
            <path key={end} d={`M0 0L${end}`} pathLength={1} style={{ "--i": i } as CSSProperties} />
          ))}
        </svg>
        <div className="stage__gauge">
          <svg viewBox="0 0 200 200" aria-hidden focusable="false">
            {Array.from({ length: TICKS }, (_, i) => (
              <line
                key={i}
                x1="100"
                y1="6"
                x2="100"
                y2="22"
                transform={`rotate(${-135 + (i * 270) / (TICKS - 1)} 100 100)`}
                className={i < lit ? "is-lit" : undefined}
                style={{ "--i": i } as CSSProperties}
              />
            ))}
          </svg>
          <p>
            <strong>
              <CountUp value={focal.value} />
              {focal.suffix ? <small>{focal.suffix}</small> : null}
            </strong>
            <span>{focal.label}</span>
            {focal.caption ? <em className={focal.tone ? "is-toned" : undefined}>{focal.caption}</em> : null}
          </p>
        </div>
      </div>

      <div className="stage__groups">
        {groups.map((group, index) => (
          <div key={group.title ?? index} className="stage__group" style={{ "--n": group.stats.length } as CSSProperties}>
            {group.title ? <h2>{group.title}</h2> : null}
            <ul className="stage__stats">
              {group.stats.map((stat) => (
                <li key={stat.label} style={{ "--i": order++ } as CSSProperties}>
                  <span>{stat.label}</span>
                  <strong>
                    <CountUp value={stat.value} />
                    {stat.suffix ? <small>{stat.suffix}</small> : null}
                  </strong>
                  {stat.hint ? <em>{stat.hint}</em> : null}
                  {stat.meter ? (
                    <i aria-hidden>
                      <b style={{ width: `${Math.max(0, Math.min(100, stat.value))}%` }} />
                    </i>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
