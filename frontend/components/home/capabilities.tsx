import type { ReactNode } from "react";

// Five tiles that fly in from depth and lock into one grid as you scroll, each with a small line
// drawing. The motion is all CSS (.hm-caps in app/home.css).

/** A stroke that draws itself in as the tiles land. */
const Line = ({ d }: { d: string }) => <path className="hm-art__line" d={d} pathLength={1} />;

// Six candidate roles on the left, all leading to one match.
const MATCH_PATHS = [12, 30, 48, 72, 90, 108].map((y) => `M20 ${y}C140 ${y} 170 60 300 60`);

const CAPABILITIES: { title: string; description: string; art: ReactNode }[] = [
  {
    title: "Resume Intelligence",
    description: "ATS-aware scoring and recruiter-ready insights.",
    art: (
      <>
        <Line d="M112 8H190L214 32V112H112Z" />
        <Line d="M190 8V32H214" />
        <Line d="M126 48H200M126 62H188M126 76H200M126 90H170" />
        <path className="hm-art__scan" d="M100 22H226" />
      </>
    )
  },
  {
    title: "Smart Internship Matching",
    description: "AI-ranked opportunities aligned to your profile.",
    art: (
      <>
        {MATCH_PATHS.map((d) => (
          <Line key={d} d={d} />
        ))}
        {MATCH_PATHS.map((d, i) => (
          <path key={d} className="hm-art__pulse" d={d} pathLength={1} style={{ animationDelay: `${i * -0.45}s` }} />
        ))}
        {[12, 30, 48, 72, 90, 108].map((y) => (
          <circle key={y} className="hm-art__dot" cx="20" cy={y} r="3" />
        ))}
        <circle className="hm-art__dot" cx="300" cy="60" r="7" />
        <circle className="hm-art__ring" cx="300" cy="60" r="15" />
      </>
    )
  },
  {
    title: "Skill Gap Analysis",
    description: "Targeted gaps mapped to role requirements.",
    art: (
      <>
        <Line d="M160 6L217 47L195 114H125L103 47Z" />
        <Line d="M160 33L189 54L178 89H142L131 54Z" />
        <Line d="M160 60V6M160 60L217 47M160 60L195 114M160 60L125 114M160 60L103 47" />
        <path className="hm-art__area" d="M160 14L204 49L168 76L130 107L122 51Z" />
      </>
    )
  },
  {
    title: "Practice Rounds",
    description: "Timed aptitude sets and coding topics.",
    art: (
      <>
        <Line d="M160 12a48 48 0 1 1 -0.1 0" />
        <Line d="M160 12V22M208 60H198M160 108V98M112 60H122M149 3H171" />
        <path className="hm-art__hand" d="M160 60V26" />
        <circle className="hm-art__dot" cx="160" cy="60" r="4" />
      </>
    )
  },
  {
    title: "Learning Recommendations",
    description: "Curated paths to close gaps faster.",
    art: (
      <>
        <Line d="M40 104H96V80H152V56H208V32H264V8" />
        <Line d="M40 112H280" />
        {[[68, 104], [124, 80], [180, 56], [236, 32]].map(([x, y]) => (
          <circle key={x} className="hm-art__dot" cx={x} cy={y} r="4" />
        ))}
      </>
    )
  }
];

export function Capabilities({ id }: { id: string }) {
  return (
    <section id={id} className="hm-section hm-caps">
      <div className="hm-caps__pin">
        <div className="hm-wrap">
          <h2 className="hm-h2">Platform capabilities</h2>
          <ul className="hm-bento">
            {CAPABILITIES.map((cap) => (
              <li key={cap.title}>
                <div className="hm-tilecard">
                  <svg className="hm-art" viewBox="0 0 320 120" aria-hidden focusable="false">
                    {cap.art}
                  </svg>
                  <h3>{cap.title}</h3>
                  <p>{cap.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
