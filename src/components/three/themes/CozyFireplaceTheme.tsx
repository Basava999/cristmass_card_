"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { HeroHolidayTree, MoonAndSleighBackdrop, type SceneThemeProps } from "./ThemeSharedProps";

export default function CozyFireplaceTheme({ treeLit, introProgress, onToggleTree }: SceneThemeProps) {
  const flameRef = useRef<THREE.PointLight>(null);
  const flameMeshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 9.5) * 0.14 + Math.cos(t * 15) * 0.08;
    if (flameRef.current) flameRef.current.intensity = 15 * flicker;
    if (flameMeshRef.current) {
      flameMeshRef.current.scale.set(1, 0.9 + Math.sin(t * 8) * 0.18, 1);
    }
  });

  return (
    <group>
      <color attach="background" args={["#140706"]} />
      <fog attach="fog" args={["#1f0c0a", 12, 42]} />

      <ambientLight intensity={0.42} color="#ffcaa6" />
      <hemisphereLight args={["#ff9d6b", "#2a120c", 0.7]} />
      <directionalLight position={[4, 10, 8]} intensity={0.9} color="#ffd7b8" />

      {/* Warm Hardwood Floor & Crimson Hearth Rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[28, 40]} />
        <meshStandardMaterial color="#3c1f14" roughness={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.6]}>
        <planeGeometry args={[7.4, 5.2]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.95} />
      </mesh>

      {/* Brick Chimney & Glowing Fireplace Hearth */}
      <group position={[1.7, 0, -4.4]} rotation={[0, -0.25, 0]}>
        <pointLight ref={flameRef} position={[0, 1.0, 1.4]} color="#ff7a29" intensity={15} distance={14} />
        <mesh position={[0, 2.2, 0]}>
          <boxGeometry args={[3.4, 4.4, 1.3]} />
          <meshStandardMaterial color="#57241a" roughness={0.92} />
        </mesh>
        {/* Mantel Shelf */}
        <mesh position={[0, 2.35, 0.72]}>
          <boxGeometry args={[3.8, 0.24, 0.55]} />
          <meshStandardMaterial color="#2c150c" roughness={0.6} />
        </mesh>
        {/* Firebox Cavern + Crackling Flame */}
        <mesh position={[0, 0.9, 0.42]}>
          <boxGeometry args={[1.9, 1.5, 0.65]} />
          <meshStandardMaterial color="#120705" roughness={0.95} />
        </mesh>
        <mesh ref={flameMeshRef} position={[0, 0.72, 0.58]}>
          <coneGeometry args={[0.55, 0.95, 10]} />
          <meshBasicMaterial color="#ff9e2c" />
        </mesh>
        {/* Velvet Stockings */}
        {[-1.1, 0, 1.1].map((sx, idx) => (
          <group key={idx} position={[sx, 1.95, 0.88]}>
            <mesh>
              <boxGeometry args={[0.32, 0.55, 0.14]} />
              <meshStandardMaterial color={idx === 1 ? "#15803d" : "#b91c1c"} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[0.36, 0.14, 0.18]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Frosted Window Framing Moon & Sleigh */}
      <MoonAndSleighBackdrop introProgress={introProgress} moonColor="#ffedd5" haloColor="#fb923c" starCount={240} />
      <HeroHolidayTree
        treeLit={treeLit}
        onToggleTree={onToggleTree}
        foliageColor="#14452f"
        starColor="#ffb266"
        lightColors={["#ffb266", "#fde68a", "#ef4444", "#fff7ed"]}
      />
    </group>
  );
}
