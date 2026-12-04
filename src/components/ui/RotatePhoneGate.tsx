"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT } from "./primitives";

function useIsPortrait() {
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(orientation: portrait)");
    const sync = () => setPortrait(mq.matches || window.innerHeight > window.innerWidth);
    sync();
    mq.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  return portrait;
}

/** Blocks gameplay on phones held upright — asks the player to rotate to landscape. */
export function RotatePhoneGate() {
  const isTouch = useGameStore((s) => s.isTouch);
  const phase = useGameStore((s) => s.phase);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const setInputBlocked = useGameStore((s) => s.setInputBlocked);
  const portrait = useIsPortrait();
  const show = isTouch && phase === "game" && !activeProjectId && portrait;

  useEffect(() => {
    setInputBlocked(show);
    runtime.input.blocked = show;
    if (show) {
      runtime.input.stickX = 0;
      runtime.input.stickY = 0;
      runtime.input.drawHeld = false;
      runtime.input.lookX = 0;
      runtime.input.lookY = 0;
    }
    return () => {
      setInputBlocked(false);
      runtime.input.blocked = false;
    };
  }, [show, setInputBlocked]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="rotate"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.35, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-forest-950/95 px-8 text-center backdrop-blur-md"
        >
          <div className="max-w-sm">
            <div className="mx-auto flex h-24 w-16 items-center justify-center border border-gold-400/50">
              <motion.div
                className="h-14 w-9 border-2 border-gold-300"
                animate={{ rotate: [0, 90, 90, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", times: [0, 0.35, 0.7, 1] }}
              />
            </div>
            <div className="mt-8 font-display text-[11px] tracking-[0.45em] text-gold-400">STOP</div>
            <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-mist-50">Rotate your phone</h2>
            <p className="mt-4 font-serif text-lg italic leading-snug text-mist-300">
              Turn the device to landscape to enter the world and use the bow.
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
