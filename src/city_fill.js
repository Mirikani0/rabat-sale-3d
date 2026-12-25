import * as THREE from 'three';
import { createTextures } from './textures.js';

// Deterministic RNG so the city layout is stable between runs
let seed = 987654321;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const EXCL = [
  [-700, 700, -50, 50], [245, 1700, -1700, 1700], // river + ocean
  [46, 74, -80, 80], // bridge + ramps
  [195, 272, 62, 132], [-108, -12, 78, 178], // Kasbah, Hassan esplanade
  [-650, 250, 64, 84], [-650, 240, 84, 120], // Rabat road + park band
  [-152, 2, -158, -92], [100, 215, -142, -38], // Medina, Marina
  [-16, 36, 86, 118], // Grand Théâtre forecourt
  [-252, -148, -146, -82], [-650, 250, -80, -64], // Tower6 park, Sale road
];
const blocked = (x0, x1, z0, z1) => EXCL.some(
  ([a, b, c, d]) => x0 < b && x1 > a && z0 < d && z1 > c);

// Bright coastal palette (tints multiply the crisp facade maps)
const TINTS = [0xffffff, 0xf9f3e6, 0xf3ecdb, 0xeee5d0, 0xe9dcc4, 0xdfe3d6];
const TRIMS = [0xf4f2ec, 0xe8e2d2, 0xc98f63, 0xd09055, 0xb8b2a6, 0xf4f2ec];

