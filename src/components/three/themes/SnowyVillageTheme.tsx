"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { HeroHolidayTree, MoonAndSleighBackdrop, type SceneThemeProps } from "./ThemeSharedProps";

export default function SnowyVillageTheme({ treeLit, introProgress, onToggleTree }: SceneThemeProps) {
  const { gl } = useThree();

  // Warm snow-clearing light pool shader on village square
  const snowPoolMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uLit: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uLit;
          varying vec2 vUv;
          void main(){
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            if (r >= 1.0) discard;
            float edge = smoothstep(1.0, 0.25, r);
            float pool = exp(-r * r * 4.5) * (0.72 + 0.08 * sin(uTime * 2.0)) * mix(0.15, 1.0, uLit);
            vec3 col = vec3(0.08, 0.14, 0.26) + vec3(1.0, 0.72, 0.34) * pool * 0.52;
            gl_FragColor = vec4(col, edge * 0.65);
          }`,
      }),
    []
  );

  // Rising chimney smoke puffs on chalet
  const { smokeGeom, smokeMat } = useMemo(() => {
    const count = 24;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) seed[i] = i / count;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime, uPR; varying float vA;
        void main(){
          float cy = fract(aSeed + uTime * 0.16);
          vec3 p = vec3(
            0.8 + cy * 0.85 + sin(uTime * 1.2 + aSeed * 15.0) * 0.18,
            2.9 + cy * 2.5,
            sin(uTime * 0.9 + aSeed * 12.0) * 0.14
          );
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = sin(cy * 3.14159) * (1.0 - cy) * 0.36;
          gl_PointSize = clamp(((58.0 + cy * 95.0) / max(1.0, -mv.z)) * uPR, 3.0, 20.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = exp(-d * d * 2.4) * vA;
          if (a < 0.01) discard;
          gl_FragColor = vec4(0.84, 0.9, 0.98, a);
        }`,
    });
    return { smokeGeom: g, smokeMat: m };
  }, []);

  useEffect(() => {
    return () => {
      snowPoolMat.dispose();
      smokeGeom.dispose();
      smokeMat.dispose();
    };
  }, [snowPoolMat, smokeGeom, smokeMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    snowPoolMat.uniforms.uTime.value = t;
    snowPoolMat.uniforms.uLit.value = treeLit ? 1 : 0;
    smokeMat.uniforms.uTime.value = t;
    smokeMat.uniforms.uPR.value = gl.getPixelRatio();
  });

  return (
    <group>
      <color attach="background" args={["#060b18"]} />
      <fog attach="fog" args={["#0b1428", 12, 46]} />

      <ambientLight intensity={0.48} color="#9bc1ff" />
      <hemisphereLight args={["#74a4ff", "#1c2840", 0.78]} />
      <directionalLight position={[-6, 14, 8]} intensity={1.35} color="#dbeafe" />

      <MoonAndSleighBackdrop introProgress={introProgress} moonColor="#fff4d6" haloColor="#fde68a" starCount={480} />

      {/* Snowy Ground, Warm Clearing Pool & Cobblestone Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[28, 48]} />
        <meshStandardMaterial color="#dce9f8" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.9, 0.02, -0.7]} material={snowPoolMat}>
        <circleGeometry args={[3.8, 32]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 3]}>
        <planeGeometry args={[2.1, 14]} />
        <meshStandardMaterial color="#64748b" roughness={0.95} />
      </mesh>

      {/* Cozy Village Chalets with Chimney Smoke */}
      {[
        { pos: [-5.4, 0, -4.5] as [number, number, number], rot: 0.48, hasSmoke: true },
        { pos: [4.9, 0, -4.2] as [number, number, number], rot: -0.42, hasSmoke: false },
      ].map((c, idx) => (
        <group key={idx} position={c.pos} rotation={[0, c.rot, 0]}>
          <pointLight position={[0, 1.2, 2.0]} color="#ffaf4d" intensity={7} distance={8} />
          <mesh position={[0, 1.0, 0]}>
            <boxGeometry args={[2.6, 2.0, 2.2]} />
            <meshStandardMaterial color="#4a2b1d" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.65, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[2.35, 1.45, 4]} />
            <meshStandardMaterial color="#f0f7ff" roughness={0.85} />
          </mesh>
          <mesh position={[0.8, 2.6, 0]}>
            <boxGeometry args={[0.38, 0.9, 0.38]} />
            <meshStandardMaterial color="#5c281b" roughness={0.9} />
          </mesh>
          {c.hasSmoke && <points geometry={smokeGeom} material={smokeMat} frustumCulled={false} />}
          <mesh position={[-0.6, 1.05, 1.12]}>
            <planeGeometry args={[0.55, 0.55]} />
            <meshBasicMaterial color="#ffd27d" />
          </mesh>
          <mesh position={[0.6, 1.05, 1.12]}>
            <planeGeometry args={[0.55, 0.55]} />
            <meshBasicMaterial color="#ffd27d" />
          </mesh>
        </group>
      ))}

      {/* Street Lantern Posts with Halo */}
      {[-2.35, 2.35].map((lx, i) => (
        <group key={i} position={[lx, 0, 2.2]}>
          <pointLight position={[0, 2.35, 0]} color="#ffc86b" intensity={5.8} distance={7.5} />
          <mesh position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.055, 0.08, 2.3, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.18, 0.14, 0.34, 6]} />
            <meshBasicMaterial color="#ffe49e" />
          </mesh>
        </group>
      ))}

      <HeroHolidayTree treeLit={treeLit} onToggleTree={onToggleTree} />
    </group>
  );
}
