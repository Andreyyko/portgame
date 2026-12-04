"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useBowMechanics, RELOAD_TIME } from "@/hooks/useBowMechanics";
import { arrowGeometry, ARROW_LENGTH } from "@/lib/arrowGeometry";
import { materials } from "@/lib/materials";
import { damp, lerp } from "@/lib/noise";
import { runtime } from "@/lib/runtime";
import { woodBumpTexture, woodTexture } from "@/lib/textures";
import { useGameStore } from "@/store/gameStore";

/** Limb tip in limb-local space (upper limb; lower is mirrored). */
const TIP = new THREE.Vector3(0, 0.76, 0.085);
const DRAW_LENGTH = 0.44;
/** Large enough to read as a weapon, still safely inside the FOV. */
const BOW_SCALE = 0.46;

const REST = { pos: new THREE.Vector3(-0.22, -0.2, -0.82), rot: new THREE.Euler(0.05, 0.1, 0.3) };
const AIM = { pos: new THREE.Vector3(-0.11, -0.11, -0.76), rot: new THREE.Euler(0.015, 0.035, 0.1) };

function limbGeometry(sign: 1 | -1) {
  const pts = [
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0, 0.24, 0.028),
    new THREE.Vector3(0, 0.42, 0.075),
    new THREE.Vector3(0, 0.58, 0.112),
    new THREE.Vector3(0, 0.69, 0.118),
    new THREE.Vector3(0, 0.76, 0.085),
  ].map((p) => p.setY(p.y * sign));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubular = 48;
  const radial = 10;
  const geo = new THREE.TubeGeometry(curve, tubular, 0.017, radial, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    curve.getPointAt(t, c);
    const taper = lerp(1.25, 0.42, Math.pow(t, 0.9));
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c);
      // Limbs are wide and flat rather than round.
      v.x *= taper * 1.7;
      v.y *= taper * 0.75;
      v.z *= taper * 0.75;
      pos.setXYZ(idx, c.x + v.x, c.y + v.y, c.z + v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const X_AXIS = new THREE.Vector3(1, 0, 0);
const span = new THREE.Vector3();

/** Stretches a unit-height, base-anchored mesh from `a` to `b`. */
function placeBetween(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  mesh.position.copy(a);
  span.copy(b).sub(a);
  mesh.scale.set(1, span.length(), 1);
  mesh.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, span.normalize());
}

