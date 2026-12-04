"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT } from "./primitives";

const DESKTOP = [
  ["WASD", "Move"],
  ["Mouse", "Look around"],
  ["Hold left click", "Draw bow"],
  ["Release", "Shoot"],
  ["Shift", "Sprint"],
  ["Esc", "Pause"],
  ["H", "Toggle controls"],
];

const TOUCH = [
  ["Left stick", "Move"],
  ["Drag right side", "Look / aim"],
  ["Hold BOW", "Draw"],
  ["Release BOW", "Shoot"],
];

export function ControlsGuide() {
  const show = useGameStore((s) => s.showControls);
  const isTouch = useGameStore((s) => s.isTouch);
  const setShow = useGameStore((s) => s.setShowControls);

  // Auto-hide after the player has had time to read it.
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setShow(false), 12000);
    return () => clearTimeout(id);
  }, [show, setShow]);

  const rows = isTouch ? TOUCH : DESKTOP;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.4 } }}
          exit={{ opacity: 0, x: -10, transition: { duration: 0.4 } }}
          className={`panel pointer-events-none absolute left-5 z-30 w-56 px-4 py-3 sm:left-8 sm:w-60 sm:px-5 sm:py-4 ${isTouch ? "top-24 max-sm:left-4 max-sm:w-[min(14rem,46vw)]" : "bottom-8 hidden md:block"}`}
        >
          <div className="mb-3 text-[10px] uppercase tracking-[0.4em] text-gold-400/80">Controls</div>
          <ul className="space-y-2">
            {rows.map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-3 text-xs">
                <kbd className="border border-mist-100/20 bg-black/30 px-2 py-0.5 font-display text-[10px] tracking-[0.2em] text-mist-100">
                  {k.toUpperCase()}
                </kbd>
                <span className="text-mist-300">{v}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
