"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/lib/quality";

function sampleTextStars(text: string, maxParticles: number): { coords: Float32Array; count: number; widthUnits: number; heightUnits: number } | null {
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
        const nx = (x / canvas.width - 0.5) * 2;
        const ny = (0.5 - y / canvas.height) * 2;
        hits.push([nx, ny]);
      }
    }
  }
  if (hits.length === 0) return null;

  // Reservoir-uniform stride sampling to stay within budget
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
  reducedMotion,
  burstTimeRef,
}: {
  enabled: boolean;
  accentHex: string;
  reducedMotion: boolean;
  burstTimeRef: React.MutableRefObject<number>;
}) {
  const geom = useMemo(
    () => new THREE.CylinderGeometry(31, 35, 20, 72, 8, true, -Math.PI * 0.65, Math.PI * 1.3),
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
          uAccent: { value: new THREE.Color(accentHex) },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            vec3 p = position;
            float wave = sin(uv.x * 14.0 + uTime * 0.42) * 1.4 + cos(uv.x * 26.0 - uTime * 0.28) * 0.7;
            p.xz += normalize(p.xz) * wave * (0.35 + uv.y);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uBurst;
          uniform vec3 uAccent;
          varying vec2 vUv;

          float band(float x, float t, float freq, float phase){
            return 0.5 + 0.5 * sin(x * freq + t + sin(x * freq * 0.43 - t * 0.7 + phase) * 2.2);
          }

          void main(){
            float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
            float vert = pow(smoothstep(0.0, 0.25, vUv.y), 1.2) * smoothstep(1.0, 0.28, vUv.y);
            float r1 = band(vUv.x, uTime * 0.3, 30.0, 0.0);
            float r2 = band(vUv.x, -uTime * 0.21, 52.0, 1.8);
            float curtain = pow(r1 * 0.65 + r2 * 0.48, 1.9);
            float shimmer = 0.78 + 0.22 * sin(vUv.x * 84.0 + uTime * 1.6);

            vec3 emerald = vec3(0.15, 0.96, 0.74);
            vec3 skyBlue = vec3(0.26, 0.72, 1.0);
            vec3 col = mix(emerald, skyBlue, smoothstep(0.2, 0.65, vUv.y));
            col = mix(col, uAccent, 0.35 + 0.25 * uBurst);

            float boost = 1.0 + uBurst * 1.25;
            float a = edgeX * vert * curtain * shimmer * 0.26 * boost;
            if (a < 0.002) discard;
            gl_FragColor = vec4(col * a, a);
          }`,
      }),
    [accentHex]
  );

  useEffect(() => {
    return () => {
      geom.dispose();
      mat.dispose();
    };
  }, [geom, mat]);

  useFrame((state) => {
    mat.uniforms.uTime.value = reducedMotion ? 1.5 : state.clock.elapsedTime;
    const elapsed = state.clock.elapsedTime - burstTimeRef.current;
    const b = elapsed >= 0 && elapsed < 3.6 ? Math.sin((elapsed / 3.6) * Math.PI) * Math.exp(-elapsed * 0.45) : 0;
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

function MagicFireworks3D({
  burstNonce,
  reducedMotion,
  countPerBurst,
}: {
  burstNonce: number;
  reducedMotion: boolean;
  countPerBurst: number;
}) {
  const burstClockRef = useRef(-10);
  const prevNonceRef = useRef(burstNonce);

  const bursts = useMemo(() => {
    const origins: [number, number, number][] = [
      [-4.8, 7.6, -10.5],
      [4.6, 8.2, -11.5],
      [0.2, 9.1, -13.0],
    ];
    const palette = ["#fde68a", "#fb7185", "#34f5c5"];

    return origins.map((orig, bIdx) => {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(countPerBurst * 3);
      const vel = new Float32Array(countPerBurst * 3);
      for (let i = 0; i < countPerBurst; i++) {
        pos[i * 3] = orig[0];
        pos[i * 3 + 1] = orig[1];
        pos[i * 3 + 2] = orig[2];
        const phi = ((i * 2.39996) % (Math.PI * 2));
        const costh = 1 - (2 * (i + 0.5)) / countPerBurst;
        const sinth = Math.sqrt(Math.max(0, 1 - costh * costh));
        const speed = 2.6 + ((i * 0.618) % 1) * 3.0;
        vel[i * 3] = Math.cos(phi) * sinth * speed;
        vel[i * 3 + 1] = costh * speed;
        vel[i * 3 + 2] = Math.sin(phi) * sinth * speed;
      }
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("aVel", new THREE.BufferAttribute(vel, 3));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...orig), 14);

      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uElapsed: { value: 10 },
          uDelay: { value: bIdx * 0.35 },
          uColor: { value: new THREE.Color(palette[bIdx % palette.length]) },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aVel;
          uniform float uElapsed, uDelay;
          varying float vAlpha;
          void main(){
            float t = uElapsed - uDelay;
            if (t <= 0.0 || t > 2.8) {
              gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
              gl_PointSize = 0.0;
              vAlpha = 0.0;
              return;
            }
            vec3 p = position + aVel * t;
            p.y -= 0.72 * t * t;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (36.0 * (1.0 - t / 3.2)) / max(1.0, -mv.z);
            vAlpha = (1.0 - t / 2.8);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying float vAlpha;
          void main(){
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5 || vAlpha <= 0.01) discard;
            float g = pow(1.0 - d * 2.0, 2.0);
            gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.35) * g, g * vAlpha);
          }`,
      });
      return { g, m };
    });
  }, [countPerBurst]);

  useEffect(() => {
    return () => {
      bursts.forEach(({ g, m }) => {
        g.dispose();
        m.dispose();
      });
    };
  }, [bursts]);

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    if (burstNonce !== prevNonceRef.current) {
      prevNonceRef.current = burstNonce;
      burstClockRef.current = now;
    }
    const elapsed = reducedMotion ? 10 : now - burstClockRef.current;
    bursts.forEach(({ m }) => {
      m.uniforms.uElapsed.value = elapsed;
    });
  });

  if (reducedMotion || countPerBurst <= 0) return null;
  return (
    <group>
      {bursts.map((b, i) => (
        <points key={i} geometry={b.g} material={b.m} frustumCulled={false} />
      ))}
    </group>
  );
}

