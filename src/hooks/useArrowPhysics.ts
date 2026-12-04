"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { stepArrows, type HitInfo } from "@/lib/arrowPhysics";
import { sound } from "@/lib/audio";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";

const DUST = new THREE.Color("#b49a72");
const UP = new THREE.Vector3(0, 1, 0);

/** Steps arrow physics each frame and turns collisions into game events. */
export function useArrowPhysics() {
  const pendingOpen = useRef<ReturnType<typeof setTimeout> | null>(null);
  const paused = useGameStore((s) => s.paused);
  const phase = useGameStore((s) => s.phase);

  useEffect(() => {
    if (paused || phase !== "game") {
      if (pendingOpen.current) {
        clearTimeout(pendingOpen.current);
        pendingOpen.current = null;
      }
    }
  }, [paused, phase]);

  useFrame((state, delta) => {
    const s = useGameStore.getState();
    if (s.phase !== "game" || s.paused) return;
    const dt = Math.min(delta, 1 / 30);
    const time = state.clock.elapsedTime;
    runtime.clock = time;

    stepArrows(dt, time, {
      onTargetHit: ({ target, point, normal, bullseye }: HitInfo) => {
        runtime.targetHitAt.set(target.id, time);
        runtime.impacts.push({ point, normal, color: target.accent.clone(), strength: bullseye ? 1.6 : 1 });
        runtime.camera.shake = Math.max(runtime.camera.shake, bullseye ? 0.45 : 0.28);
        runtime.hud.hitMarkerAt = performance.now();
        runtime.hud.bullseye = bullseye;
        sound.playHit(bullseye);

        // Practice / breakable targets score points instead of opening projects.
        if (target.opensProject === false) {
          const points = bullseye ? 100 : 40;
          const now = performance.now();
          const fresh = now - runtime.hud.lastScoreAt < 3500;
          runtime.hud.streak = fresh ? runtime.hud.streak + 1 : 1;
          runtime.hud.bestStreak = Math.max(runtime.hud.bestStreak, runtime.hud.streak);
          runtime.hud.score += points * Math.min(5, runtime.hud.streak);
          runtime.hud.lastPoints = points * Math.min(5, runtime.hud.streak);
          runtime.hud.lastScoreAt = now;
          return;
        }

        const isNew = useGameStore.getState().registerHit(target.id);
        if (isNew) sound.playDiscover();

        if (pendingOpen.current) clearTimeout(pendingOpen.current);
        pendingOpen.current = setTimeout(
          () => {
            pendingOpen.current = null;
            const st = useGameStore.getState();
            if (st.phase === "game" && !st.paused && !st.activeProjectId) {
              st.openProject(target.id);
            }
          },
          isNew ? 1150 : 650,
        );
      },
      onGroundHit: (point) => {
        runtime.impacts.push({ point, normal: UP, color: DUST, strength: 0.35 });
        sound.playGroundHit();
      },
    });
  });
}
