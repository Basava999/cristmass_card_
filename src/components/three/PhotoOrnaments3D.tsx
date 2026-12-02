"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { MediaAssetItem } from "@/lib/types";

function OrnamentMesh({
  item,
  position,
  onSelect,
}: {
  item: MediaAssetItem;
  position: [number, number, number];
  onSelect: (m: MediaAssetItem) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      item.url,
      (loaded) => {
        if (!alive) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTex(loaded);
      },
      undefined,
      () => {
        /* fallback gracefully to gold sphere if cross-origin fails */
      },
    );
    return () => {
      alive = false;
    };
  }, [item.url]);

  useEffect(() => () => tex?.dispose(), [tex]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.9 + position[0]) * 0.35;
    }
  });

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item);
      }}
    >
      {/* Hanging gold cap & string */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.22, 6]} />
        <meshStandardMaterial color="#f5c451" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* Gold frame ring */}
      <mesh>
        <torusGeometry args={[0.24, 0.025, 8, 20]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* Photo medallion disc (front & back) */}
      <mesh position={[0, 0, 0.015]}>
        <circleGeometry args={[0.22, 20]} />
        {tex ? (
          <meshBasicMaterial map={tex} />
        ) : (
          <meshStandardMaterial color="#9f1239" metalness={0.4} roughness={0.3} />
        )}
      </mesh>
      <mesh position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.22, 20]} />
        {tex ? (
          <meshBasicMaterial map={tex} />
        ) : (
          <meshStandardMaterial color="#9f1239" metalness={0.4} roughness={0.3} />
        )}
      </mesh>
    </group>
  );
}

export default function PhotoOrnaments3D({
  media,
  treePos = [-1.9, 0, -0.7],
  onSelect,
}: {
  media: MediaAssetItem[];
  treePos?: [number, number, number];
  onSelect: (m: MediaAssetItem) => void;
}) {
  const photos = useMemo(() => media.filter((m) => m.kind === "photo").slice(0, 5), [media]);
  const coords = useMemo<[number, number, number][]>(
    () => [
      [treePos[0] + 0.65, 1.35, treePos[2] + 0.72],
      [treePos[0] - 0.52, 1.85, treePos[2] + 0.7],
      [treePos[0] + 0.42, 2.35, treePos[2] + 0.55],
      [treePos[0] - 0.35, 2.75, treePos[2] + 0.42],
      [treePos[0] + 0.15, 3.15, treePos[2] + 0.38],
    ],
    [treePos],
  );

  if (photos.length === 0) return null;

  return (
    <group>
      {photos.map((p, idx) => (
        <OrnamentMesh key={p.id} item={p} position={coords[idx]} onSelect={onSelect} />
      ))}
    </group>
  );
}
