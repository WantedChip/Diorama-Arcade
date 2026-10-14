import * as THREE from 'three';

/**
 * Procedural PBR Texture Generator
 * Creates realistic, physically based canvas textures:
 * - Albedo Map
 * - Roughness Map
 * - Normal Map
 * - Ambient Occlusion (AO) Map
 */

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
}

let cachedMarble: PBRTextureSet | null = null;
let cachedWall: PBRTextureSet | null = null;
let cachedCarpet: PBRTextureSet | null = null;
let cachedMetal: PBRTextureSet | null = null;

export function disposeCachedTextures() {
  const sets = [cachedMarble, cachedWall, cachedCarpet, cachedMetal];
  sets.forEach((set) => {
    if (set) {
      set.map.dispose();
      set.roughnessMap.dispose();
      set.normalMap.dispose();
      set.aoMap.dispose();
    }
  });
  cachedMarble = null;
  cachedWall = null;
  cachedCarpet = null;
  cachedMetal = null;
}

// 1. Luxury Polished Noir Marble Texture
export function createLuxuryMarbleTexture(): PBRTextureSet {
  if (cachedMarble) return cachedMarble;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base deep charcoal-nero marble with micro grain
  ctx.fillStyle = '#10141c';
  ctx.fillRect(0, 0, size, size);

  // Subtle tonal cloud variation
  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size);
  grad.addColorStop(0, 'rgba(28, 35, 48, 0.4)');
  grad.addColorStop(1, 'rgba(10, 14, 20, 0.1)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Veining passes
  const drawVein = (color: string, width: number, alpha: number, startX: number, startY: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(startX, startY);

    let cx = startX;
    let cy = startY;
    for (let i = 0; i < 60; i++) {
      cx += (Math.random() - 0.45) * 16 + 8;
      cy += (Math.random() - 0.5) * 18;
      ctx.lineTo(cx, cy);
      if (Math.random() > 0.88) {
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        let bx = cx;
        let by = cy;
        for (let j = 0; j < 12; j++) {
          bx += (Math.random() - 0.5) * 10;
          by += (Math.random() - 0.5) * 14;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
      }
    }
    ctx.stroke();
    ctx.restore();
  };

  for (let i = 0; i < 15; i++) {
    const y = (i / 15) * size + Math.random() * 20;
    drawVein('#3b4554', 3.5, 0.25, 0, y);
    drawVein('#94a3b8', 1.8, 0.45, 0, y + 2);
    if (i % 3 === 0) {
      drawVein('#d97706', 1.4, 0.4, 0, y - 4); // warm gold vein
    }
  }

  // Tile seams
  ctx.strokeStyle = 'rgba(8, 12, 18, 0.7)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeRect(0, 0, size / 2, size / 2);
  ctx.strokeRect(size / 2, 0, size / 2, size / 2);
  ctx.strokeRect(0, size / 2, size / 2, size / 2);
  ctx.strokeRect(size / 2, size / 2, size / 2, size / 2);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  // Roughness Map (mirror glossy where polished, rougher at grout seams)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#1e1e1e'; // ~0.12 roughness
  rCtx.fillRect(0, 0, 256, 256);
  rCtx.strokeStyle = '#8c8c8c';
  rCtx.lineWidth = 6;
  rCtx.strokeRect(0, 0, 256, 256);
  rCtx.strokeRect(0, 0, 128, 128);
  rCtx.strokeRect(128, 0, 128, 128);
  rCtx.strokeRect(0, 128, 128, 128);
  rCtx.strokeRect(128, 128, 128, 128);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);

  // Normal Map (beveled grout joints)
  const nCanvas = document.createElement('canvas');
  nCanvas.width = 256;
  nCanvas.height = 256;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, 256, 256);
  nCtx.strokeStyle = '#7060d8';
  nCtx.lineWidth = 4;
  nCtx.strokeRect(0, 0, 256, 256);
  nCtx.strokeRect(0, 0, 128, 128);
  nCtx.strokeRect(128, 0, 128, 128);
  nCtx.strokeRect(0, 128, 128, 128);
  nCtx.strokeRect(128, 128, 128, 128);
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);

  // Ambient Occlusion Map (crevice darkening at tile grout)
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 256;
  aoCanvas.height = 256;
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = '#ffffff';
  aoCtx.fillRect(0, 0, 256, 256);
  aoCtx.strokeStyle = 'rgba(70, 70, 70, 0.75)';
  aoCtx.lineWidth = 8;
  aoCtx.strokeRect(0, 0, 256, 256);
  aoCtx.strokeRect(0, 0, 128, 128);
  aoCtx.strokeRect(128, 0, 128, 128);
  aoCtx.strokeRect(0, 128, 128, 128);
  aoCtx.strokeRect(128, 128, 128, 128);
  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.repeat.set(3, 3);

  cachedMarble = { map, roughnessMap, normalMap, aoMap };
  return cachedMarble;
}

