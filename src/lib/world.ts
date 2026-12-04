import { fbm, smoothstep } from "./noise";
import type { Project } from "@/types/project";

/** Clearing is an ellipse in the XZ plane. */
export const CLEARING = { cx: 0, cz: -5, rx: 24, rz: 36 };

export const PLAYER_START = { x: 0, z: 14, yaw: 0 };
export const EYE_HEIGHT = 1.68;
export const SANCTUM = { x: 0, z: 26 };
export const SHRINE = { x: 0, z: -36 };

export const TERRAIN_SIZE = 260;

/** Normalized elliptical distance from the clearing center (1 = clearing edge). */
export function clearingDistance(x: number, z: number) {
  return Math.hypot((x - CLEARING.cx) / CLEARING.rx, (z - CLEARING.cz) / CLEARING.rz);
}

export function pathCenterX(z: number) {
  return Math.sin(z * 0.085) * 2.4 + Math.sin(z * 0.21) * 0.6;
}

/** 0..1 mask of the dirt path running from the sanctum to the shrine. */
export function pathMask(x: number, z: number) {
  if (z > SANCTUM.z + 1 || z < SHRINE.z + 2) return 0;
  const d = Math.abs(x - pathCenterX(z));
  return 1 - smoothstep(0.9, 2.1, d);
}

function corridorCenterX(z: number) {
  const t = Math.min(1, Math.max(0, (z - 36) / (80 - 36)));
  return 6 + (2 - 6) * t;
}

export function terrainHeight(x: number, z: number) {
  const e = clearingDistance(x, z);
  const outside = smoothstep(0.85, 1.5, e);
  const hills = fbm(x * 0.018, z * 0.018, 4) * 7 + fbm(x * 0.07, z * 0.07, 2) * 1.2;
  const gentle = fbm(x * 0.09, z * 0.09, 2) * 0.35;
  const rim = smoothstep(1.1, 3.2, e) * 9;
  const valley = z > 24 ? (1 - smoothstep(4, 14, Math.abs(x - corridorCenterX(z)))) * 0.85 : 0;
  return gentle * (1 - outside) + (hills + rim) * outside * (1 - valley);
}

/** Keeps the intro flythrough path free of trees. */
export function inFlightCorridor(x: number, z: number) {
  if (z < 20 || z > 95) return false;
  return Math.abs(x - corridorCenterX(z)) < 8.5;
}

/** Raised stone platforms the player can walk onto. */
const PLATFORMS = [
  { x: SANCTUM.x, z: SANCTUM.z, steps: [[4.6, 0.32], [3.8, 0.46]] },
  { x: SHRINE.x, z: SHRINE.z, steps: [[6.4, 0.3], [5.25, 0.62]] },
] as const;

/** Ground height including walkable platforms. */
export function walkableHeight(x: number, z: number) {
  let h = terrainHeight(x, z);
  for (const p of PLATFORMS) {
    const d = Math.hypot(x - p.x, z - p.z);
    const base = terrainHeight(p.x, p.z);
    for (const [r, top] of p.steps) if (d < r) h = Math.max(h, base + top);
  }
  return h;
}

/** Default target slots, measured as [x, z]. */
const TARGET_SLOTS: [number, number][] = [
  [-7.5, 3],
  [8.5, -3.5],
  [-13, -12],
  [12.5, -16],
  [-3, -22],
  [16, 4],
  [-17, -24],
  [6, -27],
  // Code portals cluster (west ridge)
  [-21, -8],
  [-24, -18],
  [19, -22],
];

/** Practice archery range near the clearing entrance. */
export const PRACTICE_RANGE = { x: 11.5, z: 9.5 };

export function resolveTargetPositions(list: Project[]): [number, number][] {
  return list.map((p, i) => {
    if (p.target.position) return p.target.position;
    if (i < TARGET_SLOTS.length) return TARGET_SLOTS[i];
    const k = i - TARGET_SLOTS.length;
    const angle = -1.2 + (k * 0.55) % 2.4;
    return [Math.sin(angle) * 19, -8 - Math.cos(angle) * 16];
  });
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

/** Static ruins placement shared by rendering and collisions. */
export const PILLARS: { x: number; z: number; h: number; broken: boolean; tilt: number }[] = [
  { x: -18.5, z: -1, h: 4.2, broken: false, tilt: 0.02 },
  { x: -19.5, z: 4.5, h: 2.1, broken: true, tilt: -0.05 },
  { x: 18.5, z: -6, h: 3.6, broken: true, tilt: 0.04 },
  { x: 19.5, z: -10.5, h: 4.4, broken: false, tilt: -0.02 },
  { x: -16.5, z: -18, h: 2.8, broken: true, tilt: 0.08 },
  { x: 14, z: 17, h: 3.2, broken: true, tilt: -0.03 },
  { x: -12, z: 18, h: 4.6, broken: false, tilt: 0.01 },
];

export const FALLEN_COLUMNS: { x: number; z: number; rot: number; len: number }[] = [
  { x: 16.5, z: 9, rot: 0.6, len: 4.5 },
  { x: -10, z: -28, rot: -0.4, len: 3.6 },
];

export const LANTERNS: [number, number][] = (() => {
  const out: [number, number][] = [];
  let side = 1;
  // Skip the spawn band so posts don't sit in the player's face.
  for (let z = 20; z > SHRINE.z + 4; z -= 6.5) {
    if (z < 18 && z > 8) continue;
    out.push([pathCenterX(z) + side * 2.3, z]);
    side *= -1;
  }
  return out;
})();

export const staticColliders: CircleCollider[] = [
  ...PILLARS.map((p) => ({ x: p.x, z: p.z, r: 0.85 })),
  { x: SHRINE.x - 2.6, z: SHRINE.z, r: 0.9 },
  { x: SHRINE.x + 2.6, z: SHRINE.z, r: 0.9 },
  { x: SANCTUM.x, z: SANCTUM.z, r: 1.3 },
  { x: -19.98, z: -13.93, r: 0.75 },
  { x: -21.02, z: -10.07, r: 0.75 },
  // Practice range posts (soft keep-out so the player doesn't clip the easels)
  { x: PRACTICE_RANGE.x - 1.8, z: PRACTICE_RANGE.z - 1.1, r: 0.35 },
  { x: PRACTICE_RANGE.x + 0.1, z: PRACTICE_RANGE.z - 1.35, r: 0.35 },
  { x: PRACTICE_RANGE.x + 1.9, z: PRACTICE_RANGE.z - 1.55, r: 0.35 },
  ...LANTERNS.map(([x, z]) => ({ x, z, r: 0.3 })),
];
