"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/lib/quality";
import type { PlanId } from "@/lib/types";

function sampleTextStars(
  text: string,
  maxParticles: number
): { coords: Float32Array; count: number; widthUnits: number; heightUnits: number } | null {
  if (typeof document === "undefined" || maxParticles <= 0 || !text.trim()) return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const label = text.trim().slice(0, 38);
  const fontSize = label.length > 26 ? 52 : label.length > 16 ? 64 : 78;
  ctx.font = `700 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2, canvas.width - 64);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const hits: [number, number][] = [];
  const step = 4;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      if (img[(y * canvas.width + x) * 4 + 3] > 110) {
        hits.push([(x / canvas.width - 0.5) * 2, (0.5 - y / canvas.height) * 2]);
      }
    }
  }
  if (hits.length === 0) return null;

  const count = Math.min(maxParticles, hits.length);
  const coords = new Float32Array(count * 2);
  const stride = hits.length / count;
  for (let i = 0; i < count; i++) {
    const [nx, ny] = hits[Math.floor(i * stride)];
    coords[i * 2] = nx;
    coords[i * 2 + 1] = ny;
  }

  return { coords, count, widthUnits: 15.5, heightUnits: 3.8 };
}

function AuroraShaderCurtain({
  enabled,
  accentHex,
  boost = 1.0,
  reducedMotion,
  burstTimeRef,
}: {
  enabled: boolean;
  accentHex: string;
  boost?: number;
  reducedMotion: boolean;
  burstTimeRef: React.MutableRefObject<number>;
}) {
  const geom = useMemo(
    () => new THREE.CylinderGeometry(31, 35, 20, 72, 8, true, -Math.PI * 0.68, Math.PI * 1.36),
    []
  );

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uBurst: { value: 0 },
          uTierBoost: { value: boost },
          uAccent: { value: new THREE.Color(accentHex) },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            vec3 p = position;
            float wave = sin(uv.x * 15.0 + uTime * 0.42) * 1.5 + cos(uv.x * 28.0 - uTime * 0.28) * 0.75;
            p.xz += normalize(p.xz) * wave * (0.35 + uv.y);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uBurst, uTierBoost;
          uniform vec3 uAccent;
          varying vec2 vUv;

          float band(float x, float t, float freq, float phase){
            return 0.5 + 0.5 * sin(x * freq + t + sin(x * freq * 0.43 - t * 0.7 + phase) * 2.3);
          }

          void main(){
            float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
            float vert = pow(smoothstep(0.0, 0.24, vUv.y), 1.2) * smoothstep(1.0, 0.28, vUv.y);
            float r1 = band(vUv.x, uTime * 0.3, 30.0, 0.0);
            float r2 = band(vUv.x, -uTime * 0.21, 52.0, 1.8);
            float curtain = pow(r1 * 0.65 + r2 * 0.48, 1.9);
            float shimmer = 0.78 + 0.22 * sin(vUv.x * 86.0 + uTime * 1.6);

            vec3 emerald = vec3(0.14, 0.98, 0.72);
            vec3 skyBlue = vec3(0.24, 0.76, 1.0);
            vec3 col = mix(emerald, skyBlue, smoothstep(0.2, 0.65, vUv.y));
            col = mix(col, uAccent, 0.35 + 0.28 * uBurst);

            float boost = (1.0 + uBurst * 1.3) * uTierBoost;
            float a = edgeX * vert * curtain * shimmer * 0.28 * boost;
            if (a < 0.002) discard;
            gl_FragColor = vec4(col * a, a);
          }`,
      }),
    [accentHex, boost]
  );

  useEffect(() => {
    mat.uniforms.uTierBoost.value = boost;
  }, [boost, mat]);

  useEffect(() => {
    return () => {
      geom.dispose();
      mat.dispose();
    };
  }, [geom, mat]);

  useFrame((state) => {
    mat.uniforms.uTime.value = reducedMotion ? 1.5 : state.clock.elapsedTime;
    const elapsed = state.clock.elapsedTime - burstTimeRef.current;
    const b = elapsed >= 0 && elapsed < 3.8 ? Math.sin((elapsed / 3.8) * Math.PI) * Math.exp(-elapsed * 0.45) : 0;
    mat.uniforms.uBurst.value = b;
  });

  if (!enabled) return null;
  return <mesh geometry={geom} material={mat} position={[0, 13, 0]} renderOrder={1} frustumCulled={false} />;
}

