"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { basicVertex, noiseGLSL } from "@/lib/glsl";
import { materials } from "@/lib/materials";
import { damp } from "@/lib/noise";
import { runeCircleTexture } from "@/lib/textures";
import { SHRINE, terrainHeight } from "@/lib/world";
import { totalProjects, useGameStore } from "@/store/gameStore";
import { Flame } from "./Flame";

export const SHRINE_BASE_Y = terrainHeight(SHRINE.x, SHRINE.z);
export const SHRINE_PLATFORM_HEIGHT = 0.62;

const veilFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  ${noiseGLSL}
  void main() {
    vec2 uv = vUv;
    // Arched doorway mask
    float side = smoothstep(0.5, 0.44, abs(uv.x - 0.5));
    float arch = uv.y < 0.62 ? 1.0 : smoothstep(0.5, 0.44, length((uv - vec2(0.5, 0.62)) * vec2(1.0, 1.32)));
    float mask = side * arch * smoothstep(0.0, 0.05, uv.y);

    vec2 p = uv - vec2(0.5, 0.5);
    float r = length(p);
    float a = atan(p.y, p.x);
    float swirl = fbm2(vec2(a * 1.6 + uTime * 0.25 + r * 5.0, r * 5.0 - uTime * 0.6));
    float mist = fbm2(uv * 4.0 + vec2(0.0, -uTime * 0.25));
    float core = smoothstep(0.55, 0.0, r);

    vec3 green = vec3(0.25, 0.6, 0.45);
    vec3 gold = vec3(1.0, 0.78, 0.42);
    vec3 col = mix(green, gold, smoothstep(0.35, 0.75, swirl + core * 0.4));
    float alpha = mask * (0.25 + swirl * 0.55 + core * 0.35) * (0.55 + mist * 0.6) * uIntensity;
    gl_FragColor = vec4(col * alpha * 2.2, alpha);
  }
`;

const beamFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  ${noiseGLSL}
  void main() {
    float edge = pow(sin(vUv.x * 3.14159), 3.0);
    float fade = smoothstep(1.0, 0.1, vUv.y) * smoothstep(0.0, 0.05, vUv.y);
    float n = 0.6 + vnoise(vec2(vUv.x * 6.0, vUv.y * 4.0 - uTime * 0.8)) * 0.5;
    float a = edge * fade * n * uOpacity;
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.5) * a * 2.0, a);
  }
`;

export function Shrine() {
  const m = materials();
  const discovered = useGameStore((s) => s.discovered.length);
  const allFound = discovered >= totalProjects;
  const shadows = useGameStore((s) => s.quality === "high");

  const veil = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: basicVertex,
        fragmentShader: veilFragment,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.6 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const beam = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: basicVertex,
        fragmentShader: beamFragment,
        uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const runeMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: runeCircleTexture(),
        color: new THREE.Color("#e8c27a").multiplyScalar(2),
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  const runes = useRef<THREE.Mesh>(null);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const target = allFound ? 1.25 : 0.65;
    veil.uniforms.uTime.value = t;
    veil.uniforms.uIntensity.value += (target - veil.uniforms.uIntensity.value) * damp(1.5, dt);
    beam.uniforms.uTime.value = t;
    beam.uniforms.uOpacity.value += ((allFound ? 0.55 : 0) - beam.uniforms.uOpacity.value) * damp(0.8, dt);
    runeMat.opacity = (allFound ? 0.75 : 0.35) + Math.sin(t * 1.5) * 0.1;
    if (runes.current) runes.current.rotation.z = t * 0.05;
    if (light.current) light.current.intensity = (allFound ? 22 : 12) + Math.sin(t * 3.1) * 1.5;
  });

  const H = 5.4;
  const P = SHRINE_PLATFORM_HEIGHT;

  return (
    <group position={[SHRINE.x, SHRINE_BASE_Y, SHRINE.z]}>
      {/* Stepped platform */}
      <mesh material={m.darkStone} position={[0, 0.14, 0]} receiveShadow castShadow={shadows}>
        <cylinderGeometry args={[6.2, 6.6, 0.32, 48]} />
      </mesh>
      <mesh material={m.stone} position={[0, 0.44, 0]} receiveShadow castShadow={shadows}>
        <cylinderGeometry args={[5.1, 5.4, 0.36, 48]} />
      </mesh>
      <mesh ref={runes} material={runeMat} position={[0, P + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 9]} />
      </mesh>

      {/* Portal */}
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, P, 0]}>
          <mesh material={m.darkStone} position={[0, 0.3, 0]} castShadow={shadows}>
            <boxGeometry args={[1.3, 0.6, 1.3]} />
          </mesh>
          <mesh material={m.stone} position={[0, H / 2 + 0.3, 0]} castShadow={shadows} receiveShadow>
            <boxGeometry args={[0.95, H, 0.95]} />
          </mesh>
          <mesh material={m.gold} position={[0, H * 0.62, 0.48]}>
            <boxGeometry args={[0.5, 0.06, 0.04]} />
          </mesh>
        </group>
      ))}
      <mesh material={m.stone} position={[0, P + H + 0.3, 0]} castShadow={shadows}>
        <torusGeometry args={[2.6, 0.5, 10, 32, Math.PI]} />
      </mesh>
      <mesh material={m.gold} position={[0, P + H + 2.9, 0.12]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.55, 0.55, 0.9]} />
      </mesh>
      <mesh material={veil} position={[0, P + 0.3 + 3.95, 0]}>
        <planeGeometry args={[4.3, 7.9]} />
      </mesh>
      <pointLight ref={light} position={[0, P + 3, 1.2]} color="#ffc983" intensity={12} distance={18} decay={2} />

      {/* Braziers */}
      {[-4.4, 4.4].map((x) => (
        <group key={x} position={[x, P, 2.2]}>
          <mesh material={m.iron} position={[0, 0.55, 0]} castShadow={shadows}>
            <cylinderGeometry args={[0.12, 0.3, 1.1, 8]} />
          </mesh>
          <mesh material={m.iron} position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.48, 0.28, 0.28, 12, 1, true]} />
          </mesh>
          <Flame position={[0, 1.12, 0]} scale={1.15} />
          <pointLight position={[0, 1.8, 0]} color="#ff9a4d" intensity={6} distance={9} decay={2} />
        </group>
      ))}

      {/* Standing runestones */}
      {Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI * 0.15 + (i / 6) * Math.PI * 0.7 + Math.PI;
        const r = 7.6;
        return (
          <mesh
            key={i}
            material={m.darkStone}
            position={[Math.cos(a) * r, 0.9, Math.sin(a) * r]}
            rotation={[0.05 * (i % 2 ? 1 : -1), -a, 0.04 * i]}
            castShadow={shadows}
          >
            <boxGeometry args={[0.7, 2 + (i % 3) * 0.5, 0.35]} />
          </mesh>
        );
      })}

      {/* Guiding beam, visible once every project is discovered */}
      <mesh material={beam} position={[0, 30, 0]}>
        <cylinderGeometry args={[1.6, 1.6, 60, 24, 1, true]} />
      </mesh>
    </group>
  );
}
