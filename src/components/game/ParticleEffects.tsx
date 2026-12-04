"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createRng } from "@/lib/noise";
import { terrainHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uBlink;
  attribute vec4 aSeed;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float t = uTime * aSeed.w;
    p.x += sin(t * 0.7 + aSeed.x * 6.28) * 0.9 + sin(t * 0.23 + aSeed.y * 10.0) * 0.6;
    p.y += sin(t * 0.5 + aSeed.y * 6.28) * 0.5;
    p.z += cos(t * 0.6 + aSeed.z * 6.28) * 0.9;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float blink = mix(1.0, pow(sin(uTime * (0.6 + aSeed.x) + aSeed.z * 20.0) * 0.5 + 0.5, 3.0), uBlink);
    vAlpha = blink * smoothstep(60.0, 8.0, -mv.z) * smoothstep(0.3, 1.5, -mv.z);
    gl_PointSize = uSize * (0.5 + aSeed.y) * uPixelRatio * (120.0 / -mv.z);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a * vAlpha;
    gl_FragColor = vec4(uColor * a * uIntensity, a);
  }
`;

function ParticleField({
  count,
  color,
  size,
  blink,
  intensity,
  speed,
  spawn,
}: {
  count: number;
  color: string;
  size: number;
  blink: number;
  intensity: number;
  speed: number;
  spawn: (rng: () => number) => [number, number, number];
}) {
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const rng = createRng(count * 7 + size);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const [x, y, z] = spawn(rng);
      positions.set([x, y, z], i * 3);
      seeds.set([rng(), rng(), rng(), speed * (0.5 + rng())], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    return g;
  }, [count, size, speed, spawn]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: size },
          uBlink: { value: blink },
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: intensity },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [size, blink, color, intensity],
  );

  useEffect(() => () => (geometry.dispose(), material.dispose()), [geometry, material]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime * (reducedMotion ? 0.25 : 1);
    material.uniforms.uPixelRatio.value = dpr;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

const spawnDust = (rng: () => number): [number, number, number] => {
  const x = (rng() - 0.5) * 56;
  const z = -5 + (rng() - 0.5) * 80;
  return [x, terrainHeight(x, z) + 0.3 + rng() * 9, z];
};

const spawnFirefly = (rng: () => number): [number, number, number] => {
  const a = rng() * Math.PI * 2;
  const r = 6 + rng() * 26;
  const x = Math.cos(a) * r * 0.8;
  const z = Math.sin(a) * r - 5;
  return [x, terrainHeight(x, z) + 0.4 + rng() * 2.6, z];
};

export function AmbientParticles() {
  const quality = useGameStore((s) => s.quality);
  const high = quality === "high";
  return (
    <>
      <ParticleField
        count={high ? 600 : 250}
        color="#ffe1b0"
        size={1.1}
        blink={0}
        intensity={0.85}
        speed={0.35}
        spawn={spawnDust}
      />
      <ParticleField
        count={high ? 80 : 40}
        color="#d8f07a"
        size={3.0}
        blink={1}
        intensity={2.4}
        speed={0.5}
        spawn={spawnFirefly}
      />
    </>
  );
}
