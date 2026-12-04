"use client";

import { AnimatePresence, motion } from "motion/react";
import { requestPointerLock } from "@/lib/pointerLock";
import { totalProjects, useGameStore } from "@/store/gameStore";
import { EASE_OUT, Eyebrow, GameButton } from "./primitives";

export function PauseMenu() {
  const visible = useGameStore((s) => s.phase === "game" && s.paused && !s.activeProjectId);
  const isTouch = useGameStore((s) => s.isTouch);
  const discovered = useGameStore((s) => s.discovered.length);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const openContact = useGameStore((s) => s.openContact);
  const exitToPortfolio = useGameStore((s) => s.exitToPortfolio);

  const resume = () => {
    if (isTouch) useGameStore.getState().setPaused(false);
    else requestPointerLock();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="pause"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.4, delay: 0.15 } }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-[6px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) resume();
          }}
        >
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.2 } }}
            className="panel w-[min(92vw,420px)] p-8 text-center"
          >
            <Eyebrow className="justify-center">Paused</Eyebrow>
            <h2 className="mt-4 font-display text-3xl tracking-[0.08em] text-mist-50">The forest waits</h2>
            <p className="mt-2 font-serif text-lg italic text-mist-300">
              {discovered}/{totalProjects} projects discovered
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <GameButton onClick={resume}>Resume</GameButton>
              <GameButton variant="ghost" onClick={toggleSound}>
                Sound: {soundEnabled ? "On" : "Off"}
              </GameButton>
              <GameButton variant="ghost" onClick={openContact}>
                Contact
              </GameButton>
              <GameButton variant="ghost" onClick={exitToPortfolio}>
                Back to portfolio
              </GameButton>
            </div>
            {!isTouch && (
              <p className="mt-6 text-[11px] uppercase tracking-[0.3em] text-mist-500">Click anywhere to resume</p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
