"use client";

import { motion } from "motion/react";
import { profile } from "@/data/profile";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT, Eyebrow, GameButton, Icons } from "./primitives";
import { TopBar } from "./TopBar";

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE_OUT } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.35 } },
};

export function IntroScreen() {
  const enterWorld = useGameStore((s) => s.enterWorld);
  const viewPortfolio = useGameStore((s) => s.viewPortfolio);
  const openContact = useGameStore((s) => s.openContact);
  const isTouch = useGameStore((s) => s.isTouch);
  const force2D = useGameStore((s) => s.force2D);
  const name = `Hi, I'm ${profile.name}`;

  return (
    <motion.section
      className="pointer-events-none absolute inset-0 z-20"
      initial="hidden"
      animate="show"
      exit="exit"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />

      <TopBar />

      <div className="relative flex h-full max-w-4xl flex-col justify-center px-6 sm:px-12 lg:px-20">
        <Eyebrow>{profile.title}</Eyebrow>

        <h1
          className="mt-6 font-display text-4xl leading-[1.08] tracking-[0.03em] text-mist-50 text-glow sm:text-6xl lg:text-7xl"
          aria-label={name}
        >
          {name.split(" ").map((word, i) => (
            <span key={i} className="mr-[0.28em] inline-block">
              {word}
            </span>
          ))}
        </h1>

        <p className="mt-6 max-w-xl font-serif text-2xl italic leading-snug text-gold-300/95 sm:text-[28px]">
          {profile.headline}
        </p>

        <motion.div variants={rise} className="gold-rule mt-8 max-w-md" transition={{ delay: 0.1 }} />

        <motion.p variants={rise} className="mt-6 max-w-lg text-[15px] leading-relaxed text-mist-300" transition={{ delay: 0.16 }}>
          {profile.hireLine}
        </motion.p>

        <motion.div variants={rise} className="pointer-events-auto mt-10 flex flex-wrap gap-4" transition={{ delay: 0.22 }}>
          <GameButton onClick={openContact}>
            {profile.hireCta}
            {Icons.arrowRight}
          </GameButton>
          {force2D ? (
            <GameButton variant="ghost" onClick={viewPortfolio}>
              Browse work
            </GameButton>
          ) : (
            <>
              <GameButton variant="ghost" onClick={enterWorld}>
                Enter the world
              </GameButton>
              <GameButton variant="ghost" onClick={viewPortfolio}>
                View portfolio
              </GameButton>
            </>
          )}
        </motion.div>

        <motion.p variants={rise} className="mt-8 text-[11px] uppercase tracking-[0.3em] text-mist-500" transition={{ delay: 0.28 }}>
          {force2D
            ? "Lightweight view · Interactive world needs a stronger device"
            : isTouch
              ? "Touch controls enabled · Best on desktop"
              : "Best experienced with sound · Mouse & keyboard"}
        </motion.p>
      </div>
    </motion.section>
  );
}
