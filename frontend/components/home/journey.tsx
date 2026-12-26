"use client";

import type { CSSProperties, FocusEvent, ReactNode } from "react";

export type Stage = {
  /** One word, set huge behind the stage and under its station on the bridge. */
  word: string;
  title: string;
  lead: string;
  action?: ReactNode;
  sample: ReactNode;
};

// A sideways walk through the product while the page scrolls down. The motion is all CSS
// (.hm-journey in app/home.css); this only keeps keyboard focus on screen.
export function Journey({ id, stages }: { id: string; stages: Stage[] }) {
  function followFocus(event: FocusEvent<HTMLElement>, index: number) {
    const section = event.currentTarget.closest<HTMLElement>(".hm-journey");
    const pin = section?.firstElementChild as HTMLElement | null | undefined;
    if (!section || !pin || getComputedStyle(pin).position !== "sticky") return;
    const top = section.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(pin).top);
    const travel = section.offsetHeight - pin.offsetHeight;
    window.scrollTo({ top: top + (travel * index) / (stages.length - 1), behavior: "instant" });
  }

  return (
    <section id={id} className="hm-journey hm-ink hm-grain" aria-label="How it works" style={{ "--n": stages.length } as CSSProperties}>
      <div className="hm-journey__pin">
        <ol className="hm-journey__track">
          {stages.map((stage, i) => (
            <li key={stage.word} className="hm-stage" style={{ "--i": i } as CSSProperties} onFocus={(e) => followFocus(e, i)}>
              <span className="hm-stage__ghost" aria-hidden>
                {stage.word}
              </span>
              <div className="hm-wrap hm-stage__body">
                <div className="hm-copy">
                  <h2 className="hm-h2">{stage.title}</h2>
                  <p className="hm-lead">{stage.lead}</p>
                  {stage.action}
                </div>
                <div className="hm-stage__sample">{stage.sample}</div>
              </div>
            </li>
          ))}
        </ol>
        <div className="hm-wrap hm-deck" aria-hidden>
          <div className="hm-deck__line">
            <div className="hm-deck__walker">
              <i />
            </div>
            {stages.map((stage, i) => (
              <span key={stage.word} className="hm-deck__station" style={{ left: `${(i / (stages.length - 1)) * 100}%` }}>
                <b>{stage.word}</b>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
