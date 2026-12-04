"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { runtime } from "@/lib/runtime";
import { EYE_HEIGHT, SANCTUM, SHRINE, terrainHeight, walkableHeight } from "@/lib/world";
import { useGameStore } from "@/store/gameStore";
import type { Phase } from "@/types/game";

export const GAME_FOV = 72;

interface Shot {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

const ground = (x: number, z: number, h: number) => new THREE.Vector3(x, terrainHeight(x, z) + h, z);

/**
 * Builds a shot that frames `subject` off-center, leaving room for UI panels.
 * Positive offset pushes the subject to the right of the screen.
 */
function framed(position: THREE.Vector3, subject: THREE.Vector3, offset: number, fov: number): Shot {
  const dir = subject.clone().sub(position).setY(0).normalize();
  const right = new THREE.Vector3(-dir.z, 0, dir.x);
  return { position, lookAt: subject.clone().addScaledVector(right, -offset), fov };
}

const sanctumY = terrainHeight(SANCTUM.x, SANCTUM.z);
const shrineY = terrainHeight(SHRINE.x, SHRINE.z);
const sanctumSubject = new THREE.Vector3(SANCTUM.x, sanctumY + 1.9, SANCTUM.z);

const SHOTS = {
  introStart: { position: ground(2, 80, 3.2), lookAt: ground(3, 40, 3), fov: 46 },
  introMid: { position: ground(4, 58, 2.6), lookAt: ground(4, 20, 2.5), fov: 46 },
  intro: { position: ground(6, 37, 3.1), lookAt: new THREE.Vector3(-1.5, 2.4, -2), fov: 48 },
  about: [
    framed(new THREE.Vector3(5.4, sanctumY + 2.3, 33), sanctumSubject, 1.9, 48),
    framed(new THREE.Vector3(-6.2, sanctumY + 2.9, 31.5), sanctumSubject, 2.1, 50),
    framed(new THREE.Vector3(0.4, sanctumY + 3.7, 35), sanctumSubject.clone().setY(sanctumY + 1.6), 2.9, 54),
    framed(new THREE.Vector3(3.6, sanctumY + 1.6, 29.8), sanctumSubject.clone().setY(sanctumY + 2.2), 1.05, 46),
  ],
  contact: framed(
    new THREE.Vector3(1.5, shrineY + 2.4, SHRINE.z + 12.5),
    new THREE.Vector3(SHRINE.x, shrineY + 3.6, SHRINE.z),
    -2.4,
    50,
  ),
  gallery: { position: ground(-14, 40, 8), lookAt: new THREE.Vector3(0, 3, -8), fov: 50 },
} satisfies Record<string, Shot | Shot[]>;

function playerShot(): Shot {
  const p = runtime.player;
  const position = new THREE.Vector3(p.position.x, walkableHeight(p.position.x, p.position.z) + EYE_HEIGHT, p.position.z);
  const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(p.pitch, p.yaw, 0, "YXZ"));
  return { position, lookAt: position.clone().addScaledVector(forward, 10), fov: GAME_FOV };
}

export function CameraDirector() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const phase = useGameStore((s) => s.phase);
  const aboutStep = useGameStore((s) => s.aboutStep);
  const reducedMotion = useGameStore((s) => s.reducedMotion);

  const rig = useRef({
    position: SHOTS.introStart.position.clone(),
    lookAt: SHOTS.introStart.lookAt.clone(),
    fov: SHOTS.introStart.fov,
    drift: 1,
  });
  const prevPhase = useRef<Phase>("loading");

  useEffect(() => {
    const r = rig.current;
    const from = prevPhase.current;
    prevPhase.current = phase;

    if (from === "game") {
      // Resume cinematic control from wherever the player was looking.
      r.position.copy(camera.position);
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      r.lookAt.copy(camera.position).addScaledVector(fwd, 10);
      r.fov = camera.fov;
    }

    const tl = gsap.timeline();
    const move = (shot: Shot, duration: number, ease: string, at?: number | string) => {
      if (reducedMotion) duration = Math.min(duration, 0.01);
      tl.to(r.position, { x: shot.position.x, y: shot.position.y, z: shot.position.z, duration, ease }, at);
      tl.to(r.lookAt, { x: shot.lookAt.x, y: shot.lookAt.y, z: shot.lookAt.z, duration, ease }, at ?? "<");
      tl.to(r, { fov: shot.fov, duration, ease }, "<");
    };

    switch (phase) {
      case "loading":
        break;
      case "intro":
        if (from === "loading" && !reducedMotion) {
          r.position.copy(SHOTS.introStart.position);
          r.lookAt.copy(SHOTS.introStart.lookAt);
          move(SHOTS.introMid, 4.2, "sine.in");
          move(SHOTS.intro, 4.6, "power2.out");
        } else {
          move(SHOTS.intro, 2.6, "power2.inOut");
        }
        tl.to(r, { drift: 1, duration: 1 }, 0);
        break;
      case "about":
        move(SHOTS.about[aboutStep] ?? SHOTS.about[0], from === "about" ? 2.2 : 3.2, "power3.inOut");
        tl.to(r, { drift: 0.7, duration: 1 }, 0);
        break;
      case "entering": {
        const target = playerShot();
        tl.to(r, { drift: 0, duration: 1.2 }, 0);
        if (from === "about") {
          const lift = new THREE.Vector3(4.6, walkableHeight(4.6, 20) + 4.2, 20.5);
          move({ position: lift, lookAt: new THREE.Vector3(0, 2.2, 2), fov: 58 }, 1.6, "power2.in");
          move(target, 1.6, "power2.out");
        } else {
          move(target, 2.0, "power3.inOut");
        }
        tl.call(() => useGameStore.getState().setPhase("game"));
        break;
      }
      case "contact":
        move(SHOTS.contact, from === "game" ? 2.4 : 3.6, "power3.inOut");
        tl.to(r, { drift: 0.6, duration: 1 }, 0);
        break;
      case "gallery":
        move(SHOTS.gallery, 3.4, "power2.inOut");
        tl.to(r, { drift: 1.4, duration: 1 }, 0);
        break;
      case "game":
        tl.kill();
        return;
    }
    return () => {
      tl.kill();
    };
  }, [phase, aboutStep, camera, reducedMotion]);

  useFrame((state) => {
    if (phase === "game") return;
    const r = rig.current;
    const t = state.clock.elapsedTime;
    const d = reducedMotion ? 0 : r.drift;
    camera.position.set(
      r.position.x + Math.sin(t * 0.21) * 0.18 * d,
      r.position.y + Math.sin(t * 0.33) * 0.08 * d,
      r.position.z + Math.cos(t * 0.17) * 0.14 * d,
    );
    camera.lookAt(r.lookAt.x + Math.sin(t * 0.13) * 0.12 * d, r.lookAt.y, r.lookAt.z);
    if (Math.abs(camera.fov - r.fov) > 0.01) {
      camera.fov = r.fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
