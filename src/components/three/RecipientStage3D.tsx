"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import gsap from "gsap";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { QualityTier } from "@/lib/quality";
import { SCENE_THEMES } from "@/lib/themes";
import type { MediaAssetItem, OccasionId, PlanId, ThemeId } from "@/lib/types";
import CinematicVfxLayer3D from "./CinematicVfxLayer3D";
import FestivalAccent3D from "./FestivalAccent3D";
import PhotoOrnaments3D from "./PhotoOrnaments3D";
import type { SantaPose } from "./SantaCharacter";
import SantaSkyArrivalRig3D from "./SantaSkyArrivalRig3D";
import CozyFireplaceTheme from "./themes/CozyFireplaceTheme";
import GoldenLuxeTheme from "./themes/GoldenLuxeTheme";
import NorthPoleWorkshopTheme from "./themes/NorthPoleWorkshopTheme";
import SnowyVillageTheme from "./themes/SnowyVillageTheme";
import StarrySleighNightTheme from "./themes/StarrySleighNightTheme";

class WebGLErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function SnowfallParticles({
  count,
  shakeRef,
  reducedMotion,
}: {
  count: number;
  shakeRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Points>(null);
  const { geom, speeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = Math.random() * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
      sp[i] = 0.6 + Math.random() * 1.1;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geom: g, speeds: sp };
  }, [count]);

  useEffect(() => () => geom.dispose(), [geom]);

  useFrame((state, dt) => {
    if (reducedMotion || !ref.current) return;
    if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt * 0.9);
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const swirl = 1 + shakeRef.current * 4.5;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i) - dt * speeds[i] * 1.3 * swirl;
      x += Math.sin(t * 0.8 + i) * dt * 0.25 * swirl;
      if (y < 0) y = 14;
      pos.setXYZ(i, x, y, pos.getZ(i));
    }
    pos.needsUpdate = true;
  });

  if (count <= 0) return null;
  return (
    <points ref={ref} geometry={geom}>
      <pointsMaterial color="#ffffff" size={0.09} transparent opacity={0.82} depthWrite={false} />
    </points>
  );
}

function PbrEnvironment({ plan }: { plan: PlanId }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    if (plan === "free") {
      scene.environment = null;
      return;
    }
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const rt = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = plan === "business" ? 0.85 : plan === "premium" ? 0.65 : 0.35;
    return () => {
      if (scene.environment === rt.texture) scene.environment = null;
      rt.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, plan]);
  return null;
}

function CameraDirector({
  introActive,
  reducedMotion,
  skipFlight = false,
  parallaxRef,
  onIntroProgress,
  onIntroComplete,
}: {
  introActive: boolean;
  reducedMotion: boolean;
  skipFlight?: boolean;
  parallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  onIntroProgress: (p: number) => void;
  onIntroComplete: () => void;
}) {
  const { camera } = useThree();
  const basePos = useRef({ x: 0, y: 1.75, z: 5.05 });
  const lookAtTarget = useRef(new THREE.Vector3(0, 1.25, 1.8));
  const doneRef = useRef(false);

  useEffect(() => {
    if (!introActive || reducedMotion || skipFlight) {
      basePos.current = { x: 0, y: 1.75, z: 5.05 };
      lookAtTarget.current.set(0, 1.25, 1.8);
      onIntroProgress(1);
      if (!doneRef.current) {
        doneRef.current = true;
        onIntroComplete();
      }
      return;
    }

    doneRef.current = false;
    basePos.current = { x: -2.4, y: 5.4, z: 11.2 };
    lookAtTarget.current.set(-6.0, 8.5, -14.0);
    const prog = { v: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        if (!doneRef.current) {
          doneRef.current = true;
          onIntroComplete();
        }
      },
    });
    // 5.4s dynamic tracking cinema flight: watch Santa's sleigh swoop from moonlit aurora & present the clickable gift
    tl.to(basePos.current, { x: 0, y: 1.75, z: 5.05, duration: 5.4, ease: "power3.inOut" }, 0);
    tl.to(lookAtTarget.current, { x: 0, y: 1.25, z: 1.8, duration: 5.4, ease: "power2.inOut" }, 0);
    tl.to(
      prog,
      {
        v: 1,
        duration: 5.4,
        ease: "power2.inOut",
        onUpdate: () => onIntroProgress(prog.v),
      },
      0
    );

    return () => {
      tl.kill();
    };
  }, [introActive, reducedMotion, skipFlight, onIntroComplete, onIntroProgress]);

  useFrame(() => {
    camera.position.set(
      basePos.current.x + parallaxRef.current.x * 1.4,
      Math.max(0.9, basePos.current.y + parallaxRef.current.y * 0.9),
      basePos.current.z,
    );
    camera.lookAt(lookAtTarget.current);
  });

  return null;
}

