"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { spawnArrow } from "@/lib/arrowPhysics";
import { sound } from "@/lib/audio";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";

export const DRAW_TIME = 0.85;
export const RELOAD_TIME = 0.55;
const MIN_POWER = 0.14;

const dir = new THREE.Vector3();
const origin = new THREE.Vector3();

/** Hold-to-draw / release-to-shoot logic. Visuals read `runtime.bow`. */
export function useBowMechanics() {
  const camera = useThree((s) => s.camera);
  const drawing = useRef(false);

  useFrame((state, delta) => {
    const s = useGameStore.getState();
    const bow = runtime.bow;
    const time = state.clock.elapsedTime;
    const dt = Math.min(delta, 1 / 30);
    const playing = s.phase === "game" && !s.paused && !s.activeProjectId && !runtime.input.blocked;

    if (!bow.ready && time >= bow.readyAt) bow.ready = true;

    if (playing && runtime.input.drawHeld && bow.ready) {
      if (!drawing.current) {
        drawing.current = true;
        sound.startDraw();
      }
      // Fast at first, then heavier as the limbs load up.
      bow.draw = Math.min(1, bow.draw + (dt / DRAW_TIME) * (1.35 - bow.draw * 0.7));
      return;
    }

    if (drawing.current) {
      drawing.current = false;
      if (playing && bow.draw >= MIN_POWER) {
        camera.getWorldDirection(dir);
        origin.copy(camera.position).addScaledVector(dir, 0.35);
        origin.y -= 0.04;
        spawnArrow(origin, dir, bow.draw, time);
        sound.playRelease(bow.draw);
        runtime.camera.recoil = 0.01 + bow.draw * 0.022;
        runtime.camera.fovPunch = 1.5 + bow.draw * 3;
        runtime.camera.shake = Math.max(runtime.camera.shake, 0.18 * bow.draw);
        bow.ready = false;
        bow.readyAt = time + RELOAD_TIME;
        bow.releasedAt = time;
        bow.draw = 0;
        return;
      }
      sound.stopDraw();
    }
    // Ease the string back when a draw is cancelled.
    if (bow.draw > 0) bow.draw = Math.max(0, bow.draw - dt * 4);
  });
}
