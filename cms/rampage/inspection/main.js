/**
 * GAME-PHYSICS-RAPIER-001
 * Standalone browser walkthrough entrypoint (Three.js r160 + Rapier 3D WASM).
 * Scope: Strictly noncombat walking, stairs, slopes, doorway, floor, and wall collision
 * inside a generic fictional data hall.
 */

import { CONFIG } from './config.js';
import { HALL_LAYOUT } from './hallLayout.js';
import { createPhysicsWorld } from './physicsLoader.js';
import { createFixedTimestepAccumulator, lerpPosition } from './fixedLoop.js';
import { createInputController } from './controls.js';
import { buildDataHallScene } from './sceneBuilder.js';

const canvas = document.getElementById('viewport');
const hudBackendEl = document.getElementById('hud-backend');
const hudPosEl = document.getElementById('hud-pos');
const hudGroundedEl = document.getElementById('hud-grounded');
const fallbackBannerEl = document.getElementById('fallback-banner');
const fallbackReasonEl = document.getElementById('fallback-reason');

const stationButtons = document.querySelectorAll('[data-station]');

async function boot() {
  const urlParams = new URLSearchParams(window.location.search);
  let forceFallback = urlParams.get('fallback') === '1';

  let sceneCtx = null;
  try {
    sceneCtx = buildDataHallScene(canvas, HALL_LAYOUT, CONFIG);
  } catch (err) {
    fallbackBannerEl.hidden = false;
    fallbackReasonEl.textContent = `WebGL initialization failed: ${err instanceof Error ? err.message : String(err)}`;
    return;
  }


  const controls = createInputController({
    canvas,
    movePadEl: document.getElementById('touch-move-pad'),
    moveKnobEl: document.getElementById('touch-move-knob'),
    lookPadEl: document.getElementById('touch-look-pad'),
    initialYaw: CONFIG.player.spawn.yaw,
  });

  let physics = null;
  let prevPos = { ...CONFIG.player.spawn };
  let currPos = { ...CONFIG.player.spawn };
  const accumulator = createFixedTimestepAccumulator();

  function updateFallbackUI() {
    if (!physics) return;
    if (physics.mode === 'fallback') {
      hudBackendEl.textContent = 'Basic physics';
      hudBackendEl.className = 'badge badge-warn';
      fallbackBannerEl.hidden = false;
      fallbackReasonEl.textContent = 'Basic movement active · slope response may differ.';
    } else {
      hudBackendEl.textContent = `Rapier 3D`;
      hudBackendEl.className = 'badge badge-ok';
      fallbackBannerEl.hidden = true;
    }
  }

  async function initBackend(useFallback) {
    if (physics) {
      physics.dispose();
    }
    hudBackendEl.textContent = 'Loading physics...';
    physics = await createPhysicsWorld({
      forceFallback: useFallback,
      simulatedError:
        'Simulated WASM load failure triggered via UI / ?fallback=1 verification hook.',
    });
    const p = physics.getPosition();
    prevPos = { ...p };
    currPos = { ...p };
    accumulator.reset();
    updateFallbackUI();
  }

  await initBackend(forceFallback);
  for (const b of stationButtons) b.disabled=false;

  function teleportToStation(stationKey) {
    const st = HALL_LAYOUT.stations[stationKey] || HALL_LAYOUT.stations.spawn;
    physics.teleport(st);
    controls.setOrientation(st.yaw, -0.08);
    prevPos = { x: st.x, y: st.y, z: st.z };
    currPos = { x: st.x, y: st.y, z: st.z };
    accumulator.reset();
  }

  for (const btn of stationButtons) {
    btn.addEventListener('click', () => {
      teleportToStation(btn.dataset.station);
      for (const item of stationButtons) item.setAttribute('aria-pressed',String(item===btn));
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && !e.repeat) stationButtons[0].click();
  });

  // Main deterministic fixed-timestep simulation + interpolated render loop
  let lastTimeMs = performance.now();
  function frame(nowMs) {
    requestAnimationFrame(frame);
    const rawDt = (nowMs - lastTimeMs) / 1000;
    lastTimeMs = nowMs;

    if (!physics || document.hidden) return;

    const { alpha } = accumulator.advance(rawDt, (fixedDt) => {
      prevPos = { ...currPos };
      const stepInput = controls.sampleStepInput(fixedDt);
      const state = physics.step(fixedDt, stepInput);
      currPos = { ...state.position };

      hudPosEl.textContent = `${currPos.x.toFixed(2)}, ${currPos.y.toFixed(2)}, ${currPos.z.toFixed(2)}`;
      hudGroundedEl.textContent = state.grounded ? 'yes' : 'airborne';
    });

    const interpPos = lerpPosition(prevPos, currPos, alpha);
    sceneCtx.syncPlayerPose(interpPos, controls.getOrientation());
    sceneCtx.render();
  }

  requestAnimationFrame(frame);
}

boot();
