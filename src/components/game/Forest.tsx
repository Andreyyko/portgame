"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createRng, fbm, lerp } from "@/lib/noise";
import { clearingDistance, inFlightCorridor, terrainHeight } from "@/lib/world";
import { barkBumpTexture, barkTexture, stoneTexture } from "@/lib/textures";
import { useGameStore } from "@/store/gameStore";

const windUniform = { value: 0 };

function addWind(material: THREE.Material, strength: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 ip = vec3(0.0);
        #endif
        float hgt = max(position.y - 2.0, 0.0);
        float sw = sin(uTime * 0.7 + ip.x * 0.09 + ip.z * 0.11) + 0.4 * sin(uTime * 1.9 + ip.z * 0.3);
        transformed.x += sw * hgt * hgt * ${strength.toFixed(4)};
        transformed.z += cos(uTime * 0.6 + ip.x * 0.07) * hgt * hgt * ${(strength * 0.6).toFixed(4)};`,
      );
  };
  material.customProgramCacheKey = () => `wind-${strength}`;
}

function buildCanopy() {
  const rng = createRng(21);
  const layers = 6;
  const parts: THREE.BufferGeometry[] = [];
  const dark = new THREE.Color("#15241a");
  const light = new THREE.Color("#3a5440");
  const tmp = new THREE.Color();
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const r = lerp(2.5, 0.55, t);
    const h = lerp(3.0, 1.6, t);
    const cone = new THREE.ConeGeometry(r, h, 10, 3, true);
    cone.translate(0, 2.6 + i * 1.45 + h / 2, 0);
    const pos = cone.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const baseY = 2.6 + i * 1.45;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      const y = pos.getY(v);
      const z = pos.getZ(v);
      const rim = 1 - (y - baseY) / h;
      const a = Math.atan2(z, x);
      const n = 1 + Math.sin(a * 5 + i * 1.7) * 0.12 + (rng() - 0.5) * 0.16;
      pos.setXYZ(v, x * n, y - rim * rim * 0.55 * (0.6 + rng() * 0.6), z * n);
      tmp.copy(dark).lerp(light, Math.min(1, rim * 0.8 + t * 0.35 + rng() * 0.15));
      colors[v * 3] = tmp.r;
      colors[v * 3 + 1] = tmp.g;
      colors[v * 3 + 2] = tmp.b;
    }
    cone.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    parts.push(cone);
  }
  const merged = mergeGeometries(parts)!;
  merged.computeVertexNormals();
  parts.forEach((p) => p.dispose());
  return merged;
}

function buildRock(seed: number) {
  const rng = createRng(seed);
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = 1 + fbm(v.x * 1.3 + seed, v.z * 1.3 + v.y, 3) * 0.35 + (rng() - 0.5) * 0.04;
    v.multiplyScalar(n);
    v.y = v.y < 0 ? v.y * 0.3 : v.y * 0.75;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

interface Placement {
  x: number;
  z: number;
  y: number;
  s: number;
  rot: number;
}

function placeTrees(count: number) {
  const rng = createRng(99);
  const out: Placement[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const a = rng() * Math.PI * 2;
    const r = 20 + Math.pow(rng(), 0.7) * 110;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 5;
    const e = clearingDistance(x, z);
    // Keep canopies well outside the clearing so they never clip cinematic / FPS cameras.
    if (e < 1.22 + rng() * 0.1) continue;
    if (inFlightCorridor(x, z)) continue;
    const density = fbm(x * 0.04, z * 0.04, 2) * 0.5 + 0.5;
    if (rng() > 0.35 + density * 0.75) continue;
    if (out.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 6)) continue;
    const near = e < 1.4;
    out.push({
      x,
      z,
      y: terrainHeight(x, z) - 0.3,
      s: (near ? 1.15 : 0.9) + rng() * 1.0,
      rot: rng() * Math.PI * 2,
    });
  }
  return out;
}

function useInstances(
  ref: React.RefObject<THREE.InstancedMesh | null>,
  items: Placement[],
  build: (p: Placement, m: THREE.Matrix4, i: number) => void,
  tint?: (i: number, c: THREE.Color) => void,
) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    mesh.count = 0;
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    items.forEach((p, i) => {
      build(p, m, i);
      mesh.setMatrixAt(i, m);
      if (tint) {
        tint(i, c);
        mesh.setColorAt(i, c);
      }
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, items, build, tint]);
}

export function Forest() {
  const quality = useGameStore((s) => s.quality);
  const count = quality === "high" ? 560 : 120;
  const trees = useMemo(() => placeTrees(count), [count]);

  const canopyGeo = useMemo(() => buildCanopy(), []);
  const trunkGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.14, 0.38, 11, 8, 1);
    g.translate(0, 5.5, 0);
    return g;
  }, []);

  const canopyMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    addWind(m, 0.0016);
    return m;
  }, []);
  const trunkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: barkTexture(),
        bumpMap: barkBumpTexture(),
        bumpScale: 0.06,
        color: "#7a6656",
        roughness: 1,
      }),
    [],
  );

  useEffect(
    () => () => {
      canopyGeo.dispose();
      trunkGeo.dispose();
      canopyMat.dispose();
      trunkMat.dispose();
    },
    [canopyGeo, trunkGeo, canopyMat, trunkMat],
  );

  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);

  const q = useMemo(() => new THREE.Quaternion(), []);
  const build = useMemo(
    () => (p: Placement, m: THREE.Matrix4) => {
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, p.rot);
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s, p.s));
    },
    [q],
  );
  const tint = useMemo(() => {
    const rng = createRng(5);
    return (_: number, c: THREE.Color) => {
      const v = 0.75 + rng() * 0.45;
      c.setRGB(v * (0.92 + rng() * 0.12), v, v * (0.9 + rng() * 0.1));
    };
  }, []);

  useInstances(canopyRef, trees, build, tint);
  useInstances(trunkRef, trees, build);

  useFrame((state) => {
    windUniform.value = state.clock.elapsedTime;
  });

  const shadows = quality === "high";
  const n = trees.length;

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeo, trunkMat, n]}
        count={0}
        castShadow={shadows}
        receiveShadow={shadows}
      />
      <instancedMesh
        ref={canopyRef}
        args={[canopyGeo, canopyMat, n]}
        count={0}
        castShadow={shadows}
        receiveShadow={shadows}
      />
      <Rocks />
      <Undergrowth />
    </group>
  );
}

function Rocks() {
  const quality = useGameStore((s) => s.quality);
  const geo = useMemo(() => buildRock(3), []);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.95, color: "#9a988c" }),
    [],
  );
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);

  const rocks = useMemo(() => {
    const target = quality === "high" ? 90 : 28;
    const rng = createRng(42);
    const out: Placement[] = [];
    let guard = 0;
    while (out.length < target && guard++ < 4000) {
      const a = rng() * Math.PI * 2;
      const r = 8 + rng() * 60;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 5;
      const e = clearingDistance(x, z);
      if (e < 0.75 || (e < 0.95 && rng() > 0.25) || inFlightCorridor(x, z)) continue;
      out.push({ x, z, y: terrainHeight(x, z) - 0.15, s: 0.4 + Math.pow(rng(), 2) * 2.2, rot: rng() * 6.28 });
    }
    return out;
  }, [quality]);

  const ref = useRef<THREE.InstancedMesh>(null);
  const build = useMemo(
    () => (p: Placement, m: THREE.Matrix4) => {
      const e = new THREE.Euler(Math.sin(p.rot) * 0.3, p.rot, Math.cos(p.rot * 2) * 0.2);
      m.compose(
        new THREE.Vector3(p.x, p.y, p.z),
        new THREE.Quaternion().setFromEuler(e),
        new THREE.Vector3(p.s * 1.2, p.s * 0.8, p.s),
      );
    },
    [],
  );
  useInstances(ref, rocks, build);
  return (
    <instancedMesh
      ref={ref}
      args={[geo, mat, rocks.length]}
      count={0}
      castShadow={quality === "high"}
      receiveShadow
    />
  );
}

function Undergrowth() {
  const quality = useGameStore((s) => s.quality);
  const geo = useMemo(() => {
    const g = buildRock(17);
    g.scale(1, 0.7, 1);
    return g;
  }, []);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#22341f", roughness: 1, flatShading: true }),
    [],
  );
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);

  const bushes = useMemo(() => {
    const rng = createRng(77);
    const out: Placement[] = [];
    const count = quality === "high" ? 220 : 40;
    let guard = 0;
    while (out.length < count && guard++ < 8000) {
      const a = rng() * Math.PI * 2;
      const r = 14 + rng() * 50;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 5;
      const e = clearingDistance(x, z);
      if (e < 0.86 || e > 1.6 || inFlightCorridor(x, z)) continue;
      out.push({ x, z, y: terrainHeight(x, z) - 0.1, s: 0.5 + rng() * 0.9, rot: rng() * 6.28 });
    }
    return out;
  }, [quality]);

  const ref = useRef<THREE.InstancedMesh>(null);
  const build = useMemo(
    () => (p: Placement, m: THREE.Matrix4) => {
      m.compose(
        new THREE.Vector3(p.x, p.y, p.z),
        new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, p.rot),
        new THREE.Vector3(p.s * 1.4, p.s, p.s * 1.4),
      );
    },
    [],
  );
  const tint = useMemo(() => {
    const rng = createRng(8);
    return (_: number, c: THREE.Color) => {
      const v = 0.7 + rng() * 0.6;
      c.setRGB(v, v * (0.9 + rng() * 0.2), v * 0.85);
    };
  }, []);
  useInstances(ref, bushes, build, tint);
  return <instancedMesh ref={ref} args={[geo, mat, bushes.length]} count={0} receiveShadow />;
}
