"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { basicVertex } from "@/lib/glsl";
import { damp } from "@/lib/noise";
import { registerTarget, runtime } from "@/lib/runtime";
import { terrainHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";
import type { Project } from "@/types/project";
import { VARIANT_COMPONENTS, VARIANT_SPECS } from "./targets/variants";
import type { TargetReaction } from "./targets/types";

const pillarFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float edge = pow(sin(vUv.x * 3.14159), 2.0);
    float fade = smoothstep(1.0, 0.0, vUv.y);
    float a = edge * fade * uOpacity;
    gl_FragColor = vec4(uColor * a * 2.5, a);
  }
`;

const GOLD = new THREE.Color("#e8c77e");
const PILLAR_GEOMETRY = new THREE.CylinderGeometry(1.2, 1.4, 14, 24, 1, true).translate(0, 7, 0);

interface TargetProps {
  project: Project;
  index: number;
  position: [number, number];
  facing: number;
}

export function Target({ project, index, position, facing }: TargetProps) {
  const spec = VARIANT_SPECS[project.target.variant];
  const Variant = VARIANT_COMPONENTS[project.target.variant];
  const shadows = useGameStore((s) => s.quality === "high");
  const discovered = useGameStore((s) => s.discovered.includes(project.id));
  const focused = useGameStore((s) => s.focusTargetId === project.id && s.phase === "game");

  const accent = useMemo(() => new THREE.Color(project.accent), [project.accent]);
  const accentMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: accent.clone().multiplyScalar(0.6),
        emissive: accent,
        emissiveIntensity: 1.2,
        roughness: 0.25,
        metalness: 0.3,
      }),
    [accent],
  );
  const sigilMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: accent.clone().multiplyScalar(3), toneMapped: false }),
    [accent],
  );
  const pillarMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: basicVertex,
        fragmentShader: pillarFragment,
        uniforms: { uColor: { value: accent.clone() }, uOpacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [accent],
  );
  useEffect(() => () => (accentMat.dispose(), sigilMat.dispose(), pillarMat.dispose()), [accentMat, sigilMat, pillarMat]);

  const bodyRef = useRef<THREE.Group>(null);
  const sigil = useRef<THREE.Mesh>(null);
  const pillar = useRef<THREE.Mesh>(null);
  const reaction = useRef<TargetReaction>({ flash: 0, swing: 0, sinceHit: 99, discovered: false });
  const spring = useRef({ x: 0, v: 0, lastHit: -1 });

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    return registerTarget({
      id: project.id,
      object: body,
      kind: spec.collider.kind,
      radius: spec.collider.radius,
      localCenter: new THREE.Vector3(...spec.collider.center),
      localNormal: new THREE.Vector3(0, 0, 1),
      accent,
      opensProject: true,
      label: project.title,
    });
  }, [project.id, project.title, spec, accent]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    const r = reaction.current;
    const sp = spring.current;
    const hitAt = runtime.targetHitAt.get(project.id) ?? -1;
    if (hitAt !== sp.lastHit && hitAt > 0) {
      sp.lastHit = hitAt;
      sp.v += 7;
    }
    // Damped spring: x'' = -k x - c x'
    sp.v += (-90 * sp.x - 7 * sp.v) * dt;
    sp.x += sp.v * dt;
    r.swing = sp.x;
    r.sinceHit = hitAt > 0 ? t - hitAt : 99;
    r.flash = r.sinceHit < 3 ? Math.exp(-r.sinceHit * 2.2) : 0;
    r.discovered = discovered;

    const pulse = Math.sin(t * 2 + index) * 0.2;
    accentMat.emissiveIntensity = 1 + pulse + r.flash * 9 + (discovered ? 1.2 : 0) + (focused ? 0.8 : 0);

    if (sigil.current) {
      sigil.current.position.y = spec.labelY + Math.sin(t * 1.3 + index) * 0.1;
      sigil.current.rotation.y = t * 0.8;
      const target = focused ? 0 : 1;
      const s = sigil.current.scale.x + (target - sigil.current.scale.x) * damp(6, dt);
      sigil.current.scale.setScalar(s);
      sigilMat.color.copy(discovered ? GOLD : accent).multiplyScalar(2.5 + r.flash * 6);
    }
    if (pillar.current) {
      const rise = r.sinceHit < 2.5 ? Math.min(1, r.sinceHit * 3) : 1;
      pillar.current.scale.set(1, 0.2 + rise, 1);
      pillarMat.uniforms.uOpacity.value = r.flash * 0.9;
      pillar.current.visible = r.flash > 0.01;
    }
  });

  const baseY = terrainHeight(position[0], position[1]);

  return (
    <group position={[position[0], baseY - 0.05, position[1]]} rotation={[0, facing, 0]}>
      <Variant bodyRef={bodyRef} reaction={reaction} accentMat={accentMat} accent={accent} shadows={shadows} />

      <mesh ref={sigil} material={sigilMat} position={[0, spec.labelY, 0]}>
        <octahedronGeometry args={[0.13, 0]} />
      </mesh>

      <mesh ref={pillar} geometry={PILLAR_GEOMETRY} material={pillarMat} visible={false} />
    </group>
  );
}
