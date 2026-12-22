/* Public transport on its real routes: trolleybus 22 and bus 100, the two lines that run the whole length of the avenue
   between Independence Square and Yakub Kolas Square (the 22 then turns off towards Komarovka, the 100 carries on towards
   the Academy of Sciences and Uruchcha). Each route is a chain of waypoints in map metres; the path between them is found
   on the same street graph the ordinary traffic drives on, so the routes grow by themselves as more streets are built.
   Vehicles run to a timetable kept by Minsk's own clock: a 22 every ten minutes, a 100 every six, from half past five in the
   morning until half past midnight, pausing at the stops. Two visitors looking at the map at the same moment see the same
   trolleybus at the same stop. Any vehicle can be boarded: index.html follows it with the camera. */
import * as THREE from 'three';
import { cityVehicle, articulatedVehicle, tintWhiteOnly } from './traffic.js';

const AV = [[-1900, -1650], [-1450, -1250], [-1150, -980], [-800, -660], [-500, -400], [-200, -130], [100, 120], [350, 300], [600, 560], [850, 860], [1000, 1030]];
export const ROUTES = [
  { id:'22', kind:'trolley', color:0xa3cf4a, headway:600, speed:8.2,
    ends:[{ be:'ДС Лошыца-2', ru:'ДС Лошица-2', en:'Loshytsa-2 depot' }, { be:'ДС Карастаянавай', ru:'ДС Карастояновой', en:'Karastayanavai depot' }],
    ways:[[...AV, [780, 1250], [560, 1420]], [[560, 1420], [780, 1250], ...AV.slice().reverse()]] },
  { id:'100', kind:'bus', artic:true, color:0xf2c73a, headway:360, speed:8.8,      // always an articulated bus, the "гармошка" (MAZ-105)
    ends:[{ be:'ДС Уручча-2', ru:'ДС Уручье-2', en:'Uruchcha-2 depot' }, { be:'ДС Дружная', ru:'ДС Дружная', en:'Druzhnaya depot' }],
    ways:[[...AV, [1300, 1300], [1700, 1550], [2300, 1900]], [[2300, 1900], [1700, 1550], [1300, 1300], ...AV.slice().reverse()]] },
];
// the stops with names, where the avenue's own stops stand (the rest of the stops along the way are paused at without a name)
const NAMED = [
  [-1280, -1095, { be:'Плошча Незалежнасці', ru:'Площадь Независимости', en:'Independence Square' }],
  [-763, -660, { be:'Леніна', ru:'Ленина', en:'Lenina' }],
  [-409, -384, { be:'Ст. м. Кастрычніцкая', ru:'Ст. м. Октябрьская', en:'Kastrychnitskaya metro' }],
  [-178, -166, { be:'Янкі Купалы', ru:'Янки Купалы', en:'Yanki Kupaly' }],
  [230, 182, { be:'Плошча Перамогі', ru:'Площадь Победы', en:'Victory Square' }],
  [588, 597, { be:'Казлова', ru:'Козлова', en:'Kazlova' }],
  [924, 1060, { be:'Плошча Якуба Коласа', ru:'Площадь Якуба Коласа', en:'Yakub Kolas Square' }],
];
const DWELL = 9, FIRST = 5*3600 + 30*60, LAST = 24*3600 + 30*60;      // seconds of the Minsk day; the last departure is half past midnight

/* ---- finding the way on the street graph ---- */
function segd(px, py, ax, ay, bx, by){ const dx = bx - ax, dy = by - ay, L2 = dx*dx + dy*dy || 1, t = Math.max(0, Math.min(1, ((px - ax)*dx + (py - ay)*dy)/L2)); return Math.hypot(ax + dx*t - px, ay + dy*t - py); }
function tangent(l, s){ let j = 1; while (j < l.cum.length - 1 && l.cum[j] < s) j++; const a = l.pts[j-1], b = l.pts[j], d = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [(b[0]-a[0])/d, (b[1]-a[1])/d]; }
/* the lines a waypoint lies on, nearest first: only lines running the way the route goes there (a one-way street against
   it, or a cross street, does not count), and only within a few metres of the nearest */
