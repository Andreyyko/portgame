"use client";

import { RoundedBox, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { skills } from "@/data/skills";
import { materials } from "@/lib/materials";
import { skillLogoTexture } from "@/lib/skillLogos";
import { runeCircleTexture } from "@/lib/textures";
import { damp } from "@/lib/noise";
import { runtime } from "@/lib/runtime";
import { SANCTUM, terrainHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";

const RING_RADIUS = 3.1;
const RUNE_GOLD = new THREE.Color("#d9bd7a");
export const SANCTUM_FOCUS = new THREE.Vector3(SANCTUM.x, 1.9, SANCTUM.z);

function SkillStone({
  index,
  name,
  category,
  revealed,
}: {
  index: number;
  name: string;
  category: string;
  revealed: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const label = useRef<THREE.Group>(null);
  const logoMat = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({
      map: skillLogoTexture(name),
      transparent: true,
      opacity: 0,
      toneMapped: false,
      depthWrite: false,
    });
    return mat;
  }, [name]);
  const ringGlow = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: runeCircleTexture(),
        color: new THREE.Color("#d9bd7a"),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  useEffect(() => () => (logoMat.dispose(), ringGlow.dispose()), [logoMat, ringGlow]);

  const level = useRef(0);
  const angle = (index / skills.length) * Math.PI * 2;

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.y = 1.75 + Math.sin(t * 0.9 + index) * 0.12;
    g.rotation.y = -angle + Math.PI / 2 + Math.sin(t * 0.4 + index) * 0.1;
    const target = revealed ? 1 : 0.12;
    level.current += (target - level.current) * damp(revealed ? 3 : 2, dt);
    logoMat.opacity = level.current;
    ringGlow.opacity = level.current * 0.55;
    ringGlow.color.copy(RUNE_GOLD).multiplyScalar(1 + level.current * 2);
    if (label.current) {
      const show = revealed ? 1 : 0;
      const s = label.current.scale.x + (show - label.current.scale.x) * damp(5, dt);
      label.current.scale.setScalar(Math.max(0.001, s));
      label.current.visible = s > 0.05;
    }
  });

  const m = materials();
  return (
    <group position={[Math.cos(angle) * RING_RADIUS, 0, Math.sin(angle) * RING_RADIUS]}>
      <group ref={group}>
        <RoundedBox args={[0.52, 0.74, 0.14]} radius={0.04} smoothness={3} material={m.stone} castShadow />
        {/* Soft rune halo behind the logo */}
        <mesh position={[0, 0, 0.068]} material={ringGlow}>
          <planeGeometry args={[0.46, 0.46]} />
        </mesh>
        {/* Brand mark carved into the stone face */}
        <mesh position={[0, 0.04, 0.078]} material={logoMat}>
          <planeGeometry args={[0.34, 0.34]} />
        </mesh>
        <mesh position={[0, 0, -0.068]} rotation={[0, Math.PI, 0]} material={ringGlow}>
          <planeGeometry args={[0.46, 0.46]} />
        </mesh>
        <mesh position={[0, 0.04, -0.078]} rotation={[0, Math.PI, 0]} material={logoMat}>
          <planeGeometry args={[0.34, 0.34]} />
        </mesh>
        <group ref={label} position={[0, -0.58, 0]} visible={false} scale={0.001}>
          <Text
            fontSize={0.1}
            color="#e8c77e"
            anchorX="center"
            anchorY="top"
            maxWidth={1.4}
            textAlign="center"
            outlineWidth={0.008}
            outlineColor="#070b08"
          >
            {name}
          </Text>
          <Text
            position={[0, -0.15, 0]}
            fontSize={0.05}
            color="#b8b2a3"
            anchorX="center"
            anchorY="top"
            letterSpacing={0.12}
          >
            {category.toUpperCase()}
          </Text>
        </group>
      </group>
    </group>
  );
}

function Crystal() {
  const ref = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ref.current) {
      ref.current.rotation.y = t * 0.4;
      ref.current.position.y = 2.25 + Math.sin(t * 1.1) * 0.12;
    }
    if (light.current) light.current.intensity = 9 + Math.sin(t * 2.3) * 1.5;
  });
  return (
    <>
      <mesh ref={ref} scale={[0.42, 0.85, 0.42]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#bfe7cf"
          emissive="#7fd1a4"
          emissiveIntensity={2.2}
          roughness={0.15}
          metalness={0.2}
          flatShading
        />
      </mesh>
      <pointLight ref={light} position={[0, 2.3, 0]} color="#9fe0b8" intensity={9} distance={11} decay={2} />
    </>
  );
}

export function SkillSanctum() {
  const phase = useGameStore((s) => s.phase);
  const aboutStep = useGameStore((s) => s.aboutStep);
  const ring = useRef<THREE.Group>(null);
  const near = useNearSanctum(phase === "game");
  const revealed = (phase === "about" && aboutStep >= 2) || (phase === "game" && near);
  const m = materials();
  const baseY = terrainHeight(SANCTUM.x, SANCTUM.z);

  const runeMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: runeCircleTexture(),
        color: new THREE.Color("#d9bd7a").multiplyScalar(1.6),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  useFrame((state, dt) => {
    if (ring.current) ring.current.rotation.y += dt * (revealed ? 0.035 : 0.12);
    runeMat.opacity = 0.4 + Math.sin(state.clock.elapsedTime * 1.3) * 0.12 + (revealed ? 0.25 : 0);
  });

  return (
    <group position={[SANCTUM.x, baseY, SANCTUM.z]}>
      <mesh material={m.darkStone} position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[4.4, 4.7, 0.4, 40]} />
      </mesh>
      <mesh material={m.stone} position={[0, 0.38, 0]} receiveShadow>
        <cylinderGeometry args={[3.7, 3.9, 0.16, 40]} />
      </mesh>
      <mesh material={runeMat} position={[0, 0.47, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6.8, 6.8]} />
      </mesh>
      <mesh material={m.stone} position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.65, 1.0, 8]} />
      </mesh>
      <mesh material={m.gold} position={[0, 1.48, 0]}>
        <torusGeometry args={[0.42, 0.04, 8, 32]} />
      </mesh>
      <Crystal />
      <group ref={ring}>
        {skills.map((s, i) => (
          <SkillStone key={s.name} index={i} name={s.name} category={s.category} revealed={revealed} />
        ))}
      </group>
    </group>
  );
}

function useNearSanctum(active: boolean) {
  const [near, setNear] = useState(false);
  const nearRef = useRef(false);
  useFrame(() => {
    if (!active) {
      if (nearRef.current) {
        nearRef.current = false;
        setNear(false);
      }
      return;
    }
    const p = runtime.player.position;
    const next = Math.hypot(p.x - SANCTUM.x, p.z - SANCTUM.z) < 9;
    if (next !== nearRef.current) {
      nearRef.current = next;
      setNear(next);
    }
  });
  return near;
}
