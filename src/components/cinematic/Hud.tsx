"use client";

import { AnimatePresence, motion } from "framer-motion";
import { SCENES } from "./config";

/**
 * Persistent journey controls: scene index (jump to any scene), scroll
 * progress, and a subtle active-chapter telemetry pill. Only `active` is React
 * state; progress is written straight to the DOM by the scroll controller.
 */
export function Hud({
  active,
  progressRef,
  onJump,
}: {
  active: number;
  progressRef: React.RefObject<HTMLDivElement | null>;
  onJump: (label: string) => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <nav
        aria-label="Journey scenes"
        className="absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-1 md:flex lg:right-5"
      >
        {SCENES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onJump(s.id)}
            aria-label={`Jump to ${s.title}`}
            aria-current={i === active ? "step" : undefined}
            className="group pointer-events-auto flex items-center gap-3 py-1.5 pl-3"
          >
            <span
              className={`font-mono text-[11px] uppercase tracking-widest transition-all duration-300 ${
                i === active ? "translate-x-0 text-cyan opacity-0 min-[1760px]:opacity-100" : "translate-x-1 text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              }`}
            >
              {s.title}
            </span>
            <span
              className={`relative block rounded-full transition-all duration-300 ${
                i === active
                  ? "beacon h-2.5 w-2.5 bg-cyan shadow-[0_0_16px_#e4c48a] ring-2 ring-jade/45 ring-offset-2 ring-offset-midnight"
                  : "h-1.5 w-1.5 bg-muted/60 group-hover:scale-125 group-hover:bg-ink"
              }`}
            />
          </button>
        ))}
      </nav>

      <div className="absolute inset-y-24 left-0 hidden w-px bg-line md:block lg:left-1" aria-hidden="true">
        <div
          ref={progressRef}
          className="h-full w-px origin-top bg-gradient-to-b from-jade via-cyan to-ember shadow-[0_0_12px_#e4c48a]"
          style={{ transform: "scaleY(0)" }}
        />
      </div>

      <div className="absolute right-3 top-[4.5rem] md:bottom-5 md:right-5 md:top-auto lg:right-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2.5 rounded-full border border-cyan/25 bg-midnight/70 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan shadow-[0_12px_34px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgb(255_244_224/0.14)] backdrop-blur-md md:text-[11px]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-jade shadow-[0_0_8px_#9ec9b8]" aria-hidden="true" />
            <span>
              {String(active + 1).padStart(2, "0")}/{String(SCENES.length).padStart(2, "0")} · {SCENES[active]?.title}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
