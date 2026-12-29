import * as THREE from 'three';
import type { CoinSpec } from '../physics/coinCatalog';
import type { SurfaceKind } from '../core/types';

function canvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return { canvas: el, ctx };
}

function noise(ctx: CanvasRenderingContext2D, size: number, alpha: number, tint: string): void {
  const image = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (Math.random() * 255) | 0;
    image.data[i] = Math.min(255, image.data[i]! + (n - 128) * alpha);
    image.data[i + 1] = Math.min(255, image.data[i + 1]! + (n - 128) * alpha);
    image.data[i + 2] = Math.min(255, image.data[i + 2]! + (n - 128) * alpha);
  }
  ctx.putImageData(image, 0, 0);
  ctx.fillStyle = tint;
  ctx.globalAlpha = 0.04;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;
}

export function makeSkinMaps(): { dorsal: THREE.CanvasTexture; palmar: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const dorsal = paintSkin('#7a5342', '#5a3a2c', '#9a6a52', false);
  const palmar = paintSkin('#8d6450', '#6a4638', '#c9a08a', true);
  const bumpCanvas = canvas(256);
  bumpCanvas.ctx.fillStyle = '#808080';
  bumpCanvas.ctx.fillRect(0, 0, 256, 256);
  const bumpImage = bumpCanvas.ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < bumpImage.data.length; i += 4) {
    const n = 118 + ((Math.random() * 28) | 0);
    bumpImage.data[i] = n;
    bumpImage.data[i + 1] = n;
    bumpImage.data[i + 2] = n;
  }
  bumpCanvas.ctx.putImageData(bumpImage, 0, 0);
  const bump = new THREE.CanvasTexture(bumpCanvas.canvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(6, 8);
  return {
    dorsal: skinTexture(dorsal),
    palmar: skinTexture(palmar),
    bump,
  };
}

function skinTexture(source: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function paintSkin(base: string, shadow: string, highlight: string, palmar: boolean): HTMLCanvasElement {
  const size = 512;
  const { canvas: el, ctx } = canvas(size);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const image = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const mottling = Math.sin(x * 0.037 + y * 0.021) * 7 + Math.sin(x * 0.011 - y * 0.029) * 5;
      const pore = ((Math.random() - 0.5) * 10);
      image.data[i] = clampByte(image.data[i]! + mottling + pore);
      image.data[i + 1] = clampByte(image.data[i + 1]! + mottling * 0.72 + pore * 0.7);
      image.data[i + 2] = clampByte(image.data[i + 2]! + mottling * 0.48 + pore * 0.45);
    }
  }
  ctx.putImageData(image, 0, 0);
  if (palmar) {
    ctx.strokeStyle = 'rgba(78,42,32,0.2)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(64, 118);
    ctx.quadraticCurveTo(250, 168, 438, 102);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(86, 258);
    ctx.quadraticCurveTo(262, 214, 446, 276);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(118, 372);
    ctx.quadraticCurveTo(274, 332, 418, 394);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(62,78,92,0.12)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(90, 40);
    ctx.quadraticCurveTo(140, 180, 120, 340);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(250, 30);
    ctx.quadraticCurveTo(230, 190, 270, 360);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(390, 50);
    ctx.quadraticCurveTo(360, 200, 400, 350);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(48,28,20,0.1)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 18; i += 1) {
      const y = 70 + i * 22;
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.quadraticCurveTo(250, y + ((i % 2) * 8 - 4), 470, y + 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = highlight;
  ctx.globalAlpha = 0.12;
  ctx.beginPath();
  ctx.ellipse(size * 0.4, size * 0.3, 150, 96, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = shadow;
  ctx.globalAlpha = 0.1;
  ctx.fillRect(0, size * 0.74, size, size * 0.26);
  ctx.globalAlpha = 1;
  return el;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, value | 0));
}

export function makeSurfaceTexture(kind: SurfaceKind): HTMLCanvasElement {
  const size = 512;
  const { canvas: el, ctx } = canvas(size);
  if (kind === 'concrete') {
    ctx.fillStyle = '#8d8680';
    ctx.fillRect(0, 0, size, size);
    noise(ctx, size, 0.18, '#6d675f');
    ctx.strokeStyle = 'rgba(70,66,60,0.18)';
    for (let i = 0; i < 18; i += 1) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * size, Math.random() * size);
      ctx.lineTo(Math.random() * size, Math.random() * size);
      ctx.stroke();
    }
  } else if (kind === 'desk') {
    ctx.fillStyle = '#8a5a32';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 7) {
      ctx.fillStyle = y % 14 === 0 ? '#7a4c28' : '#b07848';
      ctx.fillRect(0, y, size, 6);
    }
    noise(ctx, size, 0.08, '#5a381c');
    ctx.strokeStyle = 'rgba(40,22,10,0.25)';
    ctx.strokeRect(18, 18, size - 36, size - 36);
  } else if (kind === 'table') {
    ctx.fillStyle = '#b5814a';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.02) * 6 + Math.sin(y * 0.007) * 12;
      ctx.strokeStyle = y % 28 < 10 ? 'rgba(122,74,36,0.16)' : 'rgba(210,160,100,0.12)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + wave * 0.2, size * 0.7, y - wave * 0.15, size, y + wave * 0.05);
      ctx.stroke();
    }
    noise(ctx, size, 0.05, '#6a3e1e');
    ctx.strokeStyle = 'rgba(70,40,18,0.28)';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, size - 20, size - 20);
  } else {
    ctx.fillStyle = '#c4b49a';
    ctx.fillRect(0, 0, size, size);
    noise(ctx, size, 0.1, '#8a7a62');
    ctx.fillStyle = 'rgba(90,70,40,0.08)';
    for (let i = 0; i < 40; i += 1) {
      ctx.fillRect(Math.random() * size, Math.random() * size, 40, 3);
    }
  }
  return el;
}

