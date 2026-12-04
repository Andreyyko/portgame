"use client";

import { useEffect, useRef } from "react";
import { runtime } from "@/lib/runtime";

/** Lightweight score HUD for the practice range — rAF-driven, no React churn. */
export function PracticeScore() {
  const root = useRef<HTMLDivElement>(null);
  const score = useRef<HTMLSpanElement>(null);
  const streak = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const hud = runtime.hud;
      const since = performance.now() - hud.lastScoreAt;
      const active = hud.score > 0 || since < 4000;
      if (root.current) root.current.style.opacity = active ? "1" : "0";
      if (score.current) score.current.textContent = String(hud.score);
      if (streak.current) {
        streak.current.textContent = hud.streak > 1 ? `×${hud.streak}` : "";
        streak.current.style.opacity = hud.streak > 1 ? "1" : "0";
      }
      if (pop.current) {
        const show = since < 900;
        pop.current.style.opacity = show ? `${1 - since / 900}` : "0";
        pop.current.textContent = show ? `+${hud.lastPoints}` : "";
        pop.current.style.transform = `translateY(${-since * 0.02}px)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={root}
      className="pointer-events-none absolute bottom-40 left-1/2 z-30 -translate-x-1/2 text-center opacity-0 transition-opacity duration-500 sm:bottom-28"
      aria-hidden
    >
      <div className="text-[10px] uppercase tracking-[0.4em] text-gold-400/80">Practice range</div>
      <div className="mt-1 flex items-baseline justify-center gap-3">
        <span ref={score} className="font-display text-3xl tracking-[0.08em] text-mist-50 text-glow">
          0
        </span>
        <span ref={streak} className="font-display text-lg text-gold-300 opacity-0" />
      </div>
      <span ref={pop} className="absolute left-1/2 top-0 -translate-x-1/2 font-display text-sm tracking-[0.2em] text-gold-300 opacity-0" />
    </div>
  );
}
