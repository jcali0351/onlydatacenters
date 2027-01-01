// GAME-PHYSICS-RAPIER-001: Isolated Three.js + Rapier3D browser prototype.
// Noncombat walking, stairs, and indoor hall collision only. No shared game files modified.
import * as THREE from "../../vendor/three.module.min.js";
import RAPIER from "./vendor/rapier3d-compat-0.21.0.mjs";
import { createHallPhysics, PLAYER_SPEC, RAPIER_VERSION_PIN } from "./hall-physics.mjs";

const $ = (id) => document.getElementById(id);
const canvas = $("view");
const statusEl = $("status");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1929);
scene.fog = new THREE.Fog(0x0b1929, 28, 70);

const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 120);

// Constant light count (STEADY-LIGHTS convention: 1 Hemisphere + 1 Directional, emissive interior fixtures)
const hemi = new THREE.HemisphereLight(0xbbe4ff, 0x1a2634, 0.95);
const sun = new THREE.DirectionalLight(0xfff1dc, 1.85);
sun.position.set(14, 22, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -18;
sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -18;
scene.add(hemi, sun);

function onResize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", onResize);
onResize();

// Build emissive ceiling strips and rack LEDs (visual-only, no extra dynamic lights)
function addEmissiveDetails() {
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  for (const x of [-4.2, 0, 4.2]) {
    for (const z of [-4.2, 0.5, 4.2]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.18), stripMat);
      strip.position.set(x, 5.26, z);
      scene.add(strip);
    }
  }
  // Subtle cyan status strips on the two rack rows facing the central cold aisle
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.75, 0.12), ledMat);
      led.position.set(side * 1.68, 1.15, -1.0 + i * 0.88);
      scene.add(led);
    }
  }
  // Ground grid cue outside the doorway
  const grid = new THREE.GridHelper(32, 32, 0x38bdf8, 0x1e3448);
  grid.position.set(0, 0.01, 4);
  scene.add(grid);
}

// Player capsule avatar (visible in 3rd-person view)
function createPlayerMesh() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38, metalness: 0.15 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0b1929, emissive: 0x7dd3fc, emissiveIntensity: 0.65, roughness: 0.2 });
  const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(PLAYER_SPEC.radius, PLAYER_SPEC.halfHeight * 2, 8, 16), bodyMat);
  capsule.castShadow = true;
  capsule.receiveShadow = true;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.14), visorMat);
  visor.position.set(0, 0.54, -PLAYER_SPEC.radius + 0.02);
  group.add(capsule, visor);
  scene.add(group);
  return group;
}

const keys = new Set();
const touchState = { fwd: false, back: false, left: false, right: false, jump: false, turnL: false, turnR: false };
let yaw = 0;
let pitch = -0.14;
let firstPerson = false;
let showWire = false;
let drag = null;

window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "KeyC" && !e.repeat) toggleCamera();
  if (e.code === "KeyF" && !e.repeat) toggleWire();
  if (e.code === "KeyR" && !e.repeat) resetPlayer();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

canvas.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  yaw -= (e.clientX - drag.x) * 0.005;
  pitch = THREE.MathUtils.clamp(pitch - (e.clientY - drag.y) * 0.004, -1.1, 0.75);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
for (const ev of ["pointerup", "pointercancel"]) {
  canvas.addEventListener(ev, (e) => {
    if (drag && e.pointerId === drag.id) drag = null;
  });
}

for (const btn of document.querySelectorAll("#touchPad [data-hold]")) {
  const k = btn.dataset.hold;
  const set = (v) => (touchState[k] = v);
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    set(true);
    try { btn.setPointerCapture(e.pointerId); } catch {}
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
    btn.addEventListener(ev, () => set(false));
  }
}

let sim = null;
let wireGroup = null;
let playerMesh = null;

function toggleCamera() {
  firstPerson = !firstPerson;
  $("btnCam").setAttribute("aria-pressed", String(firstPerson));
  $("tCam").textContent = firstPerson ? "1st-person" : "3rd-person";
  if (playerMesh) playerMesh.visible = !firstPerson;
}

function toggleWire() {
  showWire = !showWire;
  $("btnWire").setAttribute("aria-pressed", String(showWire));
  if (wireGroup) wireGroup.visible = showWire;
}

function resetPlayer() {
  yaw = 0;
  pitch = -0.14;
  sim?.reset();
}

$("btnCam").addEventListener("click", toggleCamera);
$("btnWire").addEventListener("click", toggleWire);
$("btnReset").addEventListener("click", resetPlayer);

