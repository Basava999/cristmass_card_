"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { HeroHolidayTree, MoonAndSleighBackdrop, type SceneThemeProps } from "./ThemeSharedProps";

export default function NorthPoleWorkshopTheme({ treeLit, introProgress, onToggleTree }: SceneThemeProps) {
  const gear1Ref = useRef<THREE.Mesh>(null);
  const gear2Ref = useRef<THREE.Mesh>(null);
  const conveyorGroupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (gear1Ref.current) gear1Ref.current.rotation.z = t * 0.7;
    if (gear2Ref.current) gear2Ref.current.rotation.z = -t * 1.1;
    if (conveyorGroupRef.current) {
      conveyorGroupRef.current.children.forEach((child, idx) => {
        const offset = ((t * 0.7 + idx * 1.5) % 6) - 3;
        child.position.x = offset;
      });
    }
  });

  return (
    <group>
      <color attach="background" args={["#06131d"]} />
      <fog attach="fog" args={["#0f2435", 13, 44]} />

      <ambientLight intensity={0.5} color="#bae6fd" />
      <hemisphereLight args={["#7dd3fc", "#1c1917", 0.75]} />
      <directionalLight position={[-4, 12, 8]} intensity={1.2} color="#fef3c7" />

      {/* Workshop Timber Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[28, 40]} />
        <meshStandardMaterial color="#422a1b" roughness={0.82} />
      </mesh>

      {/* Peppermint Candy-Cane Pillars */}
      {[-4.2, 4.2].map((px, i) => (
        <group key={i} position={[px, 0, -2.2]}>
          <pointLight position={[0, 3.2, 1.4]} color="#fde68a" intensity={6} distance={9} />
          {[0, 1, 2, 3, 4, 5].map((band) => (
            <mesh key={band} position={[0, 0.4 + band * 0.75, 0]}>
              <cylinderGeometry args={[0.28, 0.28, 0.75, 14]} />
              <meshStandardMaterial color={band % 2 === 0 ? "#dc2626" : "#fffcf5"} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Rotating Brass Gears & Toy Workbench */}
      <group position={[2.2, 0, -4.4]}>
        <mesh ref={gear1Ref} position={[-0.9, 2.7, 0]}>
          <torusGeometry args={[0.85, 0.16, 8, 12]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh ref={gear2Ref} position={[0.65, 3.4, 0]}>
          <torusGeometry args={[0.55, 0.13, 8, 10]} />
          <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Toy Conveyor Belt */}
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[6.4, 0.25, 1.0]} />
          <meshStandardMaterial color="#1e293b" roughness={0.65} />
        </mesh>
        <group ref={conveyorGroupRef} position={[0, 1.25, 0]}>
          {["#ef4444", "#22c55e", "#eab308", "#38bdf8"].map((col, idx) => (
            <mesh key={idx} position={[idx - 1.5, 0, 0]}>
              <boxGeometry args={[0.48, 0.48, 0.48]} />
              <meshStandardMaterial color={col} roughness={0.45} />
            </mesh>
          ))}
        </group>
      </group>

      <MoonAndSleighBackdrop introProgress={introProgress} moonColor="#fffbeb" haloColor="#4ade80" starCount={300} />
      <HeroHolidayTree
        treeLit={treeLit}
        onToggleTree={onToggleTree}
        foliageColor="#0f4c3a"
        starColor="#4ade80"
        lightColors={["#4ade80", "#facc15", "#ef4444", "#38bdf8"]}
      />
    </group>
  );
}
