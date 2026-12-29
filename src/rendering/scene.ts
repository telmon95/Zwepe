import * as THREE from 'three';
import type { CoinSpec } from '../physics/coinCatalog';
import { coinRadiusUnits, coinThicknessUnits } from '../physics/coinCatalog';
import type { CoinSample } from '../physics/coinPhysics';
import type { Face, SurfaceKind } from '../core/types';
import { HandMesh } from './handMesh';
import { makeCoinFaceTexture, makeRimTexture, makeSurfaceTexture } from './textures';

export class GameScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  private readonly scene = new THREE.Scene();
  private readonly coin = new THREE.Group();
  private readonly hand = new HandMesh();
  private table!: THREE.Mesh;
  private coinMesh: THREE.Mesh | null = null;
  private spec: CoinSpec | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    this.camera.position.set(0, 7.4, 8.6);
    this.camera.lookAt(0, 0.4, 0);

    this.scene.background = new THREE.Color('#c9844a');
    this.scene.fog = new THREE.Fog('#c9844a', 16, 36);

    const hemi = new THREE.HemisphereLight('#ffe2b8', '#5a4634', 0.85);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff1d2', 1.35);
    sun.position.set(6, 12, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    this.scene.add(sun);

    this.buildWorld();
    this.scene.add(this.coin);
    this.scene.add(this.hand.group);
    this.resize();
  }

  private buildWorld(): void {
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 16),
      new THREE.MeshStandardMaterial({ color: '#b5683c', roughness: 0.95 }),
    );
    wall.position.set(0, 6, -10);
    this.scene.add(wall);

    const stoep = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.4, 14),
      new THREE.MeshStandardMaterial({ color: '#7d756c', roughness: 0.92 }),
    );
    stoep.position.set(0, -0.35, 0);
    stoep.receiveShadow = true;
    this.scene.add(stoep);

    this.table = new THREE.Mesh(
      new THREE.CylinderGeometry(5.4, 5.4, 0.18, 48),
      new THREE.MeshStandardMaterial({ color: '#9a938c', roughness: 0.88 }),
    );
    this.table.position.y = 0;
    this.table.receiveShadow = true;
    this.scene.add(this.table);
  }

  setSurface(kind: SurfaceKind): void {
    const map = new THREE.CanvasTexture(makeSurfaceTexture(kind));
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 3);
    map.colorSpace = THREE.SRGBColorSpace;
    const mat = this.table.material as THREE.MeshStandardMaterial;
    mat.map = map;
    mat.needsUpdate = true;
  }

  setCoin(spec: CoinSpec): void {
    this.spec = spec;
    if (this.coinMesh) {
      this.coin.remove(this.coinMesh);
      this.coinMesh.geometry.dispose();
    }
    const radius = coinRadiusUnits(spec);
    const thickness = coinThicknessUnits(spec);
    const heads = new THREE.CanvasTexture(makeCoinFaceTexture(spec, 'heads'));
    const tails = new THREE.CanvasTexture(makeCoinFaceTexture(spec, 'tails'));
    const rim = new THREE.CanvasTexture(makeRimTexture(spec));
    heads.colorSpace = THREE.SRGBColorSpace;
    tails.colorSpace = THREE.SRGBColorSpace;
    const metal = spec.metal === 'bimetal' ? 0.72 : 0.86;
    const materials = [
      new THREE.MeshStandardMaterial({ map: rim, metalness: metal, roughness: 0.32 }),
      new THREE.MeshStandardMaterial({ map: heads, metalness: metal, roughness: 0.28 }),
      new THREE.MeshStandardMaterial({ map: tails, metalness: metal, roughness: 0.28 }),
    ];
    const geo = new THREE.CylinderGeometry(radius, radius, thickness, 48);
    this.coinMesh = new THREE.Mesh(geo, materials);
    this.coinMesh.castShadow = true;
    this.coin.add(this.coinMesh);
    this.resetCoin();
  }

  resetCoin(): void {
    const spec = this.spec;
    const radius = spec ? coinRadiusUnits(spec) : 1.1;
    this.coin.visible = true;
    this.coin.position.set(0, radius, 0);
    this.coin.rotation.set(0, 0, Math.PI / 2);
    this.hand.setCover(0);
  }

  setCoinVisible(visible: boolean): void {
    this.coin.visible = visible;
  }

  applySample(sample: CoinSample, settledFace: Face | null): void {
    const spec = this.spec;
    const radius = spec ? coinRadiusUnits(spec) : 1.1;
    const thickness = spec ? coinThicknessUnits(spec) : 0.2;
    this.coin.position.set(sample.x, radius * Math.cos(sample.tilt) + (thickness / 2) * Math.sin(sample.tilt) + sample.hop, sample.z);
    this.coin.rotation.order = 'YXZ';
    this.coin.rotation.y = sample.yaw + sample.lean * 0.15;
    this.coin.rotation.x = 0;
    this.coin.rotation.z = Math.PI / 2 - sample.tilt;

    if (sample.settled && settledFace) {
      this.coin.rotation.z = 0;
      this.coin.rotation.y = 0;
      this.coin.position.y = thickness / 2 + 0.01;
      // Cylinder heads face is +Y. Flip so the locked face points up.
      this.coin.rotation.x = settledFace === 'heads' ? 0 : Math.PI;
    }
  }

  setCover(amount: number): void {
    this.hand.setCover(amount);
  }

  get covering(): boolean {
    return this.hand.covered;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  resize(): void {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
