"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { basicVertex, noiseGLSL } from "@/lib/glsl";
import { materials } from "@/lib/materials";
import { runeCircleTexture, targetFaceTexture } from "@/lib/textures";
import type { TargetVariant } from "@/types/project";
import type { VariantProps, VariantSpec } from "./types";

/* -------------------------------------------------------------------------- */
/*  Wooden archery boss on an easel                                           */
/* -------------------------------------------------------------------------- */

function WoodenTarget({ bodyRef, reaction, accentMat, accent, shadows }: VariantProps) {
  const m = materials();
  const face = useMemo(() => targetFaceTexture(`#${accent.getHexString()}`), [accent]);
  useFrame(() => {
    const b = bodyRef.current;
    if (b) b.rotation.x = -0.18 - reaction.current.swing * 0.35;
  });
  return (
    <group>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} material={m.darkWood} position={[x, 1.05, 0.12]} rotation={[0.12, 0, x > 0 ? -0.1 : 0.1]} castShadow={shadows}>
          <boxGeometry args={[0.09, 2.2, 0.09]} />
        </mesh>
      ))}
      <mesh material={m.darkWood} position={[0, 1.0, -0.45]} rotation={[-0.42, 0, 0]} castShadow={shadows}>
        <boxGeometry args={[0.08, 2.2, 0.08]} />
      </mesh>
      <mesh material={m.darkWood} position={[0, 0.72, 0.16]} castShadow={shadows}>
        <boxGeometry args={[1.25, 0.08, 0.1]} />
      </mesh>
      <group ref={bodyRef} position={[0, 1.5, 0.05]}>
        <mesh material={m.rope} rotation={[Math.PI / 2, 0, 0]} castShadow={shadows}>
          <cylinderGeometry args={[0.78, 0.78, 0.22, 40]} />
        </mesh>
        <mesh position={[0, 0, 0.112]}>
          <circleGeometry args={[0.77, 48]} />
          <meshStandardMaterial map={face} roughness={0.95} />
        </mesh>
        <mesh material={accentMat} position={[0, 0, 0.1]}>
          <torusGeometry args={[0.79, 0.022, 8, 64]} />
        </mesh>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Floating runic ring                                                       */
/* -------------------------------------------------------------------------- */

function RunicTarget({ bodyRef, reaction, accentMat, accent, shadows }: VariantProps) {
  const m = materials();
  const runes = useRef<THREE.Mesh>(null);
  const shards = useRef<THREE.Group>(null);
  const runeMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: runeCircleTexture(),
        color: accent.clone().multiplyScalar(2),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    [accent],
  );
  const groundRunes = useMemo(() => runeMat.clone(), [runeMat]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const r = reaction.current;
    const b = bodyRef.current;
    if (b) {
      b.position.y = 2.25 + Math.sin(t * 1.1) * 0.12 - r.swing * 0.15;
      b.rotation.z = Math.sin(t * 0.5) * 0.05 + r.swing * 0.3;
    }
    if (runes.current) runes.current.rotation.z = t * (0.25 + r.flash * 4);
    if (shards.current) shards.current.rotation.z = -t * 0.6;
    runeMat.color.copy(accent).multiplyScalar(1.6 + r.flash * 6 + (r.discovered ? 0.8 : 0));
    groundRunes.opacity = 0.35 + Math.sin(t * 1.4) * 0.1 + r.flash * 0.5;
  });
  return (
    <group>
      <mesh material={m.darkStone} position={[0, 0.2, 0]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.9, 1.05, 0.4, 12]} />
      </mesh>
      <mesh material={groundRunes} position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.7, 1.7]} />
      </mesh>
      <group ref={bodyRef} position={[0, 2.25, 0]}>
        <mesh material={m.gold} castShadow={shadows}>
          <torusGeometry args={[0.95, 0.06, 12, 64]} />
        </mesh>
        <mesh material={accentMat}>
          <torusGeometry args={[0.82, 0.018, 8, 64]} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.9, 48]} />
          <meshStandardMaterial color="#0c1310" transparent opacity={0.55} side={THREE.DoubleSide} roughness={0.3} />
        </mesh>
        <mesh ref={runes} material={runeMat} position={[0, 0, 0.01]}>
          <circleGeometry args={[0.88, 48]} />
        </mesh>
        <group ref={shards}>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh key={i} material={accentMat} position={[Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0]} rotation={[0, 0, a]} scale={[0.07, 0.16, 0.07]}>
                <octahedronGeometry args={[1, 0]} />
              </mesh>
            );
          })}
        </group>
      </group>
      <pointLight position={[0, 2.25, 0.6]} color={accent} intensity={4} distance={7} decay={2} />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Stone portal with a swirling vortex                                       */
/* -------------------------------------------------------------------------- */

const vortexFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFlash;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${noiseGLSL}
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float a = atan(p.y, p.x);
    float spiral = fbm2(vec2(a * 2.0 - r * 4.0 + uTime * 0.8, r * 3.0 - uTime * 0.4));
    float core = smoothstep(0.5, 0.0, r);
    float edge = smoothstep(1.0, 0.85, r);
    vec3 col = mix(uColor * 0.6, vec3(1.0, 0.95, 0.85), core * 0.6 + spiral * 0.3);
    float intensity = (0.4 + spiral * 0.9 + core) * edge * (1.0 + uFlash * 3.0);
    gl_FragColor = vec4(col * intensity, edge);
  }
