import type { RefObject } from "react";
import type * as THREE from "three";

/** Mutable reaction state written by the Target wrapper every frame. */
export interface TargetReaction {
  /** 0..1 flash intensity that decays after a hit. */
  flash: number;
  /** Damped spring offset used for swings/wobbles. */
  swing: number;
  /** Seconds since the last hit (large when never hit). */
  sinceHit: number;
  discovered: boolean;
}

export interface VariantProps {
  /** The moving part arrows stick to and collisions are tested against. */
  bodyRef: RefObject<THREE.Group | null>;
  reaction: RefObject<TargetReaction>;
  accentMat: THREE.MeshStandardMaterial;
  accent: THREE.Color;
  shadows: boolean;
}

export interface VariantSpec {
  collider: { kind: "disc" | "sphere"; radius: number; center: [number, number, number] };
  /** Height of the label/sigil above the base. */
  labelY: number;
}
