// Demo 02 courtyard, rebuilt as a plain WebGPURenderer scene for ThreeRT
// hybrid ray tracing. Standard materials only, no custom GLSL, no ThreeRT
// calls: the hybrid host substitutes WebGPURenderer and adds hardware ray
// queries (shadows / AO / indirect / reflections) on an RTX PC.
// Controls: WASD move, drag to look, Shift fast. Host keys: F6 tracing,
// F7 ray resolution, F8 reflections, F9 sampling.
import * as THREE from "three/webgpu";
console.log("COURTYARD-RT BOOT v1.0.3: game.js executing");

const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight, false);
renderer.setPixelRatio(Math.round(innerHeight * devicePixelRatio) / innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);
window.addEventListener("error", e => console.log("COURTYARD-RT ERROR", e.message));
window.addEventListener("unhandledrejection", e => console.log("COURTYARD-RT REJECTION", String(e.reason)));
await renderer.init();
try { renderer.backend?.device?.lost?.then(info => console.log("COURTYARD-RT DEVICE LOST", info.reason, info.message)); } catch {}
console.log("COURTYARD-RT INIT OK", innerWidth, innerHeight, devicePixelRatio);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc4e8);
scene.fog = new THREE.Fog(0x9fc4e8, 60, 160);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 300);
// Start in the bright courtyard looking at the sculpture and warehouse opening,
// so the first frame is unmistakably the scene (not the dark interior).
camera.position.set(0, 1.7, 21);

const sun = new THREE.DirectionalLight(0xfff2dd, 3.2);
sun.position.set(18, 26, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
scene.add(sun);
scene.add(new THREE.HemisphereLight(0xbcd8ff, 0x5a5348, 0.55));

const std = (color, roughness = 0.9, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
function box(w, h, d, mat, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m); return m;
}

// Courtyard paving slabs + wet puddles (low roughness: RT reflection test)
const slabA = std(0x8d8d90, 0.95), slabB = std(0x7c7e82, 0.95);
for (let ix = -6; ix < 6; ix++) for (let iz = 0; iz < 12; iz++)
  box(2, 0.1, 2, (ix + iz) % 2 ? slabA : slabB, ix * 2 + 1, -0.05, iz * 2 + 6);
const puddleMat = std(0x2c3e50, 0.05, 0.1);
for (const [x, z, r] of [[-3.4, 10.5, 1.7], [3.8, 15.5, 2.2], [-1.5, 19, 1.4], [5.5, 9, 1.1]]) {
  const p = new THREE.Mesh(new THREE.CircleGeometry(r, 40), puddleMat);
  p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, z);
  p.receiveShadow = true; scene.add(p);
}
// Interior floor
box(16, 0.1, 14, std(0x6b6259, 0.9), 0, -0.05, -2);

// Warehouse: back wall with a big opening, side walls, roof, beams
const wall = std(0xa79c8d, 0.95), wallIn = std(0x8a7f70, 0.95);
box(5.5, 7, 0.4, wall, -5.25, 3.5, 5);            // left of opening
box(5.5, 7, 0.4, wall, 5.25, 3.5, 5);             // right of opening
box(5, 2.2, 0.4, wall, 0, 5.9, 5);                // lintel over opening
box(0.4, 7, 14, wallIn, -8, 3.5, -2);
box(0.4, 7, 14, wallIn, 8, 3.5, -2);
box(16.4, 7, 0.4, wallIn, 0, 3.5, -9);
box(16.4, 0.3, 14.4, std(0x5d564d, 0.9), 0, 7.1, -2);
const beamMat = std(0x4a4238, 0.7, 0.4);
for (let i = 0; i < 5; i++) box(16, 0.35, 0.3, beamMat, 0, 6.6, -8 + i * 3.2);
// Hanging bulbs inside (emissive + point light: indirect light test)
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffd9a0, emissiveIntensity: 6 });
for (const z of [-6, -1, 3.5]) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), bulbMat);
  b.position.set(0, 5.2, z); scene.add(b);
  const pl = new THREE.PointLight(0xffd9a0, 30, 18, 1.8);
  pl.position.set(0, 5.1, z); scene.add(pl);
  box(0.03, 1.6, 0.03, beamMat, 0, 6.0, z);
}
// Crates and barrels, inside and out
const crateMat = std(0x9a7b55, 0.9), barrelMat = std(0x5f707c, 0.45, 0.9);
for (const [x, z, ry] of [[-5.5, -4, 0.2], [-5.4, -2.6, -0.1], [6, 0, 0.4], [-6.5, 8, 0.1], [7, 12, -0.3]])
  box(1.2, 1.2, 1.2, crateMat, x, 0.6, z, ry);