function StarConstellationTitle3D({
  headline,
  accentHex,
  maxParticles,
  reducedMotion,
}: {
  headline: string;
  accentHex: string;
  maxParticles: number;
  reducedMotion: boolean;
}) {
  const [sampled, setSampled] = useState<ReturnType<typeof sampleTextStars>>(null);
  const startRef = useRef(-1);

  useEffect(() => {
    setSampled(sampleTextStars(headline, maxParticles));
    startRef.current = -1;
  }, [headline, maxParticles]);

  const geom = useMemo(() => {
    if (!sampled) return null;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(sampled.count * 3);
    const origin = new Float32Array(sampled.count * 3);
    const seed = new Float32Array(sampled.count);

    const center = new THREE.Vector3(0, 6.7, -10.5);
    const halfW = sampled.widthUnits * 0.5;
    const halfH = sampled.heightUnits * 0.5;

    for (let i = 0; i < sampled.count; i++) {
      const nx = sampled.coords[i * 2];
      const ny = sampled.coords[i * 2 + 1];
      const bowZ = -nx * nx * 1.4;

      pos[i * 3] = center.x + nx * halfW;
      pos[i * 3 + 1] = center.y + ny * halfH;
      pos[i * 3 + 2] = center.z + bowZ;

      origin[i * 3] = center.x + (((i * 1.618) % 1) - 0.5) * 26;
      origin[i * 3 + 1] = center.y + 4 + (((i * 0.754) % 1) - 0.5) * 14;
      origin[i * 3 + 2] = center.z - 6 + (((i * 0.313) % 1) - 0.5) * 8;
      seed[i] = (i * 0.6180339) % 1;
    }

    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aOrigin", new THREE.BufferAttribute(origin, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(center, 22);
    return g;
  }, [sampled]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(accentHex) },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aOrigin;
          attribute float aSeed;
          uniform float uProgress;
          uniform float uTime;
          varying float vAlpha;
          varying float vSeed;
          void main(){
            vSeed = aSeed;
            float delay = aSeed * 0.25;
            float p = clamp((uProgress - delay) / 0.75, 0.0, 1.0);
            float ease = p * p * (3.0 - 2.0 * p);
            vec3 pos = mix(aOrigin, position, ease);
            pos.y += sin(uTime * 1.6 + aSeed * 12.0) * 0.05 * ease;
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = mix(22.0, 34.0, ease) / max(1.0, -mv.z);
            vAlpha = 0.25 + 0.75 * ease;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uTime;
          varying float vAlpha;
          varying float vSeed;
          void main(){
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float glow = pow(1.0 - d * 2.0, 2.2);
            float twinkle = 0.78 + 0.22 * sin(uTime * 3.5 + vSeed * 20.0);
            vec3 c = mix(uColor, vec3(1.0, 0.98, 0.92), 0.52);
            gl_FragColor = vec4(c * glow * twinkle, glow * vAlpha);
          }`,
      }),
    [accentHex]
  );

  useEffect(() => {
    return () => {
      geom?.dispose();
      mat.dispose();
    };
  }, [geom, mat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    mat.uniforms.uTime.value = reducedMotion ? 0 : t;
    if (reducedMotion) {
      mat.uniforms.uProgress.value = 1;
      return;
    }
    if (startRef.current < 0) startRef.current = t;
    mat.uniforms.uProgress.value = Math.min(1, (t - startRef.current) / 2.6);
  });

  if (!geom) return null;
  return <points geometry={geom} material={mat} frustumCulled={false} />;
}

/** Multi-Shell Ascending Rocket + Chrysanthemum Fireworks Shader (2 / 5 / 10 shells by Plan Tier) */
function MagicFireworks3D({
  burstNonce,
  reducedMotion,
  perShell,
  shells = 5,
}: {
  burstNonce: number;
  reducedMotion: boolean;
  perShell: number;
  shells?: number;
}) {
  const { gl } = useThree();
  const burstClockRef = useRef(-10);
  const prevNonceRef = useRef(burstNonce);
  const count = Math.max(0, shells) * Math.max(0, perShell);

  const { geom, mat } = useMemo(() => {
    const origins: [number, number, number][] = [
      [-4.8, 7.6, -11.5],
      [4.6, 8.2, -12.0],
      [0.2, 9.2, -13.5],
      [-2.6, 8.8, -12.5],
      [2.8, 7.4, -11.0],
      [-6.8, 9.4, -14.2],
      [6.6, 9.0, -14.0],
      [-1.2, 10.6, -15.0],
      [1.4, 10.2, -14.8],
      [0.0, 11.4, -16.0],
    ];
    const g = new THREE.BufferGeometry();
    const safeCount = Math.max(1, count);
    const pos = new Float32Array(safeCount * 3);
    const originAttr = new Float32Array(safeCount * 3);
    const meta = new Float32Array(safeCount * 4);
    for (let s = 0; s < shells; s++) {
      const org = origins[s % origins.length];
      for (let i = 0; i < perShell; i++) {
        const idx = s * perShell + i;
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.max(0, 1 - u * u));
        pos[idx * 3] = r * Math.cos(th);
        pos[idx * 3 + 1] = u;
        pos[idx * 3 + 2] = r * Math.sin(th);
        originAttr[idx * 3] = org[0];
        originAttr[idx * 3 + 1] = org[1];
        originAttr[idx * 3 + 2] = org[2];
        meta[idx * 4] = s % 5;
        meta[idx * 4 + 1] = i < 6 ? 0.16 : 0.65 + Math.random() * 0.55;
        meta[idx * 4 + 2] = s * 0.26;
        meta[idx * 4 + 3] = Math.random();
      }
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aOrigin", new THREE.BufferAttribute(originAttr, 3));
    g.setAttribute("aMeta", new THREE.BufferAttribute(meta, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, -12), 28);

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAge: { value: -1 },
        uPR: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aOrigin;
        attribute vec4 aMeta;
        uniform float uAge, uPR;
        varying float vLife; varying float vShell; varying float vMix;
        void main(){
          float t = uAge - aMeta.z;
          if (t <= 0.0 || t > 3.8) {
            vLife = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            gl_PointSize = 0.0;
            return;
          }
          vec3 org = aOrigin;

          float climbDur = 0.58;
          vec3 p;
          float fade;
          if (t < climbDur) {
            float k = t / climbDur;
            float ease = 1.0 - pow(1.0 - k, 2.0);
            vec3 launch = vec3(org.x, 0.2, org.z);
            p = mix(launch, org, ease) + position * (0.14 * (1.0 - k));
            fade = 0.65 * (0.35 + 0.65 * k);
          } else {
            float age = t - climbDur;
            float expand = 4.2 * (1.0 - exp(-age * 2.5)) * aMeta.y;
            p = org + position * expand;
            p.y -= 0.72 * age * age;
            fade = smoothstep(0.0, 0.06, age) * pow(max(0.0, 1.0 - age / 3.2), 1.35);
            fade *= 0.7 + 0.3 * sin(age * 24.0 + aMeta.w * 42.0);
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vLife = fade;
          vShell = aMeta.x;
          vMix = aMeta.w;
          gl_PointSize = clamp((58.0 * (0.55 + fade * 0.65)) / max(1.0, -mv.z) * uPR, 1.6, 15.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vLife; varying float vShell; varying float vMix;
        void main(){
          if (vLife <= 0.005) discard;
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float core = exp(-d * d * 8.0);
          float halo = exp(-d * 3.0) * 0.52;
          float a = (core + halo) * vLife * (1.0 - smoothstep(0.82, 1.0, d));
          vec3 gold = vec3(1.0, 0.85, 0.44);
          vec3 ruby = vec3(1.0, 0.34, 0.48);
          vec3 emerald = vec3(0.32, 0.96, 0.72);
          vec3 sapphire = vec3(0.52, 0.84, 1.0);
          vec3 violet = vec3(0.84, 0.56, 1.0);
          vec3 shellCol = vShell < 0.5 ? mix(gold, ruby, step(0.6, vMix))
                        : (vShell < 1.5 ? mix(emerald, gold, step(0.5, vMix))
                        : (vShell < 2.5 ? mix(sapphire, gold, step(0.5, vMix))
                        : (vShell < 3.5 ? mix(ruby, gold, step(0.45, vMix))
                        : mix(violet, emerald, step(0.5, vMix)))));
          vec3 col = mix(shellCol, vec3(1.0), core * 0.6);
          gl_FragColor = vec4(col * a, a);
        }`,
    });

    return { geom: g, mat: m };
  }, [count, perShell, shells]);

  useEffect(() => {
    return () => {
      geom.dispose();
      mat.dispose();
    };
  }, [geom, mat]);

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    if (burstNonce !== prevNonceRef.current) {
      prevNonceRef.current = burstNonce;
      burstClockRef.current = now;
    }
    if (reducedMotion || perShell <= 0) {
      mat.uniforms.uAge.value = -1;
      return;
    }
    const age = now - burstClockRef.current;
    mat.uniforms.uAge.value = age >= 0 && age < 6.0 ? age : -1;
    mat.uniforms.uPR.value = gl.getPixelRatio();
  });

  if (reducedMotion || perShell <= 0) return null;
  return <points geometry={geom} material={mat} renderOrder={15} frustumCulled={false} />;
}

