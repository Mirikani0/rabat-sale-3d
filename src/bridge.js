import * as THREE from 'three';
import { mat, box } from './terrain.js';

const concrete = mat(0xd6d2c8, { roughness: 0.8 });
const asphalt = mat(0x3a3d42, { roughness: 0.95 });
const rail = mat(0x9aa3a8, { roughness: 0.5, metalness: 0.4 });
const trackBed = mat(0x6f6a5e, { roughness: 0.95 });
const lampGlow = mat(0xfff2c8, { emissive: 0xffe9b0, emissiveIntensity: 0.6 });

// Hassan II Bridge: spans the Bouregreg along Z at x = BRIDGE_X (60),
// cleanly between the Mohammed VI Tower (upstream, -X) and the
// Marina/Kasbah (downstream, +X). Ramps ground into both road networks.
export function buildBridge(x = 60) {
  const g = new THREE.Group();
  const deckY = 9, deckLen = 100, deckW = 12;

  // Slim concrete deck with asphalt roadway
  box(g, deckW, 1.4, deckLen, 0, deckY, 0, concrete);
  box(g, deckW - 1.6, 0.25, deckLen, 0, deckY + 0.82, 0, asphalt);
  box(g, 0.5, 0.08, deckLen, 0, deckY + 0.98, 0, mat(0xd8d2c0)); // lane strip

  // Central tramway track bed with twin rails + overhead catenary
  box(g, 3.2, 0.3, deckLen, 0, deckY + 0.95, 0, trackBed);
  box(g, 0.16, 0.22, deckLen, -0.75, deckY + 1.15, 0, rail);
  box(g, 0.16, 0.22, deckLen, 0.75, deckY + 1.15, 0, rail);
  for (let z = -44; z <= 44; z += 22) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7, 8), rail);
    pole.position.set(2.3, deckY + 4.4, z);
    g.add(pole);
    box(g, 2.6, 0.12, 0.12, 1.1, deckY + 7.6, z, rail); // crossarm
  }
  box(g, 0.07, 0.07, deckLen - 4, 0, deckY + 7.5, 0, rail); // catenary wire

  // Continuous sloped approach ramps grounded into BOTH banks' roads
  const rampR = box(g, deckW, 1.3, 25, 0, deckY - 0.8, 61.5, concrete);
  rampR.rotation.x = 0.066; // descends gently to the Rabat road (y≈7.4)
  const rampL = box(g, deckW, 1.3, 25, 0, deckY - 3.2, -61.5, concrete);
  rampL.rotation.x = -0.27; // descends to the Salé road (y≈2.9)

  // Sturdy river piers seated below water level
  [-28, 0, 28].forEach((z) => {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 11, 10), concrete);
    pier.position.set(0, 2.5, z); // spans y -3..8, below the waterline
    pier.castShadow = true;
    g.add(pier);
  });

  // Pedestrian rails on both sides
  box(g, 0.35, 1.5, deckLen, deckW / 2 - 0.2, deckY + 1.6, 0, rail);
  box(g, 0.35, 1.5, deckLen, -deckW / 2 + 0.2, deckY + 1.6, 0, rail);

  // Warm streetlamp posts along both edges
  for (let z = -40; z <= 40; z += 26) {
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 5, 8), rail);
      post.position.set(sx * (deckW / 2 - 0.6), deckY + 3.4, z);
      g.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), lampGlow);
      bulb.position.set(sx * (deckW / 2 - 0.6), deckY + 5.9, z);
      g.add(bulb);
    }
  }

  g.position.x = x;
  return g;
}
