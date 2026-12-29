import * as THREE from 'three';
import { makeSkinMaps } from './textures';

interface FingerRig {
  root: THREE.Group;
  joints: THREE.Group[];
  openCurl: number[];
  coverCurl: number[];
  openSpread: number;
  coverSpread: number;
}

export class HandMesh {
  readonly group = new THREE.Group();
  private coverAmount = 0;
  private readonly fingers: FingerRig[] = [];
  private readonly thumbJoints: THREE.Group[] = [];
  private readonly thumbRoot: THREE.Group;

  constructor() {
    const maps = makeSkinMaps();
    const dorsal = skinMaterial(maps.dorsal, maps.bump, 0.01);
    const palmar = skinMaterial(maps.palmar, maps.bump, 0.014);
    const nail = new THREE.MeshPhysicalMaterial({
      color: 0xf0cbb8,
      roughness: 0.2,
      metalness: 0.03,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    });
    const lunula = new THREE.MeshStandardMaterial({
      color: 0xf0d4c4,
      roughness: 0.38,
    });

    const palm = new THREE.Mesh(makePalmGeometry(), [dorsal, palmar]);
    this.group.add(palm);

    const wrist = mesh(new THREE.SphereGeometry(0.62, 18, 14), dorsal);
    wrist.scale.set(1.22, 0.52, 0.92);
    wrist.position.set(0.02, 0.0, 1.72);
    this.group.add(wrist);

    const forearm = mesh(new THREE.CapsuleGeometry(0.54, 1.7, 8, 18), dorsal);
    forearm.rotation.x = Math.PI / 2;
    forearm.scale.set(1.14, 1, 0.76);
    forearm.position.set(0.02, -0.02, 2.78);
    this.group.add(forearm);

    const thenar = mesh(new THREE.SphereGeometry(0.7, 18, 14), palmar);
    thenar.scale.set(1.08, 0.46, 1.28);
    thenar.position.set(-1.28, -0.1, 0.28);
    this.group.add(thenar);

    const hypothenar = mesh(new THREE.SphereGeometry(0.48, 14, 12), palmar);
    hypothenar.scale.set(0.92, 0.42, 1.35);
    hypothenar.position.set(1.42, -0.08, 0.22);
    this.group.add(hypothenar);

    const fingerSpecs = [
      { x: -1.22, z: -1.58, lengths: [1.4, 0.92, 0.74], radii: [0.25, 0.2, 0.16], open: [-0.05, -0.08, -0.05], cover: [-0.08, -0.12, -0.07], openSpread: -0.18, coverSpread: -0.08 },
      { x: -0.4, z: -1.74, lengths: [1.54, 1.02, 0.78], radii: [0.27, 0.22, 0.17], open: [-0.04, -0.07, -0.04], cover: [-0.07, -0.12, -0.07], openSpread: -0.06, coverSpread: -0.025 },
      { x: 0.44, z: -1.66, lengths: [1.46, 0.96, 0.74], radii: [0.25, 0.2, 0.16], open: [-0.05, -0.08, -0.05], cover: [-0.08, -0.12, -0.07], openSpread: 0.09, coverSpread: 0.04 },
      { x: 1.2, z: -1.42, lengths: [1.14, 0.74, 0.6], radii: [0.2, 0.17, 0.13], open: [-0.06, -0.09, -0.05], cover: [-0.1, -0.14, -0.08], openSpread: 0.2, coverSpread: 0.1 },
    ];

    for (const spec of fingerSpecs) {
      const finger = this.makeDigit(spec.lengths, spec.radii, dorsal, palmar, nail, lunula);
      finger.root.position.set(spec.x, -0.02, spec.z);
      this.group.add(finger.root);
      this.fingers.push({
        root: finger.root,
        joints: finger.joints,
        openCurl: spec.open,
        coverCurl: spec.cover,
        openSpread: spec.openSpread,
        coverSpread: spec.coverSpread,
      });

      const knuckle = mesh(new THREE.SphereGeometry(spec.radii[0]! * 1.28, 12, 10), dorsal);
      knuckle.scale.set(1.08, 0.7, 0.95);
      knuckle.position.set(spec.x, 0.16, spec.z + 0.1);
      this.group.add(knuckle);
    }

    const thumb = this.makeDigit([1.34, 1.02], [0.33, 0.27], dorsal, palmar, nail, lunula);
    this.thumbRoot = thumb.root;
    this.thumbRoot.position.set(-2.02, -0.04, -0.28);
    this.thumbRoot.rotation.set(-0.02, 1.18, 0.06);
    this.group.add(this.thumbRoot);
    this.thumbJoints.push(...thumb.joints);

    for (const x of [-0.76, 0.02, 0.78]) {
      const web = mesh(new THREE.SphereGeometry(0.24, 12, 10), dorsal);
      web.scale.set(1.28, 0.32, 0.7);
      web.position.set(x, -0.04, -1.46);
      this.group.add(web);
    }

    this.group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    this.group.visible = false;
    this.applyCover(0, 0.09);
  }

