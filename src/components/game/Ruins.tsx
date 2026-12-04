"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createRng } from "@/lib/noise";
import { materials } from "@/lib/materials";
import { FALLEN_COLUMNS, PILLARS, terrainHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";

function pillarGeometry(h: number, broken: boolean, seed: number) {
  const rng = createRng(seed);
  const shaft = new THREE.CylinderGeometry(0.46, 0.52, h, 16, Math.max(4, Math.round(h * 3)));
  shaft.translate(0, h / 2 + 0.35, 0);
  const pos = shaft.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    // Fluting
    const flute = 1 - Math.pow(Math.abs(Math.sin(a * 8)), 6) * 0.06;
    // Erosion
    const erosion = 1 - rng() * 0.035;
    let ny = y;
    if (broken && y > h * 0.6 + 0.35) {
      ny = y - rng() * 0.45 - Math.max(0, Math.sin(a * 2 + seed)) * 0.5;
    }
    pos.setXYZ(i, x * flute * erosion, ny, z * flute * erosion);
  }
  shaft.computeVertexNormals();
  return shaft;
}

function Pillar({ x, z, h, broken, tilt, seed }: (typeof PILLARS)[number] & { seed: number }) {
  const geo = useMemo(() => pillarGeometry(h, broken, seed), [h, broken, seed]);
  useEffect(() => () => geo.dispose(), [geo]);
  const m = materials();
  const shadows = useGameStore((s) => s.quality === "high");
  const y = terrainHeight(x, z);
  return (
    <group position={[x, y - 0.1, z]} rotation={[tilt, seed, tilt * 0.5]}>
      <mesh material={m.darkStone} position={[0, 0.18, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[1.45, 0.45, 1.45]} />
      </mesh>
      <mesh geometry={geo} material={m.stone} castShadow={shadows} receiveShadow />
      {!broken && (
        <mesh material={m.darkStone} position={[0, h + 0.55, 0]} castShadow={shadows}>
          <boxGeometry args={[1.35, 0.38, 1.35]} />
        </mesh>
      )}
    </group>
  );
}

function FallenColumn({ x, z, rot, len }: (typeof FALLEN_COLUMNS)[number]) {
  const shadows = useGameStore((s) => s.quality === "high");
  const m = materials();
  const y = terrainHeight(x, z);
  return (
    <group position={[x, y + 0.32, z]} rotation={[0, rot, 0]}>
      <mesh material={m.stone} rotation={[0, 0, Math.PI / 2]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.44, 0.48, len, 16]} />
      </mesh>
      <mesh
        material={m.stone}
        position={[len / 2 + 0.9, -0.05, 0.25]}
        rotation={[0.3, 0.4, Math.PI / 2 + 0.15]}
        castShadow={shadows}
      >
        <cylinderGeometry args={[0.44, 0.46, 1.1, 16]} />
      </mesh>
    </group>
  );
}

/** Broken archway framing the western side of the clearing. */
function Archway() {
  const shadows = useGameStore((s) => s.quality === "high");
  const m = materials();
  const x = -20.5;
  const z = -12;
  const y = terrainHeight(x, z);
  return (
    <group position={[x, y - 0.1, z]} rotation={[0, Math.PI / 2.4, 0]}>
      {[-2, 2].map((px) => (
        <mesh key={px} material={m.stone} position={[px, 2.2, 0]} castShadow={shadows} receiveShadow>
          <boxGeometry args={[0.9, 4.4, 0.9]} />
        </mesh>
      ))}
      <mesh material={m.stone} position={[0, 4.4, 0]} castShadow={shadows}>
        <torusGeometry args={[2, 0.42, 8, 24, Math.PI * 0.78]} />
      </mesh>
      <mesh material={m.darkStone} position={[2.6, 0.25, 1.4]} rotation={[0.2, 0.5, 0.1]} castShadow={shadows}>
        <boxGeometry args={[0.8, 0.5, 0.7]} />
      </mesh>
    </group>
  );
}

export function Ruins() {
  return (
    <group>
      {PILLARS.map((p, i) => (
        <Pillar key={i} {...p} seed={i * 13 + 1} />
      ))}
      {FALLEN_COLUMNS.map((c, i) => (
        <FallenColumn key={i} {...c} />
      ))}
      <Archway />
    </group>
  );
}
