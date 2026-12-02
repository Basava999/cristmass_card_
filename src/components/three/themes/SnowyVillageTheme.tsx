"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export default function SnowyVillageTheme({
  treeLit,
  introProgress,
  onToggleTree,
}: {
  treeLit: boolean;
  introProgress: number;
  onToggleTree: () => void;
}) {
  const sleighRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);

  // Subtle scattered starfield in upper dome
  const starGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 42;
      const th = Math.random() * Math.PI * 2;
      const el = 0.08 + Math.random() * 1.25;
      pos[i * 3] = Math.cos(el) * Math.sin(th) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = -Math.cos(el) * Math.cos(th) * r;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // Tree lights spiral coordinates
  const lightPositions = useMemo(() => {
    const arr: { pos: [number, number, number]; col: string }[] = [];
    const cols = ["#fde68a", "#fb7185", "#4ade80", "#60a5fa", "#fffbeb"];
    for (let i = 0; i < 48; i++) {
      const t = i / 47;
      const y = 0.7 + t * 3.1;
      const r = 1.28 * (1 - t * 0.82);
      const a = t * Math.PI * 2 * 5.2;
      arr.push({
        pos: [Math.cos(a) * r, y, Math.sin(a) * r],
        col: cols[i % cols.length],
      });
    }
    return arr;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (starRef.current) {
      starRef.current.rotation.y = t * 0.6;
    }
    if (sleighRef.current) {
      // Crosses cleanly in front of the glowing Full Moon during the 5s intro, then arcs majestically overhead
      const p = introProgress < 1 ? introProgress : ((t * 0.06) % 1);
      const x = -12 + p * 24;
      const y = 10.2 + Math.sin(p * Math.PI) * 2.4;
      const z = -22;
      sleighRef.current.position.set(x, y, z);
      sleighRef.current.rotation.z = Math.cos(p * Math.PI) * 0.12;
    }
  });

  return (
    <group>
      <color attach="background" args={["#060b18"]} />
      <fog attach="fog" args={["#0b1428", 12, 46]} />

      <ambientLight intensity={0.48} color="#9bc1ff" />
      <hemisphereLight args={["#74a4ff", "#1c2840", 0.75]} />
      <directionalLight position={[-6, 14, 8]} intensity={1.35} color="#dbeafe" />

      {/* Stars & Full Moon */}
      <points geometry={starGeom}>
        <pointsMaterial color="#fff8e7" size={0.22} transparent opacity={0.9} depthWrite={false} />
      </points>
      <mesh position={[0, 11.4, -28]}>
        <circleGeometry args={[3.4, 32]} />
        <meshBasicMaterial color="#fff4d6" />
      </mesh>
      <mesh position={[0, 11.4, -28.2]}>
        <circleGeometry args={[5.4, 32]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.14} />
      </mesh>

      {/* Sleigh Crossing the Moon */}
      <group ref={sleighRef} position={[-10, 10.5, -22]}>
        <mesh>
          <boxGeometry args={[1.35, 0.42, 0.55]} />
          <meshStandardMaterial color="#991b1b" emissive="#450a0a" />
        </mesh>
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[1.65, 0.08, 0.62]} />
          <meshStandardMaterial color="#f5c451" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.1, 0.45, 0]}>
          <sphereGeometry args={[0.22, 8, 8]} />
          <meshStandardMaterial color="#dc2626" />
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

      {/* Snowy Ground & Cobblestone Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[28, 48]} />
        <meshStandardMaterial color="#dce9f8" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 3]}>
        <planeGeometry args={[2.1, 14]} />
        <meshStandardMaterial color="#64748b" roughness={0.95} />
      </mesh>

      {/* Village Cottages */}
      {[
        { pos: [-5.4, 0, -4.5] as [number, number, number], rot: 0.48 },
        { pos: [4.9, 0, -4.2] as [number, number, number], rot: -0.42 },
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

      {/* Street Lantern Posts */}
      {[-2.35, 2.35].map((lx, i) => (
        <group key={i} position={[lx, 0, 2.2]}>
          <pointLight position={[0, 2.35, 0]} color="#ffc86b" intensity={5.5} distance={7} />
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

      {/* Interactive Hero Christmas Tree */}
      <group
        position={[-1.9, 0, -0.7]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleTree();
        }}
      >
        {treeLit && <pointLight position={[0, 2.2, 1.2]} color="#ffbe55" intensity={14} distance={10} />}
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.18, 0.26, 0.9, 10]} />
          <meshStandardMaterial color="#3b2316" roughness={0.9} />
        </mesh>
        {[0, 1, 2, 3, 4].map((tier) => (
          <mesh key={tier} position={[0, 1.15 + tier * 0.62, 0]}>
            <coneGeometry args={[1.42 - tier * 0.23, 1.08, 16]} />
            <meshStandardMaterial color="#0b3b29" roughness={0.78} />
          </mesh>
        ))}
        {/* Star topper */}
        <mesh ref={starRef} position={[0, 4.32, 0]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial
            color="#fff3b8"
            emissive="#fbbf24"
            emissiveIntensity={treeLit ? 2.2 : 0.4}
            metalness={0.7}
            roughness={0.2}
          />
        </mesh>
        {/* Fairy light bulbs */}
        {lightPositions.map((lp, idx) => (
          <mesh key={idx} position={lp.pos}>
            <sphereGeometry args={[0.045, 6, 6]} />
            <meshStandardMaterial
              color={lp.col}
              emissive={lp.col}
              emissiveIntensity={treeLit ? 1.8 : 0.05}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