export default function RecipientStage3D({
  theme,
  occasion,
  plan = "premium",
  headline = "",
  burstNonce = 0,
  tier,
  pose,
  treeLit,
  giftOpened,
  media,
  introActive,
  reducedMotion,
  shakeRef,
  onIntroComplete,
  onToggleTree,
  onOpenGift,
  onTapSanta,
  onSelectPhoto,
  onDeclineTier,
  onFallback2D,
  onCanvasReady,
}: {
  theme: ThemeId;
  occasion?: OccasionId;
  plan?: PlanId;
  headline?: string;
  burstNonce?: number;
  tier: Exclude<QualityTier, "fallback2d">;
  pose: SantaPose;
  treeLit: boolean;
  giftOpened: boolean;
  media: MediaAssetItem[];
  introActive: boolean;
  reducedMotion: boolean;
  shakeRef: React.MutableRefObject<number>;
  onIntroComplete: () => void;
  onToggleTree: () => void;
  onOpenGift: () => void;
  onTapSanta: () => void;
  onSelectPhoto: (m: MediaAssetItem) => void;
  onDeclineTier: () => void;
  onFallback2D: () => void;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}) {
  const [introProgress, setIntroProgress] = useState(introActive ? 0 : 1);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  // Gyroscope parallax on mobile
  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      parallaxRef.current.x = Math.max(-1, Math.min(1, e.gamma / 32));
      parallaxRef.current.y = Math.max(-0.6, Math.min(0.6, (e.beta - 45) / 45));
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, []);

  const snowCount =
    plan === "free"
      ? 60
      : plan === "basic"
        ? tier === "low"
          ? 65
          : 130
        : plan === "business"
          ? tier === "low"
            ? 110
            : 460
          : tier === "high"
            ? 380
            : tier === "medium"
              ? 190
              : 75;
  const dpr: [number, number] =
    plan === "free" ? [0.85, 1] : tier === "high" ? [1, 2] : tier === "medium" ? [1, 1.4] : [0.85, 1];
  const bloomIntensity = plan === "business" ? 0.92 : plan === "premium" ? 0.68 : 0.42;

  return (
    <div
      className="relative h-full w-full touch-none"
      onPointerDown={(e) => {
        dragRef.current = { active: true, x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = (e.clientX - dragRef.current.x) / Math.max(200, window.innerWidth);
        const dy = (e.clientY - dragRef.current.y) / Math.max(200, window.innerHeight);
        parallaxRef.current.x = Math.max(-1.2, Math.min(1.2, parallaxRef.current.x - dx * 2.2));
        parallaxRef.current.y = Math.max(-0.65, Math.min(0.65, parallaxRef.current.y + dy * 1.6));
        dragRef.current.x = e.clientX;
        dragRef.current.y = e.clientY;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
    >
      <WebGLErrorBoundary onError={onFallback2D}>
        <Canvas
          dpr={dpr}
          camera={{ position: [-3.2, 7.4, 13.5], fov: 46 }}
          gl={{ antialias: tier !== "low", powerPreference: "high-performance", preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            onCanvasReady?.(gl.domElement);
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              onFallback2D();
            });
          }}
        >
          <PerformanceMonitor ms={250} iterations={8} bounds={() => [28, 61]} flipflops={2} onDecline={onDeclineTier} />
          <PbrEnvironment plan={plan} />
          <CameraDirector
            introActive={introActive}
            reducedMotion={reducedMotion}
            skipFlight={plan === "free"}
            parallaxRef={parallaxRef}
            onIntroProgress={setIntroProgress}
            onIntroComplete={onIntroComplete}
          />

          {theme === "cozy-fireplace" ? (
            <CozyFireplaceTheme treeLit={treeLit} introProgress={introProgress} onToggleTree={onToggleTree} />
          ) : theme === "north-pole-workshop" ? (
            <NorthPoleWorkshopTheme treeLit={treeLit} introProgress={introProgress} onToggleTree={onToggleTree} />
          ) : theme === "starry-sleigh-night" ? (
            <StarrySleighNightTheme treeLit={treeLit} introProgress={introProgress} onToggleTree={onToggleTree} />
          ) : theme === "golden-luxe" ? (
            <GoldenLuxeTheme treeLit={treeLit} introProgress={introProgress} onToggleTree={onToggleTree} />
          ) : (
            <SnowyVillageTheme treeLit={treeLit} introProgress={introProgress} onToggleTree={onToggleTree} />
          )}
          <SantaSkyArrivalRig3D
            arrivalProgress={introProgress}
            pose={pose}
            plan={plan}
            giftOpened={giftOpened}
            accentHex={SCENE_THEMES[theme]?.accentHex || "#fde68a"}
            reducedMotion={reducedMotion}
            onOpenGift={onOpenGift}
            onTapSanta={onTapSanta}
          />
          <FestivalAccent3D occasion={occasion} />
          <CinematicVfxLayer3D
            headline={headline}
            accentHex={SCENE_THEMES[theme]?.accentHex || "#fde68a"}
            plan={plan}
            tier={tier}
            reducedMotion={reducedMotion}
            burstNonce={burstNonce}
          />
          <PhotoOrnaments3D media={media} treePos={[-1.9, 0, -0.7]} onSelect={onSelectPhoto} />
          <SnowfallParticles count={snowCount} shakeRef={shakeRef} reducedMotion={reducedMotion} />

          {plan !== "free" && tier !== "low" && !reducedMotion && (
            <EffectComposer multisampling={0}>
              <Bloom intensity={bloomIntensity} luminanceThreshold={0.7} mipmapBlur />
              <Vignette eskil={false} offset={0.18} darkness={plan === "business" ? 0.62 : 0.55} />
            </EffectComposer>
          )}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