export function Bow() {
  useBowMechanics();
  const camera = useThree((s) => s.camera);
  const phase = useGameStore((s) => s.phase);

  const upperGeo = useMemo(() => limbGeometry(1), []);
  const lowerGeo = useMemo(() => limbGeometry(-1), []);
  const limbMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: woodTexture(),
        bumpMap: woodBumpTexture(),
        bumpScale: 0.04,
        color: "#c4a078",
        roughness: 0.55,
        metalness: 0.05,
        // View-model: don't get crushed by scene shadows.
        shadowSide: THREE.FrontSide,
      }),
    [],
  );
  const gemMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#a8f0c4", emissive: "#5fd39a", emissiveIntensity: 1, roughness: 0.2 }),
    [],
  );
  const stringMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e9dfc6", roughness: 0.7 }), []);
  useEffect(
    () => () => {
      upperGeo.dispose();
      lowerGeo.dispose();
      limbMat.dispose();
      gemMat.dispose();
      stringMat.dispose();
    },
    [upperGeo, lowerGeo, limbMat, gemMat, stringMat],
  );

  const m = materials();
  const root = useRef<THREE.Group>(null);
  const hold = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const lower = useRef<THREE.Group>(null);
  const stringTop = useRef<THREE.Mesh>(null);
  const stringBottom = useRef<THREE.Mesh>(null);
  const nocked = useRef<THREE.Mesh>(null);

  const state = useRef({ presence: 0, swayX: 0, swayY: 0, lastYaw: 0, lastPitch: 0, snap: 0 });
  const scratch = useMemo(
    () => ({
      tipTop: new THREE.Vector3(),
      tipBottom: new THREE.Vector3(),
      nock: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      e: new THREE.Euler(),
      pos: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((frame, delta) => {
    const r = root.current;
    const h = hold.current;
    if (!r || !h) return;
    const s = useGameStore.getState();
    const dt = Math.min(delta, 1 / 30);
    const time = frame.clock.elapsedTime;
    const st = state.current;
    const bow = runtime.bow;
    const p = runtime.player;

    const visible = s.phase === "game" && !s.activeProjectId && !s.paused;
    st.presence += ((visible ? 1 : 0) - st.presence) * damp(visible ? 5 : 9, dt);
    r.visible = st.presence > 0.01;
    if (!r.visible) return;

    // Parent in view space: sit just in front of the near plane, never intersecting it.
    r.position.copy(camera.position);
    r.quaternion.copy(camera.quaternion);

    // Weapon sway lags behind mouse look.
    const dYaw = p.yaw - st.lastYaw;
    const dPitch = p.pitch - st.lastPitch;
    st.lastYaw = p.yaw;
    st.lastPitch = p.pitch;
    const reduced = s.reducedMotion;
    st.swayX = THREE.MathUtils.clamp(st.swayX + dYaw * 0.5, -0.05, 0.05) * (1 - damp(8, dt));
    st.swayY = THREE.MathUtils.clamp(st.swayY - dPitch * 0.5, -0.05, 0.05) * (1 - damp(8, dt));

    const draw = bow.draw;
    const aim = THREE.MathUtils.smoothstep(draw, 0, 0.6);
    const { pos, e, q } = scratch;
    pos.copy(REST.pos).lerp(AIM.pos, aim);
    const breath = reduced ? 0 : Math.sin(time * 1.4) * 0.004;
    const walk = reduced ? 0 : p.moving * (1 - aim * 0.6);
    pos.x += Math.cos(p.bobPhase) * 0.012 * walk + st.swayX;
    pos.y += Math.abs(Math.sin(p.bobPhase)) * 0.012 * walk + breath + st.swayY - (1 - st.presence) * 0.45;

    // Release kick: bow jolts forward and rotates as the string snaps.
    const since = time - bow.releasedAt;
    const kick = since < 0.4 ? Math.sin(Math.min(1, since / 0.4) * Math.PI) * Math.exp(-since * 6) : 0;
    pos.z -= kick * 0.05;
    // Hand tremor near full draw.
    const strain = Math.max(0, draw - 0.85) * 0.004;
    pos.x += Math.sin(time * 31) * strain;
    pos.y += Math.cos(time * 27) * strain;

    h.position.copy(pos);
    e.set(
      lerp(REST.rot.x, AIM.rot.x, aim) - kick * 0.12,
      lerp(REST.rot.y, AIM.rot.y, aim),
      lerp(REST.rot.z, AIM.rot.z, aim),
    );
    h.quaternion.setFromEuler(e);

    // Limb flex and string.
    const flex = draw * 0.13 - kick * 0.03;
    if (upper.current) upper.current.rotation.x = flex;
    if (lower.current) lower.current.rotation.x = -flex;
    const { tipTop, tipBottom, nock } = scratch;
    q.setFromAxisAngle(X_AXIS, flex);
    tipTop.copy(TIP).applyQuaternion(q);
    q.setFromAxisAngle(X_AXIS, -flex);
    tipBottom.set(TIP.x, -TIP.y, TIP.z).applyQuaternion(q);

    // String vibration after release.
    const vib = since < 0.6 ? Math.sin(since * 90) * Math.exp(-since * 9) * 0.02 : 0;
    nock.set(vib * 0.4, 0, (tipTop.z + tipBottom.z) / 2 + draw * DRAW_LENGTH + vib);
    if (stringTop.current) placeBetween(stringTop.current, tipTop, nock);
    if (stringBottom.current) placeBetween(stringBottom.current, nock, tipBottom);

    // Nocked arrow slides in after each shot.
    if (nocked.current) {
      const reload = bow.ready ? 1 : THREE.MathUtils.smoothstep(since, RELOAD_TIME * 0.35, RELOAD_TIME);
      nocked.current.visible = reload > 0.02;
      nocked.current.position.set(0.024, -0.06 * (1 - reload), nock.z - ARROW_LENGTH);
    }

    gemMat.emissiveIntensity = 0.8 + draw * 5 + Math.sin(time * 2) * 0.2;
  });

  const stringGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.0022, 0.0022, 1, 5);
    g.translate(0, 0.5, 0);
    return g;
  }, []);
  const arrowGeo = useMemo(() => arrowGeometry(), []);
  const arrowMat = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }),
    [],
  );

  if (phase !== "game") return null;

  return (
    <group ref={root} visible={false} renderOrder={10} frustumCulled={false}>
      <group ref={hold} scale={BOW_SCALE}>
        {/* Riser */}
        <mesh material={limbMat} position={[0, 0, -0.005]} castShadow={false} receiveShadow={false}>
          <boxGeometry args={[0.036, 0.26, 0.05]} />
        </mesh>
        <mesh material={m.leather} position={[0, -0.01, 0.012]} castShadow={false} receiveShadow={false}>
          <cylinderGeometry args={[0.023, 0.025, 0.12, 12]} />
        </mesh>
        {[-0.055, -0.03, -0.005, 0.02, 0.045].map((y) => (
          <mesh key={y} material={m.leather} position={[0, y - 0.01, 0.012]} castShadow={false} receiveShadow={false}>
            <torusGeometry args={[0.025, 0.003, 6, 16]} />
          </mesh>
        ))}
        <mesh material={m.gold} position={[0, 0.115, 0]} castShadow={false} receiveShadow={false}>
          <boxGeometry args={[0.04, 0.012, 0.055]} />
        </mesh>
        <mesh material={m.gold} position={[0, -0.12, 0]} castShadow={false} receiveShadow={false}>
          <boxGeometry args={[0.04, 0.012, 0.055]} />
        </mesh>
        <mesh material={gemMat} position={[0, 0.07, -0.032]} scale={[0.6, 1, 0.5]} castShadow={false} receiveShadow={false}>
          <octahedronGeometry args={[0.018, 0]} />
        </mesh>

        {/* Limbs */}
        <group ref={upper}>
          <mesh geometry={upperGeo} material={limbMat} castShadow={false} receiveShadow={false} />
          <mesh material={m.gold} position={TIP} castShadow={false} receiveShadow={false}>
            <sphereGeometry args={[0.009, 10, 8]} />
          </mesh>
        </group>
        <group ref={lower}>
          <mesh geometry={lowerGeo} material={limbMat} castShadow={false} receiveShadow={false} />
          <mesh material={m.gold} position={[TIP.x, -TIP.y, TIP.z]} castShadow={false} receiveShadow={false}>
            <sphereGeometry args={[0.009, 10, 8]} />
          </mesh>
        </group>

        <mesh ref={stringTop} geometry={stringGeo} material={stringMat} castShadow={false} receiveShadow={false} />
        <mesh ref={stringBottom} geometry={stringGeo} material={stringMat} castShadow={false} receiveShadow={false} />
        <mesh ref={nocked} geometry={arrowGeo} material={arrowMat} castShadow={false} receiveShadow={false} />
      </group>
    </group>
  );
}
