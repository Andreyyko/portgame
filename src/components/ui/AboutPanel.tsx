"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { experience, expertise, stats } from "@/data/experience";
import { profile } from "@/data/profile";
import { skills, type SkillCategory } from "@/data/skills";
import { requestPointerLock } from "@/lib/pointerLock";
import { ABOUT_STEPS, useGameStore } from "@/store/gameStore";
import { Diamond, EASE_OUT, Eyebrow, GameButton, Icons } from "./primitives";
import { TopBar } from "./TopBar";

const STEP_TITLES = ["The Developer", "The Journey", "The Arsenal", "The Craft"];
const NUMERALS = ["I", "II", "III", "IV"];

const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.25 } },
  exit: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
};
const rise = {
  hidden: { opacity: 0, y: 16, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE_OUT } },
  exit: { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.3 } },
};

function ProfileStep() {
  return (
    <>
      <motion.h2 variants={rise} className="font-display text-3xl tracking-[0.04em] text-mist-50 sm:text-4xl">
        {profile.name}
      </motion.h2>
      <motion.p variants={rise} className="mt-2 font-serif text-xl italic text-gold-300">
        {profile.title} · {profile.location}
      </motion.p>
      <motion.p variants={rise} className="mt-6 text-[15px] leading-relaxed text-mist-300">
        {profile.summary}
      </motion.p>
      <motion.div variants={rise} className="mt-8 grid grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="border-l border-gold-400/30 pl-4">
            <div className="font-display text-3xl text-gold-300">{s.value}</div>
            <div className="mt-1 text-[11px] uppercase leading-snug tracking-[0.18em] text-mist-500">{s.label}</div>
          </div>
        ))}
      </motion.div>
    </>
  );
}

function JourneyStep() {
  return (
    <div className="space-y-8">
      <ol className="relative space-y-6 border-l border-gold-400/20 pl-6">
        {experience.map((e) => (
          <motion.li key={`${e.company}-${e.period}`} variants={rise} className="relative">
            <span className="absolute -left-[29px] top-1.5 h-2 w-2 rotate-45 border border-gold-400 bg-forest-900" />
            <div className="text-[11px] uppercase tracking-[0.3em] text-gold-400/80">{e.period}</div>
            <div className="mt-1 font-display text-lg tracking-[0.04em] text-mist-50">{e.role}</div>
            <div className="font-serif text-base italic text-mist-300">{e.company}</div>
            <p className="mt-2 text-sm leading-relaxed text-mist-300/90">{e.summary}</p>
          </motion.li>
        ))}
      </ol>
      <motion.div variants={rise} className="border-t border-gold-400/20 pt-5">
        <div className="text-[10px] uppercase tracking-[0.35em] text-mist-500">Education</div>
        <div className="mt-2 font-display text-lg tracking-[0.04em] text-mist-50">{profile.education.degree}</div>
        <div className="font-serif text-base italic text-mist-300">{profile.education.school}</div>
        <div className="mt-1 text-[11px] uppercase tracking-[0.3em] text-gold-400/80">{profile.education.period}</div>
      </motion.div>
    </div>
  );
}

function ArsenalStep() {
  const categories = Array.from(new Set(skills.map((s) => s.category))) as SkillCategory[];
  return (
    <>
      <motion.p variants={rise} className="text-[15px] leading-relaxed text-mist-300">
        Each runestone in the sanctum holds a tool I rely on daily — from typed languages to the infrastructure that ships them.
      </motion.p>
      <div className="mt-6 space-y-4">
        {categories.map((c) => (
          <motion.div key={c} variants={rise}>
            <div className="text-[10px] uppercase tracking-[0.35em] text-mist-500">{c}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {skills
                .filter((s) => s.category === c)
                .map((s) => (
                  <span
                    key={s.name}
                    title={s.note}
                    className="border border-gold-400/25 bg-gold-500/5 px-3 py-1 text-[13px] text-mist-100"
                  >
                    {s.name}
                  </span>
                ))}
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}

function CraftStep() {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {expertise.map((x) => (
        <motion.div key={x.title} variants={rise} className="border-t border-gold-400/25 pt-4">
          <div className="flex items-center gap-2 font-display text-[15px] tracking-[0.06em] text-gold-300">
            <Diamond />
            {x.title}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-mist-300">{x.description}</p>
        </motion.div>
      ))}
    </div>
  );
}

const STEPS = [ProfileStep, JourneyStep, ArsenalStep, CraftStep];

export function AboutPanel() {
  const step = useGameStore((s) => s.aboutStep);
  const setStep = useGameStore((s) => s.setAboutStep);
  const startExploring = useGameStore((s) => s.startExploring);
  const isTouch = useGameStore((s) => s.isTouch);
  const Step = STEPS[step];
  const last = step === ABOUT_STEPS - 1;

  const start = () => {
    if (!isTouch) requestPointerLock();
    startExploring();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGameStore.getState();
      if (e.key === "ArrowRight") s.setAboutStep(s.aboutStep + 1);
      if (e.key === "ArrowLeft") s.setAboutStep(s.aboutStep - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <motion.section
      className="pointer-events-none absolute inset-0 z-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.8 } }}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/30 to-transparent" />
      <TopBar onBack={() => useGameStore.getState().setPhase("intro")} />

      <div className="relative flex h-full items-center px-4 pt-16 sm:px-12 lg:px-20">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0, transition: { duration: 1, delay: 0.5, ease: EASE_OUT } }}
          className="panel pointer-events-auto relative w-full max-w-xl p-6 sm:p-10"
        >
          <div className="flex items-center justify-between">
            <Eyebrow>
              Chapter {NUMERALS[step]} · {STEP_TITLES[step]}
            </Eyebrow>
            <span className="font-display text-xs tracking-[0.3em] text-mist-500">
              {step + 1}/{ABOUT_STEPS}
            </span>
          </div>

          <div className="scrollbar-thin mt-7 max-h-[52vh] min-h-[280px] overflow-y-auto pr-1">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial="hidden" animate="show" exit="exit" variants={list}>
                <Step />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {NUMERALS.map((n, i) => (
                <button
                  key={n}
                  onClick={() => setStep(i)}
                  aria-label={`Chapter ${n}`}
                  className={`h-8 w-8 font-display text-[11px] tracking-widest transition-colors ${
                    i === step ? "border border-gold-400/60 text-gold-300" : "text-mist-500 hover:text-mist-100"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            {last ? (
              <GameButton onClick={start}>
                Start exploring
                {Icons.arrowRight}
              </GameButton>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={start}
                  className="text-[11px] uppercase tracking-[0.3em] text-mist-500 transition-colors hover:text-gold-300"
                >
                  Skip
                </button>
                <GameButton onClick={() => setStep(step + 1)}>
                  Continue
                  {Icons.arrowRight}
                </GameButton>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}
