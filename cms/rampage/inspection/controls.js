/**
 * GAME-PHYSICS-RAPIER-001
 * Noncombat keyboard, mouse-drag / optional pointer-lock, and dual virtual touch controls.
 */

import { CONFIG } from './config.js';

export function createInputController({
  canvas,
  movePadEl,
  moveKnobEl,
  lookPadEl,
  initialYaw = CONFIG.player.spawn.yaw,
} = {}) {
  const keys = new Set();
  let yaw = initialYaw;
  let pitch = -0.06;
  const maxPitch = 1.15;

  // Touch / virtual joystick state (in local camera-relative axes: x = strafe, y = forward)
  const touchMove = { active: false, pointerId: null, strafe: 0, forward: 0 };
  const touchLook = { active: false, pointerId: null, lastX: 0, lastY: 0 };
  const mouseDrag = { active: false, lastX: 0, lastY: 0 };

  function clampPitch(p) {
    return Math.max(-maxPitch, Math.min(maxPitch, p));
  }

  function setOrientation(nextYaw, nextPitch = -0.06) {
    yaw = nextYaw;
    pitch = clampPitch(nextPitch);
  }

  // Keyboard bindings
  function onKeyDown(e) {
    if(e.code==='Space' && e.target.closest?.('button,a'))return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onBlur() {
    keys.clear();
    mouseDrag.active = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // Canvas pointer-lock or click-drag camera look (strictly noncombat camera inspection)
  function onCanvasMouseDown(e) {
    if (e.button !== 0) return;
    mouseDrag.active = true;
    mouseDrag.lastX = e.clientX;
    mouseDrag.lastY = e.clientY;
  }

  function onWindowMouseMove(e) {
    if (document.pointerLockElement === canvas) {
      yaw -= e.movementX * 0.0024;
      pitch = clampPitch(pitch - e.movementY * 0.0020);
      return;
    }
    if (mouseDrag.active) {
      const dx = e.clientX - mouseDrag.lastX;
      const dy = e.clientY - mouseDrag.lastY;
      mouseDrag.lastX = e.clientX;
      mouseDrag.lastY = e.clientY;
      yaw -= dx * 0.004;
      pitch = clampPitch(pitch - dy * 0.0032);
    }
  }

  function onWindowMouseUp() {
    mouseDrag.active = false;
  }

  if (canvas) {
    canvas.addEventListener('mousedown', onCanvasMouseDown);
    canvas.addEventListener('dblclick', () => {
      if (canvas.requestPointerLock && document.pointerLockElement !== canvas) {
        canvas.requestPointerLock();
      }
    });
  }
  window.addEventListener('mousemove', onWindowMouseMove);
  window.addEventListener('mouseup', onWindowMouseUp);

  // Left virtual joystick (touch + pointer compatible)
  const maxJoyRadius = 42;
  function updateMoveJoystick(clientX, clientY) {
    if (!movePadEl) return;
    const rect = movePadEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxJoyRadius) {
      dx = (dx / dist) * maxJoyRadius;
      dy = (dy / dist) * maxJoyRadius;
    }
    touchMove.strafe = dx / maxJoyRadius;
    touchMove.forward = -dy / maxJoyRadius;
    if (moveKnobEl) {
      moveKnobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
  }

  function resetMoveJoystick() {
    touchMove.active = false;
    touchMove.pointerId = null;
    touchMove.strafe = 0;
    touchMove.forward = 0;
    if (moveKnobEl) {
      moveKnobEl.style.transform = 'translate(0px, 0px)';
    }
  }

  if (movePadEl) {
    movePadEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      movePadEl.setPointerCapture(e.pointerId);
      touchMove.active = true;
      touchMove.pointerId = e.pointerId;
      updateMoveJoystick(e.clientX, e.clientY);
    });
    movePadEl.addEventListener('pointermove', (e) => {
      if (!touchMove.active || e.pointerId !== touchMove.pointerId) return;
      e.preventDefault();
      updateMoveJoystick(e.clientX, e.clientY);
    });
    movePadEl.addEventListener('pointerup', (e) => {
      if (e.pointerId === touchMove.pointerId) resetMoveJoystick();
    });
    movePadEl.addEventListener('pointercancel', (e) => {
      if (e.pointerId === touchMove.pointerId) resetMoveJoystick();
    });
  }

  // Right virtual look pad (touch + pointer compatible)
  if (lookPadEl) {
    lookPadEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      lookPadEl.setPointerCapture(e.pointerId);
      touchLook.active = true;
      touchLook.pointerId = e.pointerId;
      touchLook.lastX = e.clientX;
      touchLook.lastY = e.clientY;
    });
    lookPadEl.addEventListener('pointermove', (e) => {
      if (!touchLook.active || e.pointerId !== touchLook.pointerId) return;
      e.preventDefault();
      const dx = e.clientX - touchLook.lastX;
      const dy = e.clientY - touchLook.lastY;
      touchLook.lastX = e.clientX;
      touchLook.lastY = e.clientY;
      yaw -= dx * 0.0055;
      pitch = clampPitch(pitch - dy * 0.0045);
    });
    const endLook = (e) => {
      if (e.pointerId === touchLook.pointerId) {
        touchLook.active = false;
        touchLook.pointerId = null;
      }
    };
    lookPadEl.addEventListener('pointerup', endLook);
    lookPadEl.addEventListener('pointercancel', endLook);
  }

  /**
   * Samples current keyboard + touch controls for one fixed tick `dt`
   * and converts camera-relative intent into world-space `(moveX, moveZ)`.
   */
  function sampleStepInput(dt) {
    let turnInput = 0;
    if (keys.has('KeyQ')) turnInput += 1;
    if (keys.has('KeyE')) turnInput -= 1;
    if (turnInput !== 0) {
      yaw += turnInput * CONFIG.player.turnSpeed * dt;
    }

    let forward = touchMove.forward;
    let strafe = touchMove.strafe;

    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    const mag = Math.hypot(forward, strafe);
    if (mag > 1.0) {
      forward /= mag;
      strafe /= mag;
    }

    // In Three.js right-handed coords, yaw = 0 faces -Z:
    // forwardUnit = (-sin(yaw), -cos(yaw)), rightUnit = (cos(yaw), -sin(yaw))
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const moveX = forward * -sinY + strafe * cosY;
    const moveZ = forward * -cosY + strafe * -sinY;
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');

    return {
      moveX,
      moveZ,
      sprint,
      yaw,
      pitch,
    };
  }

  function getOrientation() {
    return { yaw, pitch };
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('mousemove', onWindowMouseMove);
    window.removeEventListener('mouseup', onWindowMouseUp);
    if (canvas) {
      canvas.removeEventListener('mousedown', onCanvasMouseDown);
    }
  }

  return {
    sampleStepInput,
    setOrientation,
    getOrientation,
    dispose,
  };
}
