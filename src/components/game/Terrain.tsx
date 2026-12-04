"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { fbm, smoothstep } from "@/lib/noise";
import { clearingDistance, pathMask, terrainHeight, TERRAIN_SIZE } from "@/lib/world";
import { groundBumpTexture, groundDetailTexture } from "@/lib/textures";
import { useGameStore } from "@/store/gameStore";

const MOSS = new THREE.Color("#4a6b3c");
const DEEP = new THREE.Color("#2c4030");
const DRY = new THREE.Color("#6a6838");
const DIRT = new THREE.Color("#6b4e30");
const ROCK = new THREE.Color("#5a584e");

export function Terrain() {
  const quality = useGameStore((s) => s.quality);

  const geometry = useMemo(() => {
    const seg = quality === "high" ? 160 : 100;
    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeight(x, z));

      const n = fbm(x * 0.05, z * 0.05, 3) * 0.5 + 0.5;
      const e = clearingDistance(x, z);
      c.copy(DEEP).lerp(MOSS, n);
      c.lerp(DRY, smoothstep(0.55, 0.85, fbm(x * 0.03 + 40, z * 0.03, 2) * 0.5 + 0.5) * 0.35);
      c.lerp(DEEP, smoothstep(0.9, 1.5, e) * 0.5);
      c.lerp(ROCK, smoothstep(1.6, 2.6, e) * 0.45);
      c.lerp(DIRT, pathMask(x, z) * 0.85);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [quality]);

  const detail = useMemo(() => groundDetailTexture(), []);
  const bump = useMemo(() => groundBumpTexture(), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        vertexColors
        roughness={0.94}
        metalness={0}
        map={detail}
        bumpMap={bump}
        bumpScale={0.08}
      />
    </mesh>
  );
}
