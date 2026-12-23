import Image from "next/image";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import bridge from "@/public/auth/bridge.webp";
import bridgeLights from "@/public/auth/bridge-lights.webp";

type AuthPageShellProps = {
  children: React.ReactNode;
};

// "Setu" means bridge: the sign-in panel stands where the bridge arrives. The
// base layer is grey and takes its colour from the active theme (auth-scene in
// platform-design-system.css); the lamps are a second layer that switches on.
export function AuthPageShell({ children }: AuthPageShellProps) {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen focus:outline-none">
      <Navbar theme="dark" />
      <section className="lg:grid">
        <div className="auth-scene relative isolate h-52 overflow-hidden sm:h-72 lg:sticky lg:top-16 lg:col-start-1 lg:row-start-1 lg:h-[calc(100svh-4rem)]">
          <Image src={bridge} alt="" fill priority placeholder="blur" sizes="100vw" className="auth-scene-base" />
          <Image src={bridgeLights} alt="" fill priority sizes="100vw" className="auth-scene-lights" />
          <div className="auth-scene-copy absolute inset-x-0 bottom-0 hidden px-12 pb-10 lg:block xl:px-16">
            <h2 className="auth-rise max-w-[calc(100%-35rem)] text-balance text-4xl font-medium leading-[1.04] tracking-[-0.035em] text-white xl:text-5xl">
              Matching skilled interns with companies ready to grow them.
            </h2>
            <p className="auth-rise mt-4 max-w-md text-pretty text-[0.95rem] leading-relaxed text-white/75 [animation-delay:0.12s]">
              Resume analysis, timed aptitude and coding practice, a live interview room, and an AI Job Agent that ranks
              jobs by fit.
            </p>
          </div>
        </div>
        <div className="relative z-10 -mt-10 px-3 pb-12 sm:px-6 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:flex lg:min-h-[calc(100svh-4rem)] lg:items-center lg:justify-end lg:py-10 lg:pr-12 xl:pr-20">
          <div className="auth-form auth-panel mx-auto w-full max-w-xl p-6 sm:p-9 lg:mx-0 lg:max-w-[31rem]">{children}</div>
        </div>
      </section>
      <Footer theme="dark" />
    </main>
  );
}
