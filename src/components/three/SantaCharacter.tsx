"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sampleLipSyncLevel } from "@/lib/audio-engine";

export type SantaPose = "idle" | "wave" | "laugh" | "reading_scroll" | "present_gift";

export default function SantaCharacter({
  pose,
  position = [0, 0, 1.35],
  onTapSanta,
}: {
  pose: SantaPose;
  position?: [number, number, number];
  onTapSanta?: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF("/models/santa.glb");
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const { actions } = useAnimations(animations, groupRef);

  const jawRef = useRef<THREE.Object3D | null>(null);
  useEffect(() => {
    jawRef.current = cloned.getObjectByName("Jaw") || null;
  }, [cloned]);

  useEffect(() => {
    const target = actions[pose] || actions.idle;
    if (!target) return;
    Object.values(actions).forEach((act) => {
      if (act && act !== target && act.isRunning()) {
        act.fadeOut(0.35);
      }
    });
    target.reset().fadeIn(0.35).play();
  }, [pose, actions]);

  useFrame((_, dt) => {
    const jaw = jawRef.current;
    if (!jaw) return;
    const lvl = sampleLipSyncLevel();
    const targetRotX = lvl * 0.34;
    jaw.rotation.x += (targetRotX - jaw.rotation.x) * Math.min(1, dt * 18);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      scale={0.92}
      onClick={(e) => {
        e.stopPropagation();
        onTapSanta?.();
      }}
    >
      <primitive object={cloned} />
    </group>
  );
}

useGLTF.preload("/models/santa.glb");
