"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { noiseGLSL } from "@/lib/glsl";
import { createRng } from "@/lib/noise";
import { terrainHeight } from "@/lib/world";
import { SUN_DIRECTION } from "./Environment";

const vertex = /* glsl */ `
  uniform vec3 uAxis;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    vec3 origin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec3 p = origin + uAxis * position.y;
    vec3 toCam = normalize(cameraPosition - p);
    vec3 side = normalize(cross(uAxis, toCam));
    p += side * position.x;
    vUv = uv;
    vFade = smoothstep(2.0, 9.0, length(cameraPosition - p));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vFade;
  ${noiseGLSL}
  void main() {
    float edge = pow(sin(vUv.x * 3.14159), 2.5);
    float len = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
    float n = 0.55 + vnoise(vec2(vUv.x * 3.0 + uTime * 0.15, vUv.y * 2.0 - uTime * 0.05)) * 0.6;
    float a = edge * len * n * vFade * 0.085;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

const SHAFTS = [
  { x: -6, z: -4, w: 3.2 },
  { x: 4, z: -12, w: 2.2 },
  { x: -12, z: -20, w: 4.2 },
  { x: 10, z: 2, w: 2.6 },
  { x: -2, z: -28, w: 3.6 },
  { x: 14, z: -24, w: 2.0 },
  { x: -15, z: 8, w: 2.8 },
  { x: 2, z: 18, w: 3.0 },
];

export function LightShafts() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uAxis: { value: SUN_DIRECTION.clone() },
          uTime: { value: 0 },
          uColor: { value: new THREE.Color("#ffd29a") },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  const geometries = useMemo(() => {
    const rng = createRng(31);
    return SHAFTS.map((s) => {
      const len = 38 + rng() * 14;
      const g = new THREE.PlaneGeometry(s.w, len, 1, 6);
      g.translate(0, len / 2, 0);
      return g;
    });
  }, []);

  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
      material.dispose();
    },
    [geometries, material],
  );

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      {SHAFTS.map((s, i) => (
        <mesh
          key={i}
          geometry={geometries[i]}
          material={material}
          position={[s.x, terrainHeight(s.x, s.z), s.z]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
