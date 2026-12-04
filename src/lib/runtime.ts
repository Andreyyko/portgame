import * as THREE from "three";
import { PLAYER_START, walkableHeight } from "./world";

/**
 * Mutable per-frame state shared between gameplay systems.
 * Lives outside React so the render loop never triggers re-renders.
 */

export interface TargetCollider {
  id: string;
  object: THREE.Object3D;
  kind: "disc" | "sphere";
  radius: number;
  localCenter: THREE.Vector3;
  localNormal: THREE.Vector3;
  accent: THREE.Color;
  /** When false, hits score/react but never open a project modal. */
  opensProject?: boolean;
  /** Optional display name for focus labels (practice targets). */
  label?: string;
}

export interface ArrowState {
  active: boolean;
  flying: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  age: number;
  stuckTo: TargetCollider | null;
  /** Pose relative to `stuckTo.object` when attached to a moving target. */
  localMatrix: THREE.Matrix4;
  spawnedAt: number;
  stuckAt: number;
}

export interface ImpactEvent {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  color: THREE.Color;
  strength: number;
}

export const MAX_ARROWS = 28;

export const runtime = {
  input: {
    keys: new Set<string>(),
    lookX: 0,
    lookY: 0,
    /** Virtual joystick vector (touch), x = strafe, y = forward. */
    stickX: 0,
    stickY: 0,
    drawHeld: false,
    /** True while the rotate-phone gate is showing. */
    blocked: false,
  },
  player: {
    position: new THREE.Vector3(
      PLAYER_START.x,
      walkableHeight(PLAYER_START.x, PLAYER_START.z),
      PLAYER_START.z,
    ),
    velocity: new THREE.Vector3(),
    yaw: PLAYER_START.yaw,
    pitch: 0,
    moving: 0,
    bobPhase: 0,
  },
  bow: {
    draw: 0,
    ready: true,
    readyAt: 0,
    /** Time of the last release, used for recoil and nock animation. */
    releasedAt: -10,
  },
  camera: {
    shake: 0,
    recoil: 0,
    fovPunch: 0,
  },
  hud: {
    hitMarkerAt: -10,
    bullseye: false,
    /** Focused target label in NDC (-1..1). Written from the render loop. */
    focusLabel: { id: null as string | null, x: 0, y: 0, visible: false },
    /** Practice range scoreboard. */
    score: 0,
    streak: 0,
    bestStreak: 0,
    lastScoreAt: -10,
    lastPoints: 0,
    /** Timestamp of last new project discovery — drives atmosphere wow. */
    discoveryFlashAt: -10,
  },
  targets: new Map<string, TargetCollider>(),
  targetHitAt: new Map<string, number>(),
  arrows: Array.from({ length: MAX_ARROWS }, (): ArrowState => ({
    active: false,
    flying: false,
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    age: 0,
    stuckTo: null,
    localMatrix: new THREE.Matrix4(),
    spawnedAt: 0,
    stuckAt: 0,
  })),
  impacts: [] as ImpactEvent[],
  clock: 0,
};

export function clearArrows() {
  for (const arrow of runtime.arrows) {
    arrow.active = false;
    arrow.flying = false;
    arrow.stuckTo = null;
    arrow.age = 0;
    arrow.velocity.set(0, 0, 0);
  }
  runtime.impacts.length = 0;
  runtime.bow.draw = 0;
  runtime.bow.ready = true;
  runtime.bow.readyAt = 0;
  runtime.input.drawHeld = false;
  runtime.input.keys.clear();
  runtime.camera.shake = 0;
  runtime.camera.recoil = 0;
  runtime.camera.fovPunch = 0;
  runtime.hud.score = 0;
  runtime.hud.streak = 0;
  runtime.hud.lastPoints = 0;
  runtime.hud.lastScoreAt = -10;
}

export function resetPlayer() {
  runtime.player.position.set(PLAYER_START.x, walkableHeight(PLAYER_START.x, PLAYER_START.z), PLAYER_START.z);
  runtime.player.velocity.set(0, 0, 0);
  runtime.player.yaw = PLAYER_START.yaw;
  runtime.player.pitch = 0;
  clearArrows();
}

export function registerTarget(t: TargetCollider) {
  runtime.targets.set(t.id, t);
  return () => {
    if (runtime.targets.get(t.id) === t) runtime.targets.delete(t.id);
  };
}