function readInput(dt) {
  let forward = 0;
  let right = 0;
  let jump = keys.has("Space") || touchState.jump;
  let sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");

  if (keys.has("KeyW") || keys.has("ArrowUp") || touchState.fwd) forward += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown") || touchState.back) forward -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight") || touchState.right) right += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft") || touchState.left) right -= 1;
  if (touchState.turnL) yaw += 1.9 * dt;
  if (touchState.turnR) yaw -= 1.9 * dt;

  // Gamepad support (standard mapping)
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p || !p.connected) continue;
    const lx = Math.abs(p.axes[0] || 0) > 0.15 ? p.axes[0] : 0;
    const ly = Math.abs(p.axes[1] || 0) > 0.15 ? p.axes[1] : 0;
    const rx = Math.abs(p.axes[2] || 0) > 0.15 ? p.axes[2] : 0;
    const ry = Math.abs(p.axes[3] || 0) > 0.15 ? p.axes[3] : 0;
    right += lx;
    forward -= ly;
    yaw -= rx * 2.2 * dt;
    pitch = THREE.MathUtils.clamp(pitch - ry * 1.6 * dt, -1.1, 0.75);
    if (p.buttons[0]?.pressed) jump = true;
    if (p.buttons[10]?.pressed) sprint = true;
    break;
  }

  return { forward, right, jump, sprint, yaw };
}

function updateCameraAndHud(snap) {
  playerMesh.position.set(snap.x, snap.y, snap.z);
  playerMesh.rotation.y = yaw;

  if (firstPerson) {
    camera.position.set(snap.x, snap.eyeY, snap.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  } else {
    const dist = 3.8;
    const camX = snap.x + Math.sin(yaw) * Math.cos(pitch) * dist;
    const camY = Math.max(0.6, snap.eyeY + 0.65 - Math.sin(pitch) * dist * 0.75);
    const camZ = snap.z + Math.cos(yaw) * Math.cos(pitch) * dist;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(snap.x, snap.y + 0.45, snap.z);
  }

  $("tPos").textContent = `${snap.x.toFixed(2)}, ${snap.y.toFixed(2)}, ${snap.z.toFixed(2)}`;
  $("tFoot").textContent = snap.footY.toFixed(2);
  $("tGround").textContent = snap.grounded ? "yes" : "air";
  $("tSpeed").textContent = snap.speed.toFixed(2);
  $("contacts").textContent = `Contacts: ${snap.contacts.length ? snap.contacts.join(", ") : "none"}`;
}

async function boot() {
  try {
    await RAPIER.init();
    sim = createHallPhysics(RAPIER);
    wireGroup = new THREE.Group();
    wireGroup.visible = false;
    const wireMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });

    for (const b of sim.layout) {
      const geo = new THREE.BoxGeometry(b.sx, b.sy, b.sz);
      const isRailing = b.kind === "railing";
      const mat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: b.kind === "rack" ? 0.35 : 0.78,
        metalness: b.kind === "rack" || isRailing ? 0.45 : 0.08,
        transparent: isRailing,
        opacity: isRailing ? 0.55 : 1.0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(b.cx, b.cy, b.cz);
      mesh.receiveShadow = true;
      mesh.castShadow = b.kind !== "ground" && b.kind !== "floor" && b.kind !== "roof";
      scene.add(mesh);

      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat);
      edges.position.copy(mesh.position);
      wireGroup.add(edges);
    }

    scene.add(wireGroup);
    addEmissiveDetails();
    playerMesh = createPlayerMesh();
    $("tCol").textContent = String(sim.layout.length);

    // Initial settle step
    const snap = sim.step(1 / 60, { yaw });
    updateCameraAndHud(snap);
    renderer.render(scene, camera);
    statusEl.hidden = true;

    let last = performance.now();
    let autoLoop = true;

    function tick(now) {
      if (!autoLoop) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const s = sim.step(dt, readInput(dt));
      updateCameraAndHud(s);
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // Verification hook for automated browser tests (does not alter gameplay)
    window.__rapierDemo = {
      ready: true,
      rapierVersion: RAPIER.version(),
      pinnedVersion: RAPIER_VERSION_PIN,
      getSnapshot: () => sim.getSnapshot(),
      setCameraView: (newYaw, newPitch, fp = firstPerson) => {
        yaw = newYaw;
        pitch = newPitch;
        if (fp !== firstPerson) toggleCamera();
        updateCameraAndHud(sim.getSnapshot());
        renderer.render(scene, camera);
      },
      setWireframe: (on) => {
        if (on !== showWire) toggleWire();
        renderer.render(scene, camera);
      },
      teleport: (x, y, z) => {
        sim.reset({ x, y, z });
        const s = sim.step(1 / 60, { yaw });
        updateCameraAndHud(s);
        renderer.render(scene, camera);
        return s;
      },
      runSteps: (count, input = {}, dt = 1 / 60) => {
        autoLoop = false;
        let s = sim.getSnapshot();
        for (let i = 0; i < count; i++) {
          s = sim.step(dt, { yaw, ...input });
        }
        updateCameraAndHud(s);
        renderer.render(scene, camera);
        return s;
      },
      reset: () => {
        resetPlayer();
        const s = sim.step(1 / 60, { yaw });
        updateCameraAndHud(s);
        renderer.render(scene, camera);
        return s;
      },
      render: () => renderer.render(scene, camera),
    };
  } catch (err) {
    statusEl.textContent = `Physics init failed: ${err?.message || err}`;
    console.error(err);
  }
}

boot();
