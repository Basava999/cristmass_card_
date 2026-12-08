"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PlanId } from "@/lib/types";
import SantaCharacter, { type SantaPose } from "./SantaCharacter";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Crimson & 24K Gold Unrolling Starlight Carpet + Flickering Stage Lanterns (Royal VIP tier) */
function RoyalStarlightCarpet3D({
  visible,
  arrivalProgress,
  reducedMotion,
}: {
  visible: boolean;
  arrivalProgress: number;
  reducedMotion: boolean;
}) {
  const carpetRef = useRef<THREE.Group>(null);
  const bulbsRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!visible) return;
    const p = reducedMotion ? 1 : smoothstep(0.74, 0.96, arrivalProgress);
    if (carpetRef.current) {
      carpetRef.current.visible = p > 0.01;
      carpetRef.current.scale.set(1, 1, Math.max(0.001, p));
    }
    if (bulbsRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      bulbsRef.current.children.forEach((c, idx) => {
        const s = 0.85 + Math.sin(t * 5.2 + idx * 1.3) * 0.18;
        c.scale.setScalar(s);
      });
    }
  });

  if (!visible) return null;
  const postZs = [0.1, 0.85, 1.6, 2.35];
  return (
    <group ref={carpetRef} position={[0, 0.025, 1.25]} visible={false}>
      {/* Velvet Crimson Runway */}
      <mesh>
        <boxGeometry args={[1.48, 0.026, 3.15]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.62} metalness={0.12} />
      </mesh>
      {/* Twin 24K Gold Border Trim */}
      {[-0.76, 0.76].map((x, idx) => (
        <mesh key={idx} position={[x, 0.012, 0]}>
          <boxGeometry args={[0.065, 0.036, 3.18]} />
          <meshStandardMaterial color="#f5c451" metalness={0.95} roughness={0.14} />
        </mesh>
      ))}
      {/* 8 Flanking Stage Lantern Posts */}
      <group ref={bulbsRef}>
        {postZs.flatMap((pz, ri) =>
          [-0.9, 0.9].map((px, si) => (
            <group key={`${ri}-${si}`} position={[px, 0, pz - 1.25]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.02, 0.03, 0.32, 8]} />
                <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
            </group>
          ))
        )}
      </group>
    </group>
  );
}