export function buildCityFill() {
  const g = new THREE.Group();
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const tex = createTextures();

  // 3 textured facade groups; emissiveMap windows glow at Golden Hour/Twilight
  const facades = tex.facades.map((f) => new THREE.MeshStandardMaterial({
    map: f.map, emissiveMap: f.emissive, roughness: 0.95,
  }));

  const B = [];
  const put = (x, z, w, d, stories, base) => {
    if (stories < 1) return;
    const h = stories * 3 + rnd() * 1.2;
    if (blocked(x - w / 2 - 0.5, x + w / 2 + 0.5, z - d / 2 - 0.5, z + d / 2 + 0.5)) return;
    B.push({ x, z, w, h, d, base, facade: (rnd() * 3) | 0, tint: TINTS[(rnd() * TINTS.length) | 0] });
  };

  const splitX = (a, b) => {
    const out = [];
    let x = a;
    while (b - x > 90) { out.push([x, x + 90]); x += 90; }
    if (b - x > 12) out.push([x, b]);
    return out;
  };

  // Rabat (+Z, ground y=7): slabs face the avenues, clean corridors between
  const RX = [-650, -560, -440, -320, -200, -120, 160, 240];
  const RZ = [124, 180, 260, 340, 420, 500, 580, 700];
  const rStories = () => (rnd() < 0.55 ? 2 + ((rnd() * 5) | 0) : 5 + ((rnd() * 6) | 0));
  for (let i = 0; i < RX.length - 1; i++) {
    for (let j = 0; j < RZ.length - 1; j++) {
      for (const [x0, x1] of splitX(RX[i], RX[i + 1])) {
        const z0 = RZ[j], z1 = RZ[j + 1];
        const wd = Math.min(x1 - x0 - 6, 15 + rnd() * 9);
        put(x0 + 3 + wd / 2, z0 + 10.5, wd, 9, rStories(), 7);
        if (rnd() < 0.85) {
          const w2 = Math.min(x1 - x0 - 6, 13 + rnd() * 9);
          put(x1 - 3 - w2 / 2, z1 - 10.5, w2, 9, rStories(), 7);
        }
        if (x1 - x0 > 40 && rnd() < 0.75) put((x0 + x1) / 2, z0 + 10.5, 12, 9, rStories(), 7);
        if (x1 - x0 > 40 && rnd() < 0.75) put((x0 + x1) / 2, z1 - 10.5, 12, 9, rStories(), 7);
        if (z1 - z0 > 60) {
          put((x0 + x1) / 2, (z0 + z1) / 2, 12, 10, 5 + ((rnd() * 6) | 0), 7);
        }
        // Courtyard patios ringing thin houses: dense Mediterranean blocks
        if (x1 - x0 > 40) {
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          put(cx - 12, cz, 5, 16, 2 + ((rnd() * 4) | 0), 7);
          put(cx + 12, cz, 5, 16, 2 + ((rnd() * 4) | 0), 7);
          put(cx, cz - 9, 19, 5, 2 + ((rnd() * 4) | 0), 7);
          put(cx, cz + 9, 19, 5, 2 + ((rnd() * 3) | 0), 7);
          // Block-interior infill: corner courtyard houses fill bare grey blocks
          put(cx - 24, cz - 18, 8, 8, rStories(), 7);
          put(cx + 24, cz - 18, 8, 8, rStories(), 7);
          put(cx - 24, cz + 18, 8, 8, rStories(), 7);
          put(cx + 24, cz + 18, 8, 8, rStories(), 7);
        }
      }
    }
  }
  // Sale (-Z, ground y=2.5): tight low blocks behind the Medina
  const SX = [-650, -560, -440, -320, -200, -80, 80, 240];
  const SZ = [-682, -580, -500, -420, -340, -260, -180, -92];
  const sStories = () => (rnd() < 0.6 ? 1 + ((rnd() * 3) | 0) : 4 + ((rnd() * 5) | 0));
  for (let i = 0; i < SX.length - 1; i++) {
    for (let j = 0; j < SZ.length - 1; j++) {
      for (const [x0, x1] of splitX(SX[i], SX[i + 1])) {
        const z0 = SZ[j], z1 = SZ[j + 1];
        const wd = Math.min(x1 - x0 - 6, 13 + rnd() * 8);
        put(x0 + 3 + wd / 2, z0 + 10.5, wd, 8, sStories(), 2.5);
        if (rnd() < 0.8) {
          const w2 = Math.min(x1 - x0 - 6, 12 + rnd() * 8);
          put(x1 - 3 - w2 / 2, z1 - 10.5, w2, 8, sStories(), 2.5);
        }
        if (x1 - x0 > 36 && rnd() < 0.7) put((x0 + x1) / 2, z0 + 10.5, 10, 8, sStories(), 2.5);
        if (x1 - x0 > 36 && rnd() < 0.7) put((x0 + x1) / 2, z1 - 10.5, 10, 8, sStories(), 2.5);
        if (x1 - x0 > 36) {
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          put(cx - 11, cz, 5, 14, 1 + ((rnd() * 3) | 0), 2.5);
          put(cx + 11, cz, 5, 14, 1 + ((rnd() * 3) | 0), 2.5);
          put(cx, cz - 8, 17, 5, 1 + ((rnd() * 3) | 0), 2.5);
          put(cx, cz + 8, 17, 5, 1 + ((rnd() * 2) | 0), 2.5);
          // Block-interior infill: corner courtyard houses + mid-rise centre
          put(cx - 22, cz - 17, 7, 7, 2 + ((rnd() * 4) | 0), 2.5);
          put(cx + 22, cz - 17, 7, 7, 2 + ((rnd() * 4) | 0), 2.5);
          put(cx - 22, cz + 17, 7, 7, 2 + ((rnd() * 4) | 0), 2.5);
          put(cx + 22, cz + 17, 7, 7, 2 + ((rnd() * 4) | 0), 2.5);
          put(cx, cz, 11, 8, 4 + ((rnd() * 5) | 0), 2.5);
        }
      }
    }
  }

  // Bodies: 3 textured facade InstancedMeshes (tiny draw-call count)
  const counts = [0, 0, 0];
  B.forEach((b) => counts[b.facade]++);
  const bodies = facades.map((fm, k) => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), fm, Math.max(1, counts[k]));
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    g.add(im);
    return im;
  });
  const fi = [0, 0, 0];
  B.forEach((b) => {
    m4.makeScale(b.w, b.h, b.d);
    m4.setPosition(b.x, b.base + b.h / 2, b.z);
    bodies[b.facade].setMatrixAt(fi[b.facade], m4);
    bodies[b.facade].setColorAt(fi[b.facade], col.set(b.tint));
    fi[b.facade]++;
  });

  // Parapet rims with terracotta / ochre / Majorelle trim accents
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }), Math.max(1, B.length));
  caps.castShadow = true;
  caps.frustumCulled = false;
  B.forEach((b, i) => {
    m4.makeScale(b.w + 0.6, 0.5, b.d + 0.6);
    m4.setPosition(b.x, b.base + b.h + 0.25, b.z);
    caps.setMatrixAt(i, m4);
    caps.setColorAt(i, col.set(TRIMS[(rnd() * TRIMS.length) | 0]));
  });
  g.add(caps);

  // Rooftop details: white water tanks / AC boxes / stairhead penthouses
  const D = [];
  B.forEach((b) => {
    if (b.h > 7 || b.w > 17) {
      const n = b.h > 12 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        D.push([b.x + (rnd() - 0.5) * (b.w - 4), b.base + b.h + 0.75,
          b.z + (rnd() - 0.5) * (b.d - 3), 1.3 + rnd() * 1.1]);
      }
    }
  });
  const details = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.9 }), Math.max(1, D.length));
  details.castShadow = true;
  details.frustumCulled = false;
  D.forEach(([x, y, z, s], i) => {
    m4.makeScale(s, 1.1, s * 0.8);
    m4.setPosition(x, y, z);
    details.setMatrixAt(i, m4);
  });
  g.add(details);

  // ---- Palm trees: instanced trunks + star-burst fronds (2 draw calls) ----
  const palms = [];
  for (let x = -600; x <= 230; x += 38) {
    if (x > 40 && x < 80) continue;
    palms.push([x, 60.5, 7]);
  }
  for (let x = -600; x <= 90; x += 44) {
    if (x > 40 && x < 80) continue;
    palms.push([x, -60, 2.5]);
  }
  [[126, -108], [194, -108], [126, -52], [194, -52], [160, -118],
    [-102, 84], [-18, 84], [-102, 172], [-18, 172],
    [-235, -105], [-165, -105], [-200, -135], [-200, -90]].forEach(([x, z]) =>
      palms.push([x, z, z > 0 ? 7 : 2.5]));
  // Street palms lining the interior avenues
  for (let x = -600; x <= 220; x += 46) {
    if (x > 40 && x < 80) continue;
    palms.push([x, 173, 7]);
    palms.push([x + 23, -172, 2.5]);
  }
  // Park palms ringing the Rabat park paths/plazas + Salé marina lawn corners
  [[-500, 96], [-455, 106], [-370, 96], [-330, 106], [-260, 96], [-215, 106],
    [-100, 96], [-60, 106], [20, 96], [65, 106], [130, 96],
    [-285, 96], [-315, 106], [85, 96], [112, 107],
    [22, -102], [88, -102], [22, -122], [88, -122]].forEach(([x, z]) =>
      palms.push([x, z, z > 0 ? 7.4 : 2.5]));

  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.32, 0.55, 7, 6),
    new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.95 }), palms.length);
  const FRONDS = 7;
  const frondGeo = new THREE.BoxGeometry(0.6, 0.12, 4.6);
  frondGeo.translate(0, 0, 2.3); // pivot at trunk top
  const fronds = new THREE.InstancedMesh(frondGeo,
    new THREE.MeshStandardMaterial({ color: 0x4f7d3f, roughness: 0.9 }), palms.length * FRONDS);
  trunks.castShadow = true;
  fronds.castShadow = true;
  trunks.frustumCulled = false;
  fronds.frustumCulled = false;
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  let pi = 0;
  palms.forEach(([x, z, base], i) => {
    const lean = (rnd() - 0.5) * 0.24;
    eul.set(lean, rnd() * Math.PI, lean * 0.6);
    q.setFromEuler(eul);
    m4.compose(new THREE.Vector3(x, base + 3.5, z), q, new THREE.Vector3(1, 1, 1));
    trunks.setMatrixAt(i, m4);
    const topY = base + 7;
    for (let f = 0; f < FRONDS; f++) {
      q.setFromEuler(eul.set(0.55 + rnd() * 0.25, (f / FRONDS) * Math.PI * 2 + lean, 0, 'YXZ'));
      m4.compose(new THREE.Vector3(x, topY, z), q, new THREE.Vector3(1, 1, 1));
      fronds.setMatrixAt(pi++, m4);
    }
  });
  g.add(trunks, fronds);

  // Park keep-out: white paths, plazas and bench rows stay clear
  const parkClear = (x, z) => {
    if (Math.abs(z - 92) < 3.5 || Math.abs(z - 110) < 3.5) return false;
    if (Math.abs(x + 420) < 4 || Math.abs(x + 160) < 4) return false;
    if (Math.hypot(x + 300, z - 101) < 13) return false;
    if (Math.hypot(x - 100, z - 101) < 11) return false;
    return true;
  };

  // ---- Cypress clusters (dense dark greenery, 1 draw call) ----
  const cypress = [];
  for (let x = -636; x <= 164; x += 7) {
    for (let z = 87; z <= 117; z += 4) {
      if (rnd() < 0.5 && parkClear(x, z)) cypress.push([x, z, 7.4]);
    }
  }
  for (let x = -245; x <= -155; x += 8) {
    for (let z = -140; z <= -88; z += 8) {
      if (rnd() < 0.45) cypress.push([x, z, 2.5]);
    }
  }
  for (let x = 16; x <= 94; x += 9) {
    for (let z = -127; z <= -97; z += 9) {
      if (rnd() < 0.4) cypress.push([x, z, 2.5]);
    }
  }
  const trees = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.35, 5, 7),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }), Math.max(1, cypress.length));
  trees.castShadow = true;
  trees.frustumCulled = false;
  const greens = [0x2f5d3a, 0x3a6b45, 0x46704f];
  cypress.forEach(([x, z, base], i) => {
    const s = 0.8 + rnd() * 0.5;
    m4.makeScale(s, s, s);
    m4.setPosition(x, base + 2.5 * s, z);
    trees.setMatrixAt(i, m4);
    trees.setColorAt(i, col.set(greens[(rnd() * greens.length) | 0]));
  });
  g.add(trees);

  // ---- Olive crowns dotted through parks and esplanades (1 draw call) ----
  const olives = [];
  for (let x = -590; x <= 150; x += 24) {
    for (let z = 88; z <= 116; z += 14) {
      if (rnd() < 0.6 && parkClear(x + 3, z)) olives.push([x + rnd() * 6, z, 7.4]);
    }
  }
  for (let i = 0; i < 14; i++) {
    olives.push([-245 + rnd() * 90, -140 + rnd() * 52, 2.5]);
  }
  [[-102, 96], [-18, 96], [-102, 160], [-18, 160]].forEach(([x, z]) => olives.push([x, z, 7.4]));
  const oliveMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }), Math.max(1, olives.length));
  oliveMesh.castShadow = true;
  oliveMesh.frustumCulled = false;
  const oGreens = [0x6f8f5a, 0x7d9c66, 0x5f7f4e, 0x87a06a];
  olives.forEach(([x, z, base], i) => {
    const s = 0.8 + rnd() * 0.5;
    m4.makeScale(s, s * 0.85, s);
    m4.setPosition(x, base + 2.4 * s, z);
    oliveMesh.setMatrixAt(i, m4);
    oliveMesh.setColorAt(i, col.set(oGreens[(rnd() * oGreens.length) | 0]));
  });
  g.add(oliveMesh);

  // ---- Bougainvillea flecks: magenta/pink bursts on park edges (1 draw call) ----
  const flecks = [];
  for (let i = 0; i < 110; i++) {
    const x = -620 + rnd() * 780, z = 86 + rnd() * 32;
    if (parkClear(x, z)) flecks.push([x, z, 7.4]);
  }
  for (let i = 0; i < 20; i++) flecks.push([-245 + rnd() * 90, -140 + rnd() * 52, 2.5]);
  const fleckMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.9 }), Math.max(1, flecks.length));
  fleckMesh.frustumCulled = false;
  const pinks = [0xc4459c, 0xd4579e, 0xb03a7e, 0xe06a9e];
  flecks.forEach(([x, z, base], i) => {
    m4.makeScale(1, 1, 1);
    m4.setPosition(x, base + 1.4 + rnd() * 1.6, z);
    fleckMesh.setMatrixAt(i, m4);
    fleckMesh.setColorAt(i, col.set(pinks[(rnd() * pinks.length) | 0]));
  });
  g.add(fleckMesh);

  return {
    group: g, buildings: B.length, palms: palms.length,
    trees: cypress.length + olives.length,
    facadeMats: facades, bodiesMat: bodies[0].material,
  };
}
