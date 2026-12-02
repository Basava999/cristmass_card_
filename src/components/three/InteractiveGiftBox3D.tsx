"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export default function InteractiveGiftBox3D({
  position = [1.45, 0.28, 1.15],
  opened,
  accentHex = "#f5d061",
  onOpen,
}: {
  position?: [number, number, number];
  opened: boolean;
  accentHex?: string;
  onOpen: () => void;
}) {
  const lidRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (lidRef.current) {
      const target = opened ? -1.45 : 0;
      lidRef.current.rotation.x += (target - lidRef.current.rotation.x) * Math.min(1, dt * 8);
    }
    if (groupRef.current && !opened) {
      groupRef.current.position.y = position[1] + Math.sin(t * 2.6) * 0.04;
      groupRef.current.rotation.y = Math.sin(t * 1.1) * 0.08 - 0.25;
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, -0.25, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    >
      {/* Box base */}
      <mesh>
        <boxGeometry args={[0.62, 0.52, 0.62]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* Satin cross ribbon */}
      <mesh>
        <boxGeometry args={[0.64, 0.53, 0.12]} />
        <meshStandardMaterial color={accentHex} metalness={0.8} roughness={0.22} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.12, 0.53, 0.64]} />
        <meshStandardMaterial color={accentHex} metalness={0.8} roughness={0.22} />
      </mesh>

      {/* Hinged Lid */}
      <group ref={lidRef} position={[0, 0.26, -0.31]}>
        <group position={[0, 0.05, 0.31]}>
          <mesh>
            <boxGeometry args={[0.68, 0.12, 0.68]} />
            <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.7, 0.13, 0.13]} />
            <meshStandardMaterial color={accentHex} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.13, 0.13, 0.7]} />
            <meshStandardMaterial color={accentHex} metalness={0.8} roughness={0.2} />
          </mesh>
          {[-0.1, 0.1].map((bx, i) => (
            <mesh key={i} position={[bx, 0.11, 0]} rotation={[0.35, 0, i === 0 ? 0.5 : -0.5]}>
              <torusGeometry args={[0.095, 0.028, 6, 14]} />
              <meshStandardMaterial color={accentHex} metalness={0.82} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Warm internal glow when opened */}
      {opened && <pointLight position={[0, 0.45, 0]} color="#ffe58f" intensity={6} distance={4} />}
    </group>
  );
}
