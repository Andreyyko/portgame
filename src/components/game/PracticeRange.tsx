"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { materials } from "@/lib/materials";
import { damp } from "@/lib/noise";
import { registerTarget, runtime } from "@/lib/runtime";
import { targetFaceTexture } from "@/lib/textures";
import { PRACTICE_RANGE, terrainHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";

const ACCENT = new THREE.Color("#e8c77e");
const ORB = new THREE.Color("#7fd1a4");

function PracticeDisc({
  id,
  label,
  offset,
  radius = 0.55,
}: {
  id: string;
  label: string;
  offset: [number, number, number];
  radius?: number;
}) {
  const body = useRef<THREE.Group>(null);
  const face = useMemo(() => targetFaceTexture("#e8c77e"), []);
  const accentMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#8a7350",
        emissive: ACCENT,
        emissiveIntensity: 0.55,
        roughness: 0.55,
      }),
    [],
  );
  const swing = useRef(0);
  const lastHit = useRef(-1);

  useEffect(() => {
    const o = body.current;
    if (!o) return;
    return registerTarget({
      id,
      object: o,
      kind: "disc",
      radius,
      localCenter: new THREE.Vector3(0, 0, 0),
      localNormal: new THREE.Vector3(0, 0, 1),
      accent: ACCENT.clone(),
      opensProject: false,
      label,
    });
  }, [id, label, radius]);

  useFrame((_, dt) => {
    const hitAt = runtime.targetHitAt.get(id) ?? -1;
    if (hitAt > lastHit.current) {
      swing.current = 1;
      lastHit.current = hitAt;
      accentMat.emissiveIntensity = 2.4;
    }
    swing.current = Math.max(0, swing.current - dt * 2.2);
    accentMat.emissiveIntensity += (0.55 - accentMat.emissiveIntensity) * damp(4, dt);
    if (body.current) body.current.rotation.x = -0.12 - swing.current * 0.4;
  });

  const m = materials();
  return (
    <group position={offset}>
      <mesh material={m.darkWood} position={[0, 0.95, 0.08]} castShadow>
        <boxGeometry args={[0.08, 2.0, 0.08]} />
      </mesh>
      <group ref={body} position={[0, 1.55, 0.05]}>
        <mesh material={m.rope} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[radius, radius, 0.16, 32]} />
        </mesh>
        <mesh position={[0, 0, 0.085]}>
          <circleGeometry args={[radius - 0.01, 40]} />
          <meshStandardMaterial map={face} roughness={0.95} />
        </mesh>
        <mesh material={accentMat} position={[0, 0, 0.07]}>
          <torusGeometry args={[radius + 0.01, 0.018, 8, 48]} />
        </mesh>
      </group>
    </group>
  );
}

function PendulumTarget() {
  const pivot = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const face = useMemo(() => targetFaceTexture("#7fc8a9"), []);
  const m = materials();

  useEffect(() => {
    const o = body.current;
    if (!o) return;
    return registerTarget({
      id: "practice-swing",
      object: o,
      kind: "disc",
      radius: 0.42,
      localCenter: new THREE.Vector3(0, 0, 0),
      localNormal: new THREE.Vector3(0, 0, 1),
      accent: new THREE.Color("#7fc8a9"),
      opensProject: false,
      label: "Swinging Mark",
    });
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pivot.current) pivot.current.rotation.z = Math.sin(t * 1.15) * 0.55;
  });

  return (
    <group position={[2.4, 2.6, -0.4]}>
      <mesh material={m.darkWood} position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[1.6, 0.1, 0.1]} />
      </mesh>
      <group ref={pivot}>
        <mesh material={m.rope} position={[0, -0.7, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.4, 6]} />
        </mesh>
        <group ref={body} position={[0, -1.45, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.14, 28]} />
            <meshStandardMaterial color="#5a4634" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.075]}>
            <circleGeometry args={[0.4, 36]} />
            <meshStandardMaterial map={face} roughness={0.95} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

const _orbHit = new THREE.Vector3();
const _orbUp = new THREE.Vector3(0, 1, 0);

function FloatingOrb({ id, x, z, phase }: { id: string; x: number; z: number; phase: number }) {
  const body = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#9fe0b8",
        emissive: ORB,
        emissiveIntensity: 1.6,
        roughness: 0.2,
        metalness: 0.15,
        transparent: true,
        opacity: 0.92,
      }),
    [],
  );
  const brokenUntil = useRef(0);
  const lastHit = useRef(-1);
  const restY = 2.15;

  useEffect(() => {
    const o = body.current;
    if (!o) return;
    return registerTarget({
      id,
      object: o,
      kind: "sphere",
      radius: 0.28,
      localCenter: new THREE.Vector3(0, 0, 0),
      localNormal: new THREE.Vector3(0, 0, 1),
      accent: ORB.clone(),
      opensProject: false,
      label: "Spirit Orb",
    });
  }, [id]);

  useFrame((state) => {
    const mesh = body.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const hitAt = runtime.targetHitAt.get(id) ?? -1;
    if (hitAt > lastHit.current) {
      lastHit.current = hitAt;
      brokenUntil.current = t + 2.4;
      mesh.getWorldPosition(_orbHit);
      runtime.impacts.push({
        point: _orbHit.clone(),
        normal: _orbUp.clone(),
        color: ORB.clone(),
        strength: 1.2,
      });
    }
    const broken = t < brokenUntil.current;
    mesh.visible = !broken;
    // Park broken orbs underground so they can't catch arrows.
    if (broken) {
      mesh.position.y = -8;
    } else {
      mesh.position.y = restY + Math.sin(t * 1.4 + phase) * 0.22;
      mat.emissiveIntensity = 1.4 + Math.sin(t * 3 + phase) * 0.35;
    }
  });

  return (
    <mesh ref={body} position={[x, restY, z]} material={mat} castShadow>
      <sphereGeometry args={[0.28, 18, 14]} />
    </mesh>
  );
}

export function PracticeRange() {
  const shadows = useGameStore((s) => s.quality === "high");
  const m = materials();
  const baseY = terrainHeight(PRACTICE_RANGE.x, PRACTICE_RANGE.z);

  return (
    <group position={[PRACTICE_RANGE.x, baseY, PRACTICE_RANGE.z]}>
      {/* Range platform */}
      <mesh material={m.darkStone} position={[0, 0.08, 0]} receiveShadow={shadows} castShadow={shadows}>
        <boxGeometry args={[7.2, 0.22, 4.2]} />
      </mesh>
      <mesh material={m.stone} position={[0, 0.2, 0]} receiveShadow>
        <boxGeometry args={[6.6, 0.08, 3.6]} />
      </mesh>
      <mesh material={m.gold} position={[0, 0.25, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.42, 28]} />
      </mesh>

      <PracticeDisc id="practice-near" label="Near Mark" offset={[-1.8, 0, -1.1]} radius={0.5} />
      <PracticeDisc id="practice-mid" label="Center Mark" offset={[0.1, 0, -1.35]} radius={0.58} />
      <PracticeDisc id="practice-far" label="Far Mark" offset={[1.9, 0.15, -1.55]} radius={0.46} />
      <PendulumTarget />

      <FloatingOrb id="orb-a" x={-4.5} z={1.2} phase={0.2} />
      <FloatingOrb id="orb-b" x={5.2} z={-2.4} phase={1.7} />
      <FloatingOrb id="orb-c" x={-2.2} z={4.5} phase={2.9} />
    </group>
  );
}
