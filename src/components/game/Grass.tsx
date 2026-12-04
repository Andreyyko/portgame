"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createRng, fbm } from "@/lib/noise";
import { clearingDistance, pathMask, SANCTUM, SHRINE, terrainHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";

const BLADE_HEIGHT = 0.6;

function bladeGeometry() {
  const geo = new THREE.PlaneGeometry(0.07, BLADE_HEIGHT, 1, 4);
  geo.translate(0, BLADE_HEIGHT / 2, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color("#1a2818");
  const tip = new THREE.Color("#6f7a3c");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / BLADE_HEIGHT;
    pos.setX(i, pos.getX(i) * (1 - t * 0.92));
    pos.setZ(i, t * t * 0.08);
    c.copy(base).lerp(tip, Math.pow(t, 1.4));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const normals = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0.25);
  return geo;
}

export function Grass() {
  const quality = useGameStore((s) => s.quality);
  const count = quality === "high" ? 42000 : 4000;
  const geometry = useMemo(() => bladeGeometry(), []);
  const time = useMemo(() => ({ value: 0 }), []);

  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.85,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
          float t = position.y / ${BLADE_HEIGHT.toFixed(2)};
          float gust = sin(uTime * 0.6 + ip.x * 0.05 - ip.z * 0.04) * 0.5 + 0.5;
          float w = sin(uTime * 1.8 + ip.x * 0.45 + ip.z * 0.3) * (0.35 + gust * 0.65);
          transformed.x += w * t * t * 0.16;
          transformed.z += (w * 0.5 + gust * 0.4) * t * t * 0.12;`,
        );
    };
    m.customProgramCacheKey = () => "grass";
    return m;
  }, [time]);

  useEffect(() => () => (geometry.dispose(), material.dispose()), [geometry, material]);

  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    // Hide until matrices are written — default identity instances pile up at origin as black slabs.
    mesh.count = 0;
    const rng = createRng(2024);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 6) {
      const x = (rng() - 0.5) * 56;
      const z = -5 + (rng() - 0.5) * 84;
      const d = clearingDistance(x, z);
      if (d > 1.12) continue;
      if (pathMask(x, z) > 0.25 + rng() * 0.3) continue;
      if (Math.hypot(x - SANCTUM.x, z - SANCTUM.z) < 4.6) continue;
      if (Math.hypot(x - SHRINE.x, z - SHRINE.z) < 5.2) continue;
      const clump = fbm(x * 0.12, z * 0.12, 2) * 0.5 + 0.5;
      if (rng() > 0.25 + clump * 0.9) continue;
      p.set(x, terrainHeight(x, z) - 0.02, z);
      e.set((rng() - 0.5) * 0.3, rng() * Math.PI * 2, (rng() - 0.5) * 0.3);
      q.setFromEuler(e);
      const h = 0.45 + clump * 0.7 + rng() * 0.45;
      s.set(1 + rng() * 0.6, h, 1);
      m.compose(p, q, s);
      mesh.setMatrixAt(placed, m);
      const v = 0.7 + rng() * 0.5;
      c.setRGB(v * (0.95 + clump * 0.15), v, v * 0.85);
      mesh.setColorAt(placed, c);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count]);

  useFrame((state) => {
    time.value = state.clock.elapsedTime;
  });

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, count]}
      // Start at 0 so the first paint never draws 40k identity blades at the origin.
      count={0}
      receiveShadow={quality === "high"}
      frustumCulled={false}
    />
  );
}
