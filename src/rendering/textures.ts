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
      ctx.fillStyle = y % 14 === 0 ? '#7a4c28' : '#946338';
      ctx.fillRect(0, y, size, 6);
    }
    noise(ctx, size, 0.08, '#5a381c');
    ctx.strokeStyle = 'rgba(40,22,10,0.25)';
    ctx.strokeRect(18, 18, size - 36, size - 36);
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
