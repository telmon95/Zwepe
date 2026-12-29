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
  private pad!: THREE.Mesh;
  private readonly table = new THREE.Group();
  private coinMesh: THREE.Mesh | null = null;
  private spec: CoinSpec | null = null;
  private playTop = 0.09;
  private tableView = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    this.camera.position.set(1.8, 8.4, 7.1);
    this.camera.lookAt(0, 0.35, 0);

    this.scene.background = new THREE.Color('#c9844a');
    this.scene.fog = new THREE.Fog('#c9844a', 16, 36);

    const hemi = new THREE.HemisphereLight('#ffe6c4', '#5c4636', 1.02);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff1d2', 1.38);
    sun.position.set(4.2, 9.5, 6.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -8;
    sun.shadow.camera.right = 8;
    sun.shadow.camera.top = 8;
    sun.shadow.camera.bottom = -8;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 28;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight('#d7e7ff', 0.32);
    fill.position.set(-5, 6, 4);
    this.scene.add(fill);
    const rim = new THREE.DirectionalLight('#ffd7b0', 0.35);
    rim.position.set(-2, 4, -6);
    this.scene.add(rim);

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

    this.pad = new THREE.Mesh(
      new THREE.CylinderGeometry(5.4, 5.4, 0.18, 48),
      new THREE.MeshStandardMaterial({ color: '#9a938c', roughness: 0.88 }),
    );
    this.pad.position.y = 0;
    this.pad.receiveShadow = true;
    this.scene.add(this.pad);

    const wood = new THREE.MeshStandardMaterial({ color: '#b27a45', roughness: 0.7 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.22, 8.1), wood);
    top.position.y = 0.44;
    top.castShadow = true;
    top.receiveShadow = true;
    this.table.add(top);

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(10.4, 0.16, 7.3),
      new THREE.MeshStandardMaterial({ color: '#8d5a30', roughness: 0.74 }),
    );
    apron.position.y = 0.25;
    apron.castShadow = true;
    this.table.add(apron);

    const legGeo = new THREE.BoxGeometry(0.38, 0.92, 0.38);
    const legMat = new THREE.MeshStandardMaterial({ color: '#6d4324', roughness: 0.78 });
    for (const [x, z] of [
      [-4.9, -3.45],
      [4.9, -3.45],
      [-4.9, 3.45],
      [4.9, 3.45],
    ] as const) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(x, -0.18, z);
      leg.castShadow = true;
      this.table.add(leg);
    }
    this.table.visible = false;
    this.scene.add(this.table);
  }

  setSurface(kind: SurfaceKind): void {
    const map = new THREE.CanvasTexture(makeSurfaceTexture(kind));
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(kind === 'table' ? 1 : 3, kind === 'table' ? 1 : 3);
    map.colorSpace = THREE.SRGBColorSpace;

    const useTable = kind === 'table';
    this.pad.visible = !useTable;
    this.table.visible = useTable;
    this.playTop = useTable ? 0.55 : 0.09;
    this.tableView = useTable;
    this.applyCamera();

    const target = useTable ? (this.table.children[0] as THREE.Mesh) : this.pad;
    const mat = target.material as THREE.MeshStandardMaterial;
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
    this.coin.position.set(0, this.playTop + radius, 0);
    this.coin.rotation.set(0, 0, Math.PI / 2);
    this.hand.setCover(0, this.playTop);
  }

  setCoinVisible(visible: boolean): void {
    this.coin.visible = visible;
  }

  settleCoin(face: Face): void {
    const spec = this.spec;
    const thickness = spec ? coinThicknessUnits(spec) : 0.2;
    this.coin.visible = true;
    this.coin.position.set(0, this.playTop + thickness / 2 + 0.01, 0);
    this.coin.rotation.set(face === 'heads' ? 0 : Math.PI, 0, 0);
  }

  applySample(sample: CoinSample, settledFace: Face | null): void {
    const spec = this.spec;
    const radius = spec ? coinRadiusUnits(spec) : 1.1;
    const thickness = spec ? coinThicknessUnits(spec) : 0.2;
    this.coin.visible = true;
    this.coin.position.set(
      sample.x,
      this.playTop + radius * Math.cos(sample.tilt) + (thickness / 2) * Math.sin(sample.tilt) + sample.hop,
      sample.z,
    );
    this.coin.rotation.order = 'YXZ';
    this.coin.rotation.y = sample.yaw + sample.lean * 0.15;
    this.coin.rotation.x = 0;
    this.coin.rotation.z = Math.PI / 2 - sample.tilt;

    if (sample.settled && settledFace) {
      this.settleCoin(settledFace);
    }
  }

  setCover(amount: number): void {
    this.hand.setCover(amount, this.playTop);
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
    this.applyCamera();
  }

  private applyCamera(): void {
    const portrait = this.camera.aspect < 0.85;
    this.camera.fov = portrait ? 54 : 42;
    if (this.tableView) {
      this.camera.position.set(portrait ? 2.6 : 4.3, portrait ? 7.5 : 6.1, portrait ? 14.6 : 10.4);
      this.camera.lookAt(0, 0.48, 0);
    } else {
      this.camera.position.set(portrait ? 1.7 : 3.8, portrait ? 8.1 : 6.9, portrait ? 9.6 : 7.3);
      this.camera.lookAt(0, 0.3, 0);
    }
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
