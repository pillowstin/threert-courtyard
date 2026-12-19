// v1.0.4 diagnostic: solid background + one box only.
import * as THREE from "three/webgpu";
console.log("COURTYARD-RT BOOT v1.0.4 diag");
const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight, false);
renderer.setPixelRatio(Math.round(innerHeight * devicePixelRatio) / innerHeight);
document.body.appendChild(renderer.domElement);
window.addEventListener("error", e => console.log("COURTYARD-RT ERROR", e.message));
await renderer.init();
console.log("COURTYARD-RT INIT OK", innerWidth, innerHeight);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xff0000);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.7, 6);
scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
const box = new THREE.Mesh(new THREE.BoxGeometry(2,2,2), new THREE.MeshStandardMaterial({ color: 0x00ff00 }));
box.position.set(0, 1, 0);
scene.add(box);
let frames = 0;
renderer.setAnimationLoop(() => {
  if ([1,60,300].includes(++frames)) console.log("COURTYARD-RT FRAME v1.0.4", frames);
  box.rotation.y += 0.01;
  renderer.render(scene, camera);
});