  setCover(amount: number, surfaceY = 0.09): void {
    this.coverAmount = THREE.MathUtils.clamp(amount, 0, 1);
    this.applyCover(this.coverAmount, surfaceY);
  }

  get covered(): boolean {
    return this.coverAmount >= 0.98;
  }

  private applyCover(amount: number, surfaceY = 0.09): void {
    this.group.visible = amount > 0.01;
    const eased = amount * amount * (3 - 2 * amount);
    this.group.position.set(
      THREE.MathUtils.lerp(0.55, 0.04, eased),
      THREE.MathUtils.lerp(surfaceY + 4.1, surfaceY + 0.4, eased),
      THREE.MathUtils.lerp(1.15, 0.16, eased),
    );
    this.group.rotation.set(
      THREE.MathUtils.lerp(-0.04, 0.02, eased),
      THREE.MathUtils.lerp(0.1, 0.02, eased),
      THREE.MathUtils.lerp(0.04, 0.0, eased),
    );

    for (const finger of this.fingers) {
      finger.root.rotation.z = THREE.MathUtils.lerp(finger.openSpread, finger.coverSpread, eased);
      finger.joints.forEach((joint, index) => {
        const open = finger.openCurl[index] ?? 0;
        const closed = finger.coverCurl[index] ?? open;
        joint.rotation.x = THREE.MathUtils.lerp(open, closed, eased);
      });
    }

    this.thumbRoot.rotation.set(
      THREE.MathUtils.lerp(-0.02, -0.08, eased),
      THREE.MathUtils.lerp(1.28, 1.02, eased),
      THREE.MathUtils.lerp(0.16, 0.04, eased),
    );
    const thumbOpen = [-0.08, -0.1];
    const thumbCover = [-0.12, -0.14];
    this.thumbJoints.forEach((joint, index) => {
      joint.rotation.x = THREE.MathUtils.lerp(thumbOpen[index] ?? -0.1, thumbCover[index] ?? -0.14, eased);
    });
  }

  private makeDigit(
    lengths: number[],
    radii: number[],
    dorsal: THREE.Material,
    palmar: THREE.Material,
    nailMat: THREE.Material,
    lunulaMat: THREE.Material,
  ): { root: THREE.Group; joints: THREE.Group[] } {
    const root = new THREE.Group();
    const joints: THREE.Group[] = [];
    let parent: THREE.Object3D = root;

    lengths.forEach((length, index) => {
      const radius = radii[index] ?? 0.22;
      const nextRadius = radii[index + 1] ?? radius * 0.86;
      const joint = new THREE.Group();
      const shaft = Math.max(0.08, length - radius * 0.55);

      const bone = mesh(new THREE.CapsuleGeometry(radius, shaft, 6, 14), dorsal);
      bone.rotation.x = -Math.PI / 2;
      bone.scale.set(1.06, 1, 0.8);
      bone.position.z = -(length / 2);
      joint.add(bone);

      const pad = mesh(new THREE.SphereGeometry(radius * 0.9, 12, 10), palmar);
      pad.scale.set(0.96, 0.38, 1.12);
      pad.position.set(0, -radius * 0.42, -length * 0.48);
      joint.add(pad);

      const knuckle = mesh(new THREE.SphereGeometry(radius * 1.08, 12, 10), dorsal);
      knuckle.scale.set(1.02, 0.68, 0.86);
      knuckle.position.set(0, radius * 0.06, 0.02);
      joint.add(knuckle);

      if (index < lengths.length - 1) {
        const crease = mesh(new THREE.TorusGeometry(radius * 0.92, radius * 0.08, 6, 14), dorsal);
        crease.rotation.x = Math.PI / 2;
        crease.scale.set(1.02, 0.78, 1);
        crease.position.z = -length;
        joint.add(crease);
      } else {
        const tip = mesh(new THREE.SphereGeometry(nextRadius * 1.02, 12, 10), dorsal);
        tip.scale.set(1.0, 0.72, 1.12);
        tip.position.z = -(length + nextRadius * 0.08);
        joint.add(tip);

        const nailBed = mesh(new THREE.SphereGeometry(nextRadius * 0.72, 12, 8), palmar);
        nailBed.scale.set(0.9, 0.16, 1.15);
        nailBed.position.set(0, nextRadius * 0.38, -(length - nextRadius * 0.02));
        joint.add(nailBed);

        const nail = mesh(new THREE.SphereGeometry(nextRadius * 0.78, 14, 10), nailMat);
        nail.scale.set(0.92, 0.2, 1.38);
        nail.position.set(0, nextRadius * 0.5, -(length - nextRadius * 0.02));
        joint.add(nail);

        const moon = mesh(new THREE.SphereGeometry(nextRadius * 0.28, 10, 8), lunulaMat);
        moon.scale.set(1.1, 0.22, 0.7);
        moon.position.set(0, nextRadius * 0.5, -(length - nextRadius * 0.62));
        joint.add(moon);
      }

      parent.add(joint);
      joints.push(joint);

      const next = new THREE.Group();
      next.position.z = -length;
      joint.add(next);
      parent = next;
    });

    return { root, joints };
  }
}

