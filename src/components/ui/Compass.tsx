"use client";

import { useEffect, useMemo, useRef } from "react";
import { projects } from "@/data/projects";
import { resolveTargetPositions, PRACTICE_RANGE, SHRINE } from "@/lib/world";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";

type Waypoint = { id: string; label: string; x: number; z: number };

/** Tiny compass that points toward shrine / practice / next portal. */
export function Compass() {
  const needle = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const distEl = useRef<HTMLDivElement>(null);
  const discovered = useGameStore((s) => s.discovered);

  const waypoints = useMemo<Waypoint[]>(() => {
    const positions = resolveTargetPositions(projects);
    const portals = projects
      .filter((p) => !!p.githubUrl && !p.liveUrl)
      .map((p) => {
        const i = projects.findIndex((x) => x.id === p.id);
        const [x, z] = positions[i] ?? [0, 0];
        return { id: p.id, label: "Portal", x, z };
      });
    return [
      { id: "shrine", label: "Shrine", x: SHRINE.x, z: SHRINE.z },
      { id: "practice", label: "Practice", x: PRACTICE_RANGE.x, z: PRACTICE_RANGE.z },
      ...portals,
    ];
  }, []);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = runtime.player.position;
      const yaw = runtime.player.yaw;
      // Prefer undiscovered project portals, else nearest landmark.
      const undiscoveredPortals = waypoints.filter(
        (w) => w.label === "Portal" && !discovered.includes(w.id),
      );
      const pool = undiscoveredPortals.length ? undiscoveredPortals : waypoints;
      let best = pool[0];
      let bestD = Infinity;
      for (const w of pool) {
        const d = Math.hypot(w.x - p.x, w.z - p.z);
        if (d < bestD) {
          bestD = d;
          best = w;
        }
      }
      const bearing = Math.atan2(best.x - p.x, best.z - p.z);
      const relative = bearing - yaw;
      if (needle.current) needle.current.style.transform = `rotate(${(relative * 180) / Math.PI}deg)`;
      if (label.current) label.current.textContent = best.label;
      if (distEl.current) distEl.current.textContent = `${Math.round(bestD)}m`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [waypoints, discovered]);

  return (
    <div className="pointer-events-none absolute bottom-36 right-5 z-30 flex flex-col items-center sm:bottom-8 sm:right-8 max-md:bottom-[9.5rem] max-md:right-[7.25rem] max-md:scale-90">
      <div className="relative h-16 w-16 rounded-full border border-gold-400/35 bg-forest-950/70 backdrop-blur-sm">
        <div
          ref={needle}
          className="absolute inset-0 transition-transform duration-100 ease-out"
          style={{ transform: "rotate(0deg)" }}
        >
          <span className="absolute left-1/2 top-2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-b-[12px] border-x-transparent border-b-gold-300" />
        </div>
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mist-100/80" />
      </div>
      <div ref={label} className="mt-2 font-display text-[10px] tracking-[0.35em] text-gold-300/90">
        Shrine
      </div>
      <div ref={distEl} className="text-[10px] tracking-[0.2em] text-mist-500">
        —
      </div>
    </div>
  );
}
