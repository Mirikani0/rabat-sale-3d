import * as THREE from 'three';

// Time-of-day presets: Morning / Golden Hour / Twilight.
// Smoothly lerps sky gradient, fog, sun, hemi, exposure and nightFactor.
const PRESETS = {
  morning: {
    sky: ['#2a72c0', '#84bde0', '#cfdfec', '#e4eef4'],
    fog: [0xd8e6ee, 420, 1250],
    sun: [0xffe9c2, 2.5, -220, 300, -170],
    hemi: [0xbfe0f5, 0x9fb4a4, 0.8],
    exposure: 1.12, night: 0,
  },
  golden: {
    sky: ['#3d5a8c', '#c9855a', '#f0b47a', '#ffd9a0'],
    fog: [0xf0c090, 380, 1100],
    sun: [0xff9a4d, 2.1, -400, 95, -140],
    hemi: [0xe8b27a, 0x8a6a4d, 0.55],
    exposure: 1.06, night: 0.4,
  },
  twilight: {
    sky: ['#141a3a', '#2a2f55', '#4a3a63', '#6a4a6e'],
    fog: [0x1c2338, 350, 1000],
    sun: [0x8fb0d8, 0.7, -180, 320, -200],
    hemi: [0x2a3550, 0x1c1824, 0.35],
    exposure: 0.95, night: 1,
  },
};

const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, k) => a + (b - a) * k;

function parse(p) {
  return {
    stops: p.sky.map((c) => new THREE.Color(c)),
    fogC: new THREE.Color(p.fog[0]), fogN: p.fog[1], fogF: p.fog[2],
    sunC: new THREE.Color(p.sun[0]), sunI: p.sun[1],
    sunP: new THREE.Vector3(p.sun[2], p.sun[3], p.sun[4]),
    hemiS: new THREE.Color(p.hemi[0]), hemiG: new THREE.Color(p.hemi[1]), hemiI: p.hemi[2],
    exposure: p.exposure, night: p.night,
  };
}

function mix(a, b, k) {
  const c = (x, y) => new THREE.Color().lerpColors(x, y, k);
  return {
    stops: a.stops.map((s, i) => c(s, b.stops[i])),
    fogC: c(a.fogC, b.fogC), fogN: lerp(a.fogN, b.fogN, k), fogF: lerp(a.fogF, b.fogF, k),
    sunC: c(a.sunC, b.sunC), sunI: lerp(a.sunI, b.sunI, k),
    sunP: a.sunP.clone().lerp(b.sunP, k),
    hemiS: c(a.hemiS, b.hemiS), hemiG: c(a.hemiG, b.hemiG), hemiI: lerp(a.hemiI, b.hemiI, k),
    exposure: lerp(a.exposure, b.exposure, k), night: lerp(a.night, b.night, k),
  };
}

export function createLighting({ scene, renderer, glows = [], cityMat = null, cityMats = null }) {
  const ctx = scene.background.image.getContext('2d');
  const sun = scene.children.find((c) => c.isDirectionalLight);
  const hemi = scene.children.find((c) => c.isHemisphereLight);

  // Warm architectural uplight glow (night only, no shadows)
  const uplights = [];
  [[-60, 26, 100], [-60, 16, 152], [232, 16, 96]].forEach(([x, y, z]) => {
    const L = new THREE.PointLight(0xffb066, 0, 95, 2);
    L.position.set(x, y, z);
    scene.add(L);
    uplights.push(L);
  });

  // Mohammed VI Tower crown beacon (subtle pulse at night)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfff2cc, emissive: 0xffd9a0, emissiveIntensity: 0,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), beaconMat);
  beacon.position.set(-200, 90, -95);
  scene.add(beacon);

  // Illuminated facade bands on Marina waterfront blocks (world coords)
  const marinaMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d0, emissive: 0xffc46a, emissiveIntensity: 0,
  });
  glows.push({ m: marinaMat, day: 0, night: 0.9 });
  [[113, -92, 13.3, 6.84], [207, -92, 13.3, 6.22], [113, -84, 13.3, 7.46],
    [207, -84, 13.3, 6.84], [136, -126, 16.3, 6.22], [184, -126, 16.3, 6.84],
    [160, -134, 14.3, 6.22]].forEach(([x, z, w, y]) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 10.4), marinaMat);
    band.position.set(x, y, z);
    scene.add(band);
  });

  // Warm window glow on textured city facades (Golden Hour + Twilight only)
  if (cityMats) {
    for (const m of cityMats) {
      m.emissive.set(0xffb066);
      glows.push({ m, day: 0, night: 0.55 });
    }
  }
  if (cityMat) {
    cityMat.emissive.set(0xffb066);
    glows.push({ m: cityMat, day: 0, night: 0.3 });
  }

  let from = parse(PRESETS.morning);
  let to = from;
  let cur = from;
  let t = 1;

  function apply(elapsed) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    const stops = [0, 0.45, 0.78, 1.0];
    cur.stops.forEach((c, i) => grad.addColorStop(stops[i], `#${c.getHexString()}`));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2, 256);
    scene.background.needsUpdate = true;
    scene.fog.color.copy(cur.fogC);
    scene.fog.near = cur.fogN;
    scene.fog.far = cur.fogF;
    sun.color.copy(cur.sunC); sun.intensity = cur.sunI; sun.position.copy(cur.sunP);
    hemi.color.copy(cur.hemiS); hemi.groundColor.copy(cur.hemiG); hemi.intensity = cur.hemiI;
    renderer.toneMappingExposure = cur.exposure;
    const nf = cur.night;
    for (const { m, day, night } of glows) m.emissiveIntensity = lerp(day, night, nf);
    for (const L of uplights) L.intensity = nf * 260;
    beaconMat.emissiveIntensity = nf * (1.6 + Math.sin(elapsed * 2.6) * 0.9);
  }

  return {
    nightFactor: 0,
    setPreset(name) {
      if (!PRESETS[name]) return;
      from = cur; to = parse(PRESETS[name]); t = 0;
    },
    update(elapsed, dt) {
      if (t < 1) {
        t = Math.min(1, t + dt / 1.8);
        cur = mix(from, to, smooth(t));
      }
      this.nightFactor = cur.night;
      apply(elapsed);
    },
  };
}