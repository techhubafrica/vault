"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { SIMPLE_PAGE_KEY, landOnTop, rememberPosition, takeSavedPosition } from "@/components/cinematic/landing";
import { finishBoot } from "@/components/cinematic/navTransition";
import { useCapabilities } from "@/lib/useCapabilities";
import { Features } from "./Features";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { TrustStrip } from "./TrustStrip";
import { ZeroKnowledge } from "./ZeroKnowledge";
import { Cta } from "./CtaFooter";

const loadJourney = () => import("@/components/cinematic/CinematicJourney");
const loadExperience = () => import("@/components/three/cinematic/Experience");
const CinematicJourney = dynamic(loadJourney, { ssr: false });

const OPT_OUT_KEY = SIMPLE_PAGE_KEY;

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Hardware that would struggle with the full-screen 3D film gets the simple page. */
function isLowEnd() {
  const n = navigator as NavigatorHints;
  return (n.deviceMemory !== undefined && n.deviceMemory <= 2) || n.hardwareConcurrency <= 2 || n.connection?.saveData === true;
}

// Start fetching the 3D stack as soon as this module runs, not after the capability
// check, the journey chunk and its evaluation have each finished in turn: the
// loading screen only lifts once all of it has arrived, so every step that waits
// for the one before it is time the visitor spends looking at the screen.
if (typeof window !== "undefined" && !matchMedia("(prefers-reduced-motion: reduce)").matches && !isLowEnd()) {
  void loadJourney();
  void loadExperience();
}

/** The ordinary, fully static sections: SSR output, reduced-motion and no-WebGL presentation. */
function StaticSections() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <Features />
      <ZeroKnowledge />
      <HowItWorks />
      <Cta />
    </>
  );
}

/**
 * Chooses the presentation. The server (and first client render) always emit
 * the static sections so the page is complete without JavaScript or WebGL;
 * capable, motion-OK visitors are then upgraded to the scroll-driven journey.
 */
export function HomeBody() {
  const caps = useCapabilities();
  const [optedOut, setOptedOut] = useState(false);
  const [lowEnd, setLowEnd] = useState(false);

  useEffect(() => {
    landOnTop();
    setOptedOut(localStorage.getItem(OPT_OUT_KEY) === "1");
    setLowEnd(isLowEnd());
  }, []);

  const exit = useCallback(() => {
    localStorage.setItem(OPT_OUT_KEY, "1");
    setOptedOut(true);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }, []);

  const restore = useCallback(() => {
    localStorage.removeItem(OPT_OUT_KEY);
    setOptedOut(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }, []);

  const cinematic = caps.ready && caps.webgl && !caps.reducedMotion && !optedOut && !lowEnd;
  const canRestore = caps.ready && caps.webgl && !caps.reducedMotion && !lowEnd && optedOut;

  // The return button floats over the corner, so the page needs room to scroll the footer clear of it.
  useEffect(() => {
    if (!canRestore) return;
    document.documentElement.dataset.return = "";
    return () => {
      delete document.documentElement.dataset.return;
    };
  }, [canRestore]);

  // "Replay the journey" is an in-page link. On the simple page that only scrolls
  // to the top, which leaves the saved opt-out in place.
  useEffect(() => {
    if (!canRestore) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[data-replay]");
      if (!link) return;
      e.preventDefault();
      restore();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [canRestore, restore]);

  useEffect(() => {
    if (!caps.ready) return;
    // The plain page has nothing more to wait for; the journey reports when its first frame is drawn.
    if (cinematic) return;
    // A refresh puts the visitor back where they were.
    const saved = takeSavedPosition("static");
    if (saved) window.scrollTo({ top: saved.y, behavior: "instant" });
    finishBoot();
    return rememberPosition(() => ({ mode: "static", y: window.scrollY }));
  }, [caps.ready, cinematic]);

  if (!cinematic) {
    return (
      <>
        <StaticSections />
        {canRestore && (
          <button
            type="button"
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 rounded-full border border-line bg-midnight/80 px-4 py-2 text-xs text-muted shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md transition hover:border-cyan/40 hover:text-ink lg:right-6"
            onClick={restore}
          >
            Switch back to the animated journey
          </button>
        )}
      </>
    );
  }

  return (
    <>
      <CinematicJourney key={`${caps.compact}-${caps.stacked}`} compact={caps.compact} stacked={caps.stacked} finePointer={caps.finePointer} onExit={exit} />
      <div id="after-journey" />
    </>
  );
}
