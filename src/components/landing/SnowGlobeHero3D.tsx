"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";

class GlobeBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function GlobeInterior({ shakeEnergy }: { shakeEnergy: React.MutableRefObject<number> }) {
  const snowRef = useRef<THREE.Points>(null);
  const groupRef = useRef<THREE.Group>(null);
  const count = 260;

  const { geom, speeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = Math.cbrt(Math.random()) * 1.48;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = Math.max(-0.65, r * Math.cos(phi));
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      sp[i] = 0.25 + Math.random() * 0.55;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geom: g, speeds: sp };
  }, []);

  useEffect(() => () => geom.dispose(), [geom]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const pts = snowRef.current;
    if (shakeEnergy.current > 0) {
      shakeEnergy.current = Math.max(0, shakeEnergy.current - dt * 1.1);
    }
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.35) * 0.18;
      if (shakeEnergy.current > 0.05) {
        groupRef.current.rotation.z = Math.sin(t * 28) * 0.08 * shakeEnergy.current;
      } else {
        groupRef.current.rotation.z *= 0.9;
      }
    }
    if (pts) {
      const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
      const swirl = 1 + shakeEnergy.current * 5.2;
      for (let i = 0; i < count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        y -= dt * speeds[i] * 0.55 * swirl;
        const angle = dt * (0.25 + shakeEnergy.current * 2.4);
        const nx = x * Math.cos(angle) - z * Math.sin(angle);
        const nz = x * Math.sin(angle) + z * Math.cos(angle);
        x = nx;
        z = nz;
        if (y < -0.68 || x * x + y * y + z * z > 2.25) {
          const r = Math.random() * 1.25;
          const a = Math.random() * Math.PI * 2;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
          y = 0.8 + Math.random() * 0.55;
        }
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.6} color="#b4d2ff" />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff3d6" />
      <pointLight position={[0, 0.5, 0.7]} intensity={6} distance={5} color="#ffae42" />

      {/* Snowy ground inside globe */}
      <mesh position={[0, -0.78, 0]}>
        <cylinderGeometry args={[1.44, 1.28, 0.36, 32]} />
        <meshStandardMaterial color="#e5f0ff" roughness={0.85} />
      </mesh>

      {/* Miniature glowing cottage */}
      <group position={[-0.45, -0.45, -0.1]} rotation={[0, 0.45, 0]}>
        <mesh>
          <boxGeometry args={[0.56, 0.4, 0.46]} />
          <meshStandardMaterial color="#5c3422" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.33, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[0.48, 0.32, 4]} />
          <meshStandardMaterial color="#eef6ff" roughness={0.8} />
        </mesh>
        <mesh position={[0.12, 0.02, 0.235]}>
          <planeGeometry args={[0.16, 0.16]} />
          <meshBasicMaterial color="#ffd27d" />
        </mesh>
      </group>

      {/* Miniature evergreen Christmas tree */}
      <group position={[0.42, -0.62, 0.12]}>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.3, 8]} />
          <meshStandardMaterial color="#3e2415" />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.38 + i * 0.3, 0]}>
            <coneGeometry args={[0.42 - i * 0.1, 0.46, 12]} />
            <meshStandardMaterial color="#0f4733" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 1.18, 0]}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Swirling snow particles */}
      <points ref={snowRef} geometry={geom}>
        <pointsMaterial color="#ffffff" size={0.045} transparent opacity={0.9} depthWrite={false} />
      </points>

      {/* Outer glass sphere */}
      <mesh>
        <sphereGeometry args={[1.68, 36, 28]} />
        <meshPhysicalMaterial
          color="#d8eeff"
          transparent
          opacity={0.18}
          roughness={0.05}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Ornate walnut & gold pedestal */}
      <mesh position={[0, -1.65, 0]}>
        <cylinderGeometry args={[1.15, 1.38, 0.56, 32]} />
        <meshStandardMaterial color="#2b1215" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, -1.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.16, 0.045, 10, 32]} />
        <meshStandardMaterial color="#f5c451" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

function FallbackGlobe2D({ onShake }: { onShake: () => void }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center">
      <div className="animate-float relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-full border-2 border-amber-200/40 bg-gradient-to-b from-[#0c1a38] via-[#172c58] to-[#e5f0ff]/15 shadow-[0_0_60px_rgba(251,191,36,0.25)]">
        <div className="absolute bottom-6 h-12 w-56 rounded-full bg-slate-100/90 blur-[1px]" />
        <div className="relative z-10 mt-10 flex items-end gap-4">
          <div className="h-12 w-14 rounded-sm bg-amber-950 shadow-lg">
            <div className="mx-auto mt-3 h-4 w-4 rounded-xs bg-amber-300 shadow-[0_0_12px_#fbbf24]" />
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xl text-amber-200">✦</span>
            <div className="h-0 w-0 border-x-[22px] border-b-[46px] border-x-transparent border-b-emerald-800" />
          </div>
        </div>
      </div>
      <div className=" -mt-4 h-12 w-48 rounded-b-3xl border-t-4 border-amber-400 bg-gradient-to-b from-rose-950 to-[#18070a]" />
      <button
        type="button"
        onClick={onShake}
        className="mt-4 rounded-full border border-amber-200/35 bg-black/50 px-4 py-1.5 text-xs text-amber-100"
      >
        ✦ Interactive Snow-Globe (2D Safe Mode)
      </button>
    </div>
  );
}

export default function SnowGlobeHero3D() {
  const shakeEnergy = useRef(0);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) setFallback(true);
    } catch {
      setFallback(true);
    }
  }, []);

  const triggerShake = () => {
    shakeEnergy.current = 1.4;
  };

  return (
    <div className="relative h-[340px] w-full sm:h-[420px]">
      {fallback ? (
        <FallbackGlobe2D onShake={triggerShake} />
      ) : (
        <GlobeBoundary onFail={() => setFallback(true)}>
          <Canvas camera={{ position: [0, 0.35, 5.1], fov: 42 }} dpr={[1, 1.75]} gl={{ alpha: true, antialias: true }}>
            <GlobeInterior shakeEnergy={shakeEnergy} />
            <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} minPolarAngle={1.0} maxPolarAngle={1.9} />
          </Canvas>
        </GlobeBoundary>
      )}

      <button
        type="button"
        onClick={triggerShake}
        className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-amber-200/40 bg-black/55 px-4 py-1.5 text-xs font-medium text-amber-100 backdrop-blur-md transition hover:bg-amber-300/20 active:scale-95"
      >
        ✦ Shake 3D Snow-Globe
      </button>
    </div>
  );
}
