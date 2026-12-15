/* On foot. From above, the map turns round a point on the ground ahead of the camera; down in the street that is a wide
   circle when all you want is to turn your head. So at street level the camera becomes a walker instead: it stands at
   eye height, turns in place (it can look up at the houses), walks at a brisk pace, and slides along the walls of the
   houses and the edge of the water instead of passing through them.

   Dragging turns the head, the way a street panorama is dragged. A tap or click on the pavement walks there; pressing
   and holding keeps walking towards the finger. W A S D or the arrows walk and sidestep, Shift runs, the wheel steps
   forward and back. Pinching the fingers together (or the same on a trackpad) goes back up to the map.

   While walking, MapControls is switched off and its target is kept a few metres ahead of the walker on the ground, so
   everything that follows the view centre (shadows, tiles, snow, the address bar) carries on as before. */
import * as THREE from 'three';

export function buildWalk({ camera, controls, dom, scene, P, G, D, focusDist, keepIn, setNear, flyBack, canAuto, onMode, onMoved, blocks = [] }){
  const R = .8, EYE = 2.0, FOV = 62, NEAR = .6, CELL = 16, PC = 48, AHEAD = 12;
  const W = { on:false, x:0, y:0, yaw:0, pitch:0, h:0, dest:null, hold:null, push:0, mx:0, my:0, fast:false, run:false, anim:null, noTap:false, still:0 };      // run: the on-screen switch that does on a phone what Shift does on a keyboard
  const fov0 = camera.fov, near0 = camera.near, clamp = THREE.MathUtils.clamp, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fovT = null;

  /* ---- what cannot be walked through: the houses that stand on the ground, and the water except on the bridges ---- */
  const segs = [], grid = new Map(), polys = [], pgrid = new Map(), key = (i, j) => (i + 4096)*8192 + j + 4096, hit = [0, 0];
  const put = (m, k, v) => { let l = m.get(k); if (!l) m.set(k, l = []); l.push(v); };
  const addSeg = (ax, ay, bx, by) => { const id = segs.length; segs.push(ax, ay, bx, by);
    for (let i=Math.floor((Math.min(ax, bx) - R - .2)/CELL); i<=Math.floor((Math.max(ax, bx) + R + .2)/CELL); i++)
      for (let j=Math.floor((Math.min(ay, by) - R - .2)/CELL); j<=Math.floor((Math.max(ay, by) + R + .2)/CELL); j++) put(grid, key(i, j), id); };
  const addPoly = (rings, water) => { const v = rings[0]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i=0;i<v.length;i+=2){ x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]); y0 = Math.min(y0, v[i+1]); y1 = Math.max(y1, v[i+1]); }
    const id = polys.length; polys.push({ rings, water, x0, x1, y0, y1 }); for (let i=Math.floor(x0/PC); i<=Math.floor(x1/PC); i++) for (let j=Math.floor(y0/PC); j<=Math.floor(y1/PC); j++) put(pgrid, key(i, j), id); };
  const nearMap = v => { for (let i=0;i<v.length;i+=2) if (focusDist(v[i], v[i+1]) < 230) return true; return false; };
  // distance from a point to a stretch of wall; the nearest point of the wall is left in `hit`
  const dseg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l2 = dx*dx + dy*dy, t = l2 ? clamp(((x - ax)*dx + (y - ay)*dy)/l2, 0, 1) : 0; hit[0] = ax + dx*t; hit[1] = ay + dy*t; return Math.hypot(x - hit[0], y - hit[1]); };
  const decks = []; for (const [w0, cls, c] of D.bridges || []){ const hw = (w0 + (cls === 'path' ? 1 : 3.5))/2; for (let i=0;i<c.length-2;i+=2) decks.push([c[i], c[i+1], c[i+2], c[i+3], hw]); }
  const onDeck = (x, y, m = 0) => { for (const d of decks) if (dseg(x, y, d[0], d[1], d[2], d[3]) < d[4] + m) return true; return false; };
  D.b.forEach(r => { if ((r[2] || 0) > 2.4) return; const v = r[0][0]; if (v.length < 6 || !nearMap(v)) return;      // a part that starts above head height (an archway, a bridge between houses) is walked under
    addPoly([v], false); for (let i=0;i<v.length;i+=2){ const j = (i + 2) % v.length; addSeg(v[i], v[i+1], v[j], v[j+1]); } });
  for (const v of [...(D.walkAround || []), ...blocks]){ if (v.length < 6 || !nearMap(v)) continue; addPoly([v], false); for (let i=0;i<v.length;i+=2){ const j = (i + 2) % v.length; addSeg(v[i], v[i+1], v[j], v[j+1]); } }      // the theatre, the church, the circus... drawn by hand, solid all the same; and the glazed café terraces
  for (const rings of D.flat?.water || []){ if (!rings[0] || !nearMap(rings[0])) continue; addPoly(rings, true);
    for (const v of rings) for (let i=0;i<v.length;i+=2){ const j = (i + 2) % v.length, ax = v[i], ay = v[i+1], bx = v[j], by = v[j+1], L = Math.hypot(bx - ax, by - ay);
      let by_deck = false; for (let s=0;s<=L && !by_deck;s+=4) by_deck = onDeck(ax + (bx - ax)*s/(L || 1), ay + (by - ay)*s/(L || 1), 14); if (!by_deck) by_deck = onDeck(bx, by, 14);
      if (!by_deck){ addSeg(ax, ay, bx, by); continue; }
      const n = Math.max(1, Math.ceil(L/1.2));      // by a bridge the bank is cut into short pieces, and those under the deck are left out: that is the way onto the bridge
      for (let k=0;k<n;k++){ const x0 = ax + (bx - ax)*k/n, y0 = ay + (by - ay)*k/n, x1 = ax + (bx - ax)*(k + 1)/n, y1 = ay + (by - ay)*(k + 1)/n; if (!onDeck((x0 + x1)/2, (y0 + y1)/2, .3)) addSeg(x0, y0, x1, y1); } } }
  for (const D0 of decks){ const [ax, ay, bx, by, hw] = D0, L = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax)/L, ty = (by - ay)/L, o = hw + .3, n = Math.ceil((L + 3)/1.2);      // the parapets of each bridge,
    const other = (x, y) => decks.some(d => d !== D0 && dseg(x, y, d[0], d[1], d[2], d[3]) < d[4] - .2);                                                                                   // except where two decks lie side by side
    for (const k of [-1, 1]) for (let i=0;i<n;i++){ const s0 = -1.5 + (L + 3)*i/n, s1 = -1.5 + (L + 3)*(i + 1)/n, px = ax - ty*o*k, py = ay + tx*o*k;
      if (!other(px + tx*(s0 + s1)/2, py + ty*(s0 + s1)/2)) addSeg(px + tx*s0, py + ty*s0, px + tx*s1, py + ty*s1); } }
  const inRing = (v, x, y) => { let c = false; for (let i=0, j=v.length-2; i<v.length; j=i, i+=2) if ((v[i+1] > y) !== (v[j+1] > y) && x < (v[j] - v[i])*(y - v[i+1])/(v[j+1] - v[i+1]) + v[i]) c = !c; return c; };
  const inside = (x, y) => { const l = pgrid.get(key(Math.floor(x/PC), Math.floor(y/PC))); if (!l) return null;
    for (const id of l){ const p = polys[id]; if (x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1 || !inRing(p.rings[0], x, y)) continue;
      if (p.rings.length > 1 && p.rings.slice(1).some(h => inRing(h, x, y))) continue; if (p.water && onDeck(x, y)) continue; return p; }
    return null; };
  // pushed clear of every wall within reach
  const clear = (x, y) => { for (let it=0;it<3;it++){ const l = grid.get(key(Math.floor(x/CELL), Math.floor(y/CELL))); if (!l) break; let any = false;
      for (const id of l){ const d = dseg(x, y, segs[id], segs[id+1], segs[id+2], segs[id+3]); if (d < R && d > 1e-4){ x = hit[0] + (x - hit[0])/d*R; y = hit[1] + (y - hit[1])/d*R; any = true; } }
      if (!any) break; } return [x, y]; };
  // a place to stand at or near a point: out of the house or the water it may lie in
  const free = (x, y) => { for (let n=0;n<8;n++){ const p = inside(x, y); if (!p) return clear(x, y); let best = 1e9, bx = x, by = y;
      for (const v of p.rings) for (let i=0;i<v.length;i+=2){ const j = (i + 2) % v.length, d = dseg(x, y, v[i], v[i+1], v[j], v[j+1]); if (d < best){ best = d; bx = hit[0]; by = hit[1]; } }
      const l = Math.hypot(bx - x, by - y) || 1; x = bx + (bx - x)/l*(R + .7); y = by + (by - y)/l*(R + .7); }
    for (let r=6;r<=90;r+=6) for (let a=0;a<12;a++){ const qx = x + Math.cos(a*Math.PI/6)*r, qy = y + Math.sin(a*Math.PI/6)*r; if (!inside(qx, qy)) return clear(qx, qy); }
    return [x, y]; };
  const move = (dx, dy) => { const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)/.3));      // in short steps, so that no wall is stepped over
    for (let i=0;i<n;i++){ const p = clear(W.x + dx/n, W.y + dy/n); W.x = p[0]; W.y = p[1]; } const k = keepIn(W.x, W.y); W.x = k[0]; W.y = k[1]; };

  /* ---- where a tap points ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const aim = (cx, cy) => { ndc.set(cx/innerWidth*2 - 1, -(cy/innerHeight)*2 + 1); camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); return ray.ray; };
  const ground = (cx, cy) => { const r = aim(cx, cy), o = r.origin, d = r.direction; if (d.y > -.035) return null; let t = (G(W.x, W.y) - o.y)/d.y;
    for (let i=0;i<3;i++) t = (G(o.x + d.x*t, -(o.z + d.z*t)) - o.y)/d.y; return [o.x + d.x*t, -(o.z + d.z*t)]; };
  const mark = new THREE.Mesh(new THREE.RingGeometry(.5, .78, 36).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0, depthWrite:false, fog:false, toneMapped:false }));
  mark.renderOrder = 6; mark.visible = false; scene.add(mark);
  // a tap or click: walk to the spot on the ground under it (or up to the wall that was tapped; or, at the sky, some way ahead)
  function tap(cx, cy, wall){ if (!W.on) return; let p = wall ? [wall.x, -wall.z] : ground(cx, cy);
    if (!p){ const d = aim(cx, cy).direction, l = Math.hypot(d.x, d.z) || 1; p = [W.x + d.x/l*40, W.y - d.z/l*40]; }
    let ex = p[0] - W.x, ey = p[1] - W.y; const l = Math.hypot(ex, ey); if (l < .5) return; if (l > 170){ ex *= 170/l; ey *= 170/l; }
    W.dest = { x:W.x + ex, y:W.y + ey, turn:true }; W.still = 0; mark.position.copy(P(W.dest.x, W.dest.y, .14)); mark.visible = true; mark.material.opacity = .9; }

  /* ---- in and out ---- */
  function enter(o = {}){ if (W.on) return; const t = controls.target, c = camera.position, p = free(o.x ?? t.x, o.y ?? -t.z);
    W.x = p[0]; W.y = p[1]; W.yaw = o.b ?? Math.atan2(t.x - c.x, c.z - t.z); W.pitch = clamp(o.pitch ?? 0, -.75, 1.25); W.h = G(W.x, W.y) + EYE;
    W.dest = W.hold = null; W.push = 0; W.mx = W.my = 0; W.on = true; controls.enabled = false;
    const ms = still ? 0 : o.ms ?? 950, now = performance.now(); W.anim = { t0:now, ms, p0:c.clone(), q0:camera.quaternion.clone() }; fovT = { t0:now, ms, from:camera.fov, to:FOV };
    onMode(true); }
  function leave(){ W.on = false; W.anim = null; W.dest = W.hold = null; W.push = 0; mark.visible = false; controls.enabled = true; setNear(near0);
    fovT = { t0:performance.now(), ms:still ? 0 : 900, from:camera.fov, to:fov0 }; onMode(false); }
  const quit = () => { if (W.on) leave(); };                                                   // at once: something else is about to move the view
  const exit = () => { if (!W.on) return; const x = W.x, y = W.y, b = W.yaw*180/Math.PI; leave(); flyBack(x, y, b); };      // up above the same spot, facing the same way

  /* ---- every frame ---- */
  const eye = new THREE.Vector3(), at = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  function frame(dt, t){
    if (fovT){ const k = fovT.ms ? Math.min(1, (t - fovT.t0)/fovT.ms) : 1, e = k < .5 ? 2*k*k : 1 - (-2*k + 2)**2/2; camera.fov = fovT.from + (fovT.to - fovT.from)*e; camera.updateProjectionMatrix(); if (k >= 1) fovT = null; }
    if (mark.visible && !W.dest){ mark.material.opacity -= dt*3; if (mark.material.opacity <= 0) mark.visible = false; }
    if (!W.on) return;
    const fx = Math.sin(W.yaw), fy = Math.cos(W.yaw); let dx = 0, dy = 0;
    if (W.mx || W.my){ const v = (W.fast || W.run ? 14 : 5)*dt/Math.hypot(W.mx, W.my); dx = (fx*W.my + fy*W.mx)*v; dy = (fy*W.my - fx*W.mx)*v; W.dest = null; }
    else if (W.hold){ const d = aim(W.hold.x, W.hold.y).direction, l = Math.hypot(d.x, d.z) || 1, off = (W.hold.x/innerWidth - .5)*2;      // held: walk towards the finger, and turn that way when it is off to one side
      if (Math.abs(off) > .14) W.yaw += Math.sign(off)*(Math.abs(off) - .14)*1.7*dt; const v = (W.run ? 14 : 6)*dt; dx = d.x/l*v; dy = -d.z/l*v; W.dest = null; }
    else if (W.dest){ const ex = W.dest.x - W.x, ey = W.dest.y - W.y, l = Math.hypot(ex, ey);
      if (l < .7) W.dest = null; else { const v = Math.min(W.run ? 14 : 9, (W.run ? 4 : 2.5) + l*1.3)*dt; dx = ex/l*Math.min(v, l); dy = ey/l*Math.min(v, l);
        if (W.dest.turn && l > 3){ let d = Math.atan2(ex, ey) - W.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); W.yaw += clamp(d, -1.5*dt, 1.5*dt); } } }
    if (W.push){ const s = Math.sign(W.push)*Math.min(Math.abs(W.push), Math.max(7, Math.abs(W.push)*5)*dt); dx += fx*s; dy += fy*s; W.push -= s; if (Math.abs(W.push) < .02) W.push = 0; }
    if (dx || dy){ const x0 = W.x, y0 = W.y; move(dx, dy);
      if (W.dest){ W.still = Math.hypot(W.x - x0, W.y - y0) < Math.hypot(dx, dy)*.25 ? W.still + dt : 0; if (W.still > .35){ W.dest = null; W.still = 0; } }      // up against a wall: that is as far as it goes
      onMoved(); }
    if (mark.visible && W.dest){ const s = 1 + .12*Math.sin(t/160); mark.scale.set(s, 1, s); }
    W.h += (G(W.x, W.y) + EYE - W.h)*Math.min(1, dt*9);
    eye.set(W.x, W.h, -W.y); const cp = Math.cos(W.pitch); at.set(eye.x + fx*cp, eye.y + Math.sin(W.pitch), eye.z - fy*cp); q.setFromRotationMatrix(m4.lookAt(eye, at, up));
    if (W.anim){ const k = W.anim.ms ? Math.min(1, (t - W.anim.t0)/W.anim.ms) : 1, e = k < .5 ? 4*k**3 : 1 - (-2*k + 2)**3/2;
      camera.position.lerpVectors(W.anim.p0, eye, e); camera.quaternion.slerpQuaternions(W.anim.q0, q, e); if (k > .6 && camera.near !== NEAR) setNear(NEAR); if (k >= 1) W.anim = null; }
    else { camera.position.copy(eye); camera.quaternion.copy(q); }
    const ax = W.x + fx*AHEAD, ay = W.y + fy*AHEAD; controls.target.set(ax, G(ax, ay), -ay);
  }

  /* ---- fingers, mouse, wheel ---- */
  const ptr = new Map(); let drag = null, pinch = null, holdT = 0, autoAcc = 0, autoT = 0, outAcc = 0;
  const span = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  dom.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (!W.on){ pinch = ptr.size === 2 ? { d0:span(), auto:true } : null; return; }
    try { dom.setPointerCapture(e.pointerId); } catch (_){ }
    clearTimeout(holdT); W.noTap = false;
    if (ptr.size === 1){ drag = { id:e.pointerId, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, moved:false };
      holdT = setTimeout(() => { if (W.on && drag && !drag.moved && ptr.size === 1){ W.hold = { x:drag.x, y:drag.y }; W.noTap = true; W.dest = null; } }, 330); }
    else { drag = null; W.hold = null; W.noTap = true; pinch = ptr.size === 2 ? { d0:span(), last:span() } : null; } });
  dom.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (!W.on){ if (pinch?.auto && ptr.size === 2 && canAuto() && span()/pinch.d0 > 1.3 && camera.position.distanceTo(controls.target) <= controls.minDistance*1.15){ pinch = null; enter(); } return; }      // spreading two fingers when already as close as the map goes: down to the street
    if (pinch && ptr.size === 2){ const s = span(); W.push = clamp(W.push + Math.log(s/pinch.last)*22, -40, 40); pinch.last = s; W.dest = null; if (s/pinch.d0 < .58){ pinch = null; exit(); } return; }
    if (!drag || drag.id !== e.pointerId) return;
    if (W.hold){ W.hold.x = e.clientX; W.hold.y = e.clientY; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    if (!drag.moved){ drag.moved = true; clearTimeout(holdT); W.noTap = true; } drag.x = e.clientX; drag.y = e.clientY;
    const k = camera.fov*Math.PI/180/innerHeight; W.yaw -= dx*k; W.pitch = clamp(W.pitch + dy*k, -.75, 1.25); if (W.dest) W.dest.turn = false; onMoved(); });
  const lift = e => { ptr.delete(e.pointerId); clearTimeout(holdT); if (ptr.size < 2) pinch = null; if (drag?.id === e.pointerId) drag = null; W.hold = null; };
  dom.addEventListener('pointerup', lift); dom.addEventListener('pointercancel', lift);
  dom.addEventListener('contextmenu', e => { if (W.on) e.preventDefault(); });
  dom.addEventListener('wheel', e => { const now = performance.now();
    if (!W.on){ if (!canAuto() || e.deltaY >= 0 || camera.position.distanceTo(controls.target) > controls.minDistance*1.12){ autoAcc = 0; return; }      // still scrolling in when the map is as close as it goes: down to the street
      autoAcc = now - autoT < 450 ? autoAcc - e.deltaY*(e.deltaMode ? 30 : 1) : 0; autoT = now; if (autoAcc > 260){ autoAcc = 0; enter(); } return; }
    e.preventDefault(); const dy = e.deltaY*(e.deltaMode ? 30 : 1);
    if (e.ctrlKey){ if (dy > 0){ outAcc += dy; if (outAcc > 45){ outAcc = 0; exit(); } } else { outAcc = 0; W.push = clamp(W.push - dy*.3, -40, 40); } return; }      // a pinch on a trackpad
    W.push = clamp(W.push - dy*.045, -40, 40); W.dest = null; }, { passive:false });

  return { get on(){ return W.on; }, get noTap(){ return W.noTap; }, get run(){ return W.run; }, setRun(v){ W.run = !!v; }, enter, exit, quit, frame, tap, free, blocked:(x, y) => !!inside(x, y), dbg:{ polys, segs, grid, pgrid },
    input(mx, my, fast){ W.mx = mx; W.my = my; W.fast = fast; },
    nudge(dAz, dPol, zoom){ W.yaw -= dAz*1.2; W.pitch = clamp(W.pitch + dPol*1.2, -.75, 1.25); if (zoom !== 1){ W.push += (1 - zoom)*6; W.dest = null; } onMoved(); },      // the on-screen arrows and Q E R F + −
    north(){ W.dest = null; W.yaw = Math.atan2(Math.sin(W.yaw), Math.cos(W.yaw)); const from = W.yaw, t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0)/500); W.yaw = from*(1 - (1 - (1 - k)**3)); if (k < 1 && W.on) requestAnimationFrame(step); }; step(); },
    state(){ return { x:W.x, y:W.y, b:((W.yaw*180/Math.PI) % 360 + 360) % 360, p:W.pitch*180/Math.PI }; }, walls:segs.length/4 };
}