/* the point at distance s along a path; before its start, carried straight back along the first leg */
function pointAt(l, s){ let j = 1; while (j < l.cum.length - 1 && l.cum[j] < s) j++; const a = l.pts[j-1], b = l.pts[j], seg = l.cum[j] - l.cum[j-1] || 1, t = (s - l.cum[j-1])/seg;
  return [a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t]; }
function snap(lines, x, y, dx, dy){
  const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const all = [];
  for (const l of lines){ if (l.cls !== 0) continue; let bd = 1e9, bs = 0;
    for (let j=1;j<l.pts.length;j++){ const a = l.pts[j-1], b = l.pts[j], ex = b[0]-a[0], ey = b[1]-a[1], L2 = ex*ex + ey*ey || 1, t = Math.max(0, Math.min(1, ((x-a[0])*ex + (y-a[1])*ey)/L2)), d = Math.hypot(a[0] + ex*t - x, a[1] + ey*t - y);
      if (d < bd){ bd = d; bs = l.cum[j-1] + t*Math.sqrt(L2); } }
    const [tx, ty] = tangent(l, bs), dot = tx*dx + ty*dy;
    if (Math.abs(dot) < .2 || (l.oneway && dot < .2)) continue;
    all.push([l, bs, bd]); }
  all.sort((a, b) => a[2] - b[2]);
  if (!all.length || all[0][2] > 60) return [];      // the waypoint is not on any built street yet
  return all.filter(a => a[2] < all[0][2] + 6);
}
/* Dijkstra over (line, direction) from the lines under one waypoint to the lines under the next. Line ends link as the traffic
   graph links them, and also across gaps of up to 75 m (the data has a few at squares and junctions), at a price; a line that
   strays from the straight corridor between the two waypoints costs more the further it strays. */
function findLeg(out, srcs, dsts, A, B){
  const lines = out.lines, pq = [], seen = new Set();
  const push = (c, li, dr, s0, path) => { let i = pq.length; pq.push([c, li, dr, s0, path]); while (i > 0){ const p = (i - 1) >> 1; if (pq[p][0] <= pq[i][0]) break; [pq[p], pq[i]] = [pq[i], pq[p]]; i = p; } };
  const pop = () => { const top = pq[0], last = pq.pop(); if (pq.length){ pq[0] = last; let i = 0; for (;;){ const l = 2*i + 1, r = l + 1; let m = i; if (l < pq.length && pq[l][0] < pq[m][0]) m = l; if (r < pq.length && pq[r][0] < pq[m][0]) m = r; if (m === i) break; [pq[m], pq[i]] = [pq[i], pq[m]]; i = m; } } return top; };
  const stray = l => { const m = l.pts[l.pts.length >> 1], d = segd(m[0], m[1], A[0], A[1], B[0], B[1]); return l.L*Math.max(0, d - 35)/25; };
  for (const [l, s] of srcs) for (const dr of [1, -1]){ if (l.oneway && dr < 0) continue; push(0, l.i, dr, s, [[l.i, dr]]); }
  let guard = 0;
  while (pq.length && guard++ < 20000){
    const [c, li, dr, s0, path] = pop(), l = lines[li];
    if (dsts.has(li)){ const sd = dsts.get(li); if ((dr > 0 && sd >= s0 - 1) || (dr < 0 && sd <= s0 + 1)) return { path, sd }; }
    const key = li*2 + (dr > 0 ? 1 : 0); if (seen.has(key)) continue; seen.add(key);
    const rem = dr > 0 ? l.L - s0 : s0, p = l.pts[dr > 0 ? l.pts.length - 1 : 0];
    const base = out.next.get(key) || [], cand = base.map(([lj, st]) => [lj, st, 0]);
    for (const [q, lj, st] of out.ends){ if (lj === li) continue; const d = Math.hypot(q[0]-p[0], q[1]-p[1]); if (d < 75 && !base.some(b => b[0] === lj && b[1] === st)) cand.push([lj, st, 40 + d]); }
    for (const [lj, st, pen] of cand){ const l2 = lines[lj]; if (l2.cls !== 0 || (!st && l2.oneway)) continue;
      const k2 = lj*2 + (st ? 1 : 0); if (seen.has(k2)) continue;
      push(c + rem + pen + stray(l2), lj, st ? 1 : -1, st ? 0 : l2.L, path.concat([[lj, st ? 1 : -1]])); }
  }
  return null;
}
/* the whole way as one polyline (map metres), with the distance along it at every corner. Waypoints that lie on no built
   street are skipped; where two neighbouring waypoints cannot be joined the way is cut there and the vehicles run the
   longer piece (the rest of the line is outside the map for now). */
