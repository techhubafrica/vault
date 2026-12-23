"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { landOnTop, rememberPosition, takeSavedPosition } from "@/components/cinematic/landing";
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

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Hardware that would struggle with the full-screen 3D film gets the static fallback. */
function isLowEnd() {
  const n = navigator as NavigatorHints;
  return (n.deviceMemory !== undefined && n.deviceMemory <= 2) || n.hardwareConcurrency <= 2 || n.connection?.saveData === true;
}

if (typeof window !== "undefined" && !matchMedia("(prefers-reduced-motion: reduce)").matches && !isLowEnd()) {
  void loadJourney();
  void loadExperience();
}

/** Static sections for SSR, reduced-motion, or no-WebGL devices. */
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
  const [lowEnd, setLowEnd] = useState(false);

  useEffect(() => {
    landOnTop();
    setLowEnd(isLowEnd());
  }, []);

  const cinematic = caps.ready && caps.webgl && !caps.reducedMotion && !lowEnd;

  useEffect(() => {
    if (!caps.ready) return;
    if (cinematic) return;
    const saved = takeSavedPosition("static");
    if (saved) window.scrollTo({ top: saved.y, behavior: "instant" });
    finishBoot();
    return rememberPosition(() => ({ mode: "static", y: window.scrollY }));
  }, [caps.ready, cinematic]);

  if (!cinematic) {
    return <StaticSections />;
  }

  return (
    <>
      <CinematicJourney key={`${caps.compact}-${caps.stacked}`} compact={caps.compact} stacked={caps.stacked} finePointer={caps.finePointer} />
      <div id="after-journey" />
    </>
  );
}
