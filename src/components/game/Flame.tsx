"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { basicVertex, noiseGLSL } from "@/lib/glsl";

const fragment = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${noiseGLSL}
  void main() {
    vec2 uv = vUv;
    float n = fbm2(vec2(uv.x * 3.0 + uSeed, uv.y * 2.2 - uTime * 2.4));
    float width = 0.5 - abs(uv.x - 0.5 + (n - 0.5) * 0.25 * uv.y);
    float body = smoothstep(0.0, 0.32, width * (1.25 - uv.y * 1.1));
    float f = body * smoothstep(1.0, 0.1, uv.y + n * 0.35) * smoothstep(0.0, 0.08, uv.y);
    vec3 col = mix(uColor, vec3(1.0, 0.92, 0.7), smoothstep(0.35, 0.9, f));
    gl_FragColor = vec4(col * f * 3.2, f);
  }
`;

const flameGeometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);

/** Cheap volumetric-looking flame from two crossed, additive planes. */
export function Flame({
  scale = 1,
  color = "#ff6a1a",
  position = [0, 0, 0],
}: {
  scale?: number;
  color?: string;
  position?: [number, number, number];
}) {
  const seed = position[0] * 3.1 + position[2] * 1.7;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: basicVertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: seed },
          uColor: { value: new THREE.Color(color) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [color, seed],
  );
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });
  return (
    <group position={position} scale={[scale * 0.7, scale, scale * 0.7]}>
      <mesh geometry={flameGeometry} material={material} />
      <mesh geometry={flameGeometry} material={material} rotation={[0, Math.PI / 2, 0]} />
    </group>
  );
}
