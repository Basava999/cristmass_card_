"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { OccasionId } from "@/lib/types";

export default function FestivalAccent3D({ occasion }: { occasion?: OccasionId }) {
  const floatGroupRef = useRef<THREE.Group>(null);
  const pulseLightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floatGroupRef.current) {
      floatGroupRef.current.children.forEach((child, idx) => {
        child.position.y = 1.6 + (idx % 2) * 0.45 + Math.sin(t * 1.4 + idx) * 0.16;
      });
    }
    if (pulseLightRef.current) {
      pulseLightRef.current.intensity = 6.5 + Math.sin(t * 6) * 1.1;
    }
  });

  if (occasion === "diwali") {
    return (
      <group>
        <pointLight ref={pulseLightRef} position={[0, 1.2, 2.2]} color="#ff9933" intensity={7} distance={10} />
        {/* Rangoli Ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 1.35]}>
          <ringGeometry args={[1.65, 2.1, 32]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.42} />
        </mesh>
        {/* 8 Glowing Clay Diyas */}
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = Math.PI * 0.12 + (i / 7) * Math.PI * 0.76;
          const x = Math.cos(angle) * 2.55;
          const z = 1.1 + Math.sin(angle) * 1.75;
          return (
            <group key={i} position={[x, 0.08, z]}>
              <mesh>
                <cylinderGeometry args={[0.14, 0.08, 0.1, 10]} />
                <meshStandardMaterial color="#9a3412" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.14, 0]}>
                <coneGeometry args={[0.055, 0.18, 8]} />
                <meshBasicMaterial color="#fb923c" />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  if (occasion === "wedding") {
    return (
      <group position={[0, 0, -0.1]}>
        <pointLight ref={pulseLightRef} position={[0, 3.3, 1.0]} color="#fde68a" intensity={7} distance={10} />
        {/* Floral Gold Mandap Arch */}
        <mesh position={[0, 2.2, 0]}>
          <torusGeometry args={[2.35, 0.09, 10, 36, Math.PI]} />
          <meshStandardMaterial color="#f5c451" metalness={0.88} roughness={0.2} />
        </mesh>
        {[-2.35, 2.35].map((px, idx) => (
          <mesh key={idx} position={[px, 1.1, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 2.2, 10]} />
            <meshStandardMaterial color="#f5c451" metalness={0.88} roughness={0.22} />
          </mesh>
        ))}
        {/* Rose Marigold Garlands along Arch */}
        {Array.from({ length: 11 }).map((_, idx) => {
          const a = (idx / 10) * Math.PI;
          return (
            <mesh key={idx} position={[Math.cos(a) * 2.35, 2.2 + Math.sin(a) * 2.35, 0.08]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#e11d48" : "#fbbf24"}
                emissive={idx % 2 === 0 ? "#881337" : "#d97706"}
                emissiveIntensity={0.6}
              />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (occasion === "birthday") {
    const colors = ["#fb7185", "#fbbf24", "#38bdf8", "#a78bfa", "#34d399", "#f472b6"];
    return (
      <group ref={floatGroupRef}>
        {[-2.8, -2.1, -1.35, 1.5, 2.25, 2.95].map((bx, idx) => (
          <group key={idx} position={[bx, 1.8, -0.4 + (idx % 2) * 0.9]}>
            <mesh>
              <sphereGeometry args={[0.26, 12, 12]} />
              <meshStandardMaterial color={colors[idx]} metalness={0.45} roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.55, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.7, 4]} />
              <meshBasicMaterial color="#e2e8f0" />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (occasion === "eid") {
    return (
      <group>
        {[-2.75, 2.75].map((lx, idx) => (
          <group key={idx} position={[lx, 0, 0.7]}>
            <pointLight position={[0, 1.95, 0]} color="#34f5c5" intensity={6} distance={8} />
            <mesh position={[0, 1.0, 0]}>
              <cylinderGeometry args={[0.06, 0.09, 2.0, 8]} />
              <meshStandardMaterial color="#f5c451" metalness={0.85} roughness={0.22} />
            </mesh>
            {/* Hexagonal Brass Fanous Lantern */}
            <mesh position={[0, 2.1, 0]}>
              <cylinderGeometry args={[0.28, 0.2, 0.52, 6]} />
              <meshStandardMaterial color="#a7f3d0" emissive="#10b981" emissiveIntensity={1.4} />
            </mesh>
            <mesh position={[0, 2.55, 0]}>
              <torusGeometry args={[0.16, 0.04, 8, 20, Math.PI * 1.4]} />
              <meshStandardMaterial color="#fde68a" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (occasion === "pongal") {
    return (
      <group>
        {/* Decorated Terracotta Pongal Pot */}
        <group position={[2.25, 0, 1.2]}>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.38, 14, 14]} />
            <meshStandardMaterial color="#b45309" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.3, 0.25, 0.16, 12]} />
            <meshStandardMaterial color="#fffbeb" roughness={0.4} />
          </mesh>
        </group>
        {/* Pair of Harvest Sugarcane Stalks */}
        {[-2.6, 2.85].map((sx, idx) => (
          <mesh key={idx} position={[sx, 1.45, 0.3]} rotation={[0, 0, idx === 0 ? 0.08 : -0.08]}>
            <cylinderGeometry args={[0.07, 0.09, 2.9, 8]} />
            <meshStandardMaterial color="#4d7c0f" roughness={0.65} />
          </mesh>
        ))}
      </group>
    );
  }

  if (occasion === "new_year") {
    return (
      <group ref={floatGroupRef}>
        {[-2.6, 2.6].map((sx, idx) => (
          <group key={idx} position={[sx, 1.6, 0.5]}>
            <pointLight color="#fde68a" intensity={6} distance={8} />
            <mesh>
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.6} metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  return null;
}
