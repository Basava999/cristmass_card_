"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import SantaCharacter, { type SantaPose } from "./SantaCharacter";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function SantaSkyArrivalRig3D({
  arrivalProgress,
  pose,
  giftOpened,
  accentHex = "#f5d061",
  reducedMotion,
  onOpenGift,
  onTapSanta,
}: {
  arrivalProgress: number;
  pose: SantaPose;
  giftOpened: boolean;
  accentHex?: string;
  reducedMotion: boolean;
  onOpenGift: () => void;
  onTapSanta: () => void;
}) {
  const sleighGroupRef = useRef<THREE.Group>(null);
  const santaWalkRef = useRef<THREE.Group>(null);
  const santaInSleighRef = useRef<THREE.Group>(null);
  const deerGroupRef = useRef<THREE.Group>(null);
  const giftRigRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const waxCardRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.Points>(null);

  const [hovered, setHovered] = useState(false);

  // Cleanup cursor cleanly on unmount
  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") document.body.style.cursor = "auto";
    };
  }, []);

  // Curved Sleigh Flight Path descending from Moonlit Aurora down to Village Square
  const flightSpline = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-11.5, 11.8, -20.5),
        new THREE.Vector3(-5.2, 7.6, -11.5),
        new THREE.Vector3(3.4, 3.8, -4.8),
        new THREE.Vector3(2.2, 0.95, -1.6),
        new THREE.Vector3(1.65, 0.16, -0.45),
      ]),
    []
  );

  // Curved golden sleigh runners
  const runnerGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.1, -1.05),
      new THREE.Vector3(0, -0.1, 0.65),
      new THREE.Vector3(0, 0.12, 1.08),
      new THREE.Vector3(0, 0.38, 1.24),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.045, 8, false);
  }, []);

  // 160-particle glowing flight stardust trail attached behind sleigh
  const trailGeom = useMemo(() => {
    const count = 160;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const k = i / count;
      pos[i * 3] = Math.sin(i * 1.9) * 0.36 * (0.3 + k);
      pos[i * 3 + 1] = 0.25 + Math.cos(i * 1.3) * 0.28 * k;
      pos[i * 3 + 2] = -1.2 - k * 7.5;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // 48 orbiting gift aura sparkles + fountain burst
  const { sparkGeom, sparkVel } = useMemo(() => {
    const count = 64;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rad = 0.52 + (i % 3) * 0.18;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = ((i % 7) - 3) * 0.09;
      pos[i * 3 + 2] = Math.sin(a) * rad;
      vel[i * 3] = Math.cos(a) * (1.2 + (i % 4) * 0.4);
      vel[i * 3 + 1] = 1.8 + (i % 5) * 0.55;
      vel[i * 3 + 2] = Math.sin(a) * (1.2 + (i % 4) * 0.4);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { sparkGeom: g, sparkVel: vel };
  }, []);

  useEffect(() => {
    return () => {
      runnerGeom.dispose();
      trailGeom.dispose();
      sparkGeom.dispose();
    };
  }, [runnerGeom, trailGeom, sparkGeom]);

  const openedTimeRef = useRef(-1);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const progress = reducedMotion ? 1 : arrivalProgress;

    // 1. Move Sleigh along spline until progress = 0.78
    const tFlight = Math.min(1, progress / 0.78);
    if (sleighGroupRef.current) {
      const pos = flightSpline.getPoint(tFlight);
      const tan = flightSpline.getTangent(tFlight);
      sleighGroupRef.current.position.copy(pos);

      const yawTarget = Math.atan2(tan.x, tan.z);
      const parkedYaw = -0.38;
      const blendYaw = tFlight < 0.92 ? yawTarget : THREE.MathUtils.lerp(yawTarget, parkedYaw, smoothstep(0.92, 1.0, tFlight));
      const pitchTarget = tFlight < 0.92 ? -tan.y * 0.55 : 0;
      const bankRoll = tFlight < 0.95 ? Math.sin(tFlight * Math.PI * 2) * 0.22 * (1 - tFlight) : 0;

      sleighGroupRef.current.rotation.set(pitchTarget, blendYaw, bankRoll);
    }

    // 2. Galloping reindeer motion in flight, gentle breathing idle once landed
    if (deerGroupRef.current) {
      deerGroupRef.current.children.forEach((deer, idx) => {
        if (tFlight < 1 && !reducedMotion) {
          deer.position.y = 0.42 + Math.abs(Math.sin(t * 10 + idx * 1.1)) * 0.28;
          deer.rotation.x = Math.cos(t * 10 + idx * 1.1) * 0.18;
        } else {
          deer.position.y = 0.4 + Math.sin(t * 2 + idx) * 0.025;
          deer.rotation.x = 0;
        }
      });
    }

    // 3. Touchdown golden snow shockwave
    if (shockwaveRef.current) {
      const wave = progress >= 0.74 && progress < 0.96 ? smoothstep(0.74, 0.96, progress) : 0;
      shockwaveRef.current.visible = wave > 0 && wave < 0.99;
      const s = 0.5 + wave * 3.8;
      shockwaveRef.current.scale.set(s, s, 1);
      const mat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - wave) * 0.75;
    }

    // 4. Santa rides in sleigh then dismounts and walks toward camera holding out gift
    const walkT = smoothstep(0.78, 1.0, progress);
    if (santaInSleighRef.current) {
      santaInSleighRef.current.visible = progress < 0.78;
    }
    if (santaWalkRef.current) {
      santaWalkRef.current.visible = progress >= 0.78;
      const sx = THREE.MathUtils.lerp(1.45, 0, walkT);
      const sz = THREE.MathUtils.lerp(-0.2, 1.65, walkT);
      const bob = walkT > 0.02 && walkT < 0.98 ? Math.abs(Math.sin(walkT * Math.PI * 5)) * 0.08 : 0;
      santaWalkRef.current.position.set(sx, bob, sz);
      santaWalkRef.current.rotation.y = THREE.MathUtils.lerp(-0.55, 0, walkT);
    }

    // 5. Levitating Clickable Gift + Golden Card presentation
    const giftAppear = smoothstep(0.84, 1.0, progress);
    if (giftRigRef.current) {
      giftRigRef.current.visible = giftAppear > 0.01;
      const targetScale = giftAppear * (hovered ? 1.13 : 1.0);
      const hoverY = Math.sin(t * 2.5) * 0.06;
      giftRigRef.current.scale.setScalar(Math.max(0.001, targetScale));
      giftRigRef.current.position.set(0, 1.02 + hoverY, 2.75);
      giftRigRef.current.rotation.y = Math.sin(t * 1.1) * 0.14;
    }

    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 0.95;
    if (ring2Ref.current) ring2Ref.current.rotation.z = -t * 0.72;

    if (lidRef.current) {
      const targetLid = giftOpened ? -1.55 : 0;
      lidRef.current.rotation.x += (targetLid - lidRef.current.rotation.x) * Math.min(1, dt * 8);
    }
    if (waxCardRef.current) {
      const cardRise = giftOpened ? 0.45 : 0;
      waxCardRef.current.position.y += (0.42 + cardRise - waxCardRef.current.position.y) * Math.min(1, dt * 6);
    }

    // Spark fountain when opened
    if (giftOpened && openedTimeRef.current < 0) openedTimeRef.current = t;
    if (sparksRef.current) {
      const posAttr = sparksRef.current.geometry.attributes.position as THREE.BufferAttribute;
      if (giftOpened && openedTimeRef.current > 0) {
        const age = Math.min(2.4, t - openedTimeRef.current);
        for (let i = 0; i < posAttr.count; i++) {
          posAttr.setXYZ(
            i,
            sparkVel[i * 3] * age * 0.55,
            sparkVel[i * 3 + 1] * age - 1.2 * age * age,
            sparkVel[i * 3 + 2] * age * 0.55
          );
        }
        posAttr.needsUpdate = true;
      } else {
        sparksRef.current.rotation.y = t * 0.9;
      }
    }
  });

  const reindeerSlots: [number, number][] = [
    [-0.44, 2.25],
    [0.44, 2.25],
    [-0.44, 3.35],
    [0.44, 3.35],
  ];

  return (
    <group>
      {/* Hero Sky Sleigh + 4 Galloping Reindeer + Stardust Ribbon */}
      <group ref={sleighGroupRef} position={[-11.5, 11.8, -20.5]}>
        <pointLight position={[0, 1.1, 0]} color="#ffcf75" intensity={8} distance={10} />

        {/* Stardust Comet Trail (visible during sky descent) */}
        {arrivalProgress < 0.8 && (
          <points geometry={trailGeom}>
            <pointsMaterial
              color="#fde68a"
              size={0.16}
              transparent
              opacity={Math.max(0, 0.9 * (1 - arrivalProgress / 0.8))}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </points>
        )}

        {/* Crimson Sleigh Hull */}
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[1.25, 0.52, 1.85]} />
          <meshStandardMaterial color="#991b1b" metalness={0.35} roughness={0.28} />
        </mesh>
        {/* High Velvet Backrest */}
        <mesh position={[0, 0.82, -0.78]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[1.26, 0.65, 0.16]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.35} />
        </mesh>
        {/* Golden Rim & Gift Sack in Sleigh */}
        <mesh position={[0, 0.65, -0.45]}>
          <sphereGeometry args={[0.45, 12, 12]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.82} />
        </mesh>
        {/* Pair of Swept Golden Runners */}
        <mesh position={[-0.58, 0.1, 0]} geometry={runnerGeom}>
          <meshStandardMaterial color="#f5c451" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[0.58, 0.1, 0]} geometry={runnerGeom}>
          <meshStandardMaterial color="#f5c451" metalness={0.92} roughness={0.18} />
        </mesh>

        {/* Santa seated in sleigh during sky descent */}
        <group ref={santaInSleighRef} position={[0, 0.35, 0.1]}>
          <SantaCharacter pose="wave" position={[0, 0, 0]} />
        </group>

        {/* Golden Harness Reins */}
        {[-0.44, 0.44].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0.48, 2.0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 2.8, 6]} />
            <meshStandardMaterial color="#f5c451" metalness={0.85} roughness={0.2} />
          </mesh>
        ))}

        {/* 4 Harnessed Reindeer + Rudolph */}
        <group ref={deerGroupRef}>
          {reindeerSlots.map(([rx, rz], idx) => (
            <group key={idx} position={[rx, 0.42, rz]}>
              {/* Body */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.16, 0.38, 6, 10]} />
                <meshStandardMaterial color="#784225" roughness={0.8} />
              </mesh>
              {/* Head */}
              <mesh position={[0, 0.25, 0.26]}>
                <sphereGeometry args={[0.14, 10, 10]} />
                <meshStandardMaterial color="#8c4e2d" roughness={0.78} />
              </mesh>
              {/* Antlers */}
              {[-0.08, 0.08].map((ax, ai) => (
                <mesh key={ai} position={[ax, 0.42, 0.22]} rotation={[0, 0, ai === 0 ? 0.35 : -0.35]}>
                  <cylinderGeometry args={[0.012, 0.018, 0.24, 6]} />
                  <meshStandardMaterial color="#e5d3b3" roughness={0.6} />
                </mesh>
              ))}
              {/* Lead Reindeer Rudolph's Glowing Red Nose */}
              {idx >= 2 && (
                <mesh position={[0, 0.24, 0.42]}>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshBasicMaterial color={idx === 3 ? "#ff2b2b" : "#fca5a5"} />
                </mesh>
              )}
            </group>
          ))}
        </group>
      </group>

      {/* Touchdown Golden Shockwave Ring */}
      <mesh ref={shockwaveRef} position={[1.65, 0.05, -0.45]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.7, 1.0, 36]} />
        <meshBasicMaterial color={accentHex} transparent opacity={0.7} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Santa Dismounted Standing Center Stage */}
      <group ref={santaWalkRef} visible={false}>
        <SantaCharacter pose={pose} position={[0, 0, 0]} onTapSanta={onTapSanta} />
      </group>

      {/* Levitating Interactive Clickable Gift Box + Wax-Sealed Card */}
      <group
        ref={giftRigRef}
        position={[0, 1.02, 2.75]}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          if (typeof document !== "undefined") document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          if (typeof document !== "undefined") document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onOpenGift();
        }}
      >
        <pointLight color={accentHex} intensity={hovered ? 12 : 6.5} distance={6} />

        {/* Rotating Champagne-Gold Halo Rings */}
        <mesh ref={ring1Ref} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.68, 0.014, 8, 40]} />
          <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.4} metalness={0.9} roughness={0.15} />
        </mesh>
        <mesh ref={ring2Ref} rotation={[Math.PI / 3.2, 0.6, 0]}>
          <torusGeometry args={[0.78, 0.01, 8, 40]} />
          <meshStandardMaterial color="#ffffff" emissive={accentHex} emissiveIntensity={1.1} />
        </mesh>

        {/* Orbiting / Fountain Golden Sparkles */}
        <points ref={sparksRef} geometry={sparkGeom}>
          <pointsMaterial color="#fff3b0" size={0.075} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>

        {/* Ruby Velvet Gift Box */}
        <mesh>
          <boxGeometry args={[0.64, 0.52, 0.64]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.32} metalness={0.22} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.66, 0.53, 0.13]} />
          <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.13, 0.53, 0.66]} />
          <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Hinged Lid + Golden Bow */}
        <group ref={lidRef} position={[0, 0.26, -0.32]}>
          <group position={[0, 0.05, 0.32]}>
            <mesh>
              <boxGeometry args={[0.7, 0.12, 0.7]} />
              <meshStandardMaterial color="#dc2626" roughness={0.3} metalness={0.22} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.72, 0.13, 0.14]} />
              <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.18} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.14, 0.13, 0.72]} />
              <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.18} />
            </mesh>
            {[-0.1, 0.1].map((bx, i) => (
              <mesh key={i} position={[bx, 0.11, 0]} rotation={[0.35, 0, i === 0 ? 0.5 : -0.5]}>
                <torusGeometry args={[0.1, 0.028, 6, 16]} />
                <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.18} />
              </mesh>
            ))}
          </group>
        </group>

        {/* 3D Ivory & Gold Wax-Sealed Invitation Card Resting Atop / Rising from Box */}
        <group ref={waxCardRef} position={[0, 0.44, 0.06]} rotation={[-0.28, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.52, 0.34, 0.035]} />
            <meshStandardMaterial color="#fff9eb" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.48, 0.3, 0.008]} />
            <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Red-Gold Wax Seal Center */}
          <mesh position={[0, -0.02, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.02, 16]} />
            <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.6} metalness={0.4} roughness={0.25} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
