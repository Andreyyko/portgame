"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { getProject, projects } from "@/data/projects";
import { totalProjects, useGameStore } from "@/store/gameStore";
import { ControlsGuide } from "./ControlsGuide";
import { Crosshair } from "./Crosshair";
import { Compass } from "./Compass";
import { PracticeScore } from "./PracticeScore";
import { TargetFocusLabel } from "./TargetFocusLabel";
import { EASE_OUT, IconButton, Icons } from "./primitives";

function Objective() {
  const discovered = useGameStore((s) => s.discovered);
  const allFound = discovered.length >= totalProjects;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.8, delay: 0.3, ease: EASE_OUT } }}
      className="pointer-events-none absolute left-5 top-5 z-30 sm:left-8 sm:top-7"
    >
      <div className="text-[10px] uppercase tracking-[0.42em] text-gold-400/80">Current objective</div>
      <AnimatePresence mode="wait">
        <motion.div
          key={allFound ? "shrine" : "discover"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="mt-1.5 font-display text-[15px] tracking-[0.08em] text-mist-50 text-glow sm:text-lg"
        >
          {allFound ? "Seek the Ancient Shrine" : `Discover my projects — ${discovered.length}/${totalProjects}`}
        </motion.div>
      </AnimatePresence>
      <div className="mt-2.5 flex max-w-[280px] flex-wrap gap-1.5">
        {projects.map((p) => {
          const found = discovered.includes(p.id);
          return (
            <motion.span
              key={p.id}
              animate={{ scale: found ? [1, 1.6, 1] : 1 }}
              transition={{ duration: 0.6 }}
              className={`h-2 w-2 rotate-45 border ${found ? "border-gold-300 bg-gold-300 shadow-[0_0_8px_rgba(236,217,164,0.8)]" : "border-mist-100/30"}`}
              title={p.title}
            />
          );
        })}
      </div>
      {!allFound && (
        <div className="mt-2 font-serif text-sm italic text-mist-300">Practice range to the east · Portals await west.</div>
      )}
      {allFound && (
        <div className="mt-2 font-serif text-sm italic text-mist-300">Follow the beam of light to the north.</div>
      )}
    </motion.div>
  );
}

function DiscoveryToast() {
  const last = useGameStore((s) => s.lastDiscovery);
  return last ? <Toast key={last.at} id={last.id} /> : null;
}

function Toast({ id }: { id: string }) {
  const count = useGameStore((s) => s.discovered.length);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 2600);
    return () => clearTimeout(t);
  }, []);

  const project = getProject(id);
  return (
    <AnimatePresence>
      {visible && project && (
        <motion.div
          key={project.id}
          initial={{ opacity: 0, y: -20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE_OUT } }}
          exit={{ opacity: 0, y: -10, transition: { duration: 0.4 } }}
          className="pointer-events-none absolute left-1/2 top-[18%] z-30 -translate-x-1/2 text-center"
        >
          <div className="text-[10px] uppercase tracking-[0.5em] text-gold-400">Project discovered · {count}/{totalProjects}</div>
          <div className="mt-2 font-display text-3xl tracking-[0.06em] text-mist-50 text-glow sm:text-4xl">{project.title}</div>
          <div className="mx-auto mt-3 h-px w-40 bg-gradient-to-r from-transparent via-gold-300 to-transparent" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ContextHint() {
  const nearShrine = useGameStore((s) => s.nearShrine);
  const isTouch = useGameStore((s) => s.isTouch);
  const openContact = useGameStore((s) => s.openContact);
  return (
    <AnimatePresence>
      {nearShrine && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className={`absolute left-1/2 z-30 -translate-x-1/2 ${isTouch ? "bottom-[32%]" : "bottom-[16%]"}`}
        >
          {isTouch ? (
            <button
              onClick={openContact}
              className="panel pointer-events-auto px-6 py-3 font-display text-xs tracking-[0.3em] text-gold-300"
            >
              READ THE INSCRIPTION
            </button>
          ) : (
            <div className="panel flex items-center gap-3 px-5 py-2.5 text-xs text-mist-100">
              <kbd className="border border-gold-400/50 px-2 py-0.5 font-display text-gold-300">E</kbd>
              <span className="tracking-[0.2em] uppercase">Read the inscription</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function GameHUD() {
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const showControls = useGameStore((s) => s.showControls);
  const setShowControls = useGameStore((s) => s.setShowControls);
  const setPaused = useGameStore((s) => s.setPaused);
  const exitToPortfolio = useGameStore((s) => s.exitToPortfolio);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const paused = useGameStore((s) => s.paused);
  const hideAll = !!activeProjectId;

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-[60]"
      initial={{ opacity: 0 }}
      animate={{ opacity: hideAll ? 0 : 1, transition: { duration: 0.5 } }}
      exit={{ opacity: 0 }}
    >
      {!paused && <Crosshair />}
      {!paused && <TargetFocusLabel />}
      {!paused && <PracticeScore />}
      {!paused && <Compass />}
      <Objective />
      <DiscoveryToast />
      <ContextHint />
      <ControlsGuide />

      <div className="pointer-events-auto absolute right-5 top-5 z-30 flex gap-2 sm:right-8 sm:top-7">
        <IconButton label="Controls (H)" onClick={() => setShowControls(!showControls)} active={showControls}>
          {Icons.help}
        </IconButton>
        <IconButton label={soundEnabled ? "Mute (M)" : "Unmute (M)"} onClick={toggleSound} active={soundEnabled}>
          {Icons.sound(soundEnabled)}
        </IconButton>
        <IconButton label="Pause (Esc)" onClick={() => setPaused(true)}>
          {Icons.pause}
        </IconButton>
        <IconButton label="Back to portfolio" onClick={exitToPortfolio}>
          {Icons.exit}
        </IconButton>
      </div>
    </motion.div>
  );
}
