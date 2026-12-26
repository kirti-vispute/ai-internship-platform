import "@/app/home.css";
import { Bridge, Wordmark } from "@/components/home/setu";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

type AuthPageShellProps = {
  children: React.ReactNode;
};

// Split screen: the form, and beside it on wide screens the brand panel: the pitch, the name and the bridge.
export function AuthPageShell({ children }: AuthPageShellProps) {
  return (
    <main id="main-content" tabIndex={-1} className="auth-shell min-h-screen focus:outline-none">
      <Navbar />
      <section className="lg:grid lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="auth-main flex items-center justify-center px-3 py-8 sm:px-6 lg:py-6">
          <div className="auth-form auth-panel w-full max-w-[31rem] p-6 sm:p-9">{children}</div>
        </div>
        {/* Second in the DOM so the form's <h1> is read first. */}
        <aside className="auth-side hm-grain hidden flex-col justify-between gap-12 px-12 py-12 lg:order-first lg:flex xl:px-20">
          <div>
            <h2 className="auth-rise text-balance text-4xl font-bold leading-[1.08] tracking-[-0.03em] xl:text-[2.75rem]">
              Matching skilled interns with companies ready to grow them.
            </h2>
            <p className="auth-rise mt-4 max-w-md text-pretty text-[0.95rem] leading-relaxed text-[var(--ds-on-ink-muted)] [animation-delay:0.12s]">
              Resume analysis, timed aptitude and coding practice, a live interview room, and an AI Job Agent that ranks
              jobs by fit.
            </p>
          </div>
          <div>
            <Wordmark />
            <Bridge />
          </div>
        </aside>
      </section>
      <Footer />
    </main>
  );
}
