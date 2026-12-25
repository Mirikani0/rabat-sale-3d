import * as THREE from 'three';
import { mat, box } from './terrain.js';
import { createTextures } from './textures.js';

const tex = createTextures();
const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.92 });
const parkGrass = new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 });
const marinaWater = new THREE.MeshStandardMaterial({
  color: 0x1fb5ad, roughness: 0.22, metalness:0.05,
  bumpMap: tex.ripple, bumpScale: 0.4,
});
const ochre = mat(0xc98f4e);
const glass = mat(0x9fc8dc, { roughness: 0.35, metalness: 0.55 });
const whiteModern = mat(0xf5f6f4, { roughness: 0.45 });
const water = mat(0x2a9aa5, { roughness: 0.3 });
const dark = mat(0x241a12);
const green = mat(0x8fae62);
const silverBlue = mat(0xa8c8de, { roughness: 0.3, metalness: 0.65 });

function medinaInstances(g) {
  // Densely packed multi-height medina blocks (instanced bodies + roof rims)
  const palette = [0xf1e6cf, 0xf6f1e6, 0xe4d3a8, 0xdcc492];
  const spots = [];
  for (let ix = 0; ix < 14; ix++) {
    for (let iz = 0; iz < 6; iz++) {
      const x = -138 + ix * 9.6 + ((ix * 5 + iz * 3) % 3) - 1;
      const z = -100 - iz * 9.2 - ((ix + iz) % 2);
      const w = 6.5 + ((ix * 3 + iz) % 3) * 0.9;
      const d = 6.2 + ((ix + iz * 2) % 2) * 0.8;
      const h = 3.4 + ((ix * 7 + iz * 5) % 4) * 1.3;
      spots.push([x, z, w, h, d, palette[(ix + iz * 2) % palette.length]]);
    }
  }
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const bodies = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1), mat(0xffffff, { roughness: 0.95 }), spots.length);
  const rims = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1), mat(0xd9cba8, { roughness: 0.95 }), spots.length);
  bodies.castShadow = true;
  rims.castShadow = true;
  spots.forEach(([x, z, w, h, d, c], i) => {
    m4.makeScale(w, h, d);
    m4.setPosition(x, 2.5 + h / 2, z);
    bodies.setMatrixAt(i, m4);
    bodies.setColorAt(i, col.set(c));
    m4.makeScale(w + 0.5, 0.6, d + 0.5);
    m4.setPosition(x, 2.5 + h + 0.3, z);
    rims.setMatrixAt(i, m4);
  });
  g.add(bodies, rims);
}

// Salé Medina: full historic perimeter, Bab gate, peeking minarets
function buildMedina(g) {
  const m = new THREE.Group();
  const W = 140, D = 58, wallH = 6.5, t = 3.5;
  const cx = -75, cz = -121;
  box(m, W, wallH, t, cx, 2.5 + wallH / 2, cz + D / 2, stoneMat); // river-facing
  box(m, W, wallH, t, cx, 2.5 + wallH / 2, cz - D / 2, stoneMat);
  box(m, t, wallH, D, cx - W / 2, 2.5 + wallH / 2, cz, stoneMat);
  box(m, t, wallH, D, cx + W / 2, 2.5 + wallH / 2, cz, stoneMat);
  for (let i = 0; i <= 44; i++) {
    box(m, 1.4, 1.5, 2.2, cx - W / 2 + i * (W / 44), 2.5 + wallH + 0.75, cz + D / 2, stoneMat);
    box(m, 1.4, 1.5, 2.2, cx - W / 2 + i * (W / 44), 2.5 + wallH + 0.75, cz - D / 2, stoneMat);
  }
  // Grand arched Bab gate on the river-facing rampart
  box(m, 13, 11, 6, cx + 10, 2.5 + 5.5, cz + D / 2, stoneMat);
  box(m, 5.4, 5.4, 6.4, cx + 10, 2.5 + 2.7, cz + D / 2, dark);
  const archGeo = new THREE.CylinderGeometry(2.7, 2.7, 6.4, 18, 1, false, 0, Math.PI);
  archGeo.rotateX(Math.PI / 2);
  archGeo.rotateZ(Math.PI / 2);
  const arch = new THREE.Mesh(archGeo, dark);
  arch.position.set(cx + 10, 2.5 + 5.4, cz + D / 2);
  m.add(arch);

  medinaInstances(m);

  // 3 slim minarets with distinct stepped lantern caps
  [[-122, -138, 21], [-42, -108, 25], [-96, -114, 17]].forEach(([x, z, h]) => {
    box(m, 3.2, h, 3.2, x, 2.5 + h / 2, z, stoneMat);
    box(m, 1.0, 2.2, 0.35, x, 2.5 + h - 4, z + 1.75, dark); // window slit
    box(m, 4.0, 0.7, 4.0, x, 2.5 + h + 0.35, z, stoneMat);
    box(m, 3.0, 0.7, 3.0, x, 2.5 + h + 1.05, z, stoneMat);
    box(m, 2.0, 0.7, 2.0, x, 2.5 + h + 1.75, z, ochre);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 8), mat(0x2f7d5e, { roughness: 0.5 }));
    cap.position.set(x, 2.5 + h + 2.9, z);
    cap.castShadow = true;
    m.add(cap);
  });
  g.add(m);
}

