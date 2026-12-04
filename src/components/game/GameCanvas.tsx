"use client";

import { Canvas } from "@react-three/fiber";
import { useState } from "react";
import * as THREE from "three";
import { useGameStore } from "@/store/gameStore";
import { GameWorld } from "./GameWorld";

export default function GameCanvas() {
  const quality = useGameStore((s) => s.quality);
  const [dpr] = useState(() =>
    Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, quality === "high" ? 1.25 : 1),
  );

  return (
    <div id="world" className="fixed inset-0 z-0" style={{ width: "100vw", height: "100dvh" }}>
      <Canvas
        className="!block h-full w-full touch-none"
        style={{ width: "100%", height: "100%", display: "block" }}
        shadows={quality === "high" ? { type: THREE.PCFShadowMap } : false}
        dpr={dpr}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          stencil: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        camera={{ fov: 55, near: 0.15, far: 420, position: [0, 6, 80] }}
        onCreated={({ gl }) => {
          gl.setClearColor("#24352c", 1);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <GameWorld />
      </Canvas>
    </div>
  );
}
