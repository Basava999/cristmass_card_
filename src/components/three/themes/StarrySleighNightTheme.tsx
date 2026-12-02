"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { HeroHolidayTree, MoonAndSleighBackdrop, type SceneThemeProps } from "./ThemeSharedProps";

export default function StarrySleighNightTheme({ treeLit, introProgress, onToggleTree }: SceneThemeProps) {
  const auroraRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (auroraRef.current) {
      auroraRef.current.rotation.z = Math.sin(t * 0.28) * 0.08;
      auroraRef.current.position.y = 8.4 + Math.sin(t * 0.45) * 0.35;
    }
  });

  return (
    <group>
      <color attach="background" args={["#030714"]} />
      <fog attach="fog" args={["#08182d", 14, 48]} />

      <ambientLight intensity={0.46} color="#99f6e4" />
      <hemisphereLight args={["#34d399", "#0f172a", 0.8]} />
      <directionalLight position={[-6, 13, 6]} intensity={1.35} color="#ccfbf1" />

      {/* Arctic Snowfield */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#d9ecff" roughness={0.86} />
      </mesh>

      {/* Snow-Capped Alpine Peaks Horizon */}
      {[
        { x: -12, z: -15, h: 7.5, r: 5.5 },
        { x: -4.5, z: -17, h: 9.2, r: 6.2 },
        { x: 5.2, z: -16.5, h: 8.6, r: 5.8 },
        { x: 13, z: -14.5, h: 7.0, r: 5.0 },
      ].map((m, idx) => (
        <mesh key={idx} position={[m.x, m.h * 0.48, m.z]}>
          <coneGeometry args={[m.r, m.h, 6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.92} />
        </mesh>
      ))}

      {/* Aurora Borealis Ribbon */}
      <mesh ref={auroraRef} position={[0, 8.4, -19]} rotation={[0.25, 0, 0]}>
        <torusGeometry args={[12, 1.15, 8, 48, Math.PI]} />
        <meshBasicMaterial color="#34f5c5" transparent opacity={0.22} />
      </mesh>

      <MoonAndSleighBackdrop introProgress={introProgress} moonColor="#e0f2fe" haloColor="#34f5c5" starCount={460} />
      <HeroHolidayTree
        treeLit={treeLit}
        onToggleTree={onToggleTree}
        foliageColor="#114b5f"
        starColor="#34f5c5"
        lightColors={["#34f5c5", "#a78bfa", "#e0f2fe", "#fde68a"]}
      />
    </group>
  );
}
