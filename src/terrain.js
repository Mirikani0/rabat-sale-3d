import * as THREE from 'three';
import { createTextures } from './textures.js';

export const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 1, ...opts });

export function box(g, w, h, d, x, y, z, material, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// Soft curved slab from world [x,z] outline points (quadratic-smoothed edges)
function curvedSlab(g, pts, depth, baseY, material) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i + 1 < pts.length; i += 2) {
    s.quadraticCurveTo(pts[i][0], -pts[i][1], pts[i + 1][0], -pts[i + 1][1]);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // shape XY -> world XZ, extrusion depth -> +Y
  const m = new THREE.Mesh(geo, material);
  m.position.y = baseY;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// Flat curved foam arc (ring sector) hugging a shoreline
function foamArc(g, cx, cz, rIn, rOut, a0, a1, y, material) {
  const geo = new THREE.RingGeometry(rIn, rOut, 28, 1, a0, a1 - a0);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.set(cx, y, cz);
  g.add(m);
  return m;
}

// Layout: Bouregreg runs along X, river mouth / Atlantic toward +X.
// Rabat bank raised (top y=7) on +Z; Salé bank low (top y=2.5) on -Z.
export function buildTerrain() {
  const g = new THREE.Group();
  const tex = createTextures();

  const ground = new THREE.MeshStandardMaterial({ map: tex.pavement, roughness: 1 });
  const grass = new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 });
  const sand = mat(0xe6d4a4);
  const asphalt = new THREE.MeshStandardMaterial({ map: tex.asphalt, roughness: 0.95 });
  const stone = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.92 });
  const rock = new THREE.MeshStandardMaterial({ map: tex.rock, roughness: 0.95 });
  const curb = mat(0xd9d4c4, { roughness: 0.9 });
  const dash = mat(0xcfd5dc, { roughness: 0.85 });
  const coping = mat(0xcfc4ac, { roughness: 0.9 });
  const tide = mat(0x4a4132, { roughness: 0.95 });
  const pilaster = mat(0x9c8a68, { roughness: 0.95 });
  const pathMat = mat(0xd8d0bc, { roughness: 0.95 });
  const foam = new THREE.MeshBasicMaterial({ color: 0xf2fafc, transparent: true, opacity: 0.7 });
  const m4 = new THREE.Matrix4();

  // Base slab: lush coastal parkland green (never Sahara sand)
  box(g, 3400, 8, 3400, 0, -5, 0, grass);

  // Graded coastal water + gentle ripple bump for sun sparkle
  const waterGeo = new THREE.PlaneGeometry(3400, 3400, 96, 96);
  waterGeo.rotateX(-Math.PI / 2);
  const pos = waterGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const deep = new THREE.Color(0x14707d), shallow = new THREE.Color(0x72bcae);
  const oceanDeep = new THREE.Color(0x1a5a82), oceanNear = new THREE.Color(0x3f8ba3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), d = Math.abs(pos.getZ(i));
    if (d < 46) {
      c.copy(deep).lerp(shallow, Math.min(1, Math.max(0, (d - 10) / 36)));
      if (x > 150) c.lerp(oceanNear, Math.min(1, (x - 150) / 200));
    } else if (x > 250) c.copy(oceanDeep).lerp(oceanNear, Math.max(0, 1 - (x - 250) / 700));
    else c.copy(deep);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  waterGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.28, metalness: 0.06,
    bumpMap: tex.ripple, bumpScale: 0.6,
  }));
  water.position.y = 0.9;
  water.receiveShadow = true;
  g.add(water);

  // Rabat urban pavement slab (top y=7)
  box(g, 900, 16, 700, -200, -1, 392, ground);

  // Salé slab split around the marina cutout so basin water stays visible
  box(g, 780, 13, 640, -260, -4, -362, ground); // x -650..130
  box(g, 60, 13, 640, 220, -4, -362, ground);   // x 190..250
  box(g, 60, 13, 576, 160, -4, -394, ground);   // x 130..190, z -682..-106

  // Stone quays along both banks (Salé quay split around the marina channel)
  box(g, 900, 8.6, 3, -200, 2.7, 43.5, stone);
  box(g, 778, 5.2, 3, -261, -0.1, -43.5, stone);
  box(g, 58, 5.2, 3, 221, -0.1, -43.5, stone);

  // Quay dressing: vertical masonry pilasters, dark tide bands, coping caps
  const pilasters = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pilaster, 150);
  pilasters.castShadow = true;
  pilasters.frustumCulled = false;
  let pi = 0;
  for (let x = -640; x <= 240 && pi < 80; x += 12) {
    m4.makeScale(1.5, 5.8, 1.3); m4.setPosition(x, 3.4, 42.0);
    pilasters.setMatrixAt(pi++, m4);
  }
  for (let x = -640; x <= 120 && pi < 150; x += 12) {
    m4.makeScale(1.5, 4.4, 1.3); m4.setPosition(x, 0.4, -42.0);
    pilasters.setMatrixAt(pi++, m4);
  }
  pilasters.count = pi;
  g.add(pilasters);
  box(g, 900, 1.5, 0.8, -200, 1.55, 42.3, tide);  // Rabat tide band above waterline
  box(g, 778, 1.5, 0.8, -261, 1.45, -42.3, tide); // Salé tide band
  box(g, 900, 0.5, 3.8, -200, 7.15, 43.5, coping); // stone coping caps
  box(g, 778, 0.5, 3.8, -261, 2.65, -43.5, coping);
  box(g, 58, 0.5, 3.8, 221, 2.65, -43.5, coping);

  // Concrete corniche promenades with low stone parapets
  box(g, 900, 0.6, 16, -200, 7.3, 55, stone);
  box(g, 900, 1.1, 0.9, -200, 7.9, 47.2, stone);
  box(g, 900, 0.6, 13, -200, 2.8, -52, stone);
  box(g, 776, 1.0, 0.8, -262, 3.3, -46.6, stone);
  box(g, 56, 1.0, 0.8, 222, 3.3, -46.6, stone);

  // Roads: weathered grey asphalt, pale-stone curbs, dashed white centers.
  // Horizontal/vertical grids offset in Y so corner crossings stay clean.
  const roadDefs = [];
  const R = (x, z, w, d, y) => roadDefs.push([x, z, w, d, y]);
  R(-227.5, 72, 845, 12, 7.25);   // Rabat corniche road
  R(-271, -72, 758, 10, 2.7);     // Salé road west of the marina
  R(226, -72, 48, 10, 2.7);       // Salé stub east of the marina (capped below)
  for (const z of [180, 260, 340, 420, 500, 580]) R(-205, z, 870, 8, 7.15);
  for (const x of [-560, -440, -320, -200, -120, 160]) R(x, 435, 8, 590, 7.18);
  for (const z of [-180, -260, -340, -420, -500, -580]) R(-210, z, 860, 8, 2.65);
  for (const x of [-560, -440, -320, -200, -80, 80]) R(x, -420, 8, 500, 2.68);
  const roadBoxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), asphalt, roadDefs.length);
  roadBoxes.receiveShadow = true;
  roadBoxes.frustumCulled = false;
  const curbs = [], dashes = [];
  roadDefs.forEach(([x, z, w, d, y], i) => {
    m4.makeScale(w, 0.35, d); m4.setPosition(x, y, z);
    roadBoxes.setMatrixAt(i, m4);
    const top = y + 0.18;
    if (w >= d) {
      curbs.push([x, top + 0.06, z - d / 2 - 0.55, w + 1.2, 0.42, 1.1]);
      curbs.push([x, top + 0.06, z + d / 2 + 0.55, w + 1.2, 0.42, 1.1]);
      for (let px = x - w / 2 + 5; px < x + w / 2 - 4; px += 9)
        dashes.push([px, top + 0.03, z, 4, 0.06, 0.5]);
    } else {
      curbs.push([x - w / 2 - 0.55, top + 0.06, z, 1.1, 0.42, d + 1.2]);
      curbs.push([x + w / 2 + 0.55, top + 0.06, z, 1.1, 0.42, d + 1.2]);
      for (let pz = z - d / 2 + 5; pz < z + d / 2 - 4; pz += 9)
        dashes.push([x, top + 0.03, pz, 0.5, 0.06, 4]);
    }
  });
  g.add(roadBoxes);
  const curbMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), curb, curbs.length);
  curbMesh.receiveShadow = true;
  curbMesh.frustumCulled = false;
  curbs.forEach(([x, y, z, w, h, d], i) => {
    m4.makeScale(w, h, d); m4.setPosition(x, y, z); curbMesh.setMatrixAt(i, m4);
  });
  const dashMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), dash, dashes.length);
  dashMesh.frustumCulled = false;
  dashes.forEach(([x, y, z, w, h, d], i) => {
    m4.makeScale(w, h, d); m4.setPosition(x, y, z); dashMesh.setMatrixAt(i, m4);
  });
  g.add(curbMesh, dashMesh);

  // Cap the dead-end stub beside the marina with a rounded turning curb
  const capGeo = new THREE.CylinderGeometry(5.6, 5.6, 0.5, 18, 1, false, -Math.PI / 2, Math.PI);
  capGeo.rotateY(Math.PI / 2); // half-disc bulging east (+X)
  const cap = new THREE.Mesh(capGeo, curb);
  cap.position.set(243, 3.0, -72);
  cap.receiveShadow = true;
  g.add(cap);
  // Green park terraces (textured Mediterranean grass)
  box(g, 820, 0.5, 38, -240, 7.25, 101, grass);
  box(g, 90, 0.4, 34, 55, 2.7, -112, grass);

  // Bouregreg park dressing: pale stone paths, low plazas, bench silhouettes
  const parkTop = 7.55, lawnTop = 2.95;
  box(g, 800, 0.25, 3, -240, parkTop, 92, pathMat);  // crossing walking paths
  box(g, 800, 0.25, 3, -240, parkTop, 110, pathMat);
  box(g, 3, 0.25, 36, -420, parkTop, 101, pathMat);
  box(g, 3, 0.25, 36, -160, parkTop, 101, pathMat);
  const plaza = (x, z, r, y) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 22), pathMat);
    p.position.set(x, y, z);
    p.receiveShadow = true;
    g.add(p);
  };
  plaza(-300, 101, 10, parkTop);
  plaza(100, 101, 8, parkTop);
  box(g, 84, 0.25, 2.5, 55, lawnTop, -112, pathMat); // Salé marina lawn path
  plaza(55, -112, 7, lawnTop);
  const benches = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    mat(0x6e5a42, { roughness: 0.9 }), 26);
  benches.castShadow = true;
  benches.frustumCulled = false;
  let bni = 0;
  for (let x = -560; x <= 120 && bni < 18; x += 42) {
    m4.makeScale(2.4, 0.5, 0.8); m4.setPosition(x, parkTop + 0.45, 90.5);
    benches.setMatrixAt(bni++, m4);
    m4.makeScale(2.4, 0.5, 0.8); m4.setPosition(x + 20, parkTop + 0.45, 111.5);
    benches.setMatrixAt(bni++, m4);
  }
  for (let i = 0; i < 8 && bni < 26; i++) {
    const a = (i / 8) * Math.PI * 2;
    m4.makeScale(2.2, 0.5, 0.7);
    m4.setPosition(55 + Math.cos(a) * 9.5, lawnTop + 0.45, -112 + Math.sin(a) * 9.5);
    benches.setMatrixAt(bni++, m4);
  }
  benches.count = bni;
  g.add(benches);

  // River mouth (+X): angled seawalls + soft curved sandy beaches
  box(g, 170, 6, 5, 320, 1.6, 52, stone, -0.38);  // Rabat seawall embankment
  box(g, 170, 4.5, 5, 320, 0.8, -52, stone, 0.38); // Sale seawall embankment
  curvedSlab(g, [[248, 46], [320, 52], [372, 84], [402, 120], [352, 150], [284, 128], [250, 92]], 2.2, -0.7, sand);
  curvedSlab(g, [[248, -46], [320, -52], [372, -84], [402, -120], [352, -150], [284, -128], [250, -92]], 2.0, -0.7, sand);

  // Sloped rock aprons bevel the 90° slab corners meeting beaches/ocean
  const apron = (x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(30, 5, 8), rock);
    m.position.set(x, y, z);
    m.rotation.set(0, ry, -0.42); // outer edge slopes down into the water
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };
  apron(253, 1.7, 44, -0.5);  // Rabat slab corner behind the Kasbah
  apron(253, 1.1, -45, 0.5);  // Salé slab corner east of the Marina

  // Two chunky, continuous tapered rock breakwaters sloping into the Atlantic
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const s3 = new THREE.Vector3();
  const p3 = new THREE.Vector3();
  for (const side of [1, -1]) {
    const x0 = 258, z0 = side * 52, x1 = 428, z1 = side * 76;
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const segLen = Math.hypot(x1 - x0, z1 - z0) / 6;
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6; // taper width, height and top toward the tip
      const w = 15 - 9.5 * t, h = 5.4 - 3.6 * t, top = 2.5 - 2.1 * t;
      box(g, segLen + 2.5, h, w, x0 + (x1 - x0) * t, top - h / 2, z0 + (z1 - z0) * t, rock, -ang);
    }
  }

  // Irregular granite boulders covering the FULL length of both breakwaters
  const boulderGeo = new THREE.IcosahedronGeometry(1.15, 0);
  const boulders = new THREE.InstancedMesh(boulderGeo, rock, 140);
  boulders.castShadow = true;
  boulders.frustumCulled = false;
  let bi = 0;
  const rockScatter = (x, y, z, s, i) => {
    eul.set(i * 0.7, i * 1.3, i * 0.4);
    q.setFromEuler(eul);
    s3.set(s, s * 0.75, s);
    p3.set(x, y, z);
    m4.compose(p3, q, s3);
    boulders.setMatrixAt(bi++, m4);
  };
  for (const side of [1, -1]) {
    for (let i = 0; i < 70 && bi < 140; i++) {
      const t = i / 70;
      rockScatter(258 + 170 * t + Math.sin(i * 2.7) * 3,
        2.5 - 2.1 * t - 0.4 + Math.sin(i * 1.7) * 0.5,
        side * (52 + 24 * t) + Math.cos(i * 1.9) * (7 - 4 * t),
        0.8 + ((i * 37) % 10) / 8, i);
    }
  }
  g.add(boulders);

  // Red/white lighthouse beacon pulled inward onto the visible Rabat-side
  // breakwater rocks (x≈312) so it reads in the Hero and side camera views
  box(g, 2.4, 1.0, 2.4, 312, 2.0, 60, stone);
  const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 5.0, 10), mat(0xf2ede2));
  lhTower.position.set(312, 5.0, 60);
  lhTower.castShadow = true;
  g.add(lhTower);
  const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 1.1, 10), mat(0xc0392b));
  lhBand.position.set(312, 6.4, 60);
  g.add(lhBand);
  const lhLamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8),
    mat(0xffe9b0, { emissive: 0xffc46a, emissiveIntensity: 0.9 }));
  lhLamp.position.set(312, 7.9, 60);
  g.add(lhLamp);

  // Curved white foam arcs where beaches and breakwater tips meet the Atlantic
  foamArc(g, 350, 70, 58, 64, -1.5, -0.1, 1.02, foam);
  foamArc(g, 350, -70, 58, 64, 0.1, 1.5, 1.02, foam);
  foamArc(g, 428, 76, 9, 14, 0, Math.PI * 2, 1.0, foam);
  foamArc(g, 428, -76, 9, 14, 0, Math.PI * 2, 1.0, foam);
  box(g, 760, 0.12, 2.5, -260, 1.0, -40, foam); // thin quay-edge foam
  box(g, 760, 0.12, 2.5, -260, 1.0, 40, foam);

  // Dark rocky reef boulders tucked beneath the Kasbah cliff base
  const reef = new THREE.InstancedMesh(boulderGeo, mat(0x5a564e, { roughness: 0.95 }), 36);
  reef.castShadow = true;
  reef.frustumCulled = false;
  for (let i = 0; i < 36; i++) {
    const t = i / 36;
    p3.set(252 + t * 55 + Math.sin(i * 2.9) * 6, 0.2 + Math.sin(i * 1.3) * 0.4,
      58 + Math.cos(i * 2.1) * 9 + t * 12);
    eul.set(i * 0.9, i * 1.7, i * 0.5);
    q.setFromEuler(eul);
    const s = 0.9 + ((i * 29) % 10) / 7;
    s3.set(s, s * 0.7, s);
    m4.compose(p3, q, s3);
    reef.setMatrixAt(i, m4);
  }
  g.add(reef);

  // Distant low rolling hills: softened, hazed into the coastal horizon
  const hill = new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1, color: 0xb6c9a6 });
  const hills = [
    [-1150, -500, 700, 34], [1250, -650, 820, 40], [-700, 1300, 950, 46],
    [900, 1350, 760, 32], [-1450, 700, 640, 26], [1500, 400, 700, 28],
  ];
  hills.forEach(([x, z, w, h]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hill);
    m.scale.set(w, h, w * 0.7);
    m.position.set(x, -6, z);
    g.add(m);
  });

  g.userData.water = water;
  return g;
}
