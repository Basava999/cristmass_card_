#!/usr/bin/env node
/**
 * Builds an original, CC0/proprietary procedural rigged Santa Claus GLB (`public/models/santa.glb`)
 * containing named hierarchy nodes (including `Jaw` for live lip-sync and `ScrollProp` for reading)
 * and 4 animation clips: `idle`, `wave`, `laugh`, `reading_scroll`.
 */
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

// Minimal Node FileReader polyfill required by Three.js GLTFExporter in binary mode
if (typeof globalThis.FileReader === "undefined") {
  globalThis.FileReader = class NodeFileReader {
    result = null;
    onloadend = null;
    onload = null;
    onerror = null;
    async readAsArrayBuffer(blob) {
      try {
        this.result = await blob.arrayBuffer();
        this.onloadend?.({ target: this });
        this.onload?.({ target: this });
      } catch (e) {
        this.onerror?.(e);
      }
    }
    async readAsDataURL(blob) {
      try {
        const ab = await blob.arrayBuffer();
        const b64 = Buffer.from(ab).toString("base64");
        this.result = `data:${blob.type || "application/octet-stream"};base64,${b64}`;
        this.onloadend?.({ target: this });
        this.onload?.({ target: this });
      } catch (e) {
        this.onerror?.(e);
      }
    }
  };
}

const mat = {
  velvetRed: new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.72, metalness: 0.05 }),
  furWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92, metalness: 0.0 }),
  leatherBlack: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.15 }),
  goldBrass: new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.22, metalness: 0.88 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xffd5b0, roughness: 0.62, metalness: 0.02 }),
  cheekRosy: new THREE.MeshStandardMaterial({ color: 0xf87171, roughness: 0.55, metalness: 0.0 }),
  eyeDark: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.1 }),
  parchment: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78, metalness: 0.04 }),
  scrollRibbon: new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.45, metalness: 0.15 }),
};

const root = new THREE.Group();
root.name = "SantaRoot";

const hips = new THREE.Group();
hips.name = "Hips";
hips.position.set(0, 0.88, 0);
root.add(hips);

// Legs & Boots
function makeLeg(side, name) {
  const leg = new THREE.Group();
  leg.name = name;
  leg.position.set(side * 0.2, 0, 0);

  const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.52, 10), mat.velvetRed);
  pant.position.set(0, -0.26, 0);
  leg.add(pant);

  const furCuff = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.038, 6, 12), mat.furWhite);
  furCuff.rotation.x = Math.PI / 2;
  furCuff.position.set(0, -0.5, 0);
  leg.add(furCuff);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.32, 10), mat.leatherBlack);
  boot.position.set(0, -0.68, 0.02);
  leg.add(boot);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), mat.leatherBlack);
  toe.scale.set(1, 0.72, 1.35);
  toe.position.set(0, -0.78, 0.11);
  leg.add(toe);

  return leg;
}
hips.add(makeLeg(-1, "LeftLeg"));
hips.add(makeLeg(1, "RightLeg"));

// Torso & Jolly Belly
const torso = new THREE.Group();
torso.name = "Torso";
torso.position.set(0, 0.06, 0);
hips.add(torso);

const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.39, 0.38, 8, 14), mat.velvetRed);
coat.position.set(0, 0.36, 0);
coat.scale.set(1.06, 1.0, 1.08);
torso.add(coat);

const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.49, 0.28, 14), mat.velvetRed);
coatSkirt.position.set(0, 0.05, 0);
torso.add(coatSkirt);

const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 8, 18), mat.furWhite);
skirtTrim.rotation.x = Math.PI / 2;
skirtTrim.position.set(0, -0.07, 0);
torso.add(skirtTrim);

const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.08), mat.furWhite);
frontStrip.position.set(0, 0.3, 0.41);
torso.add(frontStrip);

const belt = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.048, 8, 18), mat.leatherBlack);
belt.rotation.x = Math.PI / 2;
belt.position.set(0, 0.24, 0.01);
torso.add(belt);

const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.06), mat.goldBrass);
buckle.position.set(0, 0.24, 0.46);
torso.add(buckle);

const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 8, 16), mat.furWhite);
collar.rotation.x = Math.PI / 2;
collar.position.set(0, 0.74, 0);
torso.add(collar);

// Head + Jaw (animated for lip-sync) + Hat + Beard
const head = new THREE.Group();
head.name = "Head";
head.position.set(0, 0.88, 0.02);
torso.add(head);

const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), mat.skin);
cranium.position.set(0, 0.14, 0);
head.add(cranium);

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mat.cheekRosy);
nose.position.set(0, 0.13, 0.24);
head.add(nose);

