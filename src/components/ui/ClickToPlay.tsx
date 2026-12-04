"use client";

import { AnimatePresence, motion } from "motion/react";
import { requestPointerLock } from "@/lib/pointerLock";
import { useGameStore } from "@/store/gameStore";

/** Soft hint when the pointer isn't locked — no dark veil over the world. */
export function ClickToPlay() {
  const show = useGameStore(
    (s) => s.phase === "game" && !s.pointerLocked && !s.paused && !s.activeProjectId && !s.isTouch,
  );

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="click"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center bg-transparent pb-16"
        >
          <button
            type="button"
            onClick={() => requestPointerLock()}
            className="pointer-events-auto cursor-pointer rounded border border-gold-400/40 bg-forest-950/70 px-6 py-3 font-display text-xs tracking-[0.35em] text-gold-300 backdrop-blur-sm"
          >
            Click to look around
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
