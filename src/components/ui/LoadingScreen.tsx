"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT } from "./primitives";

const LINES = ["Gathering the light", "Growing the forest", "Raising ancient stones", "Stringing the bow"];
const WORLD_PHASES = new Set(["about", "entering", "game"]);

export function LoadingScreen() {
  const webgl = useGameStore((s) => s.webgl);
  const force2D = useGameStore((s) => s.force2D);
  const sceneReady = useGameStore((s) => s.sceneReady);
  const phase = useGameStore((s) => s.phase);
  // Only block the UI while the 3D world is mounting — never cover the SSR intro hero.
  const waitingForWorld = webgl === true && !force2D && WORLD_PHASES.has(phase) && !sceneReady;
  const ready = !waitingForWorld;

  const [progress, setProgress] = useState(0);
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (ready) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setProgress((p) => Math.min(0.92, p + (0.92 - p) * (0.9 * dt) + 0.05 * dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const lid = setInterval(() => setLine((l) => (l + 1) % LINES.length), 1400);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(lid);
    };
  }, [ready]);

  const shown = ready ? 1 : progress;

  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          key="loader"
          className="grain fixed inset-0 z-[100] flex flex-col items-center justify-center bg-forest-950"
          exit={{ opacity: 0, transition: { duration: 0.35, ease: EASE_OUT } }}
          initial={{ opacity: 1 }}
        >
          <div className="relative h-24 w-24">
            <motion.div
              className="absolute inset-0 rotate-45 border border-gold-400/40"
              animate={{ rotate: [45, 225] }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
              className="absolute inset-4 rotate-45 border border-gold-300/70"
              animate={{ rotate: [45, -135] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
            />
            <div className="absolute inset-[42%] rotate-45 bg-gold-300 shadow-[0_0_24px_rgba(236,217,164,0.8)]" />
          </div>
          <div className="mt-10 h-5 font-serif text-lg italic text-mist-300">
            <AnimatePresence mode="wait">
              <motion.span
                key={line}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.5 }}
                className="block"
              >
                {LINES[line]}…
              </motion.span>
            </AnimatePresence>
          </div>
          <div className="mt-6 h-px w-56 bg-mist-100/10">
            <motion.div
              className="h-full bg-gradient-to-r from-gold-600 via-gold-300 to-gold-600"
              animate={{ width: `${shown * 100}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
          <div className="mt-3 font-display text-[10px] tracking-[0.5em] text-mist-500">
            {Math.round(shown * 100)}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
