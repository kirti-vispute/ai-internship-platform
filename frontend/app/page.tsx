import "./home.css";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { SmartAuthLink } from "@/components/navigation/smart-auth-link";
import { CompareSample, InterviewSample, JobAgentSample, PracticeSample, ResumeSample } from "@/components/home/home-samples";
import { Journey, type Stage } from "@/components/home/journey";
import { Bridge } from "@/components/home/setu";
import { Capabilities } from "@/components/home/capabilities";
import { BRAND_TAGLINE } from "@/lib/brand";

const HEADLINE = "Matching skilled interns with companies ready to grow them.";

const STAGES: Stage[] = [
  {
    word: "Resume",
    title: "Know where your resume stands.",
    lead: "Scored the way an applicant tracking system reads it, with a learning path for every gap.",
    action: (
      <SmartAuthLink intendedRole="intern" className="hm-btn hm-btn--line">
        Upload your resume
      </SmartAuthLink>
    ),
    sample: <ResumeSample />
  },
  {
    word: "Match",
    title: "One feed. A fit score on each.",
    lead: "Jobs from several sources, ranked for you, with every application tracked.",
    action: (
      <SmartAuthLink intendedRole="intern" className="hm-btn hm-btn--line">
        Try the Job Agent
      </SmartAuthLink>
    ),
    sample: <JobAgentSample />
  },
  {
    word: "Practice",
    title: "Practise before it counts.",
    lead: "Timed aptitude sets and coding topics.",
    action: (
      <SmartAuthLink intendedRole="intern" className="hm-btn hm-btn--line">
        Start practising
      </SmartAuthLink>
    ),
    sample: <PracticeSample />
  },
  {
    word: "Interview",
    title: "Interview in a live room.",
    lead: "Video, chat and a live transcript you can drag anywhere.",
    sample: <InterviewSample />
  },
  {
    word: "Hire",
    title: "Compare candidates. Book the interview.",
    lead: "Matched candidates, an AI match insight and scheduling in one dashboard.",
    action: (
      <SmartAuthLink intendedRole="company" className="hm-btn hm-btn--line">
        Start hiring
      </SmartAuthLink>
    ),
    sample: <CompareSample />
  }
];

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1} className="hm focus:outline-none">
      <Navbar />

      <section id="hero" className="hm-hero hm-ink hm-grain">
        <div className="hm-wrap hm-hero__inner">
          <div className="hm-hero__copy hm-rise">
            <h1 className="hm-headline">{HEADLINE}</h1>
            <p className="hm-lead">
              {BRAND_TAGLINE}. Resume analysis, timed aptitude and coding practice, a live interview room, and an AI Job
              Agent that ranks jobs by fit.
            </p>
            <div className="hm-actions">
              <Link href="/auth" className="hm-btn hm-btn--solid">
                Get Started
              </Link>
              <Link href="#how-it-works" className="hm-btn hm-btn--line">
                Explore Platform
              </Link>
            </div>
          </div>
          <Bridge />
        </div>
      </section>

      <Journey id="how-it-works" stages={STAGES} />

      <Capabilities id="capabilities" />

      <section className="hm-ink hm-grain hm-close">
        <div className="hm-wrap">
          <h2 className="hm-display">Ready to accelerate your career?</h2>
          <div className="hm-actions">
            <Link href="/auth" className="hm-btn hm-btn--solid">
              Start Free
            </Link>
            <SmartAuthLink intendedRole="company" className="hm-btn hm-btn--line">
              Hire interns
            </SmartAuthLink>
          </div>
          <Bridge className="hm-close__bridge" />
        </div>
      </section>

      <Footer />
    </main>
  );
}
