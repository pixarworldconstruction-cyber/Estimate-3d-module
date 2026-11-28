import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function shade(rgb: { r: number; g: number; b: number }, delta: number): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb.r + delta)));
  const g = Math.max(0, Math.min(255, Math.round(rgb.g + delta)));
  const b = Math.max(0, Math.min(255, Math.round(rgb.b + delta)));
  return `rgb(${r},${g},${b})`;
}

export function getWoodOrSurfaceTexture(
  baseColorHex: string,
  grain: 'none' | 'oak' | 'walnut' | 'teak' | 'linen',
  maxAnisotropy = 4,
): THREE.CanvasTexture | null {
  if (grain === 'none') return null;

  const key = `${baseColorHex}_${grain}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const base = hexToRgb(baseColorHex);
  ctx.fillStyle = baseColorHex;
  ctx.fillRect(0, 0, size, size);

  if (grain === 'linen') {
    ctx.strokeStyle = shade(base, -8);
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 4) {
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
  } else {
    const contrast = grain === 'walnut' ? 22 : grain === 'teak' ? 18 : 14;
    const freq = grain === 'oak' ? 0.04 : 0.025;
    for (let x = 0; x < size; x += 2) {
      const wave = Math.sin(x * freq) * 10 + Math.cos(x * 0.13) * 4;
      const delta = ((x * 17) % 19) - 9 + wave * 0.6;
      ctx.fillStyle = shade(base, (delta / 14) * contrast);
      ctx.globalAlpha = 0.28;
      ctx.fillRect(x, 0, 2, size);
    }
    // Subtle organic wood fibers
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 60; i++) {
      const x = (i * 37) % size;
      const w = 1 + (i % 3);
      ctx.fillStyle = i % 2 === 0 ? shade(base, -contrast) : shade(base, contrast * 0.6);
      ctx.fillRect(x, (i * 23) % size, w, 120 + (i % 200));
    }
  }

  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;

  textureCache.set(key, texture);
  return texture;
}

export function getFloorTileTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'architectural_floor_tile';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E6E2D8';
    ctx.fillRect(0, 0, size, size);

    // Subtle stone speckle
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Tile grout lines (2x2 tiles per repeat)
    ctx.strokeStyle = 'rgba(24,24,27,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, size / 2, size / 2);
    ctx.strokeRect(size / 2, 0, size / 2, size / 2);
    ctx.strokeRect(0, size / 2, size / 2, size / 2);
    ctx.strokeRect(size / 2, size / 2, size / 2, size / 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;

  textureCache.set(key, texture);
  return texture;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow_radial';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(15, 15, 18, 0.42)');
    grad.addColorStop(0.65, 'rgba(15, 15, 18, 0.14)');
    grad.addColorStop(1, 'rgba(15, 15, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}