[-0.085, 0.085].forEach((ex) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mat.eyeDark);
  eye.position.set(ex, 0.18, 0.215);
  head.add(eye);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.025), mat.furWhite);
  brow.position.set(ex, 0.23, 0.215);
  head.add(brow);

  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mat.cheekRosy);
  cheek.scale.set(1.2, 0.8, 0.6);
  cheek.position.set(ex * 1.45, 0.11, 0.195);
  head.add(cheek);
});

const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 6, 8), mat.furWhite);
mustache.rotation.z = Math.PI / 2;
mustache.position.set(0, 0.075, 0.23);
head.add(mustache);

const jaw = new THREE.Group();
jaw.name = "Jaw";
jaw.position.set(0, 0.05, 0.11);
head.add(jaw);

const beard = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.42, 12), mat.furWhite);
beard.rotation.x = Math.PI - 0.18;
beard.position.set(0, -0.14, 0.09);
jaw.add(beard);

// Santa Hat
const hat = new THREE.Group();
hat.name = "Hat";
hat.position.set(0, 0.28, -0.02);
head.add(hat);

const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.06, 8, 16), mat.furWhite);
hatBrim.rotation.x = Math.PI / 2;
hat.add(hatBrim);

const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.48, 12), mat.velvetRed);
hatCone.position.set(0, 0.2, -0.08);
hatCone.rotation.x = -0.38;
hat.add(hatCone);

const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat.furWhite);
pom.position.set(0, 0.39, -0.24);
hat.add(pom);

// Arms + Magical Scroll Prop on LeftArm
function makeArm(side, name, withScroll) {
  const shoulder = new THREE.Group();
  shoulder.name = name;
  shoulder.position.set(side * 0.43, 0.65, 0);

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 6, 10), mat.velvetRed);
  upper.position.set(side * 0.04, -0.2, 0);
  shoulder.add(upper);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.036, 6, 12), mat.furWhite);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(side * 0.04, -0.39, 0);
  shoulder.add(cuff);

  const glove = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), mat.furWhite);
  glove.position.set(side * 0.04, -0.47, 0.02);
  shoulder.add(glove);

  if (withScroll) {
    const scrollProp = new THREE.Group();
    scrollProp.name = "ScrollProp";
    scrollProp.position.set(side * 0.08, -0.47, 0.16);

    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.025), mat.parchment);
    scrollProp.add(paper);

    const topRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 10), mat.goldBrass);
    topRod.rotation.z = Math.PI / 2;
    topRod.position.set(0, 0.24, 0.01);
    scrollProp.add(topRod);

    const botRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 10), mat.goldBrass);
    botRod.rotation.z = Math.PI / 2;
    botRod.position.set(0, -0.24, 0.01);
    scrollProp.add(botRod);

    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.04, 0.035), mat.scrollRibbon);
    scrollProp.add(rib);

    shoulder.add(scrollProp);
  }
  return shoulder;
}
torso.add(makeArm(-1, "LeftArm", true));
torso.add(makeArm(1, "RightArm", false));

// Helper to build QuaternionKeyframeTrack cleanly from Euler angles
function quatTrack(nodeName, times, eulers) {
  const values = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [rx, ry, rz] of eulers) {
    e.set(rx, ry, rz, "XYZ");
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
}

// 1. Idle clip
const idleClip = new THREE.AnimationClip("idle", 3.0, [
  new THREE.VectorKeyframeTrack("Torso.position", [0, 1.5, 3.0], [0, 0.06, 0, 0, 0.095, 0, 0, 0.06, 0]),
  quatTrack("Head", [0, 1.5, 3.0], [[0.02, -0.08, 0], [-0.03, 0.08, 0.03], [0.02, -0.08, 0]]),
  quatTrack("RightArm", [0, 1.5, 3.0], [[0, 0, -0.14], [0.05, 0, -0.2], [0, 0, -0.14]]),
  quatTrack("LeftArm", [0, 1.5, 3.0], [[0, 0, 0.14], [-0.04, 0, 0.18], [0, 0, 0.14]]),
  new THREE.VectorKeyframeTrack("ScrollProp.scale", [0, 3.0], [0.001, 0.001, 0.001, 0.001, 0.001, 0.001]),
]);