function trace(out, way){
  const lines = out.lines, dirs = way.map((w, k) => { const a = way[Math.max(0, k - 1)], b = way[Math.min(way.length - 1, k + 1)]; return [b[0]-a[0], b[1]-a[1]]; });
  const snaps = way.map((w, k) => snap(lines, w[0], w[1], dirs[k][0], dirs[k][1])).map((s, k) => ({ s, w:way[k] })).filter(o => o.s.length);
  if (snaps.length < 2) return null;
  const pieces = []; let cur = { nodes:[], s0:snaps[0].s[0][1], s1:0 }, srcs = snaps[0].s.map(([l, s]) => [l, s]);
  for (let k = 1; k < snaps.length; k++){
    const dst = new Map(snaps[k].s.map(([l, s]) => [l.i, s]));
    const leg = findLeg(out, srcs, dst, snaps[k-1].w, snaps[k].w);
    if (!leg){ if (cur.nodes.length) pieces.push(cur); cur = { nodes:[], s0:snaps[k].s[0][1], s1:0 }; srcs = snaps[k].s.map(([l, s]) => [l, s]); continue; }
    const p = cur.nodes.length && leg.path[0][0] === cur.nodes[cur.nodes.length-1][0] && leg.path[0][1] === cur.nodes[cur.nodes.length-1][1] ? leg.path.slice(1) : leg.path;
    cur.nodes.push(...p); cur.s1 = leg.sd; srcs = [[lines[leg.path[leg.path.length-1][0]], leg.sd]];
  }
  if (cur.nodes.length) pieces.push(cur);
  if (!pieces.length) return null;
  const best = pieces.reduce((a, b) => (b.nodes.reduce((s, [li]) => s + lines[li].L, 0) > a.nodes.reduce((s, [li]) => s + lines[li].L, 0) ? b : a));
  // the polyline: the first line from its snap point, the last up to its snap point; lane offset to the right as the traffic drives
  const pts = [];
  best.nodes.forEach(([li, dr], n) => { const l = lines[li], from = n === 0 ? best.s0 : (dr > 0 ? 0 : l.L), to = n === best.nodes.length - 1 ? best.s1 : (dr > 0 ? l.L : 0);
    // lane 99: laneOff keeps it to the kerb lane, where buses drive and stop
    const off = out.laneOff(l, dr, 99), lo = Math.min(from, to), hi = Math.max(from, to), seq = [];
    const at = s => { let j = 1; while (j < l.cum.length - 1 && l.cum[j] < s) j++; const a = l.pts[j-1], b = l.pts[j], seg = l.cum[j] - l.cum[j-1] || 1, t = (s - l.cum[j-1])/seg, ux = (b[0]-a[0])/seg, uy = (b[1]-a[1])/seg;
      return [a[0] + (b[0]-a[0])*t + uy*dr*off, a[1] + (b[1]-a[1])*t - ux*dr*off]; };
    seq.push(at(lo)); l.cum.forEach((c, j) => { if (c > lo + .5 && c < hi - .5) seq.push(at(c)); }); seq.push(at(hi));
    if (dr < 0) seq.reverse();
    for (const q of seq){ const last = pts[pts.length-1]; if (!last || Math.hypot(q[0]-last[0], q[1]-last[1]) > 1.5) pts.push(q); } });
  // soften the corners a little: a vehicle 12 m long does not turn on a point
  const sm = [pts[0]]; for (let i=1;i<pts.length-1;i++){ const a = pts[i-1], b = pts[i], c = pts[i+1]; sm.push([(a[0] + 2*b[0] + c[0])/4, (a[1] + 2*b[1] + c[1])/4]); } sm.push(pts[pts.length-1]);
  const cum = [0]; for (let i=1;i<sm.length;i++) cum.push(cum[i-1] + Math.hypot(sm[i][0]-sm[i-1][0], sm[i][1]-sm[i-1][1]));
  return { pts:sm, cum, L:cum[cum.length-1] };
}
/* the stops this way pauses at: the map's stops that stand on its right-hand kerb */
function stopsAlong(path, stops){
  const out = [];
  for (const [sx, sy] of stops){ let bd = 1e9, bs = 0, side = 0;
    for (let j=1;j<path.pts.length;j++){ const a = path.pts[j-1], b = path.pts[j], dx = b[0]-a[0], dy = b[1]-a[1], L2 = dx*dx + dy*dy || 1, t = Math.max(0, Math.min(1, ((sx-a[0])*dx + (sy-a[1])*dy)/L2)), d = Math.hypot(a[0] + dx*t - sx, a[1] + dy*t - sy);
      if (d < bd){ bd = d; bs = path.cum[j-1] + t*Math.sqrt(L2); side = (sx-a[0])*dy - (sy-a[1])*dx; } }
    if (bd < 22 && side > 0 && bs > 20 && bs < path.L - 20){ const nm = NAMED.find(n => Math.hypot(n[0]-sx, n[1]-sy) < 130); out.push({ s:bs, x:sx, y:sy, name:nm ? nm[2] : null }); } }
  out.sort((a, b) => a.s - b.s);
  // two stops within 90 m (the pair at a square) are one stop
  return out.filter((st, i) => !(i && st.s - out[i-1].s < 90));
}
/* where along the way a vehicle is, tau seconds after leaving the start: steady speed between stops, with a gentle start
   and a gentle stop, and DWELL seconds standing at each */