function metalFill(ctx: CanvasRenderingContext2D, size: number, gold: boolean): void {
  const g = ctx.createRadialGradient(size * 0.35, size * 0.32, size * 0.08, size * 0.5, size * 0.5, size * 0.5);
  if (gold) {
    g.addColorStop(0, '#f0d48a');
    g.addColorStop(0.55, '#c9a24a');
    g.addColorStop(1, '#8a6a28');
  } else {
    g.addColorStop(0, '#f2f4f6');
    g.addColorStop(0.5, '#c5c9ce');
    g.addColorStop(1, '#8b9096');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMotif(ctx: CanvasRenderingContext2D, spec: CoinSpec, size: number): void {
  ctx.save();
  ctx.translate(size / 2, size / 2 + 8);
  ctx.fillStyle = spec.metal === 'bimetal' ? '#5a4318' : '#4a5056';
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 4;
  const motif = spec.reverseMotif;
  if (motif === 'springbok') {
    ctx.beginPath();
    ctx.ellipse(0, 18, 46, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, 8);
    ctx.quadraticCurveTo(52, -28, 18, -40);
    ctx.quadraticCurveTo(40, -8, 22, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-18, -48);
    ctx.lineTo(2, -10);
    ctx.fill();
  } else if (motif === 'kudu') {
    ctx.beginPath();
    ctx.ellipse(-4, 20, 50, 20, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, 4);
    ctx.quadraticCurveTo(8, -70, 36, -78);
    ctx.moveTo(28, 6);
    ctx.quadraticCurveTo(48, -62, 62, -50);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(30, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'wildebeest') {
    ctx.beginPath();
    ctx.ellipse(0, 22, 52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, 6);
    ctx.quadraticCurveTo(58, -10, 40, -36);
    ctx.quadraticCurveTo(18, -8, 20, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.quadraticCurveTo(0, -40, -16, -18);
    ctx.quadraticCurveTo(8, -16, 16, -4);
    ctx.fill();
  } else if (motif === 'protea') {
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 28, Math.sin(a) * 22, 10, 22, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 10, 58, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-50, 8);
    ctx.quadraticCurveTo(-70, -10, -48, -6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(18, -28);
    ctx.lineTo(28, -2);
    ctx.fill();
  }
  ctx.restore();
}

export function makeCoinFaceTexture(spec: CoinSpec, face: 'heads' | 'tails'): HTMLCanvasElement {
  const size = 512;
  const { canvas: el, ctx } = canvas(size);
  const gold = spec.metal === 'bimetal' && face === 'tails';
  ctx.clearRect(0, 0, size, size);
  metalFill(ctx, size, gold || (spec.metal === 'bimetal' && face === 'heads'));
  if (spec.metal === 'bimetal') {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
    metalFill(ctx, size, face === 'tails');
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
    ctx.clip();
    metalFill(ctx, size, false);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(40,40,40,0.35)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = spec.metal === 'bimetal' ? '#4a3814' : '#3d4348';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Trebuchet MS, sans-serif';
  if (face === 'heads') {
    ctx.font = 'bold 36px Trebuchet MS, sans-serif';
    ctx.fillText('HEADS', size / 2, 92);
    ctx.font = 'bold 28px Trebuchet MS, sans-serif';
    ctx.fillText('SOUTH AFRICA', size / 2, size - 78);
    ctx.beginPath();
    ctx.moveTo(size / 2, 150);
    ctx.lineTo(size / 2 + 54, 250);
    ctx.lineTo(size / 2, 350);
    ctx.lineTo(size / 2 - 54, 250);
    ctx.closePath();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.font = 'bold 64px Trebuchet MS, sans-serif';
    ctx.fillText(spec.denomination.replace('R', ''), size / 2, 270);
  } else {
    ctx.fillText(spec.denomination, size / 2, 88);
    drawMotif(ctx, spec, size);
    ctx.font = 'bold 28px Trebuchet MS, sans-serif';
    ctx.fillText('TAILS  ·  RAND', size / 2, size - 70);
  }
  return el;
}

export function makeRimTexture(spec: CoinSpec): HTMLCanvasElement {
  const { canvas: el, ctx } = canvas(256);
  el.height = 64;
  ctx.fillStyle = spec.metal === 'bimetal' ? '#b08a3a' : '#b7bcc2';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let x = 0; x < 256; x += 8) {
    ctx.fillRect(x, 0, 3, 64);
  }
  return el;
}
