import * as THREE from 'three';
import { mat, box } from './terrain.js';
import { createTextures } from './textures.js';

const tex = createTextures();
const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.92 });
const terracotta = mat(0xd09055);
const whiteWash = mat(0xf4eee1);
const majorelle = mat(0x1e64b8, { roughness: 0.7 });
const sandstone = mat(0xb9714d, { roughness: 0.92 }); // warm red-ochre
const dark = mat(0x241a12);
const marble = mat(0xf2ede2, { roughness: 0.5 });
const cream = mat(0xefe6d0);
const leafGreen = mat(0x5f8f4e);
const cypressGreen = mat(0x2f5d3a);
const emerald = mat(0x0f8a5e, { roughness: 0.35, metalness: 0.25 });

// Half-cylinder arch cap baked upright: axis along Z, dome facing +Y
const archCapGeo = new THREE.CylinderGeometry(1.3, 1.3, 0.9, 12, 1, false, 0, Math.PI);
archCapGeo.rotateX(Math.PI / 2);
archCapGeo.rotateZ(Math.PI / 2);
const babArchGeo = new THREE.CylinderGeometry(2.8, 2.8, 5.9, 20, 1, false, 0, Math.PI);
babArchGeo.rotateX(Math.PI / 2);
babArchGeo.rotateZ(Math.PI / 2);
const mzArchGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.7, 14, 1, false, 0, Math.PI);
mzArchGeo.rotateX(Math.PI / 2);
mzArchGeo.rotateZ(Math.PI / 2);

function crenellations(g, x, z, len, y, alongX, spacing = 3.0) {
  const n = Math.floor(len / spacing);
  for (let i = 0; i <= n; i++) {
    const t = -len / 2 + i * spacing;
    if (alongX) box(g, 1.5, 1.8, 2.2, x + t, y, z, stoneMat);
    else box(g, 2.2, 1.8, 1.5, x, y, z + t, stoneMat);
  }
}

function kasbahHouse(g, w, h, d, x, z, blue = true) {
  box(g, w, h, d, x, h / 2, z, whiteWash);
  box(g, w + 0.7, 0.7, d + 0.7, x, h + 0.35, z, mat(0xe6dcc8));
  if (blue) {
    box(g, w + 0.4, 1.1, d + 0.4, x, 0.55, z, majorelle);
    box(g, 1.5, 2.4, 0.3, x, 1.2, z + d / 2 + 0.14, majorelle); // door
    box(g, 1.1, 1.3, 0.3, x + w / 4, h - 1.6, z + d / 2 + 0.14, majorelle);
  } else {
    box(g, 1.4, 2.2, 0.3, x, 1.1, z + d / 2 + 0.14, terracotta);
  }
}