function along(path, stops, speed, tau){
  let s0 = 0, t0 = 0;
  for (let k = 0; k <= stops.length; k++){
    const s1 = k < stops.length ? stops[k].s : path.L, T = (s1 - s0)/speed;
    if (tau < t0 + T){ const u = (tau - t0)/T, r = .22, vp = 1/(1 - r); let f;      // trapezoid: ramps over the first and last 22% of the run
      if (u < r) f = vp*u*u/(2*r); else if (u < 1 - r) f = vp*(r/2 + (u - r)); else { const w = 1 - u; f = 1 - vp*w*w/(2*r); }
      return { s:s0 + (s1 - s0)*f, stop:-1, next:k }; }
    t0 += T; if (k === stops.length) break;
    if (tau < t0 + DWELL) return { s:s1, stop:k, next:k + 1 };
    t0 += DWELL; s0 = s1;
  }
  return { s:path.L, stop:-1, next:stops.length, done:true };
}
const minskSec = (date = new Date()) => ((date.getTime()/1000 + 3*3600) % 86400 + 86400) % 86400;      // seconds since midnight in Minsk (UTC+3 all year)

function signTexture(id, dest){
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 40; const c = cv.getContext('2d');
  c.fillStyle = '#1a1c1e'; c.fillRect(0, 0, 256, 40);
  c.fillStyle = '#ffb21a'; c.font = 'bold 34px "Unbounded", "Arial Narrow", sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(id, 8, 21);
  c.font = 'bold 15px sans-serif'; c.textAlign = 'right'; c.fillText(dest, 250, 21);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ctx: { trf (the traffic built by traffic.js, whose street graph and stops are reused), D, P, lang } */
/* InstancedMesh tests a click against a bounding sphere computed once; these vehicles move, so it is set to cover the map */
const ALL = new THREE.Sphere(new THREE.Vector3(), 1e6);
export function pickable(im){ im.boundingSphere = ALL; return im; }

/* style: the map's own marker look, the same pin, ring, bob and pulse as the writers', residents' and music markers
   (index.html passes its pin and ring textures, its house check and whether motion is reduced) */
const PIN = .75;      // the vehicles' pins are drawn at this share of the people's pins (about half the old round badge)
export function buildRoutes({ trf, D, P, camera, lang = 'be', style }){
  const group = new THREE.Group(), list = [], pick = [], out = { group, list, pick, riding:null };
  const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), far = new THREE.Matrix4().makeScale(0, 0, 0);
  /* a trolleybus raises its poles only under the wires; Independence Avenue has had none since 2002, so the 22 runs it on its
     batteries with the poles lowered onto the roof. Two meshes: one with the poles up, one with them down */
  const geo = { bus:cityVehicle([.95,.77,.1], false), trolley:cityVehicle([.62,.8,.27], true), trolleyDown:cityVehicle([.62,.8,.27], true, 12, false, true), artic:articulatedVehicle([.95,.77,.1]) };
  const wg = new Map(), wk = (x, y) => Math.floor(x/12) + ',' + Math.floor(y/12);
  for (const tw of (D.twires || [])){ const c = tw[2]; for (let i=0;i+3<c.length;i+=2){ const n = Math.max(1, Math.ceil(Math.hypot(c[i+2]-c[i], c[i+3]-c[i+1])/4));
    for (let j=0;j<=n;j++){ const x = c[i] + (c[i+2]-c[i])*j/n, y = c[i+1] + (c[i+3]-c[i+1])*j/n, k = wk(x, y); if (!wg.has(k)) wg.set(k, []); wg.get(k).push(x, y); } } }
  const underWire = (x, y) => { const gx = Math.floor(x/12), gy = Math.floor(y/12);
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++){ const arr = wg.get((gx+a) + ',' + (gy+b)); if (arr) for (let i=0;i<arr.length;i+=2) if ((arr[i]-x)**2 + (arr[i+1]-y)**2 < 144) return true; } return false; };
  const stops = (D.stops || []).map(s => [s[0], s[1]]);
  for (const R of ROUTES) R.ways.forEach((way, di) => {
    const path = trace(trf, way); if (!path || path.L < 300) return;
    const st = stopsAlong(path, stops), cycle = path.L/R.speed + st.length*DWELL, n = Math.max(1, Math.ceil(cycle/R.headway) + 1);
    const line = { R, di, path, stops:st, cycle, n, to:R.ends[di] };
    const mat = tintWhiteOnly(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.5, metalness:.05, envMapIntensity:.4 }));
    const im = pickable(new THREE.InstancedMesh(R.artic ? geo.artic.front : geo[R.kind], mat, n)); im.castShadow = false; im.frustumCulled = false; im.userData.anim = true; im.userData.line = line;
    const col = new THREE.Color(R.color); for (let i=0;i<n;i++){ im.setColorAt(i, col); im.setMatrixAt(i, far); }
    if (R.artic){      // the trailer and the bellows: two more meshes, placed each frame behind the front section
      for (const k of ['rear', 'bellows']){ const m = pickable(new THREE.InstancedMesh(geo.artic[k], mat, n)); m.castShadow = false; m.frustumCulled = false; m.userData.anim = true; m.userData.line = line;
        for (let i=0;i<n;i++){ m.setColorAt(i, col); m.setMatrixAt(i, far); } line[k] = m; group.add(m); pick.push(m); } }
    if (R.kind === 'trolley'){ const dn = pickable(new THREE.InstancedMesh(geo.trolleyDown, mat, n)); dn.castShadow = false; dn.frustumCulled = false; dn.userData.anim = true; dn.userData.line = line;
      for (let i=0;i<n;i++){ dn.setColorAt(i, col); dn.setMatrixAt(i, far); } line.dn = dn; group.add(dn); pick.push(dn);
      // where along the way the wires are: one flag every 5 m
      line.wired = []; for (let s0 = 0; s0 <= path.L; s0 += 5){ let j = 1; while (j < path.cum.length - 1 && path.cum[j] < s0) j++; const a = path.pts[j-1], b = path.pts[j], t = (s0 - path.cum[j-1])/((path.cum[j] - path.cum[j-1]) || 1); line.wired.push(underWire(a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)); } }
    // the route number over the windscreen and on the back, as the display shows it
    const tex = signTexture(R.id, R.ends[di][lang] || R.ends[di].be), sg = new THREE.PlaneGeometry(2.0, .3), sm = new THREE.MeshBasicMaterial({ map:tex, toneMapped:false });
    const front = new THREE.InstancedMesh(sg, sm, n), back = new THREE.InstancedMesh(sg, sm, n); front.frustumCulled = back.frustumCulled = false;
    line.im = im; line.front = front; line.back = back; line.tex = tex; line.vs = [];
    const dark = R.kind === 'bus' ? '#b58a12' : '#5f8a1e';      // the pin a shade darker than the vehicle, so the white number reads
    const pinMap = style.pin(dark, R.id, R.id.length > 2 ? 50 : 66, 64), ringMap = style.ring(dark);
    for (let i=0;i<n;i++){ const v = { line, i, on:false, x:0, y:0, h:0, s:0, stop:-1, next:0, ph:Math.random()*6.28, a:0 };
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:pinMap, depthTest:false, transparent:true, fog:false })); sp.center.set(.5, 0); sp.visible = false; sp.renderOrder = 5; sp.userData.veh = v;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map:ringMap, depthTest:false, transparent:true, fog:false })); halo.renderOrder = 4; halo.visible = false;
      v.badge = sp; v.halo = halo; group.add(sp, halo); pick.push(sp);
      line.vs.push(v); }
    group.add(im, front, back); pick.push(im); list.push(line); });
  out.setLang = l => { for (const line of list){ line.tex.dispose(); line.tex = signTexture(line.R.id, line.to[l] || line.to.be); line.front.material.map = line.tex; line.front.material.needsUpdate = true; } };
  let FRONT = new THREE.Matrix4().makeTranslation(0, 2.86, 6.07), BACK = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 2.86, -6.07), toy = false;
  // the cartoon look draws stubby toy buses, as traffic.js does; the route vehicles follow suit
  out.setToy = on => { on = !!on; if (on === toy) return; toy = on;
    if (on && !geo.busToy){ geo.busToy = cityVehicle([.95,.77,.1], false, 8.6, true); geo.trolleyToy = cityVehicle([.62,.8,.27], true, 8.6, true); geo.trolleyDownToy = cityVehicle([.62,.8,.27], true, 8.6, true, true); }
    const h = on ? 4.37 : 6.07; FRONT = new THREE.Matrix4().makeTranslation(0, 2.86, h); BACK = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 2.86, -h);
    if (on && !geo.articToy) geo.articToy = articulatedVehicle([.95,.77,.1], true);
    for (const line of list){ if (line.R.artic){ const A = geo[on ? 'articToy' : 'artic']; line.im.geometry = A.front; line.rear.geometry = A.rear; line.bellows.geometry = A.bellows; continue; }
      line.im.geometry = geo[line.R.kind + (on ? 'Toy' : '')]; if (line.dn) line.dn.geometry = geo['trolleyDown' + (on ? 'Toy' : '')]; } };
  /* place every vehicle for this moment; dt is only used to smooth the heading */
  out.shift = 0; out.badges = true; out.inside = null;      // milliseconds added to the clock (for trying the lines at another hour)
  out.tick = (date = new Date(), dt = .016) => {
    const now = minskSec(out.shift ? new Date(date.getTime() + out.shift) : date);
    for (const line of list){ const { R, path, stops:st, cycle, n } = line; let any = false;
      for (let i=0;i<n;i++){ const v = line.vs[i];
        // departures leave the start every headway, the timetable's slots counted from midnight; slot i is the one this
        // vehicle is on, chosen so that the n vehicles of the line cover the running cycle between them
        const slotNow = Math.floor(now/R.headway), slot = slotNow - ((slotNow - i) % n + n) % n, dep = slot*R.headway, tau = now - dep;
        const depDay = ((dep % 86400) + 86400) % 86400, inService = depDay >= FIRST || depDay <= LAST - 86400;
        if (!inService || tau < 0 || tau >= cycle){ v.badge.visible = v.halo.visible = false; v.a = 0; if (v.on){ v.on = false; line.im.setMatrixAt(i, far); line.dn?.setMatrixAt(i, far); line.rear?.setMatrixAt(i, far); line.bellows?.setMatrixAt(i, far); line.front.setMatrixAt(i, far); line.back.setMatrixAt(i, far); any = true; if (out.riding === v) out.riding = null; } continue; }
        const a = along(path, st, R.speed, tau); v.s = a.s; v.stop = a.stop; v.next = a.next;
        let j = 1; while (j < path.cum.length - 1 && path.cum[j] < a.s) j++;
        const p0 = path.pts[j-1], p1 = path.pts[j], seg = path.cum[j] - path.cum[j-1] || 1, t = (a.s - path.cum[j-1])/seg;
        const x = p0[0] + (p1[0]-p0[0])*t, y = p0[1] + (p1[1]-p0[1])*t, head = Math.atan2(p1[0]-p0[0], -(p1[1]-p0[1]));
        if (!v.on){ v.h = head; v.on = true; } else { let dh = head - v.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); v.h += dh*Math.min(1, dt*4); }
        v.x = x; v.y = y; v.tau = tau;
        // the pin over the roof, as the people's pins: it bobs, beats and sends out a ring, and fades behind a house
        const sp = v.badge, halo = v.halo, sec = performance.now()/1000, roof = toy ? 4.6 : 4.2; sp.position.copy(P(x, y, roof));
        const cd = camera.position.distanceTo(sp.position), k = THREE.MathUtils.clamp(cd*.036, 1.3, 12)*PIN, calm = style.calm;
        if (!(v.occT > sec)){ v.hid = style.hidden(x, sp.position.y, y); v.occT = sec + .25 + Math.random()*.1; }      // the house check, four times a second
        const want = out.badges && out.riding !== v && cd > 20 && cd < 2600 && !v.hid;
        v.a = THREE.MathUtils.clamp(v.a + (want ? .14 : -.14), 0, 1);
        sp.material.opacity = v.a; sp.visible = v.a > .02;
        const beat = calm ? 1 : 1 + .05*Math.sin(sec*4.4 + v.ph);
        sp.position.y += calm ? 0 : .35 + Math.sin(sec*2.2 + v.ph)*.05*k/PIN;
        sp.scale.set(k*.8*beat, k*beat, 1);
        const u = (sec*.7 + v.ph) % 1; halo.visible = sp.visible && !calm;
        halo.position.set(sp.position.x, sp.position.y + k*.625, sp.position.z); halo.scale.setScalar(k*.78*(.95 + u*.9)); halo.material.opacity = (1 - u)*.75*v.a;
        const sc = toy ? 1.12 : 1;
        q.setFromAxisAngle(Y, v.h); M.compose(P(x, y, .05), q, one.setScalar(sc));
        if (R.artic){      // an articulated bus: the front section here, the joint behind it on the street, the trailer pulled along from the joint
          const A = geo[toy ? 'articToy' : 'artic'], h1 = A.L1/2*sc, g2 = A.gap/2*sc, h2 = A.L2/2*sc;
          const J = pointAt(path, a.s - h1 - g2), T2 = pointAt(path, a.s - h1 - 2*g2 - 2*h2), hj = Math.atan2(J[0] - T2[0], -(J[1] - T2[1]));
          const ux = Math.sin(hj), uy = -Math.cos(hj), tx = J[0] - ux*(g2 + h2), ty = J[1] - uy*(g2 + h2);
          q.setFromAxisAngle(Y, hj); M3.compose(P(tx, ty, .05), q, one.setScalar(sc)); line.rear.setMatrixAt(i, M3);
          let dh = hj - v.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); q.setFromAxisAngle(Y, v.h + dh/2); M2.compose(P(J[0], J[1], .05), q, one.setScalar(sc)); line.bellows.setMatrixAt(i, M2);
          line.im.setMatrixAt(i, M); line.front.setMatrixAt(i, M2.multiplyMatrices(M, A.FRONT ??= new THREE.Matrix4().makeTranslation(0, 2.86, A.L1/2 + .02)));
          line.back.setMatrixAt(i, M2.multiplyMatrices(M3, A.BACK ??= new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 2.86, -A.L2/2 - .02)));
          if (out.inside === v){ line.im.setMatrixAt(i, far); line.front.setMatrixAt(i, far); }      // the driver's cab is drawn instead (cab.js)
          v.rear = h1 + 2*g2 + 2*h2; any = true; continue; }
        const up = !line.dn || line.wired[Math.min(line.wired.length - 1, Math.round(a.s/5))];
        (up ? line.im : line.dn).setMatrixAt(i, M); if (line.dn) (up ? line.dn : line.im).setMatrixAt(i, far); line.front.setMatrixAt(i, M2.multiplyMatrices(M, FRONT)); line.back.setMatrixAt(i, M2.multiplyMatrices(M, BACK));
        if (out.inside === v) for (const m of [line.im, line.dn, line.front, line.back]) m?.setMatrixAt(i, far);
        any = true; }
      if (any){ line.im.instanceMatrix.needsUpdate = true; if (line.dn) line.dn.instanceMatrix.needsUpdate = true; if (line.rear){ line.rear.instanceMatrix.needsUpdate = true; line.bellows.instanceMatrix.needsUpdate = true; }
        line.front.instanceMatrix.needsUpdate = true; line.back.instanceMatrix.needsUpdate = true; } }
  };
  /* the distance from a vehicle's middle to its nose, in the look now shown */
  out.nose = v => v.line.R.artic ? geo[toy ? 'articToy' : 'artic'].L1/2*(toy ? 1.12 : 1) : toy ? 4.3*1.12 : 6;
  out.blockers = () => { const b = []; for (const line of list) for (const v of line.vs) if (v.on) b.push(v); return b; };      // for traffic.js: cars keep out of their way
  out.vehicleAt = (mesh, i) => mesh.userData.line ? mesh.userData.line.vs[i] : null;
  out.nextStop = v => { const st = v.line.stops; for (let k = Math.max(0, v.next); k < st.length; k++) if (st[k].name) return { ...st[k], here:v.stop === k }; return null; };
  out.atStop = v => v.stop >= 0 ? v.line.stops[v.stop] : null;
  /* the vehicle in service nearest a point (of a kind, if given); when none runs now, the seconds until the next one starts */
  out.nearest = (x, y, kind) => { let best = null, bd = 1e18;
    for (const line of list){ if (kind && line.R.kind !== kind) continue; for (const v of line.vs){ if (!v.on) continue; const d = (v.x - x)**2 + (v.y - y)**2; if (d < bd){ bd = d; best = v; } } }
    return best; };
  out.wait = (date = new Date(), only = null) => { const now = minskSec(out.shift ? new Date(date.getTime() + out.shift) : date); let w = 1e9;
    for (const line of list){ if (only && line !== only) continue; const t = Math.ceil(now/line.R.headway)*line.R.headway, d = ((t % 86400) + 86400) % 86400;
      const start = (d >= FIRST || d <= LAST - 86400) ? t : Math.ceil(now/86400)*86400 + FIRST - (now >= FIRST ? 0 : 86400);
      w = Math.min(w, start - now); }
    return w; };
  return out;
}