/** Floating Golden Sky Lanterns (8 for Premium, 18 for Royal VIP) */
function FloatingLanterns3D({ reducedMotion, count = 8 }: { reducedMotion: boolean; count?: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const anchors = useMemo(() => {
    const base: [number, number, number][] = [
      [-5.2, 3.8, -6.5],
      [-3.1, 4.9, -8.2],
      [3.2, 4.3, -7.4],
      [5.4, 3.5, -6.0],
      [-6.5, 5.2, -9.5],
      [6.2, 5.6, -9.8],
      [-1.4, 5.8, -11.2],
      [1.8, 5.4, -10.8],
      [-7.8, 4.2, -7.8],
      [7.4, 4.6, -8.4],
      [-4.2, 6.4, -12.6],
      [4.5, 6.6, -12.9],
      [-2.2, 4.2, -9.0],
      [2.4, 4.5, -9.4],
      [-8.5, 6.1, -11.8],
      [8.2, 5.9, -11.5],
      [-0.2, 6.8, -13.8],
      [0.6, 5.0, -10.2],
    ];
    return base.slice(0, count);
  }, [count]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current && !reducedMotion) {
      groupRef.current.children.forEach((c, idx) => {
        c.position.y = anchors[idx][1] + Math.sin(t * 0.8 + idx) * 0.35;
        c.rotation.z = Math.sin(t * 0.6 + idx * 1.2) * 0.06;
      });
    }
  });

  return (
    <group ref={groupRef}>
      {anchors.map((a, idx) => (
        <mesh key={idx} position={[a[0], a[1], a[2]]}>
          <cylinderGeometry args={[0.14, 0.1, 0.3, 8]} />
          <meshBasicMaterial color={idx % 2 === 0 ? "#ffd17c" : "#fb923c"} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** Shooting Stars & Golden Meteor Showers in Upper Sky (2 for Premium, 5 for Royal VIP) */
function ShootingStars3D({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const streaks = useMemo(() => {
    const arr: { x0: number; y0: number; z0: number; dx: number; dy: number; speed: number; phase: number; color: string }[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x0: -14 + (i % 3) * 7,
        y0: 10.5 + (i % 4) * 1.6,
        z0: -18 - (i % 3) * 2.5,
        dx: 16 + (i % 2) * 5,
        dy: -5.5 - (i % 2) * 2.0,
        speed: 0.32 + (i % 3) * 0.08,
        phase: i * 1.4,
        color: count >= 5 && i % 2 === 0 ? "#fef08a" : "#e0f2fe",
      });
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion || count <= 0) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      const s = streaks[idx];
      if (!s) return;
      const cycle = ((t * s.speed + s.phase) % 2.4);
      if (cycle > 0.75) {
        child.visible = false;
        return;
      }
      child.visible = true;
      const u = cycle / 0.75;
      child.position.set(s.x0 + s.dx * u, s.y0 + s.dy * u, s.z0);
      const scaleFade = Math.sin(u * Math.PI);
      child.scale.set(0.4 + scaleFade * 1.4, 1, 1);
    });
  });

  if (reducedMotion || count <= 0) return null;
  return (
    <group ref={groupRef}>
      {streaks.map((s, idx) => (
        <mesh key={idx} rotation={[0, 0, Math.atan2(s.dy, s.dx)]} visible={false}>
          <boxGeometry args={[1.6, 0.038, 0.038]} />
          <meshBasicMaterial color={s.color} transparent opacity={0.92} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function CinematicVfxLayer3D({
  headline,
  accentHex,
  plan = "premium",
  tier,
  reducedMotion,
  burstNonce,
}: {
  headline: string;
  accentHex: string;
  plan?: PlanId;
  tier: Exclude<QualityTier, "fallback2d">;
  reducedMotion: boolean;
  burstNonce: number;
}) {
  const burstTimeRef = useRef(-10);
  const prevNonceRef = useRef(burstNonce);
  const fireflyRef = useRef<THREE.Points>(null);

  const fireflyGeom = useMemo(() => {
    const baseCount = plan === "free" ? 12 : plan === "basic" ? 32 : plan === "business" ? 125 : 75;
    const count = tier === "high" ? baseCount : tier === "medium" ? Math.round(baseCount * 0.72) : Math.round(baseCount * 0.35);
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (((i * 1.732) % 1) - 0.5) * 14;
      pos[i * 3 + 1] = 0.4 + ((i * 0.618) % 1) * 5.2;
      pos[i * 3 + 2] = -4 + ((i * 0.913) % 1) * 8;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [tier, plan]);

  useEffect(() => {
    return () => {
      fireflyGeom.dispose();
    };
  }, [fireflyGeom]);

  useFrame((state, dt) => {
    if (burstNonce !== prevNonceRef.current) {
      prevNonceRef.current = burstNonce;
      burstTimeRef.current = state.clock.elapsedTime;
    }
    if (fireflyRef.current && !reducedMotion) {
      fireflyRef.current.rotation.y += dt * 0.06;
    }
  });

  const allowAurora = (plan === "premium" || plan === "business") && tier !== "low";
  const allowStarTitle = (plan === "premium" || plan === "business") && tier !== "low";
  const fireworkShells = plan === "free" ? 0 : plan === "basic" ? 2 : plan === "business" ? 10 : 5;
  const fireworkPerShell = plan === "free" || tier === "low" ? 0 : plan === "business" ? 72 : plan === "premium" ? 56 : 36;
  const lanternCount = plan === "business" && tier !== "low" ? 18 : plan === "premium" && tier !== "low" ? 8 : 0;

  return (
    <group>
      {(plan === "premium" || plan === "business") && tier !== "low" && (
        <mesh position={[0, 5.8, -11]} rotation={[0.42, 0, 0]}>
          <coneGeometry args={[7.2, 19, 24, 1, true]} />
          <meshBasicMaterial
            color={accentHex}
            transparent
            opacity={plan === "business" ? 0.075 : 0.045}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      <AuroraShaderCurtain
        enabled={allowAurora}
        accentHex={accentHex}
        boost={plan === "business" ? 1.45 : 1.0}
        reducedMotion={reducedMotion}
        burstTimeRef={burstTimeRef}
      />

      <ShootingStars3D
        count={tier === "low" ? 0 : plan === "business" ? 5 : plan === "premium" ? 2 : 0}
        reducedMotion={reducedMotion}
      />

      <StarConstellationTitle3D
        headline={headline}
        accentHex={accentHex}
        maxParticles={allowStarTitle ? (plan === "business" ? 1150 : 720) : 0}
        reducedMotion={reducedMotion}
      />

      <MagicFireworks3D
        burstNonce={burstNonce}
        reducedMotion={reducedMotion}
        shells={fireworkShells}
        perShell={fireworkPerShell}
      />

      {lanternCount > 0 && <FloatingLanterns3D reducedMotion={reducedMotion} count={lanternCount} />}

      <points ref={fireflyRef} geometry={fireflyGeom}>
        <pointsMaterial
          color={accentHex}
          size={0.095}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