// Kasbah of the Udayas: raised cliff corner (+X, +Z) over river mouth & ocean
function buildKasbah(g, cx, cy, cz) {
  const k = new THREE.Group();
  const W = 62, D = 46, wallH = 9, t = 3.4;

  // Thick ramparts fully grounded into the cliff slope
  box(k, W + 6, 7, D + 6, 0, -2.5, 0, mat(0xc4ae87)); // stone skirt below grade
  box(k, W, wallH, t, 0, wallH / 2, D / 2, stoneMat);
  box(k, W, wallH, t, 0, wallH / 2, -D / 2, stoneMat);
  box(k, t, wallH, D, W / 2, wallH / 2, 0, stoneMat);
  box(k, t, wallH, D, -W / 2, wallH / 2, 0, stoneMat);
  crenellations(k, 0, D / 2, W - 2, wallH + 0.9, true);
  crenellations(k, 0, -D / 2, W - 2, wallH + 0.9, true);
  crenellations(k, W / 2, 0, D - 2, wallH + 0.9, false);
  crenellations(k, -W / 2, 0, D - 2, wallH + 0.9, false);
  // Corner towers
  [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].forEach(
    ([x, z]) => box(k, 5.5, wallH + 2.5, 5.5, x, (wallH + 2.5) / 2, z, stoneMat));

  // Monumental arched Bab Oudaia gate on the river-facing (-Z) wall
  box(k, 14, 13, 5.5, 8, 6.5, -D / 2 - 0.5, stoneMat);
  box(k, 5.6, 5.6, 5.9, 8, 2.8, -D / 2 - 0.5, dark);
  const arch = new THREE.Mesh(babArchGeo, dark);
  arch.position.set(8, 5.6, -D / 2 - 0.5);
  k.add(arch);
  box(k, 15, 1.2, 6.5, 8, 13.4, -D / 2 - 0.5, mat(0xe6dcc8));

  // Tightly packed terraced houses: whitewash + Majorelle/coastal blue
  const spots = [
    [-20, 10, 9, 7, 8], [-9, 12, 8, 8, 8], [2, 11, 9, 6, 9], [13, 12, 8, 7, 8], [23, 10, 7, 6, 7],
    [-21, -1, 8, 6, 8], [-10, 0, 9, 9, 9], [1, -1, 8, 7, 8], [12, 0, 9, 6, 9], [23, -1, 8, 7, 8],
    [-19, -12, 8, 7, 7], [-8, -13, 9, 6, 8], [3, -12, 8, 8, 8], [14, -13, 8, 6, 7],
  ];
  spots.forEach(([x, z, w, h, d], i) => kasbahHouse(k, w, h, d, x, z, i % 3 !== 1));

  // Cleaner square minaret
  box(k, 5, 27, 5, -2, 13.5, 4, whiteWash);
  box(k, 6, 1.2, 6, -2, 27.6, 4, terracotta);
  box(k, 1.3, 3.2, 0.4, -2, 22, 6.7, dark);
  box(k, 1.3, 3.2, 0.4, -2, 15, 6.7, dark);

  // Terraced Andalusian Gardens against east (+X) and south (-Z) ramparts
  box(k, 6, 0.7, 30, W / 2 - 5, 0.35, 0, leafGreen);
  box(k, 30, 0.7, 5, -6, 0.35, -D / 2 + 5, leafGreen);
  box(k, 1.0, 1.1, 32, W / 2 - 8.5, 0.55, 0, cream);
  for (let i = 0; i < 6; i++) {
    const cypress = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4.6, 8), cypressGreen);
    cypress.position.set(W / 2 - 5, 2.6, -12 + i * 5);
    cypress.castShadow = true;
    k.add(cypress);
  }
  for (let i = 0; i < 4; i++) {
    const cypress = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 8), cypressGreen);
    cypress.position.set(-17 + i * 6, 2.4, -D / 2 + 5);
    cypress.castShadow = true;
    k.add(cypress);
  }

  k.position.set(cx, cy, cz);
  g.add(k);
}

// Hassan Tower: chunky square, warm ochre, RECESSED arches (nothing floats)
function buildHassanTower(g, cx, cy, cz) {
  const t = new THREE.Group();
  const H = 42, rB = 6.9, rT = 5.7;
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(rT, rB, H, 4, 1), stoneMat);
  tower.rotation.y = Math.PI / 4;
  tower.position.y = H / 2;
  tower.castShadow = true;
  t.add(tower);
  box(t, 16, 3, 16, 0, 1.5, 0, stoneMat); // sturdy wide base

  const faceDist = (y) => (rB + (rT - rB) * (y / H)) * Math.SQRT1_2;
  // Recessed arched windows inlaid INSIDE the wall planes
  for (let tier = 0; tier < 3; tier++) {
    const y = 12 + tier * 11;
    const fd = faceDist(y);
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2;
      const nx = Math.sin(a), nz = Math.cos(a);
      const inset = fd - 0.6; // sunk slightly inside the wall plane
      box(t, 2.6, 4.4, 0.9, nx * inset, y, nz * inset, dark, a);
      const cap = new THREE.Mesh(archCapGeo, dark);
      cap.rotation.y = a;
      cap.position.set(nx * (inset - 0.1), y + 2.2, nz * (inset - 0.1));
      t.add(cap);
    }
  }
  // Sebka mimicry: thin sandstone corner pilasters + horizontal bands
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2 + Math.PI / 4;
    const c = 6.45; // just outside the corner vertices (r≈6.3 at mid-height)
    box(t, 0.8, 32, 0.8, Math.sin(a) * c, 20, Math.cos(a) * c, sandstone, a);
  }
  [9, 20, 31].forEach((y) => {
    const fd = faceDist(y);
    box(t, fd * 2 + 0.5, 0.7, fd * 2 + 0.5, 0, y, 0, sandstone);
  });
  box(t, 8, 1.4, 8, 0, H + 0.7, 0, sandstone); // crown band

  t.position.set(cx, cy, cz);
  g.add(t);
}