/** Royal 24K Golden Moon Portal Shader behind sky descent (Royal VIP tier) */
function RoyalMoonPortal3D({ visible }: { visible: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            float ang = atan(p.y, p.x);
            float ring = exp(-pow((r - 0.72) * 9.0, 2.0));
            float inner = exp(-pow((r - 0.56) * 14.0, 2.0)) * 0.55;
            float rays = 0.5 + 0.5 * sin(ang * 12.0 - uTime * 1.4) * sin(ang * 5.0 + uTime * 0.8);
            float coreGlow = exp(-r * r * 3.2) * 0.28;
            float a = (ring * (0.7 + 0.4 * rays) + inner + coreGlow) * smoothstep(1.0, 0.78, r);
            vec3 gold = mix(vec3(0.98, 0.72, 0.22), vec3(1.0, 0.96, 0.78), ring);
            gl_FragColor = vec4(gold * a * 0.95, a);
          }
        `,
      }),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (!visible) return null;
  return (
    <mesh ref={meshRef} position={[-3.2, 5.6, -10.5]} rotation={[0.12, 0.22, 0]}>
      <planeGeometry args={[7.4, 7.4]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

/** Twin Stage Cold Sparkler Fountains flanking the stage (Royal VIP tier) */
function StageSparkFountains3D({ enabled }: { enabled: boolean }) {
  const leftRef = useRef<THREE.Points>(null);
  const rightRef = useRef<THREE.Points>(null);

  const { geomL, geomR, seeds } = useMemo(() => {
    const count = 90;
    const gL = new THREE.BufferGeometry();
    const gR = new THREE.BufferGeometry();
    gL.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    gR.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const s = Array.from({ length: count }, (_, i) => ({
      phase: (i / count) * 1.4,
      vx: (((i * 1.37) % 1) - 0.5) * 0.65,
      vz: (((i * 2.13) % 1) - 0.5) * 0.65,
      vy: 2.4 + ((i * 0.71) % 1) * 1.1,
    }));
    return { geomL: gL, geomR: gR, seeds: s };
  }, []);

  useEffect(() => {
    return () => {
      geomL.dispose();
      geomR.dispose();
    };
  }, [geomL, geomR]);

  useFrame((state) => {
    if (!enabled) return;
    const t = state.clock.elapsedTime;
    [leftRef.current, rightRef.current].forEach((pts, sideIdx) => {
      if (!pts) return;
      const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const age = ((t + s.phase + sideIdx * 0.45) % 1.4);
        attr.setXYZ(i, s.vx * age, s.vy * age - 1.35 * age * age, s.vz * age);
      }
      attr.needsUpdate = true;
    });
  });

  if (!enabled) return null;
  return (
    <group>
      {[
        { pos: [-2.25, 0.08, 1.45] as [number, number, number], ref: leftRef, geom: geomL },
        { pos: [2.25, 0.08, 1.45] as [number, number, number], ref: rightRef, geom: geomR },
      ].map((f, idx) => (
        <group key={idx} position={f.pos}>
          <mesh>
            <cylinderGeometry args={[0.09, 0.12, 0.16, 12]} />
            <meshStandardMaterial color="#f5c451" metalness={0.92} roughness={0.18} />
          </mesh>
          <points ref={f.ref} geometry={f.geom} position={[0, 0.08, 0]}>
            <pointsMaterial
              color="#fde68a"
              size={0.075}
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </points>
        </group>
      ))}
    </group>
  );
}

export default function SantaSkyArrivalRig3D({
  arrivalProgress,
  pose,
  plan = "premium",
  giftOpened,
  accentHex = "#f5d061",
  reducedMotion,
  onOpenGift,
  onTapSanta,
}: {
  arrivalProgress: number;
  pose: SantaPose;
  plan?: PlanId;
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
  const ring3Ref = useRef<THREE.Mesh>(null);
  const crownRef = useRef<THREE.Mesh>(null);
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

  // Sculpted Baroque Swan-Neck Sleigh Side Panels via ExtrudeGeometry
  const sleighSideGeom = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.92, 0.14);
    s.lineTo(0.82, 0.14);
    s.bezierCurveTo(1.06, 0.24, 1.12, 0.62, 0.88, 0.72);
    s.bezierCurveTo(0.68, 0.78, 0.56, 0.52, 0.34, 0.46);
    s.lineTo(-0.34, 0.46);
    s.bezierCurveTo(-0.56, 0.58, -0.74, 0.92, -0.98, 0.94);
    s.bezierCurveTo(-1.12, 0.76, -1.04, 0.32, -0.92, 0.14);
    const geom = new THREE.ExtrudeGeometry(s, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geom.rotateY(Math.PI / 2);
    return geom;
  }, []);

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

  // Twin Golden Wing-Trail Ribbons for Royal VIP Sky Flight
  const { leftRibbonGeom, rightRibbonGeom } = useMemo(() => {
    const mkRibbon = (side: number) => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.62, 0.18, -0.9),
        new THREE.Vector3(side * 0.85, 0.34, -2.5),
        new THREE.Vector3(side * 0.55, 0.45, -4.6),
        new THREE.Vector3(side * 1.15, 0.25, -7.2),
      ]);
      return new THREE.TubeGeometry(c, 28, 0.042, 6, false);
    };
    return { leftRibbonGeom: mkRibbon(-1), rightRibbonGeom: mkRibbon(1) };
  }, []);

  // 180-particle glowing flight stardust trail attached behind sleigh
  const trailGeom = useMemo(() => {
    const count = 180;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const k = i / count;
      pos[i * 3] = Math.sin(i * 1.9) * 0.42 * (0.3 + k);
      pos[i * 3 + 1] = 0.25 + Math.cos(i * 1.3) * 0.32 * k;
      pos[i * 3 + 2] = -1.2 - k * 8.2;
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
      sleighSideGeom.dispose();
      runnerGeom.dispose();
      leftRibbonGeom.dispose();
      rightRibbonGeom.dispose();
      trailGeom.dispose();
      sparkGeom.dispose();
    };
  }, [sleighSideGeom, runnerGeom, leftRibbonGeom, rightRibbonGeom, trailGeom, sparkGeom]);

  const openedTimeRef = useRef(-1);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const isFree = plan === "free";
    const progress = isFree || reducedMotion ? 1 : arrivalProgress;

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

    // 2. Articulated 4-legged galloping reindeer motion in flight, gentle breathing idle once landed
    if (deerGroupRef.current) {
      deerGroupRef.current.children.forEach((deer, idx) => {
        const fl = deer.getObjectByName("FL");
        const fr = deer.getObjectByName("FR");
        const bl = deer.getObjectByName("BL");
        const br = deer.getObjectByName("BR");
        if (tFlight < 1 && !reducedMotion) {
          const phase = t * 10.5 + idx * 1.1;
          deer.position.y = 0.44 + Math.abs(Math.sin(phase)) * 0.28;
          deer.rotation.x = Math.cos(phase) * 0.2;
          const frontSwing = Math.sin(phase) * 0.65;
          const backSwing = -Math.sin(phase - 0.5) * 0.65;
          if (fl) fl.rotation.x = frontSwing;
          if (fr) fr.rotation.x = frontSwing * 0.85;
          if (bl) bl.rotation.x = backSwing;
          if (br) br.rotation.x = backSwing * 0.85;
        } else {
          deer.position.y = 0.42 + Math.sin(t * 2 + idx) * 0.025;
          deer.rotation.x = 0;
          if (fl) fl.rotation.x = 0;
          if (fr) fr.rotation.x = 0;
          if (bl) bl.rotation.x = 0;
          if (br) br.rotation.x = 0;
        }
      });
    }

    // 3. Touchdown golden snow shockwave
    if (shockwaveRef.current) {
      const wave = !isFree && progress >= 0.74 && progress < 0.96 ? smoothstep(0.74, 0.96, progress) : 0;
      shockwaveRef.current.visible = wave > 0 && wave < 0.99;
      const s = 0.5 + wave * 3.8;
      shockwaveRef.current.scale.set(s, s, 1);
      const mat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - wave) * 0.75;
    }

    // 4. Santa rides in sleigh then dismounts and walks toward camera holding out gift
    const walkT = smoothstep(0.78, 1.0, progress);
    if (santaInSleighRef.current) {
      santaInSleighRef.current.visible = !isFree && progress < 0.78;
    }
    if (santaWalkRef.current) {
      santaWalkRef.current.visible = isFree || progress >= 0.78;
      const sx = THREE.MathUtils.lerp(1.45, 0, walkT);
      const sz = THREE.MathUtils.lerp(-0.2, 1.65, walkT);
      const bob = !isFree && walkT > 0.02 && walkT < 0.98 ? Math.abs(Math.sin(walkT * Math.PI * 5)) * 0.08 : 0;
      santaWalkRef.current.position.set(sx, bob, sz);
      santaWalkRef.current.rotation.y = THREE.MathUtils.lerp(-0.55, 0, walkT);
    }

    // 5. Levitating Clickable Gift + Golden Card presentation
    const giftAppear = isFree ? 1 : smoothstep(0.84, 1.0, progress);
    if (giftRigRef.current) {
      giftRigRef.current.visible = giftAppear > 0.01;
      const targetScale = giftAppear * (hovered ? 1.14 : 1.0);
      const hoverY = isFree ? 0 : Math.sin(t * 2.5) * 0.06;
      giftRigRef.current.scale.setScalar(Math.max(0.001, targetScale));
      giftRigRef.current.position.set(0, 1.02 + hoverY, 2.75);
      giftRigRef.current.rotation.y = isFree ? 0 : Math.sin(t * 1.1) * 0.14;
    }

    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 0.95;
    if (ring2Ref.current) ring2Ref.current.rotation.z = -t * 0.72;
    if (ring3Ref.current) ring3Ref.current.rotation.x = t * 0.65;
    if (crownRef.current) {
      crownRef.current.rotation.y = t * 1.2;
      crownRef.current.position.y = 0.68 + Math.sin(t * 2.6) * 0.04;
    }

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

  // Escalated Reindeer Team per paid plan:
  // free = 0 in flight, basic = 2, premium = 4 (+Rudolph), business = 6 Royal Guard (+Rudolph & gold barding)
  const reindeerSlots: [number, number][] =
    plan === "free"
      ? []
      : plan === "basic"
        ? [
            [-0.44, 2.25],
            [0.44, 2.25],
          ]
        : plan === "business"
          ? [
              [-0.44, 2.25],
              [0.44, 2.25],
              [-0.44, 3.35],
              [0.44, 3.35],
              [-0.44, 4.45],
              [0.44, 4.45],
            ]
          : [
              [-0.44, 2.25],
              [0.44, 2.25],
              [-0.44, 3.35],
              [0.44, 3.35],
            ];
  const hasRudolphSpotlight = plan === "premium" || plan === "business";
  const isVip = plan === "business";
  const leadRightIdx = reindeerSlots.length - 1;

  return (
    <group>
      {/* Royal VIP 24K Golden Moon Portal in Sky Backdrop */}
      <RoyalMoonPortal3D visible={isVip && !reducedMotion} />

      {/* Royal VIP Twin Cold Sparkler Fountains Flanking Stage */}
      <StageSparkFountains3D enabled={isVip && !reducedMotion} />

      {/* Royal VIP Unrolling Velvet & 24K Gold Starlight Carpet */}
      <RoyalStarlightCarpet3D visible={isVip} arrivalProgress={arrivalProgress} reducedMotion={reducedMotion} />

      {/* Hero Sculpted Baroque Sky Sleigh + Tiered Reindeer Team + Stardust Ribbon */}
      <group ref={sleighGroupRef} position={[-11.5, 11.8, -20.5]} visible={plan !== "free"}>
        <pointLight position={[0, 1.1, 0]} color="#ffcf75" intensity={isVip ? 11 : 8} distance={12} />

        {/* Twin Golden Light-Ribbon Contrails during Sky Descent (Royal VIP) */}
        {isVip && arrivalProgress < 0.84 && (
          <group>
            {[leftRibbonGeom, rightRibbonGeom].map((g, idx) => (
              <mesh key={idx} geometry={g}>
                <meshBasicMaterial
                  color="#fde047"
                  transparent
                  opacity={Math.max(0, 0.65 * (1 - arrivalProgress / 0.84))}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        )}

        {/* Stardust Comet Trail (visible during sky descent for Paid plans) */}
        {(plan === "premium" || plan === "business") && arrivalProgress < 0.8 && (
          <points geometry={trailGeom}>
            <pointsMaterial
              color={isVip ? "#fef08a" : "#fde68a"}
              size={isVip ? 0.2 : 0.16}
              transparent
              opacity={Math.max(0, 0.92 * (1 - arrivalProgress / 0.8))}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </points>
        )}

        {/* Sculpted Baroque Crimson & Gold Sleigh Body */}
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[1.18, 0.24, 1.78]} />
          <meshStandardMaterial color="#7f1d1d" metalness={0.45} roughness={0.25} />
        </mesh>
        {/* Left & Right Extruded Swan-Neck Side Panels */}
        <mesh position={[-0.62, 0.04, 0]} geometry={sleighSideGeom}>
          <meshStandardMaterial color="#991b1b" metalness={0.42} roughness={0.22} />
        </mesh>
        <mesh position={[0.56, 0.04, 0]} geometry={sleighSideGeom}>
          <meshStandardMaterial color="#991b1b" metalness={0.42} roughness={0.22} />
        </mesh>
        {/* High Tufted Velvet Backrest */}
        <mesh position={[0, 0.82, -0.78]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[1.24, 0.65, 0.14]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.32} />
        </mesh>
        {/* Overflowing Velvet Gift Sack + Mini Boxes */}
        <mesh position={[0, 0.62, -0.45]}>
          <sphereGeometry args={[0.42, 12, 12]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.82} />
        </mesh>
        <mesh position={[-0.22, 0.86, -0.42]} rotation={[0.2, 0.4, 0.15]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshStandardMaterial color="#f5c451" metalness={0.78} roughness={0.25} />
        </mesh>
        <mesh position={[0.2, 0.88, -0.38]} rotation={[-0.1, -0.3, 0.2]}>
          <boxGeometry args={[0.18, 0.18, 0.18]} />
          <meshStandardMaterial color="#10b981" roughness={0.35} />
        </mesh>

        {/* Twin Brass Carriage Bow Lanterns */}
        {[-0.64, 0.64].map((lx, idx) => (
          <group key={idx} position={[lx, 0.66, 0.84]}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.045, 0.14, 8]} />
              <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <coneGeometry args={[0.075, 0.07, 8]} />
              <meshStandardMaterial color="#f5c451" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        ))}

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
        {reindeerSlots.length > 0 &&
          [-0.44, 0.44].map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.48, 1.9 + reindeerSlots.length * 0.25]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 2.2 + reindeerSlots.length * 0.48, 6]} />
              <meshStandardMaterial color="#f5c451" metalness={0.85} roughness={0.2} />
            </mesh>
          ))}

        {/* Articulated 4-Legged Harnessed Reindeer Team */}
        <group ref={deerGroupRef}>
          {reindeerSlots.map(([rx, rz], idx) => {
            const isRudolph = hasRudolphSpotlight && idx === leadRightIdx;
            const isLeadPair = hasRudolphSpotlight && idx >= reindeerSlots.length - 2;
            return (
              <group key={idx} position={[rx, 0.42, rz]}>
                {/* Torso Body */}
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <capsuleGeometry args={[0.15, 0.4, 6, 10]} />
                  <meshStandardMaterial color={isVip ? "#6b371b" : "#784225"} roughness={0.76} />
                </mesh>
                {/* Royal VIP Gold Saddle Barding */}
                {isVip && (
                  <mesh position={[0, 0.04, 0]}>
                    <boxGeometry args={[0.31, 0.22, 0.28]} />
                    <meshStandardMaterial color="#991b1b" roughness={0.4} metalness={0.25} />
                  </mesh>
                )}
                {/* Neck */}
                <mesh position={[0, 0.15, 0.2]} rotation={[0.45, 0, 0]}>
                  <cylinderGeometry args={[0.07, 0.1, 0.24, 8]} />
                  <meshStandardMaterial color="#8c4e2d" roughness={0.76} />
                </mesh>
                {/* Crimson Harness Collar + Gold Sleigh Bell */}
                <mesh position={[0, 0.12, 0.21]} rotation={[0.5, 0, 0]}>
                  <torusGeometry args={[0.105, 0.022, 6, 12]} />
                  <meshStandardMaterial color="#dc2626" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.02, 0.28]}>
                  <sphereGeometry args={[0.032, 8, 8]} />
                  <meshStandardMaterial color="#f5c451" metalness={0.94} roughness={0.16} />
                </mesh>
                {/* Head + Muzzle */}
                <mesh position={[0, 0.28, 0.28]}>
                  <sphereGeometry args={[0.125, 10, 10]} />
                  <meshStandardMaterial color="#8c4e2d" roughness={0.76} />
                </mesh>
                <mesh position={[0, 0.24, 0.38]}>
                  <sphereGeometry args={[0.075, 8, 8]} />
                  <meshStandardMaterial color="#a1623b" roughness={0.75} />
                </mesh>
                {/* Branched Antlers */}
                {[-0.07, 0.07].map((ax, ai) => (
                  <group key={ai} position={[ax, 0.4, 0.24]} rotation={[0, 0, ai === 0 ? 0.35 : -0.35]}>
                    <mesh position={[0, 0.12, 0]}>
                      <cylinderGeometry args={[0.011, 0.018, 0.28, 6]} />
                      <meshStandardMaterial color="#e5d3b3" roughness={0.55} />
                    </mesh>
                    <mesh position={[ai === 0 ? -0.05 : 0.05, 0.16, 0.02]} rotation={[0.3, 0, ai === 0 ? 0.7 : -0.7]}>
                      <cylinderGeometry args={[0.008, 0.011, 0.12, 5]} />
                      <meshStandardMaterial color="#e5d3b3" roughness={0.55} />
                    </mesh>
                  </group>
                ))}
                {/* 4 Articulated Legs (FL, FR, BL, BR) */}
                {(
                  [
                    ["FL", -0.09, -0.1, 0.16],
                    ["FR", 0.09, -0.1, 0.16],
                    ["BL", -0.09, -0.1, -0.18],
                    ["BR", 0.09, -0.1, -0.18],
                  ] as const
                ).map(([legName, lx, ly, lz]) => (
                  <group key={legName} name={legName} position={[lx, ly, lz]}>
                    <mesh position={[0, -0.14, 0]}>
                      <cylinderGeometry args={[0.028, 0.02, 0.28, 6]} />
                      <meshStandardMaterial color="#5c311a" roughness={0.82} />
                    </mesh>
                    <mesh position={[0, -0.28, 0.01]}>
                      <boxGeometry args={[0.045, 0.04, 0.055]} />
                      <meshStandardMaterial color="#18181b" roughness={0.4} />
                    </mesh>
                  </group>
                ))}
                {/* Lead Reindeer Rudolph Glowing Red Nose + Crimson Nose Beacon */}
                {isLeadPair && (
                  <mesh position={[0, 0.25, 0.46]}>
                    <sphereGeometry args={[isRudolph ? 0.062 : 0.045, 8, 8]} />
                    <meshBasicMaterial color={isRudolph ? "#ff2626" : "#fca5a5"} />
                  </mesh>
                )}
                {isRudolph && (
                  <pointLight position={[0, 0.25, 0.56]} color="#ff3b3b" intensity={4.5} distance={4.5} />
                )}
              </group>
            );
          })}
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
        <pointLight color={accentHex} intensity={isVip ? 14 : hovered ? 12 : 6.5} distance={7} />

        {/* Soft Vertical God-Ray Beam over Levitating Gift (Premium & Royal VIP) */}
        {(plan === "premium" || isVip) && (
          <mesh position={[0, 1.35, 0]}>
            <cylinderGeometry args={[0.18, 0.72, 2.8, 24, 1, true]} />
            <meshBasicMaterial
              color={accentHex}
              transparent
              opacity={isVip ? 0.14 : 0.08}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Rotating Champagne-Gold Halo Rings (Escalated 1 -> 2 -> 3 by Tier) */}
        {plan !== "free" && (
          <mesh ref={ring1Ref} rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[0.68, 0.015, 8, 40]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.45} metalness={0.92} roughness={0.14} />
          </mesh>
        )}
        {(plan === "premium" || isVip) && (
          <mesh ref={ring2Ref} rotation={[Math.PI / 3.2, 0.6, 0]}>
            <torusGeometry args={[0.78, 0.011, 8, 40]} />
            <meshStandardMaterial color="#ffffff" emissive={accentHex} emissiveIntensity={1.15} />
          </mesh>
        )}
        {isVip && (
          <mesh ref={ring3Ref} rotation={[Math.PI / 4, -0.7, 0.4]}>
            <torusGeometry args={[0.9, 0.012, 8, 44]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.35} metalness={0.95} roughness={0.1} />
          </mesh>
        )}

        {/* Royal VIP Spinning Gold Crown Signet atop Gift */}
        {isVip && (
          <mesh ref={crownRef} position={[0, 0.68, 0.06]}>
            <torusKnotGeometry args={[0.075, 0.022, 40, 8]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.85} metalness={0.96} roughness={0.12} />
          </mesh>
        )}

        {/* Orbiting / Fountain Golden Sparkles */}
        {plan !== "free" && (
          <points ref={sparksRef} geometry={sparkGeom}>
            <pointsMaterial
              color={isVip ? "#fef08a" : "#fff3b0"}
              size={isVip ? 0.095 : 0.075}
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </points>
        )}

        {/* Ruby Velvet Clearcoat Gift Box */}
        <mesh>
          <boxGeometry args={[0.64, 0.52, 0.64]} />
          {plan === "free" ? (
            <meshStandardMaterial color="#991b1b" roughness={0.68} metalness={0.05} />
          ) : (
            <meshPhysicalMaterial
              color={isVip ? "#7f1d1d" : "#b91c1c"}
              roughness={0.2}
              metalness={0.28}
              clearcoat={1.0}
              clearcoatRoughness={0.12}
            />
          )}
        </mesh>
        <mesh>
          <boxGeometry args={[0.66, 0.53, 0.13]} />
          <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.13, 0.53, 0.66]} />
          <meshStandardMaterial color={accentHex} metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Gift-Open Additive Radiant Light Pillar (Premium & Royal VIP) */}
        {giftOpened && (plan === "premium" || isVip) && (
          <mesh position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.45, 0.24, 2.3, 24, 1, true]} />
            <meshBasicMaterial
              color={isVip ? "#fef08a" : accentHex}
              transparent
              opacity={isVip ? 0.34 : 0.22}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}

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
