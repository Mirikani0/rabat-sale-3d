import './style.css';
import * as THREE from 'three';
import { createScene } from './scene.js';
import { buildTerrain } from './terrain.js';
import { buildRabatLandmarks } from './landmarks_rabat.js';
import { buildSaleLandmarks } from './landmarks_sale.js';
import { buildBridge } from './bridge.js';
import { buildCityFill } from './city_fill.js';
import { createLife } from './life.js';
import { createLighting } from './lighting.js';
import { LANDMARKS } from './landmarks_info.js';

const { scene, camera, renderer, controls } = createScene(document.querySelector('#scene'));

const terrain = buildTerrain();
const rabat = buildRabatLandmarks();
const sale = buildSaleLandmarks();
const bridge = buildBridge(60);
scene.add(terrain, rabat, sale, bridge);
const city = buildCityFill();
scene.add(city.group);
console.log(`city fill: ${city.buildings} buildings, ${city.palms} palms, ${city.trees} cypress/olive`);

// Tag landmark root groups for click raycasting
const kasbah = rabat.children[0];
const hassan = rabat.children[1];
const mausoleum = rabat.children[2].children[2]; // mz inside the esplanade group
const theatre = rabat.children[3];
const medina = sale.children[0];
const marina = sale.children[1];
const tower6 = sale.children[2];
bridge.userData.landmarkId = 'bridge';
kasbah.userData.landmarkId = 'kasbah';
hassan.userData.landmarkId = 'hassanTower';
mausoleum.userData.landmarkId = 'mausoleum';
theatre.userData.landmarkId = 'theatre';
medina.userData.landmarkId = 'saleMedina';
marina.userData.landmarkId = 'marina';
tower6.userData.landmarkId = 'tower6';
const landmarkRoots = [kasbah, hassan, mausoleum, theatre, medina, marina, tower6, bridge];

const life = createLife(scene, terrain.userData.water);
const lighting = createLighting({ scene, renderer, glows: life.nightMats, cityMats: city.facadeMats });

// Camera presets + smooth tweening
const PRESETS = {
  hero: { pos: [170, 210, -430], tgt: [25, 10, 25] },
  kasbah: { pos: [120, 55, -20], tgt: [232, 16, 96] },
  hassan: { pos: [30, 50, 30], tgt: [-60, 25, 115] },
  marina: { pos: [60, 45, -190], tgt: [160, 5, -80] },
  top: { pos: [-180, 760, 0], tgt: [-180, 0, 0] },
};

let tween = null;
const smooth = (t) => t * t * (3 - 2 * t);
const flyTo = (pos, tgt) => {
  tween = {
    t: 0,
    fromPos: camera.position.clone(),
    fromTgt: controls.target.clone(),
    toPos: new THREE.Vector3(...pos),
    toTgt: new THREE.Vector3(...tgt),
  };
};

document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.view];
    if (p) flyTo(p.pos, p.tgt);
  });
});

// Time-of-day lighting row
document.querySelectorAll('[data-light]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-light]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    lighting.setPreset(btn.dataset.light);
  });
});

// Pause / play motion toggle
let paused = false;
const pauseBtn = document.getElementById('pauseBtn');
pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.textContent = paused ? '\u25B6' : '\u23F8';
  pauseBtn.title = paused ? 'Resume motion' : 'Pause motion';
});

// Click-to-inspect landmark cards (short clicks only; orbit drags ignored)
const card = document.getElementById('card');
const closeCard = () => card.classList.add('hidden');
document.getElementById('cardClose').addEventListener('click', closeCard);

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downX = 0, downY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(landmarkRoots, true);
  if (!hits.length) { closeCard(); return; }
  let o = hits[0].object;
  while (o && !o.userData.landmarkId) o = o.parent;
  const info = o && LANDMARKS[o.userData.landmarkId];
  if (!info) { closeCard(); return; }
  document.getElementById('cardTitle').textContent = info.title;
  document.getElementById('cardText').textContent = info.text;
  card.classList.remove('hidden');
  flyTo(info.cam.pos, info.cam.tgt);
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });

// Animation loop: THREE.Timer (no deprecated Clock)
const timer = new THREE.Timer();
timer.connect(document);
let lifeTime = 0;
renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  if (!paused) lifeTime += dt;
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / 1.6);
    const k = smooth(tween.t);
    camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
    controls.target.lerpVectors(tween.fromTgt, tween.toTgt, k);
    if (tween.t >= 1) tween = null;
  }
  controls.update();
  lighting.update(lifeTime, dt);
  life.update(lifeTime, lighting.nightFactor);
  renderer.render(scene, camera);
});