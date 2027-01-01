import * as THREE from 'three';
import * as L from './layout.js';

const { OUT, WALL, RIM, LANE, PLAYER_R, EYE } = L;
const OUT2 = { a: OUT.a + 1.3, b: OUT.b + 1.3 };
const LMAX = LANE - PLAYER_R - 0.02;
const DEFAULT_FOV = 68;
const LOOK_SENS = 0.0042, STICK_R = 44;

function lane(x, z) {
  const m = Math.abs(x) <= LANE && Math.abs(z) > 1;
  if (m) return { lat: x, along: Math.abs(z), axis: z > 0 ? 'S' : 'N' };
  if (Math.abs(z) <= LANE && Math.abs(x) > 1) return { lat: z, along: Math.abs(x), axis: x > 0 ? 'E' : 'W' };
  return null;
}

export function createPlayer({ camera, canvas, colliders, isTouch }) {
  const $ = s => document.querySelector(s);
  let playing = false, yaw = 0, pitch = -0.02, keys = {};
  const pos = { x: 0, z: 127, feet: 0, eye: 0 };
  const vel = new THREE.Vector2();
  let bob = 0, idleT = 0;

  // touch state
  const joy = { x: 0, y: 0 };
  let stickId = null, stickCX = 0, stickCY = 0;
  const touchPts = new Map();
  let pinchDist = 0, pinchFov = DEFAULT_FOV;

  const stick = $('#stick'), knob = $('#knob');
  function resetStick() { joy.x = 0; joy.y = 0; if (knob) knob.style.transform = 'translate(-50%,-50%)'; }

  function showPlayingUI(on) {
    const d = (s, v) => { const e = $(s); if (e) e.style.display = v; };
    d('#hero', on ? 'none' : 'block');
    d('.tip', on ? 'none' : 'block');
    d('.footer', on ? 'none' : 'block');
    d('#hud', on ? 'flex' : 'none');
    d('#crosshair', on ? 'block' : 'none');
    document.body.classList.toggle('playing', on);
  }
  function start() {
    if (playing) return;
    playing = true;
    if (camera.fov !== DEFAULT_FOV) { camera.fov = DEFAULT_FOV; camera.updateProjectionMatrix(); }
    if (!isTouch) {
      const p = canvas.requestPointerLock?.();
      if (p && p.catch) p.catch(() => {});
    }
    showPlayingUI(true);
  }
  function stop() {
    playing = false; keys = {}; stickId = null; touchPts.clear(); resetStick();
    if (camera.fov !== DEFAULT_FOV) { camera.fov = DEFAULT_FOV; camera.updateProjectionMatrix(); }
    document.exitPointerLock?.();
    showPlayingUI(false);
  }

  $('#enter').onclick = start;
  $('#exitTouch').onclick = stop;
  $('#learn')?.addEventListener('click', () => {
    const i = $('#info'); if (!i) return;
    i.style.display = 'block';
    $('#infoTitle').textContent = 'A monument of the Flavian dynasty';
    $('#infoText').textContent = 'Begun under Vespasian and opened by Titus in 80 AD, the amphitheatre held about 50,000 spectators. Its travertine facade, tiered marble and wooden seating, sand arena and underground hypogeum made it the largest amphitheatre of the Roman world.';
  });
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && playing && !isTouch) stop();
  });
  document.addEventListener('mousemove', e => {
    if (isTouch || !playing || !document.pointerLockElement) return;
    lookBy(e.movementX, e.movementY, 0.002);
  });
  document.addEventListener('keydown', e => {
    if (e.code === 'Escape') { stop(); return; }
    if (playing) keys[e.code] = true;
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });

  function lookBy(dx, dy, sens = LOOK_SENS) {
    yaw -= dx * sens;
    pitch = Math.max(-1.25, Math.min(1.25, pitch - dy * sens));
  }
  function moveStick(e) {
    let dx = e.clientX - stickCX, dy = e.clientY - stickCY;
    const d = Math.hypot(dx, dy);
    if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
    joy.x = dx / STICK_R; joy.y = dy / STICK_R;
    knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
  }
  stick.addEventListener('pointerdown', e => {
    if (!playing || stickId !== null) return;
    e.preventDefault(); stickId = e.pointerId; stick.setPointerCapture?.(e.pointerId);
    const r = stick.getBoundingClientRect(); stickCX = r.left + r.width / 2; stickCY = r.top + r.height / 2;
    moveStick(e);
  });
  stick.addEventListener('pointermove', e => { if (e.pointerId !== stickId) return; e.preventDefault(); moveStick(e); });
  const endStick = e => { if (e.pointerId !== stickId) return; stickId = null; resetStick(); };
  stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);

  canvas.addEventListener('pointerdown', e => {
    if (!playing || e.pointerType === 'mouse') return;
    e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
    touchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touchPts.size === 2) {
      const [a, b] = [...touchPts.values()];
      pinchDist = Math.hypot(b.x - a.x, b.y - a.y); pinchFov = camera.fov;
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!playing || !touchPts.has(e.pointerId)) return;
    e.preventDefault();
    const p = touchPts.get(e.pointerId);
    if (touchPts.size === 1) { lookBy(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; return; }
    const [a, b] = [...touchPts.values()];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    p.x = e.clientX; p.y = e.clientY;
    lookBy((a.x + b.x) / 2 - mx, (a.y + b.y) / 2 - my);
    if (touchPts.size === 2 && pinchDist > 0) {
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d > 0) { camera.fov = Math.max(26, Math.min(90, pinchFov * pinchDist / d)); camera.updateProjectionMatrix(); }
    }
  });
  const endLook = e => {
    if (!touchPts.delete(e.pointerId)) return;
    if (touchPts.size === 2) {
      const [a, b] = [...touchPts.values()];
      pinchDist = Math.hypot(b.x - a.x, b.y - a.y); pinchFov = camera.fov;
    }
  };
  canvas.addEventListener('pointerup', endLook); canvas.addEventListener('pointercancel', endLook);

  // Fallback for desktop when pointer lock is not available (e.g. in an iframe):
  // hold the left mouse button on the scene and drag to look around.
  let mouseDrag = null;
  canvas.addEventListener('pointerdown', e => {
    if (!playing || e.pointerType !== 'mouse' || document.pointerLockElement) return;
    mouseDrag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !mouseDrag) return;
    lookBy(e.clientX - mouseDrag.x, e.clientY - mouseDrag.y, 0.0026);
    mouseDrag.x = e.clientX; mouseDrag.y = e.clientY;
  });
  const endMouseDrag = e => { if (e.pointerType === 'mouse') mouseDrag = null; };
  canvas.addEventListener('pointerup', endMouseDrag); canvas.addEventListener('pointercancel', endMouseDrag);

  // ---- collision helpers -------------------------------------------------
  const crosses = (cx, cz, nx, nz, E) => (L.eNorm(cx, cz, E.a, E.b) - 1) * (L.eNorm(nx, nz, E.a, E.b) - 1) < 0;
  const inLane = (x, z) => { const l = lane(x, z); return l && Math.abs(l.lat) <= LMAX ? l : null; };

  function pathOK(cx, cz, nx, nz, feet) {
    if (nx * nx + nz * nz > 154 * 154) return false;
    const nO2n = L.eNorm(nx, nz, OUT2.a, OUT2.b), nO2c = L.eNorm(cx, cz, OUT2.a, OUT2.b);
    const nOn = L.eNorm(nx, nz, OUT.a, OUT.b);
    const nCn = L.eNorm(nx, nz, WALL.a, WALL.b), nCc = L.eNorm(cx, cz, WALL.a, WALL.b);
    const nRn = L.eNorm(nx, nz, RIM.a, RIM.b), nRc = L.eNorm(cx, cz, RIM.a, RIM.b);
    const tol = 1e-6;
    const low = feet < 2.7, ground = feet < 0.9;

    // crossing the plinth perimeter from outside: only through a gate lane
    if (crosses(cx, cz, nx, nz, OUT2)) {
      if (nO2n < 1) { if (!low || !inLane(nx, nz)) return false; }
      else { if (!low || !inLane(cx, cz)) return false; }
    }
    // inside the plinth perimeter but not yet inside the cavea: only gate tunnels
    if (nO2n < 1 && nCn >= 1 - tol) {
      if (!low || !inLane(nx, nz)) return false;
    }
    // crossing the cavea outer wall: only through a gate tunnel at ground level
    if (crosses(cx, cz, nx, nz, WALL)) {
      if (nCn < 1) { if (!low || !inLane(nx, nz)) return false; }
      else { if (!low || !inLane(cx, cz)) return false; }
    }
    // inside the bowl
    if (nCn < 1) {
      // arena rim / podium wall
      if ((nRn < 1) !== (nRc < 1)) {
        const st = L.stairAt(nx, nz);
        const gl = inLane(nx, nz);
        const g0 = ground && (inLane(nx, nz) || inLane(cx, cz));
        if (!st && !g0 && !(gl && ground)) return false;
      }
      if (nRn >= 1) {
        // tunnel walls under the seating at ground level
        const ln = lane(nx, nz);
        if (low && ln && Math.abs(ln.lat) > LMAX) return false;
        // keep off the podium parapet from the seating side
        if (feet > 3.4 && !L.stairAt(nx, nz)) {
          const t = Math.atan2(nz, nx), r = Math.hypot(nx, nz);
          const r0 = L.ellipseR(RIM.a, RIM.b, t);
          if (r - r0 < 0.8) return false;
        }
        // keep inside the parapet of the top gallery
        if (feet > 3.4 && L.eNorm(nx, nz, WALL.a - 0.5, WALL.b - 0.5) > 1) return false;
      }
    }
    // step height (ramps, stairs, no climbing walls or dropping off edges)
    const g = L.groundAt(nx, nz, feet);
    if (g - feet > 0.62 || feet - g > 1.3) return false;
    return true;
  }

  function pushOut(x, z) {
    for (let it = 0; it < 2; it++) {
      for (const c of colliders) {
        if (c.type === 'circle') {
          const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), rr = c.r + PLAYER_R;
          if (d < rr && d > 1e-6) { x = c.x + dx / d * rr; z = c.z + dz / d * rr; }
        } else if (c.type === 'obb') {
          const co = Math.cos(c.rot || 0), si = Math.sin(c.rot || 0);
          const dx = x - c.x, dz = z - c.z;
          const lx = dx * co + dz * si, lz = -dx * si + dz * co;
          const hw = c.hw + PLAYER_R, hd = c.hd + PLAYER_R;
          if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
            const px = hw - Math.abs(lx), pz = hd - Math.abs(lz);
            let nlx = lx, nlz = lz;
            if (px < pz) nlx = Math.sign(lx || 1) * hw; else nlz = Math.sign(lz || 1) * hd;
            x = c.x + nlx * co - nlz * si; z = c.z + nlx * si + nlz * co;
          }
        }
      }
    }
    return { x, z };
  }

  function attempt(nx, nz) {
    if (!pathOK(pos.x, pos.z, nx, nz, pos.feet)) return false;
    const p = pushOut(nx, nz);
    if ((p.x !== nx || p.z !== nz) && !pathOK(pos.x, pos.z, p.x, p.z, pos.feet)) return false;
    pos.x = p.x; pos.z = p.z;
    return true;
  }

  function update(dt) {
    dt = Math.min(0.05, dt);
    if (!playing) {
      // slow cinematic idle camera in front of the amphitheatre
      idleT += dt;
      const a = 1.05 + Math.sin(idleT * 0.045) * 0.10;
      camera.fov = 56; camera.updateProjectionMatrix();
      camera.position.set(Math.cos(a) * 262, 31 + Math.sin(idleT * 0.07) * 1.6, Math.sin(a) * 236);
      camera.lookAt(-8, 20, 0);
      return;
    }
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw; camera.rotation.x = pitch;
    // movement input
    let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
    let strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
    fwd = Math.max(-1, Math.min(1, fwd)); strafe = Math.max(-1, Math.min(1, strafe));
    const speed = keys.ShiftLeft || keys.ShiftRight ? 5.4 : 3.3;
    const want = new THREE.Vector2();
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    // camera looks along (-sin yaw, -cos yaw); right is (cos yaw, -sin yaw)
    want.x = (-sy * fwd + cy * strafe) * speed;
    want.y = (-cy * fwd - sy * strafe) * speed;
    const k = 1 - Math.exp(-dt * 9);
    vel.x += (want.x - vel.x) * k; vel.y += (want.y - vel.y) * k;
    if (Math.abs(vel.x) + Math.abs(vel.y) > 0.002) {
      const dx = vel.x * dt, dz = vel.y * dt;
      if (!attempt(pos.x + dx, pos.z + dz)) {
        const okX = attempt(pos.x + dx, pos.z);
        const okZ = attempt(pos.x, pos.z + dz);
        if (!okX) vel.x *= 0.3;
        if (!okZ) vel.y *= 0.3;
      }
    }
    // ground following and a light head bob
    const g = L.groundAt(pos.x, pos.z, pos.feet);
    pos.feet += (g - pos.feet) * Math.min(1, dt * 14);
    const sp = Math.hypot(vel.x, vel.y);
    bob += dt * sp * 2.1;
    const bobY = Math.sin(bob * 2) * 0.022 * Math.min(1, sp / 3);
    camera.position.set(pos.x, pos.feet + EYE + bobY, pos.z);
  }

  // debug helper (only with ?debug)
  let debug = null;
  if (new URLSearchParams(location.search).has('debug')) {
    debug = {
      go(x, z, yawV = 0, pitchV = 0, feetV = null) {
        if (!playing) start();
        pos.x = x; pos.z = z;
        yaw = yawV; pitch = pitchV;
        pos.feet = feetV ?? L.groundAt(x, z, 0);
        vel.set(0, 0);
        camera.fov = DEFAULT_FOV; camera.updateProjectionMatrix();
        camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch;
        camera.position.set(pos.x, pos.feet + EYE, pos.z);
      },
      state() { return { x: pos.x, z: pos.z, feet: pos.feet, yaw, pitch, fov: camera.fov, playing }; },
      walk(dx, dz, steps = 80, feetStart = null) {
        if (feetStart !== null) pos.feet = feetStart;
        for (let i = 0; i < steps; i++) {
          const sx = dx / steps, sz = dz / steps;
          if (!attempt(pos.x + sx, pos.z + sz)) { attempt(pos.x + sx, pos.z); attempt(pos.x, pos.z + sz); }
          pos.feet = L.groundAt(pos.x, pos.z, pos.feet);
        }
        vel.set(0, 0);
        camera.position.set(pos.x, pos.feet + EYE, pos.z);
        return debug.state();
      },
      hideUI() { document.querySelectorAll('.topbar,.hero,.tip,.footer,.hud,.crosshair,.stick,#loading').forEach(e => e.style.display = 'none'); },
      showUI() { showPlayingUI(playing); },
      cancel() { stop(); },
    };
  }

  return { update, start, stop, debug, get playing() { return playing; } };
}
