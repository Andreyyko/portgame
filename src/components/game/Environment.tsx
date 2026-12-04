"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";

export const SUN_DIRECTION = new THREE.Vector3(-0.45, 0.55, -0.7).normalize();
export const FOG_COLOR = "#24352c";

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uFog;
  uniform float uFlash;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.55, h));
    col = mix(uFog, col, smoothstep(-0.08, 0.12, h));
    float s = max(dot(d, uSun), 0.0);
    col += uGlow * pow(s, 6.0) * 0.55;
    col += uGlow * pow(s, 64.0) * 1.4;
    col += vec3(1.0, 0.92, 0.75) * pow(s, 900.0) * 6.0;
    col += vec3(1.0, 0.9, 0.55) * uFlash * 0.35;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

function Sky() {
  const uniforms = useMemo(
    () => ({
      uSun: { value: SUN_DIRECTION },
      uZenith: { value: new THREE.Color("#101c16") },
      uHorizon: { value: new THREE.Color("#4a5c4a") },
      uGlow: { value: new THREE.Color("#f0b46a") },
      uFog: { value: new THREE.Color(FOG_COLOR) },
      uFlash: { value: 0 },
    }),
    [],
  );

  useFrame(() => {
    const since = (performance.now() - runtime.hud.discoveryFlashAt) / 1000;
    const flash = since >= 0 && since < 2.4 ? Math.sin((since / 2.4) * Math.PI) : 0;
    uniforms.uFlash.value = flash;
  });

  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[380, 32, 16]} />
      <shaderMaterial
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}

export function Atmosphere() {
  const quality = useGameStore((s) => s.quality);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunPos = useMemo(() => SUN_DIRECTION.clone().multiplyScalar(80), []);

  useLayoutEffect(() => {
    scene.fog = new THREE.FogExp2(FOG_COLOR, 0.011);
    scene.background = null;
    scene.environment = null;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.15;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.setClearColor(FOG_COLOR, 1);
    return () => {
      scene.fog = null;
    };
  }, [scene, gl]);

  useFrame(() => {
    const since = (performance.now() - runtime.hud.discoveryFlashAt) / 1000;
    const flash = since >= 0 && since < 2.4 ? Math.sin((since / 2.4) * Math.PI) : 0;
    if (sunRef.current) sunRef.current.intensity = 2.9 + flash * 1.8;
    if (ambientRef.current) ambientRef.current.intensity = 0.7 + flash * 0.55;
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = 0.011 - flash * 0.004;
    }
    gl.toneMappingExposure = 1.15 + flash * 0.35;
  });

  return (
    <>
      <Sky />
      <hemisphereLight args={["#b7cbb8", "#3a2c1c", 1.1]} />
      <ambientLight ref={ambientRef} color="#3d4f42" intensity={0.7} />
      {/* Static sun position — intensity pulses briefly on discovery. */}
      <directionalLight
        ref={sunRef}
        position={sunPos}
        color="#ffc98a"
        intensity={2.9}
        castShadow={quality === "high"}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={10}
        shadow-camera-far={160}
      />
    </>
  );
}
