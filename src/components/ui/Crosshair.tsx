"use client";

import { useEffect, useRef } from "react";
import { runtime } from "@/lib/runtime";

const R = 22;
const CIRC = 2 * Math.PI * R;

/** Custom crosshair driven by rAF so drawing the bow never re-renders React. */
export function Crosshair() {
  const ticks = useRef<HTMLDivElement>(null);
  const arc = useRef<SVGCircleElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const draw = runtime.bow.draw;
      const ready = runtime.bow.ready;
      const spread = 16 - draw * 10;
      if (ticks.current) {
        ticks.current.style.setProperty("--spread", `${spread}px`);
        ticks.current.style.opacity = ready ? `${0.55 + draw * 0.45}` : "0.25";
      }
      if (arc.current) {
        arc.current.style.strokeDashoffset = `${CIRC * (1 - draw)}`;
        arc.current.style.opacity = draw > 0.01 ? "1" : "0";
        arc.current.style.stroke = draw > 0.98 ? "#f4e3b5" : "#d9bd7a";
      }
      if (dot.current) dot.current.style.transform = `translate(-50%, -50%) scale(${draw > 0.98 ? 1.6 : 1})`;
      const since = performance.now() - runtime.hud.hitMarkerAt;
      const hitVisible = since < 450;
      if (marker.current) {
        marker.current.style.opacity = hitVisible ? `${1 - since / 450}` : "0";
        marker.current.style.transform = `translate(-50%, -50%) scale(${1 + since / 900}) rotate(45deg)`;
      }
      if (label.current) {
        const show = since < 900 && runtime.hud.bullseye;
        label.current.style.opacity = show ? `${1 - Math.max(0, since - 500) / 400}` : "0";
        label.current.style.transform = `translate(-50%, ${-since * 0.02}px)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-30" aria-hidden>
      <svg width="60" height="60" viewBox="0 0 60 60" className="absolute -translate-x-1/2 -translate-y-1/2 -rotate-90">
        <circle cx="30" cy="30" r={R} fill="none" stroke="rgba(244,241,234,0.12)" strokeWidth="1" />
        <circle
          ref={arc}
          cx="30"
          cy="30"
          r={R}
          fill="none"
          strokeWidth="1.5"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC}
          style={{ transition: "opacity 0.2s" }}
        />
      </svg>
      <div ref={ticks} className="absolute" style={{ ["--spread" as string]: "16px" }}>
        <span className="absolute h-[1.5px] w-2.5 -translate-y-1/2 bg-mist-50" style={{ left: "var(--spread)" }} />
        <span className="absolute h-[1.5px] w-2.5 -translate-y-1/2 bg-mist-50" style={{ right: "var(--spread)" }} />
        <span className="absolute h-2.5 w-[1.5px] -translate-x-1/2 bg-mist-50" style={{ top: "var(--spread)" }} />
        <span className="absolute h-2.5 w-[1.5px] -translate-x-1/2 bg-mist-50" style={{ bottom: "var(--spread)" }} />
      </div>
      <div
        ref={dot}
        className="absolute h-1 w-1 rounded-full bg-gold-300 shadow-[0_0_6px_rgba(236,217,164,0.9)] transition-transform"
        style={{ transform: "translate(-50%, -50%)" }}
      />
      <div ref={marker} className="absolute h-7 w-7 border-2 border-gold-300 opacity-0" />
      <div
        ref={label}
        className="absolute -top-14 whitespace-nowrap font-display text-sm tracking-[0.4em] text-gold-300 text-glow opacity-0"
      >
        BULLSEYE
      </div>
    </div>
  );
}
