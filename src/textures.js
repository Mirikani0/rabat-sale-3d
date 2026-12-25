import * as THREE from 'three';

// Procedural canvas texture atlas — 100% offline, no downloaded images.
// Seeded RNG keeps every canvas stable between runs.
let seed = 20261225;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function canvasTex(size, draw, { srgb = false, repeat = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function noiseFill(ctx, s, base, amp) {
  const img = ctx.createImageData(s, s);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * amp;
    img.data[i] = base[0] + n;
    img.data[i + 1] = base[1] + n;
    img.data[i + 2] = base[2] + n;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

// ---- 3 Moroccan facade sets: albedo + matching emissive (windows only) ----
// Softer, smaller warm-slate windows; balcony bands / floor ledges / arched
// ground arcades / cream stucco grain for facade variety between blocks.
const FACADES = [
  { plaster: [244, 238, 224], shutter: '#2f5d8c', cols: 6, rows: 6, band: '#d8cdb4', balconies: true, ledges: true },
  { plaster: [238, 228, 202], shutter: '#8c4a2f', cols: 5, rows: 5, band: '#cbb894', balconies: false, ledges: true },
  { plaster: [228, 214, 188], shutter: '#3f6f5e', cols: 7, rows: 7, band: '#c2ab84', balconies: true, ledges: false },
];

function facadeTextures({ plaster, shutter, cols, rows, band, balconies, ledges }) {
  const S = 512;
  const lit = [];
  const map = canvasTex(S, (ctx) => {
    noiseFill(ctx, S, plaster, 10); // cream stucco grain
    const cw = S / cols, ch = S / rows;
    if (ledges) { // horizontal floor ledges
      ctx.fillStyle = band;
      for (let r = 1; r < rows; r++) ctx.fillRect(0, r * ch - 2, S, 4);
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ww = cw * 0.34, wh = ch * 0.36; // smaller, softer openings
        const wx = c * cw + (cw - ww) / 2, wy = r * ch + ch * 0.26;
        ctx.fillStyle = '#2e3a48'; // warm dark-slate tinted glass
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = shutter;
        ctx.fillRect(wx - 2, wy, 2.5, wh);
        ctx.fillRect(wx + ww - 0.5, wy, 2.5, wh);
        ctx.fillStyle = band;
        ctx.fillRect(wx - 3, wy + wh, ww + 6, 2.5);
        if (balconies) { // balcony band under each window
          ctx.fillRect(c * cw + cw * 0.16, wy + wh + 3, cw * 0.68, 3);
        }
        if (rnd() < 0.35) lit.push([wx, wy, ww, wh]);
      }
    }
    // Subtle arched ground-floor arcades along the bottom edge
    const aw = S / cols;
    ctx.fillStyle = 'rgba(38, 42, 50, 0.85)';
    for (let i = 0; i < cols; i++) {
      const ax = i * aw + aw * 0.2;
      ctx.beginPath();
      ctx.moveTo(ax, S);
      ctx.lineTo(ax, S * 0.94);
      ctx.arc(ax + aw * 0.3, S * 0.94, aw * 0.3, Math.PI, 0);
      ctx.lineTo(ax + aw * 0.6, S);
      ctx.fill();
    }
  }, { srgb: true });
  const emissive = canvasTex(S, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#ffb45e';
    for (const [wx, wy, ww, wh] of lit) ctx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
  }, { srgb: true });
  return { map, emissive };
}
// ---- Warm sandstone rampart masonry (Kasbah, Sale Medina, Hassan Tower) ----
function stoneTexture() {
  const S = 512;
  return canvasTex(S, (ctx) => {
    noiseFill(ctx, S, [196, 160, 116], 10);
    const bh = 32, bw = 64;
    for (let r = 0; r < S / bh; r++) {
      const off = (r % 2) * bw / 2;
      for (let c = -1; c < S / bw + 1; c++) {
        const x = c * bw + off, y = r * bh;
        ctx.strokeStyle = 'rgba(120, 96, 66, 0.85)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
        const g = 150 + ((rnd() * 55) | 0);
        ctx.fillStyle = 'rgba(' + g + ', ' + (g - 24) + ', ' + (g - 58) + ', 0.32)';
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
  }, { srgb: true });
}

// ---- City ground: warm grey stone pavement, faint grid joints ----
function pavementTexture() {
  const S = 256;
  return canvasTex(S, (ctx) => {
    noiseFill(ctx, S, [186, 180, 168], 8);
    ctx.strokeStyle = 'rgba(138, 132, 120, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      const p = (i * S) / 4;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
    }
  }, { srgb: true });
}

// ---- Asphalt: weathered medium-dark grey grain, tire wear bands ----
function asphaltTexture() {
  const S = 256;
  return canvasTex(S, (ctx) => {
    noiseFill(ctx, S, [82, 88, 97], 10); // #525861 weathered slate grey
    ctx.fillStyle = 'rgba(66, 72, 82, 0.35)';
    ctx.fillRect(0, S * 0.18, S, S * 0.12);
    ctx.fillRect(0, S * 0.68, S, S * 0.12);
  }, { srgb: true });
}

// ---- Coastal grass: rich varied Mediterranean greens, dappled ----
function grassTexture() {
  const S = 256;
  return canvasTex(S, (ctx) => {
    noiseFill(ctx, S, [92, 126, 64], 16);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * S, y = rnd() * S;
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(66, 100, 50, 0.5)' : 'rgba(130, 158, 86, 0.45)';
      ctx.fillRect(x, y, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  }, { srgb: true });
}

// ---- Water ripple bump: layered coastal wave streaks (linear space) ----
function rippleTexture() {
  const S = 256;
  return canvasTex(S, (ctx) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * S;
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(235, 235, 235, 0.30)' : 'rgba(25, 25, 25, 0.25)';
      ctx.lineWidth = 1 + rnd() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 3);
      ctx.stroke();
    }
  }, { repeat: 24 });
}

// ---- Breakwater granite: rough multi-tone boulders ----
function rockTexture() {
  const S = 256;
  return canvasTex(S, (ctx) => {
    noiseFill(ctx, S, [122, 114, 102], 16);
    for (let i = 0; i < 140; i++) {
      const x = rnd() * S, y = rnd() * S, r = 4 + rnd() * 14;
      const g = 88 + ((rnd() * 72) | 0);
      ctx.fillStyle = 'rgba(' + g + ', ' + (g - 5) + ', ' + (g - 13) + ', 0.5)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.6 + rnd() * 0.5), rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { srgb: true });
}

let texCache = null;
export function createTextures() {
  if (texCache) return texCache;
  texCache = {
    facades: FACADES.map(facadeTextures),
    stone: stoneTexture(),
    pavement: pavementTexture(),
    asphalt: asphaltTexture(),
    grass: grassTexture(),
    ripple: rippleTexture(),
    rock: rockTexture(),
  };
  return texCache;
}