box(1.2, 1.2, 1.2, crateMat, -5.5, 1.8, -3.4, 0.5);
for (const [x, z] of [[5.2, -5], [6.1, -5.2], [-7.2, 14], [8.5, 18]]) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 24), barrelMat);
  b.position.set(x, 0.58, z); b.castShadow = true; b.receiveShadow = true; scene.add(b);
}

// Sculpture at courtyard centre (0, 13.8): wood base, steel sphere, rings
const woodMat = std(0xb08a5e, 0.95);
for (let i = 0; i < 5; i++) box(1.26, 0.16, 0.24, woodMat, 0, 0.55, 13.8 - 0.5 + i * 0.25);
box(1.1, 0.5, 1.1, woodMat, 0, 0.25, 13.8);
const steel = std(0xd8dde2, 0.32, 1.0), bronze = std(0xc9974f, 0.42, 1.0), darkSteel = std(0x6a7076, 0.55, 1.0);
const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), steel);
sphere.position.set(0, 1.32, 13.8); sphere.castShadow = true; scene.add(sphere);
const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 20, 72), bronze);
ring1.position.copy(sphere.position); ring1.rotation.x = 1.1; ring1.castShadow = true; scene.add(ring1);
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.045, 20, 72), darkSteel);
ring2.position.copy(sphere.position); ring2.rotation.set(0.4, 0.7, 0); ring2.castShadow = true; scene.add(ring2);

// Trees and distant buildings
const trunkMat = std(0x5d4630, 1), leafMat = std(0x4e7a3a, 1);
for (const [x, z, s] of [[-9.5, 10, 1], [9.5, 16, 1.2], [-10, 20, 0.9], [10.5, 7, 0.8]]) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.6 * s, 10), trunkMat);
  t.position.set(x, 1.3 * s, z); t.castShadow = true; scene.add(t);
  for (const [dx, dy, dz, r] of [[0, 3.4, 0, 1.5], [0.9, 2.9, 0.3, 1.0], [-0.8, 3.0, -0.4, 1.1]]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 20, 14), leafMat);
    c.position.set(x + dx * s, dy * s, z + dz * s); c.castShadow = true; scene.add(c);
  }
}
const winMat = new THREE.MeshStandardMaterial({ color: 0x2c3844, roughness: 0.15, metalness: 0.6 });
for (const [x, z, w, h] of [[-16, 34, 12, 22], [2, 40, 16, 30], [18, 34, 11, 18], [-24, 18, 10, 15], [25, 16, 10, 20]]) {
  box(w, h, 8, std(0x9aa0a6, 0.95), x, h / 2, z);
  for (let fy = 2; fy < h - 1; fy += 2.6) for (let fx = -w / 2 + 1.4; fx < w / 2 - 1; fx += 2.2) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), winMat);
    win.position.set(x + fx, fy, z - 4.02); win.rotation.y = Math.PI; scene.add(win);
  }
}

// First-person controls: WASD + drag look
let yaw = 0, pitch = -0.03, dragging = false, lx = 0, ly = 0;
const keys = new Set();
window.addEventListener("keydown", e => keys.add(e.code));
window.addEventListener("keyup", e => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());
renderer.domElement.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener("pointerup", () => dragging = false);
window.addEventListener("pointermove", e => {
  if (!dragging) return;
  yaw -= (e.clientX - lx) * 0.0032;
  pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - ly) * 0.0032));
  lx = e.clientX; ly = e.clientY;
});
window.addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

let last = 0;
let courtyardFrames = 0;
renderer.setAnimationLoop(now => {
  if ([1,60,300,900].includes(++courtyardFrames)) console.log("COURTYARD-RT FRAME v1.0.3");
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  const speed = (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 9 : 3.4) * dt;
  const f = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0);
  const r = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
  camera.position.x += (-Math.sin(yaw) * f + Math.cos(yaw) * r) * speed;
  camera.position.z += (-Math.cos(yaw) * f - Math.sin(yaw) * r) * speed;
  camera.position.y = 1.7;
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  ring1.rotation.z += dt * 0.25;
  ring2.rotation.y += dt * 0.18;
  renderer.render(scene, camera);
});
