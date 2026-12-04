"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { arrowGeometry } from "@/lib/arrowGeometry";
import { MAX_ARROWS, runtime } from "@/lib/runtime";
import { useArrowPhysics } from "@/hooks/useArrowPhysics";

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
const ONE = new THREE.Vector3(1, 1, 1);

/** Renders the pooled arrows (instanced) and their in-flight light trails. */
export function ArrowSystem() {
  useArrowPhysics();

  const geometry = useMemo(() => arrowGeometry(), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }),
    [],
  );
  const trailGeometry = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.0, 0.012, 1, 6, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.5);
    return g;
  }, []);
  const trailMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#ffd59a").multiplyScalar(2.2),
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  const arrows = useRef<THREE.InstancedMesh>(null);
  const trails = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      rot: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      wobble: new THREE.Quaternion(),
      axis: new THREE.Vector3(1, 0, 0),
      scale: new THREE.Vector3(),
    }),
    [],
  );

  useLayoutEffect(() => {
    const a = arrows.current;
    const t = trails.current;
    if (!a || !t) return;
    for (let i = 0; i < MAX_ARROWS; i++) {
      a.setMatrixAt(i, HIDDEN);
      t.setMatrixAt(i, HIDDEN);
    }
    a.instanceMatrix.needsUpdate = true;
    t.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state) => {
    const a = arrows.current;
    const t = trails.current;
    if (!a || !t) return;
    const time = state.clock.elapsedTime;
    const { m, rot, q, wobble, axis, scale } = scratch;

    runtime.arrows.forEach((arrow, i) => {
      if (!arrow.active) {
        a.setMatrixAt(i, HIDDEN);
        t.setMatrixAt(i, HIDDEN);
        return;
      }
      // Quiver briefly after impact.
      const since = time - arrow.stuckAt;
      const quivering = !arrow.flying && since < 0.8;
      if (quivering) wobble.setFromAxisAngle(axis, Math.sin(since * 55) * Math.exp(-since * 7) * 0.06);
      else wobble.identity();

      if (arrow.stuckTo) {
        m.multiplyMatrices(arrow.stuckTo.object.matrixWorld, arrow.localMatrix);
        if (quivering) m.multiply(rot.makeRotationFromQuaternion(wobble));
      } else {
        q.copy(arrow.quaternion).multiply(wobble);
        m.compose(arrow.position, q, ONE);
      }
      a.setMatrixAt(i, m);

      if (arrow.flying) {
        const speed = arrow.velocity.length();
        scale.set(1, 1, Math.min(2.4, speed * 0.035));
        m.compose(arrow.position, arrow.quaternion, scale);
        t.setMatrixAt(i, m);
      } else {
        t.setMatrixAt(i, HIDDEN);
      }
    });
    a.instanceMatrix.needsUpdate = true;
    t.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh
        ref={arrows}
        args={[geometry, material, MAX_ARROWS]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh ref={trails} args={[trailGeometry, trailMaterial, MAX_ARROWS]} frustumCulled={false} />
    </group>
  );
}
