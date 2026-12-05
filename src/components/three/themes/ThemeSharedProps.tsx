"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export interface SceneThemeProps {
  treeLit: boolean;
  introProgress: number;
  onToggleTree: () => void;
}

export function HeroHolidayTree({
  treeLit,
  onToggleTree,
  foliageColor = "#0b3b29",
  lightColors = ["#fde68a", "#fb7185", "#4ade80", "#60a5fa", "#fffbeb"],
  starColor = "#fbbf24",
  metalness = 0.08,
  roughness = 0.78,
}: {
  treeLit: boolean;
  onToggleTree: () => void;
  foliageColor?: string;
  lightColors?: string[];
  starColor?: string;
  metalness?: number;
  roughness?: number;
}) {
  const { gl } = useThree();
  const starRef = useRef<THREE.Mesh>(null);
  const baublesRef = useRef<THREE.InstancedMesh>(null);

  // 110 Custom GLSL Additive Fairy Lights
  const { lightsGeom, lightsMat } = useMemo(() => {
    const count = 110;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const palette = lightColors.map((h) => new THREE.Color(h));

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = 0.8 + t * 3.55;
      const r = 1.48 * (1 - t * 0.84) + 0.06;
      const a = t * Math.PI * 2 * 6.4;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      phase[i] = i * 1.37;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uLit: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor; attribute float aPhase;
        uniform float uTime, uPR, uLit;
        varying vec3 vCol; varying float vTw;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.56 + 0.44 * sin(uTime * (2.2 + fract(aPhase) * 2.8) + aPhase);
          vTw = tw * mix(0.08, 1.35, uLit);
          vCol = aColor;
          gl_PointSize = clamp((78.0 / max(1.0, -mv.z)) * uPR, 2.5, 22.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying float vTw;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float core = exp(-d * d * 10.0);
          float halo = exp(-d * 3.0) * 0.55;
          float a = (core + halo) * vTw * (1.0 - smoothstep(0.84, 1.0, d));
          if (a < 0.01) discard;
          vec3 c = mix(vCol, vec3(1.0), core * 0.65);
          gl_FragColor = vec4(c * a, a);
        }`,
    });

    return { lightsGeom: g, lightsMat: m };
  }, [lightColors]);

  // 36 Metallic PBR Baubles
  const baubleCount = 36;
  const baubleData = useMemo(() => {
    const arr: { pos: THREE.Vector3; col: THREE.Color; scale: number }[] = [];
    const cols = [
      new THREE.Color("#e11d48"),
      new THREE.Color("#f59e0b"),
      new THREE.Color("#fde68a"),
      new THREE.Color("#38bdf8"),
      new THREE.Color("#34d399"),
    ];
    for (let i = 0; i < baubleCount; i++) {
      const t = (i + 0.5) / baubleCount;
      const y = 0.88 + t * 3.35;
      const r = 1.44 * (1 - t * 0.84);
      const ang = i * 2.39996;
      arr.push({
        pos: new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r),
        col: cols[i % cols.length],
        scale: 0.075 + (i % 3) * 0.016,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    const im = baublesRef.current;
    if (!im) return;
    const dummy = new THREE.Object3D();
    baubleData.forEach((b, i) => {
      dummy.position.copy(b.pos);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, b.col);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [baubleData]);

  // Spiraling Golden Garland Ribbon
  const garlandGeom = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 84;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 0.82 + t * 3.55;
      const sag = Math.sin(t * Math.PI * 14) * 0.045;
      const r = 1.46 * (1 - t * 0.85) + 0.05;
      const ang = t * Math.PI * 2 * 5.2;
      pts.push(new THREE.Vector3(Math.cos(ang) * r, y + sag, Math.sin(ang) * r));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.025, 6, false);
  }, []);

  // Star of Bethlehem Cross-Ray Flare Shader
  const starGlowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(starColor) }, uLit: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main(){
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float s = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
            mv.xy += position.xy * s;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uLit;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main(){
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float halo = exp(-r * 3.2) * 0.82;
            float rayH = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.4);
            float rayV = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 2.4);
            float pulse = (0.88 + 0.14 * sin(uTime * 2.6)) * mix(0.2, 1.15, uLit);
            float a = (halo + (rayH + rayV) * 0.95) * pulse * (1.0 - smoothstep(0.85, 1.0, r));
            if (a < 0.01) discard;
            vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), exp(-r * 5.5));
            gl_FragColor = vec4(col * a, a);
          }`,
      }),
    [starColor]
  );

  useEffect(() => {
    return () => {
      lightsGeom.dispose();
      lightsMat.dispose();
      garlandGeom.dispose();
      starGlowMat.dispose();
    };
  }, [lightsGeom, lightsMat, garlandGeom, starGlowMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (starRef.current) starRef.current.rotation.y = t * 0.65;
    lightsMat.uniforms.uTime.value = t;
    lightsMat.uniforms.uPR.value = gl.getPixelRatio();
    lightsMat.uniforms.uLit.value = treeLit ? 1 : 0;
    starGlowMat.uniforms.uTime.value = t;
    starGlowMat.uniforms.uLit.value = treeLit ? 1 : 0;
  });

  return (
    <group
      position={[-1.9, 0, -0.7]}
      onClick={(e) => {
        e.stopPropagation();
        onToggleTree();
      }}
    >
      {treeLit && <pointLight position={[0, 2.4, 1.3]} color={starColor} intensity={15} distance={11} />}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.18, 0.28, 0.9, 10]} />
        <meshStandardMaterial color="#3b2316" roughness={0.9} />
      </mesh>
      {/* 7 Lush Evergreen Tiers */}
      {[0, 1, 2, 3, 4, 5, 6].map((tier) => (
        <mesh key={tier} position={[0, 1.05 + tier * 0.5, 0]}>
          <coneGeometry args={[1.52 - tier * 0.19, 0.92, 18]} />
          <meshStandardMaterial color={foliageColor} metalness={metalness} roughness={roughness} />
        </mesh>
      ))}
      <mesh geometry={garlandGeom}>
        <meshStandardMaterial color="#f5c451" metalness={0.88} roughness={0.22} />
      </mesh>
      <instancedMesh ref={baublesRef} args={[undefined, undefined, baubleCount]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial metalness={0.85} roughness={0.18} />
      </instancedMesh>
      <points geometry={lightsGeom} material={lightsMat} frustumCulled={false} />

      {/* Crown Star + Volumetric Cross-Ray Flare */}
      <mesh ref={starRef} position={[0, 4.58, 0]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#fff6cc"
          emissive={starColor}
          emissiveIntensity={treeLit ? 2.4 : 0.35}
          metalness={0.8}
          roughness={0.18}
        />
      </mesh>
      <mesh position={[0, 4.58, 0]} scale={[1.45, 1.45, 1]} material={starGlowMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  );
}

export function MoonAndSleighBackdrop({
  introProgress,
  moonColor = "#fff4d6",
  haloColor = "#fde68a",
  starCount = 480,
}: {
  introProgress: number;
  moonColor?: string;
  haloColor?: string;
  starCount?: number;
}) {
  const sleighRef = useRef<THREE.Group>(null);
  const cometRef = useRef<THREE.Points>(null);

  const starGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 42;
      const th = ((i * 1.6180339) % 1) * Math.PI * 2;
      const el = 0.06 + (((i * 0.754877) % 1) * 1.24);
      pos[i * 3] = Math.cos(el) * Math.sin(th) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = -Math.cos(el) * Math.cos(th) * r;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [starCount]);

  // 64-particle glittering comet tail attached behind sleigh
  const cometGeom = useMemo(() => {
    const count = 64;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const k = i / count;
      pos[i * 3] = -0.7 - k * 5.2;
      pos[i * 3 + 1] = Math.sin(i * 1.7) * 0.25 * k;
      pos[i * 3 + 2] = Math.cos(i * 2.1) * 0.25 * k;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useEffect(() => {
    return () => {
      starGeom.dispose();
      cometGeom.dispose();
    };
  }, [starGeom, cometGeom]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (sleighRef.current) {
      const p = introProgress < 1 ? introProgress : (t * 0.058) % 1;
      sleighRef.current.position.set(-12.5 + p * 25, 10.3 + Math.sin(p * Math.PI) * 2.5, -22);
      sleighRef.current.rotation.z = Math.cos(p * Math.PI) * 0.14;
    }
    if (cometRef.current) {
      cometRef.current.rotation.x = Math.sin(t * 2.5) * 0.12;
    }
  });

  return (
    <group>
      <points geometry={starGeom}>
        <pointsMaterial color="#fff8e7" size={0.22} transparent opacity={0.92} depthWrite={false} />
      </points>
      <mesh position={[0, 11.4, -28]}>
        <circleGeometry args={[3.4, 36]} />
        <meshBasicMaterial color={moonColor} />
      </mesh>
      <mesh position={[0, 11.4, -28.2]}>
        <circleGeometry args={[5.8, 36]} />
        <meshBasicMaterial color={haloColor} transparent opacity={0.18} />
      </mesh>
      <mesh position={[0, 11.4, -28.4]}>
        <circleGeometry args={[8.4, 36]} />
        <meshBasicMaterial color={haloColor} transparent opacity={0.07} />
      </mesh>

      {/* Soaring Sleigh + 3 Reindeer + Red-Nosed Rudolph + Stardust Comet Ribbon */}
      <group ref={sleighRef} position={[-10, 10.5, -22]}>
        <points ref={cometRef} geometry={cometGeom}>
          <pointsMaterial color="#fde68a" size={0.18} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
        <mesh>
          <boxGeometry args={[1.45, 0.44, 0.58]} />
          <meshStandardMaterial color="#b91c1c" emissive="#450a0a" />
        </mesh>
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[1.75, 0.08, 0.64]} />
          <meshStandardMaterial color="#f5c451" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.1, 0.46, 0]}>
          <sphereGeometry args={[0.23, 10, 10]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        {[1.35, 2.2, 3.05].map((rx, idx) => (
          <group key={idx} position={[rx, 0.08 + (idx % 2) * 0.08, 0]}>
            <mesh>
              <capsuleGeometry args={[0.14, 0.36, 4, 8]} />
              <meshStandardMaterial color="#6b3d24" />
            </mesh>
            {idx === 2 && (
              <mesh position={[0.34, 0.14, 0]}>
                <sphereGeometry args={[0.08, 8, 8]} />
                <meshBasicMaterial color="#ff2d2d" />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
