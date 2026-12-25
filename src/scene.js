import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();

  // Sky gradient: crisp Atlantic azure zenith fading to pale blue-white mist
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 2;
  skyCanvas.height = 256;
  const ctx = skyCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2a72c0');
  grad.addColorStop(0.45, '#84bde0');
  grad.addColorStop(0.78, '#cfdfec');
  grad.addColorStop(1.0, '#e4eef4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(skyCanvas);
  scene.fog = new THREE.Fog(0xd8e6ee, 420, 1250);

  const camera = new THREE.PerspectiveCamera(
    50, window.innerWidth / window.innerHeight, 0.1, 3000
  );
  camera.position.set(320, 175, -330);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.495; // stay above ground/water
  controls.minDistance = 25;
  controls.maxDistance = 900;
  controls.target.set(30, 12, 20);

  // Warm Moroccan light
  const hemi = new THREE.HemisphereLight(0xbfe0f5, 0xd8c096, 0.8);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffdfae, 2.5);
  sun.position.set(-220, 300, -170);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  // Wide frustum covering both banks so shadows never clip
  sun.shadow.camera.left = -420;
  sun.shadow.camera.right = 420;
  sun.shadow.camera.top = 420;
  sun.shadow.camera.bottom = -420;
  sun.shadow.camera.near = 40;
  sun.shadow.camera.far = 1100;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer, controls };
}
