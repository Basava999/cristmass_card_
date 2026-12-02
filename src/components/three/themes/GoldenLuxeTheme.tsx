"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { HeroHolidayTree, MoonAndSleighBackdrop, type SceneThemeProps } from "./ThemeSharedProps";

export default function GoldenLuxeTheme({ treeLit, introProgress, onToggleTree }: SceneThemeProps) {
  const bokehRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bokehRef.current) {
      bokehRef.current.children.forEach((orb, idx) => {
        orb.position.y = 1.4 + ((idx * 0.65) % 4) + Math.sin(t * 0.9 + idx) * 0.35;
      });
    }
  });

  return (
    <group>
      <color attach="background" args={["#08060d"]} />
      <fog attach="fog" args={["#18110c", 13, 46]} />

      <ambientLight intensity={0.45} color="#fde68a" />
      <hemisphereLight args={["#fcd34d", "#18120e", 0.75]} />
      <directionalLight position={[5, 14, 7]} intensity={1.45} color="#fffbeb" />

      {/* Obsidian & Champagne Marble Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[28, 48]} />
        <meshStandardMaterial color="#151218" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[3.4, 3.65, 48]} />
        <meshStandardMaterial color="#f6c945" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Grand Golden Ceremonial Arches */}
      {[-4.2, 4.2].map((ax, i) => (
        <group key={i} position={[ax, 0, -4.5]} rotation={[0, i === 0 ? 0.3 : -0.3, 0]}>
          <pointLight position={[0, 3.2, 1.0]} color="#fde68a" intensity={8} distance={10} />
          <mesh position={[0, 2.2, 0]}>
            <torusGeometry args={[2.1, 0.1, 10, 32, Math.PI]} />
            <meshStandardMaterial color="#f5c451" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      ))}

      {/* Floating Warm Champagne Bokeh Spheres */}
      <group ref={bokehRef}>
        {[-4.5, -2.8, -0.5, 2.6, 4.4].map((bx, idx) => (
          <mesh key={idx} position={[bx, 2.4, -2.5 - (idx % 2) * 2]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshBasicMaterial color="#fde68a" transparent opacity={0.48} />
          </mesh>
        ))}
      </group>

      <MoonAndSleighBackdrop introProgress={introProgress} moonColor="#fef3c7" haloColor="#f59e0b" starCount={380} />
      <HeroHolidayTree
        treeLit={treeLit}
        onToggleTree={onToggleTree}
        foliageColor="#85641a"
        metalness={0.78}
        roughness={0.24}
        starColor="#fde68a"
        lightColors={["#fef9c3", "#fde68a", "#fbbf24", "#ffffff"]}
      />
    </group>
  );
}
