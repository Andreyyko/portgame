"use client";

import { motion } from "motion/react";
import { profile } from "@/data/profile";
import { requestPointerLock } from "@/lib/pointerLock";
import { totalProjects, useGameStore } from "@/store/gameStore";
import { EASE_OUT, Eyebrow, GameButton, Icons } from "./primitives";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.9 } },
};
const rise = {
  hidden: { opacity: 0, y: 20, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: EASE_OUT } },
};

const LINKS = [
  { label: "Email", value: profile.email, href: `mailto:${profile.email}`, icon: Icons.mail },
  { label: "LinkedIn", value: "Connect professionally", href: profile.linkedin, icon: Icons.linkedin },
  { label: "Curriculum Vitae", value: "Download CV", href: profile.cvUrl, icon: Icons.download, download: true },
];

export function ContactPanel() {
  const closeContact = useGameStore((s) => s.closeContact);
  const returnTo = useGameStore((s) => s.contactReturn);
  const discovered = useGameStore((s) => s.discovered.length);
  const isTouch = useGameStore((s) => s.isTouch);
  const fromGame = returnTo === "game" || returnTo === "entering";

  const close = () => {
    closeContact();
    if (fromGame && !isTouch) {
      // Pointer lock after phase flips back to game.
      requestAnimationFrame(() => { requestPointerLock(); });
    }
  };

  return (
    <motion.section
      className="pointer-events-none fixed inset-0 z-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.8 } }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      <div className="absolute inset-0 bg-gradient-to-l from-black/80 via-black/35 to-transparent" />
      <div className="relative flex h-full items-center justify-end px-4 sm:px-12 lg:px-20">
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="pointer-events-auto w-full max-w-lg"
        >
          <motion.div variants={rise}>
            <Eyebrow>The Ancient Shrine</Eyebrow>
          </motion.div>
          <motion.h2
            variants={rise}
            className="mt-5 font-display text-4xl leading-tight tracking-[0.04em] text-mist-50 text-glow sm:text-5xl"
          >
            Let&apos;s build something together
          </motion.h2>
          <motion.p variants={rise} className="mt-4 font-serif text-xl italic text-gold-300">
            {discovered >= totalProjects
              ? "You have uncovered every project. The path ahead is ours to write."
              : "Have an idea, a role, or a challenge in mind? I would love to hear about it."}
          </motion.p>

          <motion.ul variants={rise} className="mt-8 divide-y divide-mist-100/10 border-y border-mist-100/10">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  download={l.download || undefined}
                  className="group flex items-center gap-5 py-4 transition-colors"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-gold-400/30 text-gold-300 transition-colors group-hover:bg-gold-500/15">
                    {l.icon}
                  </span>
                  <span className="flex-1">
                    <span className="block text-[10px] uppercase tracking-[0.35em] text-mist-500">{l.label}</span>
                    <span className="mt-0.5 block text-[15px] text-mist-100 transition-colors group-hover:text-gold-300">
                      {l.value}
                    </span>
                  </span>
                  <span className="text-mist-500 transition-transform group-hover:translate-x-1 group-hover:text-gold-300">
                    {Icons.arrowRight}
                  </span>
                </a>
              </li>
            ))}
          </motion.ul>

          <motion.div variants={rise} className="mt-8">
            <GameButton variant="ghost" onClick={close}>
              {Icons.arrowLeft}
              {fromGame ? "Return to the world" : "Back"}
            </GameButton>
          </motion.div>
        </motion.div>
      </div>
    </motion.section>
  );
}
