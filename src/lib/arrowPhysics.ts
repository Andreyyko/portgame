import * as THREE from "three";
import { runtime, type ArrowState, type TargetCollider } from "./runtime";
import { PILLARS, terrainHeight, walkableHeight } from "./world";

export const GRAVITY = 9.81;
const DRAG = 0.015;
const MAX_AGE = 8;
/** How deep (m) an arrow tip embeds into what it hits. */
const PENETRATION = 0.09;
const FORWARD = new THREE.Vector3(0, 0, -1);

export interface HitInfo {
  target: TargetCollider;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  bullseye: boolean;
}

export interface PhysicsHandlers {
  onTargetHit: (hit: HitInfo) => void;
  onGroundHit: (point: THREE.Vector3) => void;
}

export function arrowSpeed(power: number) {
  return 16 + Math.pow(power, 1.25) * 54;
}

export function spawnArrow(origin: THREE.Vector3, direction: THREE.Vector3, power: number, time: number) {
  let slot: ArrowState | undefined = runtime.arrows.find((a) => !a.active);
  if (!slot) slot = runtime.arrows.reduce((old, a) => (a.spawnedAt < old.spawnedAt ? a : old));
  slot.active = true;
  slot.flying = true;
  slot.age = 0;
  slot.stuckTo = null;
  slot.stuckAt = 0;
  slot.spawnedAt = time;
  slot.position.copy(origin);
  slot.velocity.copy(direction).normalize().multiplyScalar(arrowSpeed(power));
  slot.quaternion.setFromUnitVectors(FORWARD, direction.clone().normalize());
  return slot;
}

// Scratch objects to keep the hot loop allocation-free.
const prev = new THREE.Vector3();
const next = new THREE.Vector3();
const seg = new THREE.Vector3();
const dir = new THREE.Vector3();
const center = new THREE.Vector3();
const normal = new THREE.Vector3();
const tmp = new THREE.Vector3();
const hitPoint = new THREE.Vector3();
const bestPoint = new THREE.Vector3();
const bestNormal = new THREE.Vector3();
const worldQuat = new THREE.Quaternion();
const arrowMatrix = new THREE.Matrix4();
const inv = new THREE.Matrix4();
const one = new THREE.Vector3(1, 1, 1);

function intersectTarget(t: TargetCollider, p0: THREE.Vector3, d: THREE.Vector3) {
  t.object.updateWorldMatrix(true, false);
  center.copy(t.localCenter).applyMatrix4(t.object.matrixWorld);
  if (t.kind === "disc") {
    t.object.getWorldQuaternion(worldQuat);
    normal.copy(t.localNormal).applyQuaternion(worldQuat).normalize();
    const denom = normal.dot(d);
    if (Math.abs(denom) < 1e-6) return null;
    const s = tmp.copy(center).sub(p0).dot(normal) / denom;
    if (s < 0 || s > 1) return null;
    hitPoint.copy(p0).addScaledVector(d, s);
    const r = hitPoint.distanceTo(center);
    if (r > t.radius) return null;
    if (denom > 0) normal.negate();
    return { s, r };
  }
  // Sphere: solve |p0 + d*s - c| = radius.
  tmp.copy(p0).sub(center);
  const a = d.dot(d);
  const b = 2 * tmp.dot(d);
  const c = tmp.dot(tmp) - t.radius * t.radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const s = (-b - Math.sqrt(disc)) / (2 * a);
  if (s < 0 || s > 1) return null;
  hitPoint.copy(p0).addScaledVector(d, s);
  normal.copy(hitPoint).sub(center).normalize();
  return { s, r: 0 };
}

function stick(arrow: ArrowState, at: THREE.Vector3, time: number) {
  if (arrow.velocity.lengthSq() > 1e-8) {
    dir.copy(arrow.velocity).normalize();
    arrow.quaternion.setFromUnitVectors(FORWARD, dir);
  }
  arrow.position.copy(at).addScaledVector(dir, PENETRATION);
  arrow.flying = false;
  arrow.stuckAt = time;
}

export function stepArrows(dt: number, time: number, handlers: PhysicsHandlers) {
  for (const arrow of runtime.arrows) {
    if (!arrow.active || !arrow.flying) continue;
    arrow.age += dt;
    if (arrow.age > MAX_AGE) {
      arrow.active = false;
      continue;
    }

    prev.copy(arrow.position);
    arrow.velocity.y -= GRAVITY * dt;
    arrow.velocity.multiplyScalar(1 - DRAG * dt);
    next.copy(prev).addScaledVector(arrow.velocity, dt);
    seg.copy(next).sub(prev);

    // Targets — choose the earliest intersection along the segment.
    let best: { target: TargetCollider; s: number; r: number } | null = null;
    for (const t of runtime.targets.values()) {
      const hit = intersectTarget(t, prev, seg);
      if (hit && (!best || hit.s < best.s)) {
        best = { target: t, ...hit };
        bestPoint.copy(hitPoint);
        bestNormal.copy(normal);
      }
    }
    if (best) {
      stick(arrow, bestPoint, time);
      arrow.stuckTo = best.target;
      arrowMatrix.compose(arrow.position, arrow.quaternion, one);
      inv.copy(best.target.object.matrixWorld).invert();
      arrow.localMatrix.multiplyMatrices(inv, arrowMatrix);
      handlers.onTargetHit({
        target: best.target,
        point: bestPoint.clone(),
        normal: bestNormal.clone(),
        bullseye: best.target.kind === "disc" ? best.r < best.target.radius * 0.2 : true,
      });
      continue;
    }

    // Stone pillars, approximated as vertical cylinders.
    let pillarHit = false;
    for (const p of PILLARS) {
      const dx = next.x - p.x;
      const dz = next.z - p.z;
      if (dx * dx + dz * dz < 0.3 && next.y < terrainHeight(p.x, p.z) + p.h + 0.3) {
        stick(arrow, prev, time);
        handlers.onGroundHit(arrow.position.clone());
        pillarHit = true;
        break;
      }
    }
    if (pillarHit) continue;

    // Ground — refine the contact point with a short bisection.
    if (next.y <= walkableHeight(next.x, next.z)) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        tmp.copy(prev).addScaledVector(seg, mid);
        if (tmp.y <= walkableHeight(tmp.x, tmp.z)) hi = mid;
        else lo = mid;
      }
      tmp.copy(prev).addScaledVector(seg, hi);
      stick(arrow, tmp, time);
      handlers.onGroundHit(tmp.clone());
      continue;
    }

    arrow.position.copy(next);
    if (arrow.velocity.lengthSq() > 1e-8) {
      dir.copy(arrow.velocity).normalize();
      arrow.quaternion.setFromUnitVectors(FORWARD, dir);
    }
  }
}
