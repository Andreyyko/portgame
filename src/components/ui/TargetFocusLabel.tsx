"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { getProject, projects } from "@/data/projects";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";
import { EASE_OUT } from "./primitives";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

interface LabelState {
  id: string;
  x: number;
  y: number;
}

/** DOM label for the focused target — kept outside R3F to avoid drei Html root races. */
export function TargetFocusLabel() {
  const phase = useGameStore((s) => s.phase);
  const paused = useGameStore((s) => s.paused);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const discovered = useGameStore((s) => s.discovered);
  const tracking = phase === "game" && !paused && !activeProjectId;
  const [label, setLabel] = useState<LabelState | null>(null);

  useEffect(() => {
    if (!tracking) return;
    let raf = 0;
    const tick = () => {
      const src = runtime.hud.focusLabel;
      setLabel((prev) => {
        if (!src.visible || !src.id) return null;
        if (prev && prev.id === src.id && Math.abs(prev.x - src.x) < 0.0005 && Math.abs(prev.y - src.y) < 0.0005) {
          return prev;
        }
        return { id: src.id, x: src.x, y: src.y };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tracking]);

  const shown = tracking ? label : null;
  const project = getProject(shown?.id ?? null);
  const practice = shown?.id ? runtime.targets.get(shown.id) : null;
  const isPractice = !!practice && practice.opensProject === false;
  const index = project ? projects.findIndex((p) => p.id === project.id) : -1;
  const title = project?.title ?? practice?.label ?? null;
  const show = !!shown && !!title;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key={shown!.id}
          className="pointer-events-none absolute left-0 top-0 z-30 -translate-x-1/2 -translate-y-[110%] text-center"
          style={{
            left: `${(shown!.x * 0.5 + 0.5) * 100}%`,
            top: `${(-shown!.y * 0.5 + 0.5) * 100}%`,
          }}
          initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
        >
          <div className="font-display text-[11px] tracking-[0.4em] text-gold-400/90">
            {isPractice ? "PRACTICE" : (ROMAN[index] ?? index + 1)}
          </div>
          <div className="mt-1 font-display text-2xl tracking-[0.08em] text-mist-50 text-glow">{title}</div>
          <div className="mx-auto mt-2 h-px w-24 bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
          <div className="mt-2 text-[10px] uppercase tracking-[0.3em] text-mist-300">
            {isPractice
              ? "Shoot for points · Keep the streak"
              : discovered.includes(shown!.id)
                ? "Discovered · Shoot to revisit"
                : "Shoot to reveal"}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
