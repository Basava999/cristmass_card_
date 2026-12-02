"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface SceneThemeProps {
  treeLit: boolean;
  introProgress: number;
  onToggleTree: () => void;
}

export function HeroHolidayTree({
  treeLit,
  onToggleTree,
  foliageColor = "#0b3b29",
  lightColors = ["#fde68a", "#fb7185", "#4ade80", "#60a5fa", "#fffbeb"],
  starColor = "#fbbf24",
  metalness = 0.08,
  roughness = 0.78,
}: {
  treeLit: boolean;
  onToggleTree: () => void;
  foliageColor?: string;
  lightColors?: string[];
  starColor?: string;
  metalness?: number;
  roughness?: number;
}) {
  const starRef = useRef<THREE.Mesh>(null);

  const lightPositions = useMemo(() => {
    const arr: { pos: [number, number, number]; col: string }[] = [];
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const y = 0.7 + t * 3.1;
      const r = 1.28 * (1 - t * 0.82);
      const a = t * Math.PI * 2 * 5.2;
      arr.push({
        pos: [Math.cos(a) * r, y, Math.sin(a) * r],
        col: lightColors[i % lightColors.length],
      });
    }
    return arr;
  }, [lightColors]);

  useFrame((state) => {
    if (starRef.current) {
      starRef.current.rotation.y = state.clock.elapsedTime * 0.65;
    }
  });

  return (
    <group
      position={[-1.9, 0, -0.7]}
      onClick={(e) => {
        e.stopPropagation();
        onToggleTree();
      }}
    >
      {treeLit && <pointLight position={[0, 2.2, 1.2]} color={starColor} intensity={14} distance={10} />}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.18, 0.26, 0.9, 10]} />
        <meshStandardMaterial color="#3b2316" roughness={0.9} />
      </mesh>
      {[0, 1, 2, 3, 4].map((tier) => (
        <mesh key={tier} position={[0, 1.15 + tier * 0.62, 0]}>
          <coneGeometry args={[1.42 - tier * 0.23, 1.08, 16]} />
          <meshStandardMaterial color={foliageColor} metalness={metalness} roughness={roughness} />
        </mesh>
      ))}
      <mesh ref={starRef} position={[0, 4.32, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#fff6cc"
          emissive={starColor}
          emissiveIntensity={treeLit ? 2.2 : 0.35}
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>
      {lightPositions.map((lp, idx) => (
        <mesh key={idx} position={lp.pos}>
          <sphereGeometry args={[0.045, 6, 6]} />
          <meshStandardMaterial color={lp.col} emissive={lp.col} emissiveIntensity={treeLit ? 1.85 : 0.05} />
        </mesh>
      ))}
    </group>
  );
}

export function MoonAndSleighBackdrop({
  introProgress,
  moonColor = "#fff4d6",
  haloColor = "#fde68a",
  starCount = 340,
}: {
  introProgress: number;
  moonColor?: string;
  haloColor?: string;
  starCount?: number;
}) {
  const sleighRef = useRef<THREE.Group>(null);

  const starGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 42;
      const th = ((i * 1.6180339) % 1) * Math.PI * 2;
      const el = 0.08 + (((i * 0.754877) % 1) * 1.22);
      pos[i * 3] = Math.cos(el) * Math.sin(th) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = -Math.cos(el) * Math.cos(th) * r;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [starCount]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (sleighRef.current) {
      const p = introProgress < 1 ? introProgress : (t * 0.06) % 1;
      sleighRef.current.position.set(-12 + p * 24, 10.2 + Math.sin(p * Math.PI) * 2.4, -22);
      sleighRef.current.rotation.z = Math.cos(p * Math.PI) * 0.12;
    }
  });

  return (
    <group>
      <points geometry={starGeom}>
        <pointsMaterial color="#fff8e7" size={0.22} transparent opacity={0.9} depthWrite={false} />
      </points>
      <mesh position={[0, 11.4, -28]}>
        <circleGeometry args={[3.4, 32]} />
        <meshBasicMaterial color={moonColor} />
      </mesh>
      <mesh position={[0, 11.4, -28.2]}>
        <circleGeometry args={[5.5, 32]} />
        <meshBasicMaterial color={haloColor} transparent opacity={0.16} />
      </mesh>

      <group ref={sleighRef} position={[-10, 10.5, -22]}>
        <mesh>
          <boxGeometry args={[1.35, 0.42, 0.55]} />
          <meshStandardMaterial color="#991b1b" emissive="#450a0a" />
        </mesh>
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[1.65, 0.08, 0.62]} />
          <meshStandardMaterial color="#f5c451" metalness={0.9} roughness={0.2} />
        </mesh>
        {[1.3, 2.2].map((rx, idx) => (
          <group key={idx} position={[rx, 0.08, 0]}>
            <mesh>
              <capsuleGeometry args={[0.14, 0.35, 4, 8]} />
              <meshStandardMaterial color="#6b3d24" />
            </mesh>
            {idx === 1 && (
              <mesh position={[0.32, 0.14, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshBasicMaterial color="#ff2d2d" />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
