import * as THREE from 'three';

export class HandMesh {
  readonly group = new THREE.Group();
  private coverAmount = 0;

  constructor() {
    const skin = new THREE.MeshStandardMaterial({
      color: 0x6a432c,
      roughness: 0.72,
      metalness: 0.04,
    });
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1.55, 22, 16), skin);
    palm.scale.set(1.55, 0.42, 1.45);
    palm.position.set(0, 0.18, 0.05);
    this.group.add(palm);

    const fingerGeo = new THREE.CapsuleGeometry(0.18, 0.85, 4, 8);
    for (let i = 0; i < 4; i += 1) {
      const finger = new THREE.Mesh(fingerGeo, skin);
      finger.rotation.x = Math.PI / 2.15;
      finger.position.set(-0.62 + i * 0.4, 0.1, 1.15);
      this.group.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 4, 8), skin);
    thumb.rotation.z = Math.PI / 2.6;
    thumb.rotation.y = 0.4;
    thumb.position.set(-1.25, 0.1, 0.12);
    this.group.add(thumb);

    this.group.visible = false;
    this.group.position.set(0, 3.4, 0);
  }

  setCover(amount: number): void {
    this.coverAmount = THREE.MathUtils.clamp(amount, 0, 1);
    this.group.visible = this.coverAmount > 0.01;
    const y = THREE.MathUtils.lerp(3.4, 0.58, this.coverAmount);
    this.group.position.y = y;
    this.group.rotation.x = THREE.MathUtils.lerp(-0.4, 0.02, this.coverAmount);
  }

  get covered(): boolean {
    return this.coverAmount >= 0.98;
  }
}
