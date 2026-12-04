"use client";

import { AnimatePresence, motion } from "motion/react";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT } from "./primitives";

/** Letterbox only during the enter transition — unmounted otherwise so it can't clip the game. */
export function CinematicFrame() {
  const phase = useGameStore((s) => s.phase);
  const on = phase === "entering";

  return (
    <AnimatePresence>
      {on && (
        <div key="letterbox" className="pointer-events-none fixed inset-0 z-40" aria-hidden>
          <motion.div
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
            className="absolute inset-x-0 top-0 h-[8vh] bg-black"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
            className="absolute inset-x-0 bottom-0 h-[8vh] bg-black"
          />
        </div>
      )}
    </AnimatePresence>
  );
}
