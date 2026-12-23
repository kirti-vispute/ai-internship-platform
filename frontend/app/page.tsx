import "./home.css";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { SmartAuthLink } from "@/components/navigation/smart-auth-link";
import { HeroBridge } from "@/components/home/hero-bridge";
import { CompareSample, InterviewSample, JobAgentSample, ResumeSample } from "@/components/home/home-samples";
import { BRAND_TAGLINE } from "@/lib/brand";

const CAPABILITIES = [
  { title: "Resume Intelligence", description: "ATS-aware scoring and recruiter-ready insights." },
  { title: "Skill Gap Analysis", description: "Targeted gaps mapped to role requirements." },
  { title: "Smart Internship Matching", description: "AI-ranked opportunities aligned to your profile." },
  { title: "Practice Rounds", description: "Timed aptitude sets and coding topics." },
  { title: "Learning Recommendations", description: "Curated paths to close gaps faster." }
] as const;

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1} className="hm focus:outline-none">
      <Navbar />

      <section id="hero" className="hm-hero">
        <div className="hm-wrap">
          <h1 className="hm-display hm-rise">Matching skilled interns with companies ready to grow them.</h1>
          <div className="hm-hero__foot hm-rise" style={{ animationDelay: "0.12s" }}>
            <p className="hm-lead">{BRAND_TAGLINE}.</p>
            <div className="hm-actions">
              <Link href="/auth" className="hm-btn hm-btn--solid">
                Get Started
              </Link>
              <Link href="#how-it-works" className="hm-btn hm-btn--line">
                Explore Platform
              </Link>
            </div>
          </div>
        </div>
        <HeroBridge className="hm-panorama" />
      </section>

      <section id="how-it-works" className="hm-section hm-paper">
        <div className="hm-wrap hm-split">
          <div className="hm-copy">
            <h2 className="hm-h2">Know where your resume stands.</h2>
            <p className="hm-lead">Scored the way an applicant tracking system reads it, with a learning path for every gap.</p>
            <SmartAuthLink intendedRole="intern" className="hm-btn hm-btn--line">
              Upload your resume
            </SmartAuthLink>
          </div>
          <ResumeSample />
        </div>
      </section>

      <section className="hm-section hm-ink">
        <div className="hm-wrap hm-split hm-split--flip">
          <div className="hm-copy">
            <h2 className="hm-h2">Interview in a live room.</h2>
            <p className="hm-lead">Video, chat and a live transcript you can drag anywhere.</p>
          </div>
          <InterviewSample />
        </div>
      </section>

      <section className="hm-section">
        <div className="hm-wrap hm-split">
          <div className="hm-copy">
            <h2 className="hm-h2">One feed. A fit score on each.</h2>
            <p className="hm-lead">Jobs from several sources, ranked for you, with every application tracked.</p>
            <SmartAuthLink intendedRole="intern" className="hm-btn hm-btn--line">
              Try the Job Agent
            </SmartAuthLink>
          </div>
          <JobAgentSample />
        </div>
      </section>

      <section className="hm-section hm-paper">
        <div className="hm-wrap hm-split hm-split--flip">
          <div className="hm-copy">
            <h2 className="hm-h2">Compare candidates. Book the interview.</h2>
            <p className="hm-lead">Matched candidates, an AI match insight and scheduling in one dashboard.</p>
            <SmartAuthLink intendedRole="company" className="hm-btn hm-btn--line">
              Start hiring
            </SmartAuthLink>
          </div>
          <CompareSample />
        </div>
      </section>

      <section id="capabilities" className="hm-section">
        <div className="hm-wrap">
          <h2 className="hm-h2">Platform capabilities</h2>
          <ul className="hm-index">
            {CAPABILITIES.map((cap) => (
              <li key={cap.title}>
                <h3>{cap.title}</h3>
                <p>{cap.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="hm-ink hm-close">
        <div className="hm-wrap">
          <h2 className="hm-display">Ready to accelerate your career?</h2>
          <div className="hm-actions" style={{ marginTop: "2.5rem" }}>
            <Link href="/auth" className="hm-btn hm-btn--solid">
              Start Free
            </Link>
            <SmartAuthLink intendedRole="company" className="hm-btn hm-btn--line">
              Hire interns
            </SmartAuthLink>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