function skinMaterial(map: THREE.Texture, bump: THREE.Texture, bumpScale: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale,
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xd2a184),
    clearcoat: 0.04,
    clearcoatRoughness: 0.78,
  });
}

function makePalmGeometry(): THREE.BufferGeometry {
  const lengthSegs = 32;
  const radialSegs = 44;
  const positions: number[] = [];
  const uvs: number[] = [];
  const ring = radialSegs + 1;

  for (let i = 0; i <= lengthSegs; i += 1) {
    const t = i / lengthSegs;
    const z = THREE.MathUtils.lerp(1.78, -1.58, t);
    const width = palmWidth(t);
    const thick = palmThickness(t);
    const yCenter = 0.02;
    for (let j = 0; j <= radialSegs; j += 1) {
      const a = (j / radialSegs) * Math.PI * 2;
      const up = Math.sin(a);
      const flatten = up < 0 ? 0.48 : 0.72;
      const thenar = Math.max(0, -Math.cos(a)) * Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.34;
      const hypo = Math.max(0, Math.cos(a)) * Math.sin(Math.min(1, Math.max(0, t - 0.12) * 1.2) * Math.PI) * 0.16;
      const knuckle = t > 0.8 ? Math.max(0, up) * 0.12 * Math.sin(((t - 0.8) / 0.2) * Math.PI) : 0;
      const hollow = up < 0 && t > 0.28 && t < 0.72 ? 0.06 : 0;
      const sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.62);
      const sy = Math.sign(up) * Math.pow(Math.abs(up), 0.7);
      const x = sx * (width + thenar + hypo);
      const y = yCenter + sy * thick * flatten + knuckle - (up < 0 ? hollow : 0);
      positions.push(x, y, z);
      uvs.push(j / radialSegs, t);
    }
  }

  const dorsalIdx: number[] = [];
  const palmarIdx: number[] = [];
  for (let i = 0; i < lengthSegs; i += 1) {
    for (let j = 0; j < radialSegs; j += 1) {
      const a = i * ring + j;
      const b = a + ring;
      const yAvg = (positions[a * 3 + 1]! + positions[b * 3 + 1]! + positions[(a + 1) * 3 + 1]!) / 3;
      const bucket = yAvg >= 0.02 ? dorsalIdx : palmarIdx;
      bucket.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const wristCenter = positions.length / 3;
  positions.push(0, 0.02, 1.78);
  uvs.push(0.5, 0);
  const knuckleCenter = positions.length / 3;
  positions.push(0, 0.04, -1.58);
  uvs.push(0.5, 1);

  for (let j = 0; j < radialSegs; j += 1) {
    const a = (j / radialSegs) * Math.PI * 2;
    const bucket = Math.sin(a) >= 0 ? dorsalIdx : palmarIdx;
    bucket.push(wristCenter, j + 1, j);
  }
  const lastRing = lengthSegs * ring;
  for (let j = 0; j < radialSegs; j += 1) {
    const a = (j / radialSegs) * Math.PI * 2;
    const bucket = Math.sin(a) >= 0 ? dorsalIdx : palmarIdx;
    bucket.push(knuckleCenter, lastRing + j, lastRing + j + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex([...dorsalIdx, ...palmarIdx]);
  geometry.computeVertexNormals();
  geometry.addGroup(0, dorsalIdx.length, 0);
  geometry.addGroup(dorsalIdx.length, palmarIdx.length, 1);
  return geometry;
}

function palmWidth(t: number): number {
  if (t < 0.18) return THREE.MathUtils.lerp(0.9, 1.22, smooth(t / 0.18));
  if (t < 0.52) return THREE.MathUtils.lerp(1.22, 1.7, smooth((t - 0.18) / 0.34));
  if (t < 0.86) return THREE.MathUtils.lerp(1.7, 2.2, smooth((t - 0.52) / 0.34));
  return THREE.MathUtils.lerp(2.2, 2.02, (t - 0.86) / 0.14);
}

function palmThickness(t: number): number {
  if (t < 0.2) return THREE.MathUtils.lerp(0.28, 0.32, t / 0.2);
  if (t < 0.78) return THREE.MathUtils.lerp(0.32, 0.26, (t - 0.2) / 0.58);
  return THREE.MathUtils.lerp(0.26, 0.23, (t - 0.78) / 0.22);
}

function smooth(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(geometry, material);
}
