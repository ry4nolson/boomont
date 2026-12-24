// the camera glides from one view to the next instead of cutting. setCamera() in render3d.js says where a view wants the camera, and
// this eases there from wherever the camera was. it only runs for about a second after GLIDE.go(). the rest of the time it does nothing.
"use strict";
const GLIDE = (() => {
  // a view is what it's looking at (x, y, z from the car), how far back (log), heading, tilt, roll, lens, and how much it's a low view.
  // swinging around the car like that keeps it in the picture the whole way. what's eased is the gap to the new view, so a moving car can't leave it behind
  // from the driver's seat you're looking at a spot SEAT meters ahead. the inside of the car shows up once the camera's within SWAP of your head
  const N = 9, YAW = 4, ROLL = 6, W = 8.5, SWAP = 0.95, SEAT = 6, cur = new Float64Array(N), gap = new Float64Array(N), vel = new Float64Array(N), to = new Float64Array(N);
  const d = new THREE.Vector3(), u = new THREE.Vector3(), b = new THREE.Vector3(), r = new THREE.Vector3(), p = new THREE.Vector3(), at = new THREE.Vector3(), eye = new THREE.Vector3(), eyeD = new THREE.Vector3();
  let want = false, live = false, redo = false, t = 0, lens = 58, who = null, back = 10, low = 0;
  const upOf = (yaw, tilt) => b.set(-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt));
  function measure(camera, dist, fov, lo, o) {
    d.set(0, 0, -1).applyQuaternion(camera.quaternion); u.set(0, 1, 0).applyQuaternion(camera.quaternion); p.copy(camera.position).sub(at).addScaledVector(d, dist);
    const c = Math.hypot(d.x, d.z), yaw = Math.atan2(d.x * c - u.x * d.y, -(d.z * c - u.z * d.y)), tilt = Math.asin(clamp(d.y, -1, 1)); upOf(yaw, tilt); r.crossVectors(d, b);
    o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = Math.log(dist); o[4] = yaw; o[5] = tilt; o[6] = Math.atan2(u.dot(r), u.dot(b)); o[7] = fov; o[8] = lo;
  }
  const lowest = () => env.camMode >= 2 ? 1 : clamp(UNDER.k, 0, 1);      // the views from up top come down low to get under a bridge
  const seated = f => env.camMode === 4 && !f.isPed && !f.dead;
  // before the view gets worked out: note where the camera was, and whether the inside of the car should be showing yet
  function before(camera, f) {
    const x = f.x, y = f.z || 0, z = f.y;
    if (env.cine) want = live = false;
    if (want) { want = false; if (who) { if (!live) { measure(camera, back, camera.fov, low, cur); vel.fill(0); } live = redo = true; t = 0; } }
    if (live && Math.hypot(x - at.x, z - at.z) > 40) live = false;                // you jumped across town
    if (live && f !== who) { cur[0] += at.x - x; cur[1] += at.y - y; cur[2] += at.z - z; redo = true; }
    if (live) {
      p.copy(camera.position).sub(at); camera.fov = lens; const was = COCKPIT.on; let hold = false;
      if (!f.isPed && !f.dead && (was || env.camMode === 4)) { COCKPIT.eye(f, eye, eyeD); const near = Math.hypot(p.x - eye.x + x, p.y - eye.y + y, p.z - eye.z + z) < SWAP; hold = env.camMode === 4 ? was || near : near; }
      COCKPIT.hold(hold); if (hold !== was) redo = true;
    } else COCKPIT.hold(null);
    at.set(x, y, z); who = f;
  }
  // after: ease what it came up with
  function after(camera, f, dt, pos, aim, down) {
    const sit = seated(f), lo = lowest(); if (!live) { back = COCKPIT.on ? SEAT : pos.distanceTo(aim); low = lo; return; }
    let far = SEAT; if (sit) { if (COCKPIT.on) lens = camera.fov; else { lens = COCKPIT.fov(camera, f); camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(p.copy(eye).add(eyeD)); } }
    else { far = pos.distanceTo(aim); lens = env.camMode < 2 ? down : f.isPed ? 55 : 58 + Math.min(16, Math.hypot(f.vx, f.vy) * 0.32); camera.position.copy(pos); if (env.camMode >= 2) camera.up.set(0, 1, 0); else if (!UNDER.k) camera.up.set(0, env.camMode, env.camMode - 1); camera.lookAt(aim); }
    measure(camera, far, lens, lo, to); back = far; low = lo;
    if (redo) { redo = false; for (let i = 0; i < N; i++) gap[i] = cur[i] - to[i]; gap[YAW] = angDiff(cur[YAW], to[YAW]); gap[ROLL] = angDiff(cur[ROLL], to[ROLL]); }
    const e = Math.exp(-W * dt); for (let i = 0; i < N; i++) { const k = (vel[i] + W * gap[i]) * dt; vel[i] = (vel[i] - W * k) * e; gap[i] = (gap[i] + k) * e; cur[i] = to[i] + gap[i]; }      // a spring that never overshoots. hit the button again partway and it keeps its speed
    if ((t += dt) > 1.3) live = false;
    const D = Math.exp(cur[3]), yaw = cur[4], c = Math.cos(cur[5]); d.set(Math.sin(yaw) * c, Math.sin(cur[5]), -Math.cos(yaw) * c); upOf(yaw, cur[5]); r.crossVectors(d, b); camera.up.copy(b).multiplyScalar(Math.cos(cur[6])).addScaledVector(r, Math.sin(cur[6]));
    camera.position.set(cur[0], cur[1], cur[2]).add(at).addScaledVector(d, -D); camera.lookAt(p.copy(camera.position).add(d)); camera.fov = cur[7]; camera.near = COCKPIT.on ? 0.25 : clamp(D * 0.05, 0.3, 4); camera.far = 1900; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return { go() { want = true; }, before, after, get on() { return live; }, get low() { return live ? clamp(cur[8], 0, 1) : lowest(); } };
})();
