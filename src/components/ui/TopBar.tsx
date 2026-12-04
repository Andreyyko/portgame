"use client";

import { motion } from "motion/react";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT, IconButton, Icons } from "./primitives";

export function TopBar({ onBack }: { onBack?: () => void }) {
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const openContact = useGameStore((s) => s.openContact);

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.05, ease: EASE_OUT } }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto absolute inset-x-0 top-0 z-30 flex items-center justify-between px-6 py-5 sm:px-12 lg:px-20"
    >
      <div className="flex items-center gap-4">
        {onBack ? (
          <IconButton label="Back" onClick={onBack}>
            {Icons.arrowLeft}
          </IconButton>
        ) : (
          <span aria-hidden className="h-9 w-9" />
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={openContact}
          className="mr-2 font-display text-[11px] tracking-[0.35em] text-mist-300 transition-colors hover:text-gold-300"
        >
          CONTACT
        </button>
        <IconButton label={soundEnabled ? "Mute sound" : "Enable sound"} onClick={toggleSound} active={soundEnabled}>
          {Icons.sound(soundEnabled)}
        </IconButton>
      </div>
    </motion.header>
  );
}
