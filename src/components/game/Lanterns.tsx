"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { materials } from "@/lib/materials";
import { LANTERNS, terrainHeight } from "@/lib/world";

/** Path lanterns rendered as three instanced meshes (post, cage, flame). */
export function Lanterns() {
  const m = materials();
  const postGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.12, 1.7, 0.12);
    g.translate(0, 0.85, 0);
    return g;
  }, []);
  const cageGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.13, 0.16, 0.32, 6, 1, true);
    g.translate(0.22, 1.5, 0);
    return g;
  }, []);
  const flameGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.075, 12, 8);
    g.scale(1, 1.5, 1);
    g.translate(0.22, 1.49, 0);
    return g;
  }, []);
  const flameMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb45e").multiplyScalar(6), toneMapped: false }),
    [],
  );
  useEffect(
    () => () => {
      postGeo.dispose();
      cageGeo.dispose();
      flameGeo.dispose();
      flameMat.dispose();
    },
    [postGeo, cageGeo, flameGeo, flameMat],
  );

  const postRef = useRef<THREE.InstancedMesh>(null);
  const cageRef = useRef<THREE.InstancedMesh>(null);
  const flameRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const meshes = [postRef.current, cageRef.current, flameRef.current];
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    meshes.forEach((mesh) => {
      if (mesh) mesh.count = 0;
    });
    LANTERNS.forEach(([x, z], i) => {
      const side = i % 2 === 0 ? 1 : -1;
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, side > 0 ? Math.PI : 0);
      mat.compose(new THREE.Vector3(x, terrainHeight(x, z) - 0.05, z), q, new THREE.Vector3(1, 1, 1));
      meshes.forEach((mesh) => mesh?.setMatrixAt(i, mat));
    });
    meshes.forEach((mesh) => {
      if (!mesh) return;
      mesh.count = LANTERNS.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, []);

  const base = useMemo(() => new THREE.Color("#ffb45e"), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const f = 5.2 + Math.sin(t * 9) * 0.5 + Math.sin(t * 23.7) * 0.35;
    flameMat.color.copy(base).multiplyScalar(f);
  });

  const n = LANTERNS.length;
  return (
    <group>
      <instancedMesh ref={postRef} args={[postGeo, m.darkWood, n]} count={0} castShadow />
      <instancedMesh ref={cageRef} args={[cageGeo, m.iron, n]} count={0} />
      <instancedMesh ref={flameRef} args={[flameGeo, flameMat, n]} count={0} />
    </group>
  );
}
