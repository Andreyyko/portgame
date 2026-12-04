import * as THREE from "three";
import { stoneBumpTexture, stoneTexture, woodBumpTexture, woodTexture } from "./textures";

type MaterialKit = {
  stone: THREE.MeshStandardMaterial;
  darkStone: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
};

let cache: MaterialKit | null = null;

function build(): MaterialKit {
  const stoneMap = stoneTexture();
  const stoneBump = stoneBumpTexture();
  const woodMap = woodTexture();
  const woodBump = woodBumpTexture();

  return {
    stone: new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.045,
      color: "#c4c0b0",
      roughness: 0.92,
      metalness: 0,
    }),
    darkStone: new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.055,
      color: "#8a877c",
      roughness: 0.95,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.035,
      color: "#c9a07a",
      roughness: 0.8,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.04,
      color: "#8a6144",
      roughness: 0.85,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: "#c9a35a",
      roughness: 0.32,
      metalness: 0.85,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: "#3c3a37",
      roughness: 0.5,
      metalness: 0.7,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: "#2e1d14",
      roughness: 0.75,
    }),
    rope: new THREE.MeshStandardMaterial({
      color: "#8c7a58",
      roughness: 1,
    }),
  };
}

/** Shared materials, created lazily on the client. */
export function materials() {
  if (!cache) cache = build();
  return cache;
}

export function resetMaterials() {
  if (!cache) return;
  Object.values(cache).forEach((m) => m.dispose());
  cache = null;
}
