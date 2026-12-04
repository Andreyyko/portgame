"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { projects } from "@/data/projects";
import { sound } from "@/lib/audio";
import { clamp, damp } from "@/lib/noise";
import { runtime, type TargetCollider } from "@/lib/runtime";
import {
  CLEARING,
  clearingDistance,
  EYE_HEIGHT,
  resolveTargetPositions,
  SHRINE,
  staticColliders,
  walkableHeight,
} from "@/lib/world";
import { useGameStore } from "@/store/gameStore";
import { GAME_FOV } from "./CameraDirector";

const MOUSE_SENSITIVITY = 0.0021;
const WALK_SPEED = 4.3;
const SPRINT_SPEED = 7.2;
const DRAW_SPEED = 2.2;
const PLAYER_RADIUS = 0.4;
const BOUNDARY = 0.95;

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const wish = new THREE.Vector3();
const camDir = new THREE.Vector3();
const toTarget = new THREE.Vector3();
const center = new THREE.Vector3();
const euler = new THREE.Euler(0, 0, 0, "YXZ");

export function PlayerController() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const colliders = useMemo(
    () => [
      ...staticColliders,
      ...resolveTargetPositions(projects).map(([x, z]) => ({ x, z, r: 0.8 })),
    ],
    [],
  );

  useFrame((state, delta) => {
    const s = useGameStore.getState();
    if (s.phase !== "game") {
      runtime.input.lookX = runtime.input.lookY = 0;
      return;
    }
    const dt = Math.min(delta, 1 / 30);
    const time = state.clock.elapsedTime;
    const p = runtime.player;
    const input = runtime.input;
    const playing = !s.paused && !s.activeProjectId && !input.blocked;
    const draw = runtime.bow.draw;

    // Look (touch aim pad already scales deltas; keep mouse path gentle)
    if (playing) {
      const touch = s.isTouch;
      const sens = (touch ? 0.012 : MOUSE_SENSITIVITY) * (1 - draw * 0.35);
      p.yaw -= input.lookX * sens;
      p.pitch = clamp(p.pitch - input.lookY * sens, -1.35, 1.35);
    }
    input.lookX = input.lookY = 0;

    // Move
    let fwd = 0;
    let strafe = 0;
    if (playing) {
      const k = input.keys;
      if (k.has("KeyW") || k.has("ArrowUp")) fwd += 1;
      if (k.has("KeyS") || k.has("ArrowDown")) fwd -= 1;
      if (k.has("KeyD") || k.has("ArrowRight")) strafe += 1;
      if (k.has("KeyA") || k.has("ArrowLeft")) strafe -= 1;
      fwd += input.stickY;
      strafe += input.stickX;
    }
    forward.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    right.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    wish.set(0, 0, 0).addScaledVector(forward, fwd).addScaledVector(right, strafe);
    if (wish.lengthSq() > 1) wish.normalize();
    const sprint = input.keys.has("ShiftLeft") || input.keys.has("ShiftRight");
    const speed = draw > 0.05 ? DRAW_SPEED : sprint ? SPRINT_SPEED : WALK_SPEED;
    wish.multiplyScalar(speed);
    p.velocity.lerp(wish, damp(wish.lengthSq() > 0 ? 9 : 7, dt));
    p.position.x += p.velocity.x * dt;
    p.position.z += p.velocity.z * dt;

    // Collisions
    for (const c of colliders) {
      const dx = p.position.x - c.x;
      const dz = p.position.z - c.z;
      const min = c.r + PLAYER_RADIUS;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        p.position.x = c.x + (dx / d) * min;
        p.position.z = c.z + (dz / d) * min;
      }
    }
    const e = clearingDistance(p.position.x, p.position.z);
    if (e > BOUNDARY) {
      const f = BOUNDARY / e;
      p.position.x = CLEARING.cx + (p.position.x - CLEARING.cx) * f;
      p.position.z = CLEARING.cz + (p.position.z - CLEARING.cz) * f;
    }

    // Ground follow (position.y stores the smoothed ground height)
    const groundY = walkableHeight(p.position.x, p.position.z);
    p.position.y += (groundY - p.position.y) * damp(14, dt);

    // Head bob and footsteps
    const horizontal = Math.hypot(p.velocity.x, p.velocity.z);
    p.moving = Math.min(1, horizontal / WALK_SPEED);
    const reduced = s.reducedMotion;
    if (horizontal > 0.4) {
      const prevStep = Math.floor(p.bobPhase / Math.PI);
      p.bobPhase += dt * (5.2 + horizontal * 0.9);
      if (Math.floor(p.bobPhase / Math.PI) !== prevStep) sound.playFootstep();
    }
    const bobAmt = reduced ? 0 : p.moving * (1 - draw * 0.7);
    const bobY = Math.abs(Math.sin(p.bobPhase)) * 0.045 * bobAmt;
    const bobX = Math.cos(p.bobPhase) * 0.025 * bobAmt;

    // Camera feedback
    const cam = runtime.camera;
    cam.recoil += (0 - cam.recoil) * damp(9, dt);
    cam.fovPunch += (0 - cam.fovPunch) * damp(8, dt);
    cam.shake = Math.max(0, cam.shake - dt * 1.8);
    const shake = reduced ? 0 : cam.shake * cam.shake;
    const sx = (Math.sin(time * 61) + Math.sin(time * 37)) * 0.012 * shake;
    const sy = (Math.cos(time * 53) + Math.sin(time * 29)) * 0.012 * shake;

    camera.position.set(
      p.position.x + right.x * bobX,
      p.position.y + EYE_HEIGHT + bobY,
      p.position.z + right.z * bobX,
    );
    euler.set(p.pitch + cam.recoil + sy, p.yaw + sx, -strafe * 0.012 * (reduced ? 0 : 1));
    camera.quaternion.setFromEuler(euler);

    const fov = GAME_FOV - draw * 9 + cam.fovPunch;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Aim & proximity focus
    camera.getWorldDirection(camDir);
    let aimed: string | null = null;
    let aimedDist = Infinity;
    let nearest: string | null = null;
    let nearestDist = 7.5;
    let labelTarget: TargetCollider | null = null;
    for (const t of runtime.targets.values()) {
      center.copy(t.localCenter).applyMatrix4(t.object.matrixWorld);
      toTarget.copy(center).sub(camera.position);
      const along = toTarget.dot(camDir);
      if (along > 0 && along < 70) {
        const perp = toTarget.addScaledVector(camDir, -along).length();
        if (perp < t.radius * 1.25 + along * 0.01 && along < aimedDist) {
          aimed = t.id;
          aimedDist = along;
          labelTarget = t;
        }
      }
      const flat = Math.hypot(center.x - p.position.x, center.z - p.position.z);
      if (flat < nearestDist) {
        nearest = t.id;
        nearestDist = flat;
        if (!aimed) labelTarget = t;
      }
    }
    const focusId = playing ? aimed ?? nearest : null;
    s.setFocusTarget(focusId);
    s.setNearShrine(Math.hypot(p.position.x - SHRINE.x, p.position.z - SHRINE.z) < 8.5);

    // Project focused target into NDC for the DOM label (avoids drei <Html> React roots).
    const label = runtime.hud.focusLabel;
    if (focusId && labelTarget && labelTarget.id === focusId) {
      center.copy(labelTarget.localCenter).applyMatrix4(labelTarget.object.matrixWorld);
      center.y += 1.15;
      center.project(camera);
      label.id = focusId;
      label.x = center.x;
      label.y = center.y;
      label.visible = center.z < 1 && Math.abs(center.x) < 1.15 && Math.abs(center.y) < 1.15;
    } else {
      label.id = null;
      label.visible = false;
    }
  }, -2);

  return null;
}
