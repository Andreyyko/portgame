"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { runtime } from "@/lib/runtime";

const CAPACITY = 900;
const RINGS = 6;

const vertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying vec3 vColor;
  void main() {
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (90.0 / max(-mv.z, 0.1));
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * a * a, a);
  }
`;

const WHITE = new THREE.Color("#fff3d6");
const Z_AXIS = new THREE.Vector3(0, 0, 1);

export function ImpactEffects() {
  const dpr = useThree((s) => s.viewport.dpr);

  const sim = useMemo(
    () => ({
      pos: new Float32Array(CAPACITY * 3),
      vel: new Float32Array(CAPACITY * 3),
      life: new Float32Array(CAPACITY),
      maxLife: new Float32Array(CAPACITY).fill(1),
      base: new Float32Array(CAPACITY * 3),
      size: new Float32Array(CAPACITY),
      cursor: 0,
    }),
    [],
  );

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(sim.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(CAPACITY * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(CAPACITY), 1).setUsage(THREE.DynamicDrawUsage));
    return g;
  }, [sim]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { uPixelRatio: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const ringGeometry = useMemo(() => new THREE.RingGeometry(0.85, 1, 48), []);
  const rings = useMemo(
    () =>
      Array.from({ length: RINGS }, () => ({
        material: new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
        age: 99,
        strength: 1,
      })),
    [],
  );
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringCursor = useRef(0);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      ringGeometry.dispose();
      rings.forEach((r) => r.material.dispose());
    },
    [geometry, material, ringGeometry, rings],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    material.uniforms.uPixelRatio.value = dpr;

    // Spawn queued impacts.
    while (runtime.impacts.length) {
      const ev = runtime.impacts.shift()!;
      const count = Math.round(55 * ev.strength) + 10;
      for (let k = 0; k < count; k++) {
        const i = sim.cursor;
        sim.cursor = (sim.cursor + 1) % CAPACITY;
        sim.pos[i * 3] = ev.point.x;
        sim.pos[i * 3 + 1] = ev.point.y;
        sim.pos[i * 3 + 2] = ev.point.z;
        const spread = 2.6;
        const speed = 1 + Math.random() * 4.5 * Math.min(ev.strength, 1.3);
        sim.vel[i * 3] = ev.normal.x * speed + (Math.random() - 0.5) * spread;
        sim.vel[i * 3 + 1] = ev.normal.y * speed + Math.random() * 2.2;
        sim.vel[i * 3 + 2] = ev.normal.z * speed + (Math.random() - 0.5) * spread;
        const l = 0.45 + Math.random() * 0.9;
        sim.life[i] = l;
        sim.maxLife[i] = l;
        const c = Math.random() < 0.35 ? WHITE : ev.color;
        const boost = ev.strength > 0.5 ? 3 : 1;
        sim.base[i * 3] = c.r * boost;
        sim.base[i * 3 + 1] = c.g * boost;
        sim.base[i * 3 + 2] = c.b * boost;
        sim.size[i] = (ev.strength > 0.5 ? 0.5 : 0.9) + Math.random() * 1.2;
      }
      if (ev.strength > 0.5) {
        const ri = ringCursor.current;
        ringCursor.current = (ri + 1) % RINGS;
        const ring = rings[ri];
        const mesh = ringRefs.current[ri];
        ring.age = 0;
        ring.strength = ev.strength;
        ring.material.color.copy(ev.color).multiplyScalar(3);
        if (mesh) {
          mesh.position.copy(ev.point).addScaledVector(ev.normal, 0.02);
          mesh.quaternion.setFromUnitVectors(Z_AXIS, ev.normal);
        }
      }
    }

    // Integrate particles.
    const colors = geometry.attributes.aColor.array as Float32Array;
    const sizes = geometry.attributes.aSize.array as Float32Array;
    for (let i = 0; i < CAPACITY; i++) {
      if (sim.life[i] <= 0) {
        sizes[i] = 0;
        continue;
      }
      sim.life[i] -= dt;
      const j = i * 3;
      sim.vel[j + 1] -= 5.5 * dt;
      const drag = 1 - 2.2 * dt;
      sim.vel[j] *= drag;
      sim.vel[j + 1] *= drag;
      sim.vel[j + 2] *= drag;
      sim.pos[j] += sim.vel[j] * dt;
      sim.pos[j + 1] += sim.vel[j + 1] * dt;
      sim.pos[j + 2] += sim.vel[j + 2] * dt;
      const a = Math.max(0, sim.life[i] / sim.maxLife[i]);
      colors[j] = sim.base[j] * a;
      colors[j + 1] = sim.base[j + 1] * a;
      colors[j + 2] = sim.base[j + 2] * a;
      sizes[i] = sim.size[i] * (0.4 + a * 0.6);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aColor.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;

    // Shockwave rings.
    rings.forEach((ring, i) => {
      const mesh = ringRefs.current[i];
      if (!mesh) return;
      ring.age += dt;
      const p = Math.min(1, ring.age / 0.65);
      mesh.visible = p < 1;
      const s = 0.2 + (1 - Math.pow(1 - p, 3)) * 1.6 * ring.strength;
      mesh.scale.setScalar(s);
      ring.material.opacity = (1 - p) * 0.9;
    });
  });

  return (
    <group>
      <points geometry={geometry} material={material} frustumCulled={false} />
      {rings.map((r, i) => (
        <mesh
          key={i}
          ref={(el) => {
            ringRefs.current[i] = el;
          }}
          geometry={ringGeometry}
          material={r.material}
          visible={false}
        />
      ))}
    </group>
  );
}