// 2. High-Tech Fluted Architectural Wall Texture
export function createArchitecturalWallTexture(): PBRTextureSet {
  if (cachedWall) return cachedWall;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181e26';
  ctx.fillRect(0, 0, size, size);

  // Vertical fluted architectural concrete panels
  const panelWidth = 16;
  for (let x = 0; x < size; x += panelWidth) {
    const grad = ctx.createLinearGradient(x, 0, x + panelWidth, 0);
    grad.addColorStop(0, '#141a22');
    grad.addColorStop(0.3, '#2a3442');
    grad.addColorStop(0.8, '#1e2632');
    grad.addColorStop(1, '#0e1218');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, panelWidth - 2, size);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);

  // Roughness Map (satin sheen with rougher recessed slats)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#666666';
  rCtx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += panelWidth) {
    rCtx.fillStyle = '#999999';
    rCtx.fillRect(x + panelWidth - 3, 0, 3, size);
  }
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1);

  // Normal Map (distinct 3D fluting ridges)
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += panelWidth) {
    const grad = nCtx.createLinearGradient(x, 0, x + panelWidth, 0);
    grad.addColorStop(0, '#5580ff');
    grad.addColorStop(0.5, '#8080ff');
    grad.addColorStop(1, '#ab80ff');
    nCtx.fillStyle = grad;
    nCtx.fillRect(x, 0, panelWidth - 2, size);
  }

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 1);

  // Ambient Occlusion Map (deep shadow between vertical ribs)
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = '#ffffff';
  aoCtx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += panelWidth) {
    const grad = aoCtx.createLinearGradient(x + panelWidth - 4, 0, x + panelWidth, 0);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(100,100,100,0.85)');
    grad.addColorStop(1, 'rgba(50,50,50,0.95)');
    aoCtx.fillStyle = grad;
    aoCtx.fillRect(x + panelWidth - 4, 0, 4, size);
  }
  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.repeat.set(2, 1);

  cachedWall = { map, roughnessMap, normalMap, aoMap };
  return cachedWall;
}

// 3. Acoustic Carpet Floor Texture
export function createAcousticCarpetTexture(): PBRTextureSet {
  if (cachedCarpet) return cachedCarpet;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0a1320';
  ctx.fillRect(0, 0, size, size);

  // Micro fiber weave
  const imgData = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 20;
    imgData.data[i] = Math.min(255, Math.max(0, 14 + noise));
    imgData.data[i + 1] = Math.min(255, Math.max(0, 22 + noise));
    imgData.data[i + 2] = Math.min(255, Math.max(0, 36 + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = 64;
  rCanvas.height = 64;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#ededed'; // 0.93 roughness, diffuse scatter
  rCtx.fillRect(0, 0, 64, 64);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);

  // Fiber normal bump
  const nCanvas = document.createElement('canvas');
  nCanvas.width = 64;
  nCanvas.height = 64;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, 64, 64);
  const nImg = nCtx.getImageData(0, 0, 64, 64);
  for (let i = 0; i < nImg.data.length; i += 4) {
    const rx = (Math.random() - 0.5) * 24;
    const ry = (Math.random() - 0.5) * 24;
    nImg.data[i] = Math.min(255, Math.max(0, 128 + rx));
    nImg.data[i + 1] = Math.min(255, Math.max(0, 128 + ry));
  }
  nCtx.putImageData(nImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(8, 8);

  // Carpet ambient occlusion map
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 64;
  aoCanvas.height = 64;
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = '#f0f0f0';
  aoCtx.fillRect(0, 0, 64, 64);
  aoCtx.strokeStyle = 'rgba(100, 100, 100, 0.4)';
  aoCtx.lineWidth = 4;
  aoCtx.strokeRect(0, 0, 64, 64);
  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.repeat.set(8, 8);

  cachedCarpet = { map, roughnessMap, normalMap, aoMap };
  return cachedCarpet;
}

// 4. Industrial Metal Deck Grate Texture (Balcony & Vents)
export function createMetalDeckTexture(): PBRTextureSet {
  if (cachedMetal) return cachedMetal;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, size, size);

  // Perforated grip diamond plate pattern
  ctx.fillStyle = '#2d3748';
  for (let y = 8; y < size; y += 16) {
    for (let x = 8; x < size; x += 16) {
      ctx.beginPath();
      ctx.ellipse(x, y, 3.5, 6, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);

  // Metallic roughness map
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 64;
  rCanvas.height = 64;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#484848'; // 0.35 roughness
  rCtx.fillRect(0, 0, 64, 64);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);

  const nCanvas = document.createElement('canvas');
  nCanvas.width = 128;
  nCanvas.height = 128;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, 128, 128);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(6, 6);

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 128;
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = '#ffffff';
  aoCtx.fillRect(0, 0, 128, 128);
  aoCtx.fillStyle = '#909090';
  for (let y = 8; y < 128; y += 16) {
    for (let x = 8; x < 128; x += 16) {
      aoCtx.beginPath();
      aoCtx.ellipse(x, y, 4, 6.5, Math.PI / 4, 0, Math.PI * 2);
      aoCtx.fill();
    }
  }
  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.repeat.set(6, 6);

  cachedMetal = { map, roughnessMap, normalMap, aoMap };
  return cachedMetal;
}