`;

function PortalTarget({ bodyRef, reaction, accent, shadows }: VariantProps) {
  const m = materials();
  const vortex = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: basicVertex,
        fragmentShader: vortexFragment,
        uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uColor: { value: accent.clone() } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [accent],
  );
  const blocks = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return { a, x: Math.cos(a) * 1.3, y: Math.sin(a) * 1.3 };
    });
  }, []);
  useFrame((state) => {
    const r = reaction.current;
    vortex.uniforms.uTime.value = state.clock.elapsedTime * (1 + r.flash * 3);
    vortex.uniforms.uFlash.value = r.flash + (r.discovered ? 0.25 : 0);
    if (bodyRef.current) bodyRef.current.scale.setScalar(1 + r.swing * 0.06);
  });
  return (
    <group>
      <mesh material={m.darkStone} position={[0, 0.2, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[3.2, 0.4, 1.0]} />
      </mesh>
      <group position={[0, 1.75, 0]}>
        {blocks.map((b, i) => (
          <mesh
            key={i}
            material={i === 3 ? m.gold : m.stone}
            position={[b.x, b.y, 0]}
            rotation={[0, 0, b.a]}
            castShadow={shadows}
          >
            <boxGeometry args={[0.5, 0.62, 0.55]} />
          </mesh>
        ))}
        <group ref={bodyRef}>
          <mesh material={vortex}>
            <circleGeometry args={[1.08, 48]} />
          </mesh>
        </group>
      </group>
      <pointLight position={[0, 1.75, 0.8]} color={accent} intensity={5} distance={8} decay={2} />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Floating crystal inside gimbal rings                                      */
/* -------------------------------------------------------------------------- */

function CrystalTarget({ bodyRef, reaction, accentMat, accent, shadows }: VariantProps) {
  const m = materials();
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const crystal = useRef<THREE.Mesh>(null);
  const spin = useRef(0);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const r = reaction.current;
    spin.current += dt * (0.6 + r.flash * 14);
    if (bodyRef.current) bodyRef.current.position.y = 2.15 + Math.sin(t * 0.9) * 0.1;
    if (crystal.current) crystal.current.rotation.y = spin.current;
    if (ringA.current) ringA.current.rotation.set(t * 0.5, t * 0.3, 0);
    if (ringB.current) ringB.current.rotation.set(0, t * -0.4, t * 0.6);
  });
  return (
    <group>
      <mesh material={m.stone} position={[0, 0.45, 0]} castShadow={shadows} receiveShadow>
        <cylinderGeometry args={[0.45, 0.7, 0.9, 8]} />
      </mesh>
      <mesh material={m.gold} position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.52, 0.48, 0.06, 8]} />
      </mesh>
      <group ref={bodyRef} position={[0, 2.15, 0]}>
        <mesh ref={crystal} material={accentMat} scale={[0.42, 0.8, 0.42]} castShadow={shadows}>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
        <mesh ref={ringA} material={m.gold}>
          <torusGeometry args={[0.85, 0.025, 8, 64]} />
        </mesh>
        <mesh ref={ringB} material={m.gold}>
          <torusGeometry args={[1.0, 0.02, 8, 64]} />
        </mesh>
      </group>
      <pointLight position={[0, 2.15, 0]} color={accent} intensity={5} distance={8} decay={2} />
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hanging shield on a wooden gallows                                        */
/* -------------------------------------------------------------------------- */

function ShieldTarget({ bodyRef, reaction, accentMat, shadows }: VariantProps) {
  const m = materials();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) bodyRef.current.rotation.x = Math.sin(t * 0.8) * 0.03 - reaction.current.swing * 0.6;
  });
  return (
    <group>
      {[-1.0, 1.0].map((x) => (
        <mesh key={x} material={m.darkWood} position={[x, 1.5, 0]} castShadow={shadows}>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
        </mesh>
      ))}
      <mesh material={m.darkWood} position={[0, 2.95, 0]} castShadow={shadows}>
        <boxGeometry args={[2.4, 0.16, 0.18]} />
      </mesh>
      <group ref={bodyRef} position={[0, 2.88, 0]}>
        {[-0.32, 0.32].map((x) => (
          <mesh key={x} material={m.iron} position={[x, -0.2, 0]} rotation={[0, 0, x > 0 ? 0.18 : -0.18]}>
            <cylinderGeometry args={[0.012, 0.012, 0.42, 5]} />
          </mesh>
        ))}
        <group position={[0, -1.1, 0]}>
          <mesh material={m.wood} rotation={[Math.PI / 2, 0, 0]} castShadow={shadows}>
            <cylinderGeometry args={[0.72, 0.72, 0.08, 40]} />
          </mesh>
          <mesh material={m.iron} position={[0, 0, 0.0]}>
            <torusGeometry args={[0.72, 0.045, 8, 48]} />
          </mesh>
          <mesh material={accentMat} position={[0, 0, 0.042]}>
            <ringGeometry args={[0.36, 0.44, 48]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0, 0.04]} scale={[1, 1, 0.55]}>
            <sphereGeometry args={[0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export const VARIANT_SPECS: Record<TargetVariant, VariantSpec> = {
  wooden: { collider: { kind: "disc", radius: 0.78, center: [0, 0, 0.11] }, labelY: 2.75 },
  runic: { collider: { kind: "disc", radius: 0.92, center: [0, 0, 0] }, labelY: 3.75 },
  portal: { collider: { kind: "disc", radius: 1.08, center: [0, 0, 0] }, labelY: 3.6 },
  crystal: { collider: { kind: "sphere", radius: 0.72, center: [0, 0, 0] }, labelY: 3.55 },
  shield: { collider: { kind: "disc", radius: 0.74, center: [0, -1.1, 0.05] }, labelY: 3.55 },
};

export const VARIANT_COMPONENTS: Record<TargetVariant, (p: VariantProps) => React.JSX.Element> = {
  wooden: WoodenTarget,
  runic: RunicTarget,
  portal: PortalTarget,
  crystal: CrystalTarget,
  shield: ShieldTarget,
};
