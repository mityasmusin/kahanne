/* The driver's cab, for rides on the timetabled lines (routes.js): the view from the driver's seat, with the dashboard,
   the wheel, the windscreen, the front door and the passenger saloon behind.
   Two interiors, drawn by hand after photographs of the real vehicles:
     bus      MAZ-105: a windscreen in two halves, a black dashboard in three panels that wraps round the driver (speed and
              revolutions in the middle with three small gauges either side and two rows of warning lamps over them, rocker
              switches on the two side panels), a two-spoke wheel; orange handrails, brown seats, and the concertina at the end
     trolley  AKSM-321: one wide windscreen, a rounded black dashboard with the big 0 to 120 speedometer between two double
              gauges, a row of lamps, a red button and blue-lit rockers, the voltmeter and a rotary switch on the left panel;
              yellow handrails, grey seats, pale blue door frames
   Frame: the origin is on the ground under the nose, x to the driver's left, y up, z forward; metres. */
import * as THREE from 'three';
import { paint } from './traffic.js';

const UP = new THREE.Vector3(0, 1, 0), hex = c => new THREE.Color(c).toArray();      // vertex colours are linear

function canvasTex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/* dials run from lower left round to lower right, 270 degrees */
const A0 = Math.PI*.75, SW = Math.PI*1.5;
function dial(g, x, y, r, max, step, unit){
  g.fillStyle = '#5c6066'; g.beginPath(); g.arc(x, y, r*1.09, 0, 7); g.fill(); g.fillStyle = '#0b0c0e'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = g.fillStyle = '#eef0ee'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = Math.round(max/step)*2; for (let i=0;i<=n;i++){ const a = A0 + SW*i/n, big = i % 2 === 0; g.lineWidth = big ? r*.035 : r*.018; g.beginPath();
    g.moveTo(x + Math.cos(a)*r*.92, y + Math.sin(a)*r*.92); g.lineTo(x + Math.cos(a)*r*(big ? .78 : .84), y + Math.sin(a)*r*(big ? .78 : .84)); g.stroke();
    if (big && r > 40){ g.font = `600 ${r*.17}px sans-serif`; g.fillText(String(i/2*step), x + Math.cos(a)*r*.61, y + Math.sin(a)*r*.61); } }
  if (unit){ g.font = `${r*.14}px sans-serif`; g.fillText(unit, x, y - r*.27); } }
function small(g, x, y, r, a){      // a little gauge with its own painted needle
  g.fillStyle = '#5c6066'; g.beginPath(); g.arc(x, y, r*1.14, 0, 7); g.fill(); g.fillStyle = '#0b0c0e'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = '#eef0ee'; g.lineWidth = r*.07; for (let i=0;i<=6;i++){ const b = Math.PI*(1.15 + .7*i/6); g.beginPath(); g.moveTo(x + Math.cos(b)*r*.85, y + r*.2 + Math.sin(b)*r*.85); g.lineTo(x + Math.cos(b)*r*.65, y + r*.2 + Math.sin(b)*r*.65); g.stroke(); }
  g.strokeStyle = '#f08a3a'; g.lineWidth = r*.09; g.beginPath(); g.moveTo(x, y + r*.3); g.lineTo(x + Math.cos(a)*r*.62, y + r*.3 + Math.sin(a)*r*.62); g.stroke(); }
function rocker(g, x, y, w, h, lit, col = '#7ec4ff'){ g.fillStyle = '#4a4d52'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#17181b'; g.fillRect(x, y, w, h); g.fillStyle = '#2c2e33'; g.fillRect(x, y, w, h*.45);
  g.fillStyle = lit ? col : '#8d9298'; g.fillRect(x + w*.3, y + h*.62, w*.4, h*.14); }
function plate(g, w, h){ g.fillStyle = '#222428'; g.fillRect(0, 0, w, h); for (let i=0;i<w*h/90;i++){ g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.16)'; g.fillRect((i*97.3) % w, (i*53.7) % h, 2, 2); }
  g.fillStyle = '#6a6e74'; for (const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]){ g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }

export function buildCab(kind, LS = 9){
  const bus = kind === 'bus', g = new THREE.Group(), parts = [], glass = [];
  const DASH = 0x2a2c31, TRIM = 0x3a3d43, WALL = bus ? 0xb9bcbc : 0xc9cbc6, CEIL = 0xe9e8e2, FLOOR = bus ? 0x6f7475 : 0x55585b, FRAME = 0x1d1f22, RAIL = bus ? 0xe8662a : 0xf0c31e,
    SEAT = bus ? 0x9a6a58 : 0x74747e, SHELL = 0x26272b, DOOR = bus ? 0x2f3236 : 0x9fc3d1;
  const put = (geo, c) => { parts.push([geo.index ? geo.toNonIndexed() : geo, hex(c)]); };
  const box = (x0, x1, y0, y1, z0, z1, c) => { const b = new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)); b.translate((x0 + x1)/2, (y0 + y1)/2, (z0 + z1)/2); put(b, c); };
  const q = new THREE.Quaternion(), d = new THREE.Vector3();
  const rod = (a, b, r, c, n = 8) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(), t = new THREE.CylinderGeometry(r, r, L, n); q.setFromUnitVectors(UP, d.normalize()); t.applyQuaternion(q); t.translate((a[0] + b[0])/2, (a[1] + b[1])/2, (a[2] + b[2])/2); put(t, c); };
  const W = 1.24, FL = .36, SILL = 1.12, TOP = 2.46, CE = 2.68, EYE = new THREE.Vector3(.6, 1.98, -1.5);

  /* ---- shell: floor, ceiling with its light strips, walls, window posts ---- */
  box(-W, W, FL - .08, FL, -LS, 0, FLOOR); box(-W, W, CE, CE + .06, -LS, 0, CEIL);
  for (const s of [-1, 1]){ box(s*.62, s*.8, CE - .03, CE, -LS + .3, -2.4, 0xfffdf2);                    // light strips
    box(s*W, s*(W - .2), TOP + .02, CE, -LS, -.12, CEIL); }                                             // coves over the windows
  const side = (s, z0, z1) => { box(s*W, s*(W - .05), FL, SILL, z0, z1, WALL); box(s*W, s*(W - .07), SILL - .03, SILL + .02, z0, z1, TRIM); };
  side(1, -LS, -.05); side(-1, -LS, -1.55);
  const post = (s, z, w = .09) => box(s*W, s*(W - .06), SILL, TOP + .05, z - w/2, z + w/2, FRAME);
  for (const s of [-1, 1]) for (let z = -2.25; z > -LS; z -= 1.45){ post(s, z); box(s*W, s*(W - .03), 2.1, 2.13, z - 1.45 < -LS ? -LS : z - 1.45, z, FRAME); }   // and the bar under the opening lights
  // the front: corner pillars, the panel under the glass, the header over it
  for (const s of [-1, 1]){ rod([s*W, .9, -.02], [s*(W - .03), CE, -.1], .055, FRAME); box(s*W, s*(W - .1), FL, 1.02, -.1, .02, TRIM); }
  box(-W, W, FL, .98, -.06, .02, TRIM); box(-W, W, .96, 1.02, -.1, .04, FRAME); box(-W, W, 2.5, CE, -.36, .0, 0x8f9394); box(-W, W, 2.47, 2.52, -.38, .02, FRAME);
  if (bus) box(-.028, .028, 1.0, 2.5, -.03, .03, FRAME);                                                // the MAZ's windscreen is in two halves
  glass.push([new THREE.PlaneGeometry(2*W, 1.5).translate(0, 1.76, .01), 1]);
  // wipers, parked low on the outside of the glass
  for (const [x, k] of bus ? [[.25, 1], [-.95, 1]] : [[.15, 1], [-.15, -1]]){ rod([x, 1.0, .05], [x + k*.5, 1.12, .05], .011, 0x111214, 6); rod([x + k*.12, 1.08, .05], [x + k*.9, 1.13, .05], .009, 0x111214, 6); }
  // sun blind over the driver, the inside mirror over the middle, a small lamp
  box(.1, 1.14, 2.3, 2.47, -.13, -.115, 0x3a3f46); rod([.1, 2.3, -.12], [1.14, 2.3, -.12], .012, 0x15161a);
  box(-.2, .1, 2.27, 2.42, -.2, -.17, 0x17181b); box(-.19, .09, 2.28, 2.41, -.205, -.2, 0xaebfca); rod([-.05, 2.42, -.18], [-.05, 2.5, -.18], .01, 0x17181b);
  // outside mirrors on their arms
  for (const s of [-1, 1]){ rod([s*1.24, 2.5, .04], [s*1.5, 2.5, .3], .018, 0x17181b); rod([s*1.5, 2.5, .3], [s*1.5, 1.75, .3], .018, 0x17181b);
    const m = new THREE.BoxGeometry(.24, .44, .06); m.rotateY(-s*.25); m.translate(s*1.5, 2.12, .3); put(m, 0x17181b); const f = new THREE.BoxGeometry(.2, .4, .01); f.translate(0, 0, -.034); f.rotateY(-s*.25); f.translate(s*1.5, 2.12, .3); put(f, 0xa9c3d6); }

  /* ---- the front door on the right: two glazed leaves, with handrails ---- */
  for (const [z0, z1] of [[-.14, -.82], [-.86, -1.54]]){ const x = -W + .02; for (const z of [z0, z1]) box(x - .02, x + .03, FL, 2.46, z - .035, z + .035, DOOR);
    box(x - .02, x + .03, FL, .5, z1, z0, DOOR); box(x - .02, x + .03, 2.38, 2.46, z1, z0, DOOR); rod([x + .08, .95, (z0 + z1)/2 + .24], [x + .08, 1.65, (z0 + z1)/2 + .24], .016, RAIL); }
  box(-W, -W + .1, 2.46, CE, -1.6, -.1, 0x8f9394);

  /* ---- the driver's place: a raised floor, a low gate, the seat, the partition behind ---- */
  box(.02, W, FL, .56, -2.15, -.05, 0x3b3d40); box(.0, .05, .56, 1.2, -2.15, -1.0, WALL); rod([.025, 1.22, -2.15], [.025, 1.22, -1.0], .018, RAIL);
  box(.0, W, .56, 1.25, -2.22, -2.17, WALL); box(.0, .06, 1.25, CE, -2.24, -2.16, FRAME); box(.0, W, 1.24, 1.29, -2.23, -2.16, FRAME); glass.push([new THREE.PlaneGeometry(W - .05, 1.35).translate(W/2, 1.98, -2.19), 1]);
  { const S = bus ? 0x3a3d44 : 0x6c6a70; box(.36, .84, .56, .82, -1.95, -1.4, 0x202226); box(.35, .85, .98, 1.1, -1.98, -1.38, S); box(.36, .84, 1.1, 1.86, -2.12, -1.99, S); box(.47, .73, 1.88, 2.06, -2.12, -2.02, S); }      // it stands behind the eye: seen on looking round
  box(W - .06, W, SILL, TOP, -1.78, -1.7, FRAME); box(W - .05, W - .02, SILL, TOP, -.98, -.94, FRAME); rod([W - .06, SILL + .03, -1.7], [W - .06, SILL + .03, -.1], .012, FRAME);      // the driver's sliding window

  /* ---- the dashboard ---- */
  const dashTop = 1.2; box(.04, W - .03, .56, dashTop, -.5, -.05, DASH);
  { const cowl = new THREE.CylinderGeometry(.5, .56, .08, 24, 1, false, -Math.PI/2, Math.PI); cowl.scale(1.12, 1, bus ? .72 : .95); cowl.translate(.6, dashTop + .02, -.5); put(cowl, DASH); }
  if (bus) box(-.95, .04, .56, 1.0, -.4, -.05, TRIM); else { box(-.95, .04, .56, .98, -.5, -.05, DASH); box(-.45, .02, .7, 1.04, -.95, -.3, 0x2b2e33); box(-.4, -.02, 1.04, 1.045, -.85, -.5, 0xdfe6ea); }      // the shelf to the right (on the trolleybus, a desk with the run card on it)
  const panel = (x, y, z, w, h, tex, turn = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); p.lookAt(EYE.x + (x - EYE.x)*(1 - turn), EYE.y + .25, EYE.z); g.add(p);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + .035, h + .035, .14), new THREE.MeshLambertMaterial({ color:DASH })); back.position.z = -.074; p.add(back);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map:tex, emissive:0xffffff, emissiveMap:tex, emissiveIntensity:.35 })); p.add(f); return p; };
  const needles = [];
  const needle = (p, x, y, r, c = 0xff8a2a) => { const n = new THREE.Group(); n.position.set(x, y, .006); const geo = new THREE.PlaneGeometry(r*.9, r*.07); geo.translate(r*.33, 0, 0);
    n.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color:c }))); const hub = new THREE.Mesh(new THREE.CircleGeometry(r*.12, 14), new THREE.MeshBasicMaterial({ color:0x2a2c30 })); hub.position.z = .001; n.add(hub); p.add(n); needles.push(n); return n; };
  if (bus){
    const pw = .56, ph = .26, C = canvasTex(1120, 520, (c, w, h) => { plate(c, w, h); dial(c, 425, 300, 165, 120, 20, 'km/h'); dial(c, 745, 315, 135, 30, 5, 'x100');
      for (let i=0;i<3;i++){ small(c, 125, 130 + i*135, 52, -1.9 + i*.5); small(c, 985, 130 + i*135, 52, -1.2 - i*.4); }
      const on = { 3:'#ffb638', 9:'#6fdc6a', 17:'#6fb2ff' }; for (let r=0;r<2;r++) for (let i=0;i<13;i++){ const k = r*13 + i; c.fillStyle = on[k] || '#3d4046'; c.fillRect(250 + i*49, 24 + r*40, 41, 32); } });
    const P = panel(.6, 1.31, -.47, pw, ph, C), at = (x, y) => [(x/1120 - .5)*pw, (.5 - y/520)*ph];
    needle(P, ...at(425, 300), 165/1120*pw); needle(P, ...at(745, 315), 135/1120*pw);
    const rock = (seed, red) => canvasTex(420, 460, (c, w, h) => { plate(c, w, h); for (let r=0;r<4;r++) for (let i=0;i<4;i++){ if (red && r === 0 && i > 2) continue; rocker(c, 46 + i*86, 46 + r*98, 58, 78, (r*4 + i + seed) % 5 === 0, '#ffd27a'); }
      if (red){ c.fillStyle = '#d3202a'; c.beginPath(); c.arc(334, 84, 30, 0, 7); c.fill(); c.fillStyle = '#58d060'; c.beginPath(); c.arc(334, 380, 22, 0, 7); c.fill(); } });
    panel(1.02, 1.3, -.66, .25, .26, rock(1, false), .75); panel(.18, 1.3, -.66, .25, .26, rock(3, true), .75);
  } else {
    const pw = .58, ph = .28, C = canvasTex(1160, 560, (c, w, h) => { plate(c, w, h); dial(c, 580, 285, 185, 120, 20, 'km/h');
      c.fillStyle = '#a8d84a'; c.fillRect(520, 372, 120, 48); c.fillStyle = '#26330a'; c.font = '600 32px monospace'; c.textAlign = 'center'; c.fillText('022047', 580, 398);
      for (const x of [215, 945]){ c.fillStyle = '#5c6066'; c.beginPath(); c.arc(x, 250, 132, 0, 7); c.fill(); c.fillStyle = '#0b0c0e'; c.beginPath(); c.arc(x, 250, 122, 0, 7); c.fill(); small(c, x, 196, 50, -1.1); small(c, x, 306, 50, -1.9); }
      for (let i=0;i<20;i++){ c.fillStyle = i === 4 ? '#6fdc6a' : i === 11 ? '#ffb638' : '#c9ced2'; c.fillRect(215 + i*37, 40, 27, 22); }
      c.fillStyle = '#c4202a'; c.beginPath(); c.arc(95, 455, 34, 0, 7); c.fill(); c.fillStyle = '#4a4d52'; c.beginPath(); c.arc(300, 460, 24, 0, 7); c.fill(); for (let i=0;i<5;i++) rocker(c, 770 + i*74, 420, 54, 90, true); });
    const P = panel(.6, 1.32, -.48, pw, ph, C); needle(P, 0, (.5 - 285/560)*ph, 185/1160*pw);
    const L = canvasTex(400, 480, (c, w, h) => { plate(c, w, h); small(c, 250, 120, 70, -1.3); c.fillStyle = '#f2f2ee'; c.fillRect(190, 220, 120, 130); c.fillStyle = '#17181b'; c.beginPath(); c.arc(250, 285, 44, 0, 7); c.fill(); c.fillStyle = '#c8cbd0'; c.fillRect(245, 246, 10, 40);
      rocker(c, 66, 90, 52, 84, true); rocker(c, 66, 220, 52, 84, true); for (let i=0;i<4;i++) rocker(c, 66 + i*72, 376, 52, 76, i !== 2); });
    panel(1.03, 1.31, -.66, .24, .28, L, .75);
    const R = canvasTex(400, 480, (c, w, h) => { plate(c, w, h); for (let r=0;r<3;r++) for (let i=0;i<4;i++) rocker(c, 50 + i*80, 60 + r*110, 54, 84, (r + i) % 3 !== 0); c.fillStyle = '#2f7d3a'; c.beginPath(); c.arc(110, 425, 26, 0, 7); c.fill(); c.fillStyle = '#c4202a'; c.beginPath(); c.arc(270, 425, 30, 0, 7); c.fill(); });
    panel(.17, 1.31, -.66, .24, .28, R, .75);
  }
  // steering column, stalks and wheel: a big flat bus wheel, tipped towards the driver
  const wheel = new THREE.Group(), turn = new THREE.Group(); wheel.position.set(.6, 1.2, -.86); wheel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, .8, -.6)); wheel.rotateZ(Math.PI); wheel.add(turn); g.add(wheel);
  rod([.6, .6, -.42], [.6, 1.18, -.84], .05, DASH); rod([.6, 1.12, -.78], [.84, 1.2, -.76], .009, 0x15161a); rod([.6, 1.12, -.78], [.36, 1.2, -.76], .009, 0x15161a);
  { const m = new THREE.MeshLambertMaterial({ color:0x1b1c1f }), add = (geo, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; turn.add(o); };
    add(new THREE.TorusGeometry(.235, .016, 10, 48), 0, 0, 0); add(new THREE.CylinderGeometry(.05, .06, .05, 18).rotateX(Math.PI/2), 0, 0, -.015);
    if (bus){ add(new THREE.BoxGeometry(.45, .05, .016), 0, -.01, -.008); add(new THREE.BoxGeometry(.15, .09, .035), 0, -.01, .004); }
    else for (const a of [0, Math.PI*2/3, Math.PI*4/3]){ const b = new THREE.BoxGeometry(.2, .036, .014); b.translate(.125, 0, 0); add(b, 0, 0, -.008, a - Math.PI/2); } }
  // pedals, and the radio handset by the door side
  for (const [x, w] of [[.45, .07], [.62, .09]]) box(x, x + w, .62, .8, -.56, -.53, 0x111214);

  /* ---- the saloon behind: seats, handrails, straps ---- */
  const seat = (x, z, f = 1) => { box(x - .21, x + .21, FL + .4, FL + .47, z - .21, z + .21, SEAT); box(x - .2, x + .2, FL + .02, FL + .4, z - .05, z + .05, SHELL);
    const zb = z - f*.23; box(x - .21, x + .21, FL + .45, FL + 1.02, zb - .03, zb + .03, SHELL); box(x - .19, x + .19, FL + .5, FL + .99, zb + f*.03, zb + f*.05, SEAT);
    rod([x - .17, FL + 1.0, zb], [x - .17, FL + 1.1, zb], .014, 0x15161a); rod([x + .17, FL + 1.0, zb], [x + .17, FL + 1.1, zb], .014, 0x15161a); rod([x - .17, FL + 1.1, zb], [x + .17, FL + 1.1, zb], .014, 0x15161a); };
  const doorZ = -LS*.55; for (let z = -2.8; z > -LS + .8; z -= .82){ for (const x of [.99, .55]) seat(x, z); if (Math.abs(z - doorZ) > .95) seat(-.99, z); }
  for (const zz of [doorZ + .62, doorZ, doorZ - .62]) box(-W, -W + .06, FL, TOP, zz - .035, zz + .035, DOOR);
  for (let z = -2.4; z > -LS + .3; z -= 1.64) for (const s of [-1, 1]) rod([s*.32, FL, z], [s*.32, CE, z], .018, RAIL);
  for (const s of [-1, 1]){ rod([s*.32, 2.3, -2.4], [s*.32, 2.3, -LS + .3], .017, RAIL); for (let z = -2.8; z > -LS + .4; z -= .55){ box(s*.32 - .006, s*.32 + .006, 2.12, 2.3, z - .012, z + .012, 0x2a2b2f); rod([s*.32 - .05, 2.1, z], [s*.32 + .05, 2.1, z], .012, 0x2a2b2f); } }
  rod([-.32, .95, -2.4], [-W + .04, .95, -2.4], .017, RAIL); rod([-.32, FL, -1.75], [-.32, CE, -1.75], .018, RAIL);
  if (bus){ for (let i=0;i<9;i++){ const z = -LS - .06 - i*.1, c = i % 2 ? 0x54575b : 0x7d8186; for (const s of [-1, 1]) box(s*W, s*(W - .16 - (i % 2)*.05), FL, CE, z - .05, z + .05, c); box(-W, W, CE - .14 - (i % 2)*.05, CE, z - .05, z + .05, c); }      // the concertina
    box(-W, W, FL - .08, FL, -LS - .95, -LS, 0x3f4245); }
  else { box(-W, W, FL, 1.3, -LS, -LS + .05, WALL); box(-W, W, 2.3, CE, -LS, -LS + .05, WALL); for (const s of [-1, 1]) box(s*W, s*(W - .25), 1.3, 2.3, -LS, -LS + .05, WALL); }

  const body = new THREE.Mesh(paint(parts), new THREE.MeshLambertMaterial({ vertexColors:true, emissive:0x08090b })); g.add(body);
  const gm = new THREE.MeshBasicMaterial({ color:0xcfe6f2, transparent:true, opacity:.05, depthWrite:false, side:THREE.DoubleSide }); for (const [geo] of glass){ const m = new THREE.Mesh(geo, gm); m.renderOrder = 2; g.add(m); }
  g.traverse(o => { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; });
  const setNeedle = (n, k) => { if (n) n.rotation.z = -(A0 + SW*THREE.MathUtils.clamp(k, 0, 1)); };
  /* speed in km/h, steer in radians of the wheel, dt in seconds */
  let sp = 0, st = 0;
  const tick = (speed, steer, dt) => { const k = Math.min(1, dt*5); sp += (speed - sp)*k; st += (steer - st)*Math.min(1, dt*4); setNeedle(needles[0], sp/120); setNeedle(needles[1], (7 + 12*((sp % 17)/17))/30); turn.rotation.z = -st; };
  tick(0, 0, 1);
  return { group:g, eye:EYE, tick };
}