// Esplanade + stubby marble column grid + Mausoleum of Mohammed V
function buildEsplanadeMausoleum(g, cx, cz) {
  const e = new THREE.Group();
  box(e, 78, 1.7, 86, 0, 0.85, 26, mat(0xe8dfc9)); // raised pale-stone paving

  // Dozens of neat rows of stubby white marble columns (instanced)
  const colGeo = new THREE.CylinderGeometry(0.7, 0.85, 1, 10);
  const cols = new THREE.InstancedMesh(colGeo, marble, 48);
  cols.castShadow = true;
  const m4 = new THREE.Matrix4();
  let i = 0;
  for (let ix = 0; ix < 8; ix++) {
    for (let iz = 0; iz < 6; iz++) {
      const h = 4.2 + ((ix * 7 + iz * 3) % 4) * 0.55;
      m4.makeScale(1, h, 1);
      m4.setPosition(-33 + ix * 3.4, 1.7 + h / 2, -8 + iz * 4.8);
      cols.setMatrixAt(i++, m4);
    }
  }
  e.add(cols);

  // Mausoleum facing Hassan Tower across the plaza (-Z face)
  const mz = new THREE.Group();
  box(mz, 32, 12, 22, 0, 6, 0, marble);
  // Moorish colonnade arches recessed into the faces
  for (let a = 0; a < 5; a++) {
    const x = -11 + a * 5.5;
    box(mz, 3.0, 5.2, 0.7, x, 3.6, -10.6, dark);
    const cap = new THREE.Mesh(mzArchGeo, dark);
    cap.position.set(x, 6.2, -10.6);
    mz.add(cap);
  }
  for (let s = 0; s < 2; s++) {
    box(mz, 0.7, 5.2, 3.0, s ? 15.6 : -15.6, 3.6, -3 + s * 6, dark);
  }
  box(mz, 4.4, 6.4, 1.0, 0, 3.2, -10.8, mat(0x14100c)); // dark doorway
  // White marble cornice rim the roof rises clearly above
  box(mz, 34, 1.1, 24, 0, 12.55, 0, marble);
  // Solid gleaming emerald pyramidal tiled roof, base seated on the cornice
  const roof = new THREE.Mesh(new THREE.ConeGeometry(23, 9, 4), emerald);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1, 0.70);
  roof.position.y = 17.6; // base at 13.1, apex at 22.1 — above the walls
  roof.castShadow = true;
  mz.add(roof);
  // Small golden finial spire at the apex
  const gold = mat(0xd8a924, { metalness: 0.7, roughness: 0.3 });
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 2.6, 8), gold);
  finial.position.y = 23.1;
  mz.add(finial);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat(0xe8bc3e, { metalness: 0.7, roughness: 0.3 }));
  orb.position.y = 24.3;
  mz.add(orb);
  mz.position.set(0, 1.7, 52);
  e.add(mz);

  e.position.set(cx, 7, cz);
  g.add(e);
}

// Grand Théâtre de Rabat: sweeping wave shell + flared wings over blue glass foyer
function buildTheatre(g, cx, cz) {
  const t = new THREE.Group();
  box(t, 34, 0.5, 20, 0, 0.25, 7, mat(0xd8d0bc)); // paved forecourt facing the river
  // Recessed dark-blue tinted glass foyer with warm interior light tint
  box(t, 23, 5.6, 12.5, 0, 2.8, -4,
    mat(0x152a44, { roughness: 0.22, metalness:0.55, emissive: 0xffb066, emissiveIntensity: 0.5 }));
  // Wider, lower sweeping wave shell: extruded arc profile arching over foyer
  const ws = new THREE.Shape();
  ws.moveTo(-16, 0);
  ws.quadraticCurveTo(0, 13, 16, 0);
  ws.lineTo(14.2, 0);
  ws.quadraticCurveTo(0, 10.2, -14.2, 0);
  ws.closePath();
  const waveGeo = new THREE.ExtrudeGeometry(ws, { depth: 26, bevelEnabled: false, curveSegments: 24 });
  waveGeo.translate(0, 0, -13); // center the extrusion over the foyer
  const wave = new THREE.Mesh(waveGeo, whiteWash);
  wave.position.set(0, 5.4, -4);
  wave.castShadow = true;
  t.add(wave);
  // Flared layered curved wing roofs cascading down each side
  const wing = (sx, sy, x, y, rz) => {
    const w = new THREE.Mesh(waveGeo, whiteWash);
    w.scale.set(sx, sy, 0.72);
    w.position.set(x, y, -4);
    w.rotation.z = rz;
    w.castShadow = true;
    t.add(w);
  };
  wing(0.42, 0.46, -17.5, 6.2, -0.18);
  wing(0.3, 0.32, -22.5, 5.2, -0.3);
  wing(0.42, 0.46, 17.5, 6.2, 0.18);
  wing(0.3, 0.32, 22.5, 5.2, 0.3);
  t.position.set(cx, 7.5, cz);
  g.add(t);
}

export function buildRabatLandmarks() {
  const g = new THREE.Group();
  buildKasbah(g, 232, 7, 96);
  buildHassanTower(g, -60, 8.7, 100);
  buildEsplanadeMausoleum(g, -60, 100);
  buildTheatre(g, 10, 98);
  return g;
}
