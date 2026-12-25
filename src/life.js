import * as THREE from 'three';

// Animated city life: trams on the Hassan II bridge, blue flouka rowboats,
// riverside cars, seagulls, corniche lamps, water shimmer.
const wrapMod = (v, m) => ((v % m) + m) % m;

export function createLife(scene, waterMesh) {
  const g = new THREE.Group();
  scene.add(g);
  const nightMats = []; // {m, day, night} emissive intensities driven by nightFactor
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2126, roughness: 0.6 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.5, metalness: 0.4 });

  // ---- Trams: 5-segment articulated units on the track bed x = 60 +- 0.75 ----
  const body = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.4, metalness: 0.15 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x0e7d6e, roughness: 0.5 });
  const head = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe9b0, emissiveIntensity: 0.25 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xff5544, emissive: 0xff2211, emissiveIntensity: 0.2 });
  nightMats.push({ m: head, day: 0.25, night: 2.4 }, { m: tail, day: 0.2, night: 1.8 });
  const SEG = 6.4, STEP = 6.9;
  const hlGeo = new THREE.SphereGeometry(0.16, 8, 6);
  function buildTram() {
    const t = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const z = -2 * STEP + i * STEP;
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, SEG), body);
      s.position.set(0, 11.45, z); s.castShadow = true; t.add(s);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.75, SEG - 1.0), dark);
      win.position.set(0, 11.8, z); t.add(win);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.24, SEG + 0.04), accent);
      stripe.position.set(0, 10.75, z); t.add(stripe);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, SEG - 0.6), dark);
      skirt.position.set(0, 10.35, z); t.add(skirt);
      if (i < 4) {
        const j = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.6), dark);
        j.position.set(0, 11.3, z + STEP / 2); t.add(j);
      }
    }
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.09, 4.0, 0.09), dark);
    pan.position.set(0, 14.45, 0); t.add(pan);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.3), metal);
    shoe.position.set(0, 16.47, 0); t.add(shoe);
    for (const sx of [-0.4, 0.4]) {
      const h = new THREE.Mesh(hlGeo, head); h.position.set(sx, 10.9, 17.3); t.add(h);
      const r = new THREE.Mesh(hlGeo, tail); r.position.set(sx, 10.9, -17.3); t.add(r);
    }
    return t;
  }
  const tramA = buildTram(); tramA.position.x = 59.25; g.add(tramA); // heading +Z
  const tramB = buildTram(); tramB.position.x = 60.75; tramB.rotation.y = Math.PI; g.add(tramB); // heading -Z
  const span = 104; // travel along z from -52 to 52

  // ---- Blue flouka rowboats crossing the Bouregreg ----
  const hullBlue = new THREE.MeshStandardMaterial({ color: 0x1d4f8c, roughness: 0.7 });
  const hullDark = new THREE.MeshStandardMaterial({ color: 0x143252, roughness: 0.8 });
  const lantern = new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffc46a, emissiveIntensity: 0.1 });
  nightMats.push({ m: lantern, day: 0.1, night: 2.0 });
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xdfeef2, transparent: true, opacity: 0.14, depthWrite: false });
  const wakeGeo = new THREE.PlaneGeometry(2.0, 5.5); wakeGeo.rotateX(-Math.PI / 2);
  const hullGeo = new THREE.BoxGeometry(2.4, 0.6, 5.2);
  const bowGeo = new THREE.ConeGeometry(1.15, 1.8, 4); bowGeo.rotateX(Math.PI / 2); bowGeo.rotateZ(Math.PI / 4);
  const rimGeo = new THREE.BoxGeometry(2.0, 0.25, 4.6);
  const lantGeo = new THREE.SphereGeometry(0.18, 8, 6);
  const floukas = [];
  [-310, -250, -185, -120, -60, -15, 20].forEach((x, i) => {
    const b = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, hullBlue); hull.castShadow = true; b.add(hull);
    const rim = new THREE.Mesh(rimGeo, hullDark); rim.position.y = 0.35; b.add(rim);
    const bow = new THREE.Mesh(bowGeo, hullBlue); bow.position.set(0, 0, 3.4); b.add(bow);
    const lt = new THREE.Mesh(lantGeo, lantern); lt.position.set(0, 0.75, -2.4); b.add(lt);
    const wake = new THREE.Mesh(wakeGeo, wakeMat); wake.position.set(0, 0.06, -5.2); b.add(wake);
    b.position.set(x, 1.32, 0);
    g.add(b);
    floukas.push({ b, ph: i * 1.7, spd: 0.10 + (i % 3) * 0.03 });
  });
  // ---- Riverside cars (instanced, strictly inside built road extents) ----
  const LANES = [
    { z: 69, y: 8.1, dir: 1, x0: -635, x1: 190 },   // Rabat road (ends before Kasbah)
    { z: 75, y: 8.1, dir: -1, x0: -635, x1: 190 },
    { z: -69.5, y: 3.55, dir: 1, x0: -635, x1: 104 },  // Sale road (west of marina)
  ];
  const cars = [];
  const cCol = new THREE.Color();
  const palette = [0xb8452f, 0xd9d4c8, 0x37536e, 0x8a8f96, 0x4a5d43, 0xc9a24a];
  for (let i = 0; i < 20; i++) {
    const ln = LANES[i % 3];
    cars.push({ ln, off: (i * 97) % (ln.x1 - ln.x0), spd: 11 + (i % 5) * 2.2 });
  }
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 1.3, 1.9),
    new THREE.MeshStandardMaterial({ roughness: 0.5 }), cars.length);
  const carCab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.9, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.4 }), cars.length);
  const headCar = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.22, 1.5), head, cars.length);
  const tailCar = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.22, 1.5), tail, cars.length);
  cars.forEach((c, i) => carBody.setColorAt(i, cCol.set(palette[i % palette.length])));
  carBody.castShadow = true;
  carBody.frustumCulled = false; carCab.frustumCulled = false;
  headCar.frustumCulled = false; tailCar.frustumCulled = false;
  g.add(carBody, carCab, headCar, tailCar);
  const dummy = new THREE.Object3D();

  // ---- Seagulls circling the river mouth & jetties ----
  const birdMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.8 });
  const birdGeo = new THREE.BoxGeometry(0.9, 0.16, 0.3);
  const wingGeo = new THREE.BoxGeometry(1.5, 0.06, 0.42);
  const nests = [[355, 42, 0, 95], [335, 34, 58, 26], [335, 34, -58, 26], [400, 46, 30, 70]];
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const n = nests[i % nests.length];
    const b = new THREE.Group();
    b.add(new THREE.Mesh(birdGeo, birdMat));
    const wl = new THREE.Mesh(wingGeo, birdMat); wl.position.x = -0.85; b.add(wl);
    const wr = new THREE.Mesh(wingGeo, birdMat); wr.position.x = 0.85; b.add(wr);
    g.add(b);
    birds.push({ b, wl, wr, cx: n[0], cy: n[1], cz: n[2], r: n[3] * (0.7 + (i % 3) * 0.25), ph: i * 2.3, spd: 0.12 + (i % 4) * 0.03 });
  }

  // ---- Warm streetlamp globes along both corniches ----
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.6 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffe9b0, emissiveIntensity: 0.15 });
  nightMats.push({ m: bulbMat, day: 0.15, night: 2.6 });
  const lampXs = [];
  for (let x = -420; x <= 140; x += 56) lampXs.push([x, 55, 7.6], [x, -52, 3.1]);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 4.4, 6), postMat, lampXs.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6), bulbMat, lampXs.length);
  lampXs.forEach(([x, z, y], i) => {
    dummy.position.set(x, y + 2.2, z); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
    dummy.position.y = y + 4.5; dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix);
  });
  g.add(posts, bulbs);

  // ---- Gentle shimmer on the water (vertex waves via shader injection) ----
  let waterShader = null;
  if (waterMesh) {
    waterMesh.material.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = { value: 0 };
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.y += sin(position.x * 0.06 + uTime * 1.1) * 0.14 + cos(position.z * 0.09 + uTime * 0.7) * 0.10;');
      waterShader = sh;
    };
  }

  return {
    group: g, nightMats,
    update(t, nightFactor) {
      if (waterShader) waterShader.uniforms.uTime.value = t;
      wakeMat.opacity = 0.16 - nightFactor * 0.06;
      tramA.position.z = wrapMod(t * 9, span) - 52;
      tramB.position.z = 52 - wrapMod(t * 7 + 30, span);
      for (const f of floukas) {
        const u = wrapMod(t * f.spd + f.ph, 2);
        f.b.position.z = u < 1 ? 34 - u * 68 : -34 + (u - 1) * 68;
        f.b.position.y = 1.32 + Math.sin(t * 1.4 + f.ph) * 0.08;
        f.b.rotation.z = Math.sin(t * 1.1 + f.ph) * 0.06;
      }
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i], L = c.ln, len = L.x1 - L.x0;
        const trav = wrapMod(t * c.spd + c.off, len);
        const x = L.dir > 0 ? L.x0 + trav : L.x1 - trav;
        dummy.rotation.set(0, L.dir > 0 ? 0 : Math.PI, 0);
        dummy.position.set(x, L.y, L.z); dummy.updateMatrix();
        carBody.setMatrixAt(i, dummy.matrix);
        dummy.position.y = L.y + 1.1; dummy.updateMatrix(); carCab.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x + L.dir * 2.25, L.y, L.z); dummy.updateMatrix(); headCar.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x - L.dir * 2.25, L.y, L.z); dummy.updateMatrix(); tailCar.setMatrixAt(i, dummy.matrix);
      }
      carBody.instanceMatrix.needsUpdate = true; carCab.instanceMatrix.needsUpdate = true;
      headCar.instanceMatrix.needsUpdate = true; tailCar.instanceMatrix.needsUpdate = true;
      for (const bd of birds) {
        const a = t * bd.spd + bd.ph;
        bd.b.position.set(bd.cx + Math.cos(a) * bd.r, bd.cy + Math.sin(t * 0.6 + bd.ph) * 4, bd.cz + Math.sin(a) * bd.r);
        bd.b.rotation.y = -(a + Math.PI / 2);
        const flap = Math.sin(t * 5 + bd.ph * 3) * 0.45;
        bd.wl.rotation.z = flap; bd.wr.rotation.z = -flap;
      }
    },
  };
}