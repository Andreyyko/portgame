"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useGameStore } from "@/store/gameStore";

/** Pre-compiles shaders, then signals readiness after a few rendered frames. */
export function SceneReady() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frames = useRef(0);
  const compiled = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        gl.compile(scene, camera);
      }
      if (!cancelled) compiled.current = true;
    };
    void run();
    // Phones / weak GPUs can stall on compile — don't leave the loader at 0 forever.
    const failsafe = window.setTimeout(() => {
      if (!cancelled) {
        compiled.current = true;
        useGameStore.getState().setSceneReady();
      }
    }, 10000);
    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
    };
  }, [gl, scene, camera]);

  useFrame(() => {
    if (!compiled.current || useGameStore.getState().sceneReady) return;
    frames.current++;
    if (frames.current > 4) useGameStore.getState().setSceneReady();
  });

  return null;
}