// Marina Bouregreg: U-shaped recessed dock on the mouth side of the bridge
function buildMarina(g) {
  const p = new THREE.Group();
  // Turquoise basin water fills the U-shaped dock, flush with the river channel
  box(p, 52, 0.6, 40, 0, 1.15, -4, marinaWater).castShadow = false;
  box(p, 14, 0.6, 26, 0, 1.15, 28, marinaWater).castShadow = false;
  // Quay walls (U open toward the river)
  box(p, 58, 5, 3.5, 0, 1.0, -24, whiteModern);
  box(p, 3.5, 5, 44, -27.2, 1.0, -4, whiteModern);
  box(p, 3.5, 5, 44, 27.2, 1.0, -4, whiteModern);
  box(p, 2.6, 4, 26, -8.3, 0.6, 28, whiteModern);
  box(p, 2.6, 4, 26, 8.3, 0.6, 28, whiteModern);
  // Wider promenade ring
  box(p, 72, 0.5, 10, 0, 2.75, -33, mat(0xe3dbc6));
  box(p, 10, 0.5, 64, -34, 2.75, -6, mat(0xe3dbc6));
  box(p, 10, 0.5, 64, 34, 2.75, -6, mat(0xe3dbc6));
  box(p, 25, 0.5, 9, -22.5, 2.75, 21, mat(0xe3dbc6));
  box(p, 25, 0.5, 9, 22.5, 2.75, 21, mat(0xe3dbc6));

  // Modern white-and-glass low-rise waterfront blocks with awnings/balconies
  const blocks = [[-47, -12, 13, 7], [47, -12, 13, 6], [-47, -4, 13, 8], [47, -4, 13, 7],
    [-24, -46, 16, 6], [24, -46, 16, 7], [0, -54, 14, 6]];
  blocks.forEach(([x, z, w, h]) => {
    box(p, w, h, 10, x, 2.5 + h / 2, z, whiteModern);
    box(p, w + 0.3, 1.2, 10.3, x, 2.5 + h * 0.62, z, glass);
    box(p, w + 0.8, 0.35, 2.6, x, 2.5 + h * 0.5, z + 5.8, ochre); // shaded awning
    box(p, w + 0.6, 0.3, 1.8, x, 2.5 + h * 0.8, z + 5.6, whiteModern); // balcony
  });

  // Moored yachts: horizontal hulls + teak decks + cabins + short masts,
  // seated right on the water surface (top y = 1.45)
  [[-16, -16], [-6, -19], [5, -15], [15, -17], [-18, -4], [-7, -5], [7, -6], [17, -5], [-1, -11]]
    .forEach(([x, z], i) => {
      const s = 0.9 + (i % 3) * 0.15;
      box(p, 2.4 * s, 0.8, 6.6 * s, x, 1.55, z, whiteModern);       // hull straddling waterline
      box(p, 1.9 * s, 0.25, 5.4 * s, x, 2.0, z, mat(0xc9b48e));     // teak deck
      box(p, 1.4 * s, 0.9, 2.2 * s, x, 2.55, z - 0.6, whiteModern); // cabin
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 1.8, 4), whiteModern);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(x, 1.55, z + 4.1 * s);
      p.add(bow);
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6),
        mat(0x9aa3a8, { metalness: 0.4, roughness: 0.5 }));
      mast.position.set(x, 3.9, z - 0.6);
      p.add(mast);
    });

  p.position.set(160, 0, -80);
  g.add(p);
}

// Mohammed VI Tower: sleek rocket-shaped taper, framed inside the viewport
function buildTower6(g) {
  const t = new THREE.Group();
  // Wider rounded podium at river level
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 5, 18), whiteModern);
  podium.position.y = 2.5;
  podium.castShadow = true;
  t.add(podium);
  box(t, 30, 1.0, 30, 0, 0.5, 0, mat(0xe3dbc6)); // plaza apron

  // Tapered elliptical glass shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 7.6, 74, 12), silverBlue);
  shaft.scale.set(1.35, 1, 1);
  shaft.position.y = 5 + 37;
  shaft.castShadow = true;
  t.add(shaft);
  // Angled chamfered crown
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 3.4, 7, 12), silverBlue);
  crown.scale.set(1.35, 1, 1);
  crown.position.y = 82.5;
  crown.rotation.z = 0.07;
  crown.castShadow = true;
  t.add(crown);

  // Crisp white vertical structural ribs + horizontal bands
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(t, 0.55, 72, 0.55, Math.cos(a) * 7.3, 42, Math.sin(a) * 5.3, whiteModern, -a);
  }
  [[22, 6.6], [44, 5.7], [66, 4.8]].forEach(([y, r]) => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.4, 12), whiteModern);
    band.scale.set(1.35, 1, 1);
    band.position.y = y;
    t.add(band);
  });

  // Larger green landscaped park buffer so the tower breathes from the ramparts
  box(t, 100, 0.45, 60, 0, 0.22, -14, parkGrass);
  box(t, 100, 0.35, 6, 0, 0.45, 14, mat(0xe3dbc6));

  t.position.set(-200, 2.5, -95);
  g.add(t);
}

export function buildSaleLandmarks() {
  const g = new THREE.Group();
  buildMedina(g);
  buildMarina(g);
  buildTower6(g);
  return g;
}
