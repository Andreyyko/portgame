"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { getProject, projects } from "@/data/projects";
import { requestPointerLock } from "@/lib/pointerLock";
import { useGameStore } from "@/store/gameStore";
import type { Project } from "@/types/project";
import { Diamond, EASE_OUT, GameButton, GameLink, Icons } from "./primitives";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const column = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.35 } },
};
const rise = {
  hidden: { opacity: 0, y: 18, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE_OUT } },
};

function Showcase({ project, onClose, inGame }: { project: Project; onClose: () => void; inGame: boolean }) {
  const index = projects.findIndex((p) => p.id === project.id);
  const [image, setImage] = useState(0);
  const img = project.images[image];

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-stretch"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.5 } }}
      exit={{ opacity: 0, transition: { duration: 0.45, delay: 0.1 } }}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/65 to-black/90 backdrop-blur-[3px]" onClick={onClose} />
      <motion.div
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3"
        style={{ background: `radial-gradient(ellipse at 20% 50%, ${project.accent}22, transparent 70%)` }}
      />

      <div className="scrollbar-thin relative mx-auto flex w-full max-w-[1500px] flex-col gap-8 overflow-y-auto px-5 py-16 sm:px-10 lg:flex-row lg:items-center lg:gap-14 lg:overflow-hidden lg:py-10">
        {/* Visual */}
        <div className="relative w-full lg:w-[58%]">
          <motion.div
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)", transition: { duration: 1.1, ease: [0.76, 0, 0.24, 1], delay: 0.15 } }}
            exit={{ clipPath: "inset(0 0 0 100%)", transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] } }}
            className="relative aspect-[16/10] w-full overflow-hidden border border-gold-400/20 bg-forest-900 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={img?.src}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1.0, transition: { duration: 1.6, ease: EASE_OUT } }}
                exit={{ opacity: 0 }}
              >
                {img && (
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover"
                    unoptimized
                    priority
                  />
                )}
              </motion.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          </motion.div>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1, transition: { duration: 1.2, delay: 0.6, ease: EASE_OUT } }}
            className="mt-4 h-px origin-left"
            style={{ background: `linear-gradient(90deg, ${project.accent}, transparent)` }}
          />
          {project.images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {project.images.map((im, i) => (
                <button
                  key={im.src}
                  onClick={() => setImage(i)}
                  className={`relative h-14 w-24 overflow-hidden border ${i === image ? "border-gold-300" : "border-mist-100/15 opacity-60 hover:opacity-100"}`}
                >
                  <Image src={im.src} alt="" fill sizes="96px" className="object-cover" unoptimized />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <motion.div
          variants={column}
          initial="hidden"
          animate="show"
          exit={{ opacity: 0, x: 20, transition: { duration: 0.35 } }}
          className="scrollbar-thin relative w-full lg:max-h-[86vh] lg:w-[42%] lg:overflow-y-auto lg:pr-3"
        >
          <motion.div variants={rise} className="flex items-center gap-3 text-[11px] uppercase tracking-[0.42em] text-gold-400/90">
            <span>Project {NUMERALS[index] ?? index + 1}</span>
            <span className="h-px w-8 bg-gold-400/50" />
            <span className="text-mist-500">{project.year}</span>
          </motion.div>
          <motion.h2 variants={rise} className="mt-4 font-display text-4xl leading-tight tracking-[0.04em] text-mist-50 text-glow sm:text-5xl">
            {project.title}
          </motion.h2>
          <motion.p variants={rise} className="mt-3 font-serif text-2xl italic text-gold-300">
            {project.tagline}
          </motion.p>
          <motion.p variants={rise} className="mt-5 text-[15px] leading-relaxed text-mist-300">
            {project.description}
          </motion.p>

          <motion.div variants={rise} className="mt-6 flex flex-wrap gap-2">
            {project.technologies.map((t) => (
              <span
                key={t}
                className="border px-3 py-1 text-[12px] tracking-wide text-mist-100"
                style={{ borderColor: `${project.accent}55`, background: `${project.accent}12` }}
              >
                {t}
              </span>
            ))}
          </motion.div>

          <motion.div variants={rise} className="mt-7 grid gap-6 border-t border-mist-100/10 pt-6 sm:grid-cols-2">
            <div>
              <div className="text-[10px] uppercase tracking-[0.35em] text-mist-500">My role</div>
              <div className="mt-1.5 font-display text-base tracking-[0.04em] text-mist-50">{project.role}</div>
              <p className="mt-2 text-sm leading-relaxed text-mist-300">{project.contribution}</p>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.35em] text-mist-500">Key achievements</div>
              <ul className="mt-2 space-y-2">
                {project.achievements.map((a) => (
                  <li key={a} className="flex gap-2.5 text-sm text-mist-100">
                    <Diamond className="mt-1.5 shrink-0" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div variants={rise} className="mt-6">
            <div className="text-[10px] uppercase tracking-[0.35em] text-mist-500">Key features</div>
            <ul className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {project.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-sm text-mist-300">
                  <span className="mt-2 h-px w-3 shrink-0 bg-gold-400/70" />
                  {f}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={rise} className="mt-8 flex flex-wrap gap-3">
            {project.liveUrl && (
              <GameLink href={project.liveUrl} target="_blank" rel="noreferrer">
                Visit website
                {Icons.external}
              </GameLink>
            )}
            {project.githubUrl && (
              <GameLink
                variant={project.liveUrl ? "ghost" : "primary"}
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
              >
                {Icons.github}
                View on GitHub
              </GameLink>
            )}
            <GameButton variant="ghost" onClick={onClose}>
              {inGame ? "Continue exploring" : "Close"}
            </GameButton>
          </motion.div>
        </motion.div>
      </div>

      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center border border-mist-100/20 bg-black/40 text-mist-300 transition-colors hover:border-gold-400/50 hover:text-gold-300 sm:right-8 sm:top-7"
      >
        {Icons.close}
      </button>
    </motion.div>
  );
}

export function ProjectModal() {
  const activeId = useGameStore((s) => s.activeProjectId);
  const phase = useGameStore((s) => s.phase);
  const isTouch = useGameStore((s) => s.isTouch);
  const project = getProject(activeId);
  const inGame = phase === "game";

  const close = () => {
    useGameStore.getState().closeProject();
    if (inGame && !isTouch) requestPointerLock();
  };

  useEffect(() => {
    if (!activeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      useGameStore.getState().closeProject();
      if (useGameStore.getState().phase === "game" && !useGameStore.getState().isTouch) {
        requestPointerLock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId]);

  return (
    <AnimatePresence>
      {project && <Showcase key={project.id} project={project} onClose={close} inGame={inGame} />}
    </AnimatePresence>
  );
}