export default function CinematicVfxLayer3D({
  headline,
  accentHex,
  tier,
  reducedMotion,
  burstNonce,
}: {
  headline: string;
  accentHex: string;
  tier: Exclude<QualityTier, "fallback2d">;
  reducedMotion: boolean;
  burstNonce: number;
}) {
  const burstTimeRef = useRef(-10);
  const prevNonceRef = useRef(burstNonce);
  const fireflyRef = useRef<THREE.Points>(null);

  const fireflyGeom = useMemo(() => {
    const count = tier === "high" ? 90 : tier === "medium" ? 55 : 25;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (((i * 1.732) % 1) - 0.5) * 14;
      pos[i * 3 + 1] = 0.4 + ((i * 0.618) % 1) * 5.2;
      pos[i * 3 + 2] = -4 + ((i * 0.913) % 1) * 8;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [tier]);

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

  return (
    <group>
      {/* Translucent Lunar Volumetric Cone */}
      {tier !== "low" && (
        <mesh position={[0, 5.8, -11]} rotation={[0.42, 0, 0]}>
          <coneGeometry args={[7.2, 19, 24, 1, true]} />
          <meshBasicMaterial color={accentHex} transparent opacity={0.04} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}

      <AuroraShaderCurtain
        enabled={tier !== "low"}
        accentHex={accentHex}
        reducedMotion={reducedMotion}
        burstTimeRef={burstTimeRef}
      />

      <StarConstellationTitle3D
        headline={headline}
        accentHex={accentHex}
        maxParticles={tier === "high" ? 1050 : tier === "medium" ? 620 : 0}
        reducedMotion={reducedMotion}
      />

      <MagicFireworks3D
        burstNonce={burstNonce}
        reducedMotion={reducedMotion}
        countPerBurst={tier === "high" ? 160 : tier === "medium" ? 95 : 0}
      />

      <points ref={fireflyRef} geometry={fireflyGeom}>
        <pointsMaterial
          color={accentHex}
          size={0.095}
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