// 2. Wave clip
const waveClip = new THREE.AnimationClip("wave", 2.0, [
  quatTrack("RightArm", [0, 0.35, 0.75, 1.15, 1.55, 2.0], [
    [0, 0, -0.2],
    [-0.35, 0, 2.45],
    [-0.35, 0, 2.1],
    [-0.35, 0, 2.5],
    [-0.35, 0, 2.1],
    [0, 0, -0.2],
  ]),
  quatTrack("Torso", [0, 0.5, 1.5, 2.0], [[0, 0, 0], [0, 0.08, -0.06], [0, -0.06, 0.04], [0, 0, 0]]),
  quatTrack("Head", [0, 1.0, 2.0], [[0, 0, 0], [-0.06, 0.06, -0.08], [0, 0, 0]]),
  new THREE.VectorKeyframeTrack("ScrollProp.scale", [0, 2.0], [0.001, 0.001, 0.001, 0.001, 0.001, 0.001]),
]);

// 3. Laugh clip (Ho ho ho!)
const laughClip = new THREE.AnimationClip("laugh", 1.8, [
  new THREE.VectorKeyframeTrack("Hips.position", [0, 0.25, 0.5, 0.75, 1.0, 1.3, 1.8], [
    0, 0.88, 0, 0, 0.94, 0, 0, 0.87, 0, 0, 0.95, 0, 0, 0.87, 0, 0, 0.93, 0, 0, 0.88, 0,
  ]),
  quatTrack("Torso", [0, 0.4, 0.9, 1.4, 1.8], [[-0.12, 0, 0], [-0.22, 0, 0], [-0.08, 0, 0], [-0.2, 0, 0], [-0.08, 0, 0]]),
  quatTrack("Head", [0, 0.45, 0.9, 1.35, 1.8], [[-0.15, 0, 0], [-0.28, 0.06, 0], [-0.14, -0.06, 0], [-0.26, 0.04, 0], [-0.1, 0, 0]]),
  quatTrack("LeftArm", [0, 0.45, 0.9, 1.8], [[0, 0, 0.2], [-0.5, 0, 0.48], [-0.4, 0, 0.42], [0, 0, 0.2]]),
  quatTrack("RightArm", [0, 0.45, 0.9, 1.8], [[0, 0, -0.2], [-0.5, 0, -0.48], [-0.4, 0, -0.42], [0, 0, -0.2]]),
  new THREE.VectorKeyframeTrack("ScrollProp.scale", [0, 1.8], [0.001, 0.001, 0.001, 0.001, 0.001, 0.001]),
]);

// 4. Reading Scroll clip (steps forward, unfurls ScrollProp, nods while reading)
const readingClip = new THREE.AnimationClip("reading_scroll", 3.2, [
  new THREE.VectorKeyframeTrack("Hips.position", [0, 0.7, 3.2], [0, 0.88, 0, 0, 0.88, 0.55, 0, 0.88, 0.55]),
  quatTrack("LeftLeg", [0, 0.35, 0.7, 3.2], [[0, 0, 0], [-0.35, 0, 0], [0.05, 0, 0], [0.05, 0, 0]]),
  quatTrack("RightLeg", [0, 0.35, 0.7, 3.2], [[0, 0, 0], [0.25, 0, 0], [-0.05, 0, 0], [-0.05, 0, 0]]),
  quatTrack("LeftArm", [0, 0.8, 3.2], [[0, 0, 0.16], [-1.05, 0.32, 0.18], [-1.05, 0.32, 0.18]]),
  quatTrack("RightArm", [0, 0.8, 2.0, 3.2], [[0, 0, -0.16], [-0.55, -0.2, -0.25], [-0.7, -0.15, -0.35], [-0.55, -0.2, -0.25]]),
  quatTrack("Head", [0, 1.0, 1.8, 2.5, 3.2], [[0, 0, 0], [0.16, 0.08, 0], [0.1, -0.08, 0], [0.18, 0.05, 0], [0.12, 0, 0]]),
  new THREE.VectorKeyframeTrack("ScrollProp.scale", [0, 0.5, 1.1, 3.2], [
    0.001, 0.001, 0.001,
    0.1, 0.1, 0.1,
    1.0, 1.0, 1.0,
    1.0, 1.0, 1.0,
  ]),
]);

const exporter = new GLTFExporter();
const outPath = path.join(process.cwd(), "public", "models", "santa.glb");
fs.mkdirSync(path.dirname(outPath), { recursive: true });

exporter.parse(
  root,
  (result) => {
    if (!(result instanceof ArrayBuffer)) {
      throw new Error("Expected binary ArrayBuffer from GLTFExporter");
    }
    fs.writeFileSync(outPath, Buffer.from(result));
    console.log(`Generated ${outPath}: ${(result.byteLength / 1024).toFixed(1)} KB, clips: 4 (idle, wave, laugh, reading_scroll)`);
  },
  (err) => {
    console.error("GLTFExporter failed:", err);
    process.exit(1);
  },
  { binary: true, animations: [idleClip, waveClip, laughClip, readingClip] },
);
