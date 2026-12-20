/* Second pass over the twenty best known buildings of the map (20 December 2026), and one small booth.
   landmarks.js draws the signature buildings; this file adds what makes each of them itself on top of that:
   sculpture, orders, attics, crosses, lettering, steps and lamps. Every model is built in the frame of its building:
   +Z points out of the main front, +X to the right as seen from the front, Y up, the origin on the ground at the front.
   The pieces go through the same Builder as landmarks.js, so they take part in every style, season and mode. */
import * as THREE from 'three';

const D2R = Math.PI/180;
let Builder, canvasPlane;

/* ---------------- shared pieces ---------------- */
// column: plinth, base, tapering shaft and a capital. o.order: 'cor' (bell with leaves), 'ion' (volutes), 'dor' (plain block)
function column(B, x, z, y0, h, r, c, o={}){
  const order = o.order || 'cor', bc = o.base ?? c, ph = o.plinth ?? r*.5, seg = o.seg || 14;
  B.box(r*2.7, ph, r*2.7, x, y0, z, bc); B.cyl(r*1.18, r*1.08, r*.4, x, y0 + ph, z, c, seg);
  const sh0 = y0 + ph + r*.4, ch = order === 'cor' ? r*2.1 : order === 'ion' ? r*1.1 : r*.8, sh = h - ph - r*.4 - ch;
  B.cyl(r, r*.86, sh, x, sh0, z, c, seg);
  const cy = sh0 + sh;
  if (order === 'cor'){ B.cyl(r*.86, r*1.3, ch*.82, x, cy, z, o.cap ?? c, seg);
    for (let k=0;k<8;k++){ const a = k*Math.PI/4; B.box(r*.42, ch*.5, r*.26, x + Math.sin(a)*r*1.02, cy + ch*.06, z + Math.cos(a)*r*1.02, o.cap ?? c, a); }
    B.box(r*2.75, ch*.18, r*2.75, x, cy + ch*.82, z, o.cap ?? c); }
  else if (order === 'ion'){ B.cyl(r*.86, r*1.0, ch*.45, x, cy, z, c, seg); B.box(r*2.9, ch*.32, r*2.2, x, cy + ch*.45, z, c);
    for (const s of [-1, 1]){ const g = new THREE.CylinderGeometry(r*.42, r*.42, r*2.3, 10); g.rotateX(Math.PI/2); g.translate(x + s*r*1.3, cy + ch*.5, z); B.add(g, c); }
    B.box(r*2.6, ch*.23, r*2.6, x, cy + ch*.77, z, c); }
  else { B.cyl(r*.86, r*1.15, ch*.5, x, cy, z, c, seg); B.box(r*2.6, ch*.5, r*2.6, x, cy + ch*.5, z, c); }
}
// flat pilaster on a wall facing ry, standing proud of the wall by d
function pilaster(B, x, z, y0, h, w, c, o={}){
  const ry = o.ry || 0, d = o.d ?? .28, nx = Math.sin(ry), nz = Math.cos(ry), bh = o.bh ?? w*.55, chh = o.ch ?? w*.9;
  B.box(w*1.25, bh, d + .14, x + nx*d/2, y0, z + nz*d/2, o.base ?? c, ry);
  B.box(w, h - bh - chh, d, x + nx*d/2, y0 + bh, z + nz*d/2, c, ry);
  B.box(w*1.3, chh*.7, d + .18, x + nx*d/2, y0 + h - chh, z + nz*d/2, o.cap ?? c, ry);
  B.box(w*1.5, chh*.3, d + .3, x + nx*d/2, y0 + h - chh*.3, z + nz*d/2, o.cap ?? c, ry);
}
// cornice along X at the wall plane z: a stepped moulding with optional dentils under it
function cornice(B, x0, x1, z, y, o={}){
  const h = o.h ?? .7, d = o.d ?? .9, c = o.c ?? 0xe8e2d2, back = o.back ?? .3;
  B.blk(x0 - d*.45, x1 + d*.45, z - back, z + d*.45, y, y + h*.4, c); B.blk(x0 - d*.75, x1 + d*.75, z - back, z + d*.75, y + h*.4, y + h*.7, c);
  B.blk(x0 - d, x1 + d, z - back, z + d, y + h*.7, y + h, o.top ?? c);
  if (o.dent){ const n = Math.max(2, Math.round((x1 - x0)/(o.dent === true ? .55 : o.dent))); for (let i=0;i<n;i++) B.box(.24, h*.32, .26, x0 + (i + .5)*(x1 - x0)/n, y - h*.02, z + d*.45, c); }
}
// pediment: tympanum wall with raking cornices and a base cornice
function pediment(B, x0, x1, z, y, h, o={}){
  const c = o.c ?? 0xe8e2d2, tc = o.tymp ?? c, d = o.d ?? .8, w = x1 - x0, xm = (x0 + x1)/2, back = o.back ?? .6, t = o.t ?? .42;
  B.gable(w, h, back, xm, y, z - back/2, tc);
  const a = Math.atan2(h, w/2), L = Math.hypot(w/2, h) + d*.8;
  for (const s of [-1, 1]){ const g = new THREE.BoxGeometry(L, t, back + d); g.translate(0, t/2, 0); g.rotateZ(-s*a); g.translate(xm + s*(w/4 + d*.3*Math.cos(a)), y + h/2 - d*.3*Math.sin(a), z - back/2 + d/2); B.add(g, c); }
  if (o.base !== false) B.blk(x0 - d*.7, x1 + d*.7, z - back, z + d, y - t, y, c);
}
// standing figure about h tall: plinth, robe, shoulders, head, an arm
function figure(B, x, y, z, h, c, o={}){
  const ry = o.ry || 0, s = h/2;
  if (o.plinth !== false) B.box(s*.6, s*.16, s*.6, x, y, z, o.pc ?? c, ry);
  const y0 = y + (o.plinth !== false ? s*.16 : 0);
  B.cyl(s*.27, s*.17, s*1.02, x, y0, z, c, 8); B.cyl(s*.2, s*.25, s*.42, x, y0 + s*1.0, z, c, 8);
  { const g = new THREE.SphereGeometry(s*.15, 8, 6); g.translate(x, y0 + s*1.58, z); B.add(g, c); }
  if (o.arm){ const g = new THREE.CylinderGeometry(s*.06, s*.07, s*.75, 6); g.translate(0, s*.37, 0); g.rotateZ(-o.arm); g.rotateY(ry); g.translate(x, y0 + s*1.25, z); B.add(g, c); }
}
// sculpted figure h tall: legs in a robe, torso, head and two arms at the given angles from hanging (radians, + outward),
// leaning sideways by o.lean; built round its own feet and then turned (o.ry) and placed at (x, y, z)
function statue(B, x, y, z, h, c, o={}){
  const G = [], s = h/2, add = g => G.push(g);
  const cy = (r0, r1, hh, yy) => { const g = new THREE.CylinderGeometry(r1, r0, hh, 9); g.translate(0, yy + hh/2, 0); add(g); };
  cy(s*.3, s*.2, s*.95, 0); cy(s*.21, s*.27, s*.5, s*.93);
  { const g = new THREE.SphereGeometry(s*.15, 9, 7); g.translate(0, s*1.58, 0); add(g); }
  for (const [side, a] of [[-1, o.arms?.[0] ?? .15], [1, o.arms?.[1] ?? .15]]){ const g = new THREE.CylinderGeometry(s*.065, s*.075, s*.8, 6); g.translate(0, -s*.4, 0); g.rotateZ(side*a); g.translate(side*s*.27, s*1.36, 0); add(g);
    if (o.hold && side === o.hold.side){ const L = s*o.hold.len, k = new THREE.CylinderGeometry(s*.03, s*.03, L, 5); k.translate(0, L*.25, 0); k.rotateZ(side*a - side*(o.hold.tilt ?? 0)); k.translate(side*(s*.27 + Math.sin(a)*s*.8), s*1.36 - Math.cos(a)*s*.8, 0); add(k); } }
  if (o.wings){ for (const side of [-1, 1]){ const g = new THREE.BoxGeometry(s*.5, s*.9, s*.05); g.translate(side*s*.25, s*.45, 0); g.rotateZ(-side*.35); g.translate(side*s*.12, s*1.0, -s*.18); add(g); } }
  const m = new THREE.Matrix4().makeRotationZ(o.lean || 0).premultiply(new THREE.Matrix4().makeRotationY(o.ry || 0)).premultiply(new THREE.Matrix4().makeTranslation(x, y, z));
  for (const g of G){ g.applyMatrix4(m); B.add(g, c); }
}
function vase(B, x, y, z, h, c){ B.box(h*.34, h*.12, h*.34, x, y, z, c); B.cyl(h*.08, h*.1, h*.14, x, y + h*.12, z, c, 8); B.cyl(h*.12, h*.24, h*.34, x, y + h*.26, z, c, 10); B.cyl(h*.24, h*.14, h*.2, x, y + h*.6, z, c, 10); B.cyl(h*.16, h*.18, h*.08, x, y + h*.8, z, c, 10); }
function crossOn(B, x, y, z, s, c, o={}){ const ry = o.ry || 0; B.cyl(.1*s, .1*s, .3*s, x, y, z, c, 8); { const g = new THREE.SphereGeometry(.22*s, 10, 8); g.translate(x, y + .45*s, z); B.add(g, c); }
  B.box(.12*s, 2*s, .12*s, x, y + .6*s, z, c, ry); B.box(1.05*s, .12*s, .12*s, x, y + 1.85*s, z, c, ry); if (o.orth){ B.box(.55*s, .1*s, .12*s, x, y + 2.25*s, z, c, ry); const g = new THREE.BoxGeometry(.7*s, .1*s, .12*s); g.rotateZ(.35); g.rotateY(ry); g.translate(x, y + 1.25*s, z); B.add(g, c); } }
// flag on a pole: the red and green state flag with its ornament strip, or one plain colour
function flag(B, x, y, z, h, o={}){ const w = o.w ?? h*.42, fh = w*.5, ry = o.ry || 0, cx = Math.cos(ry), sz = -Math.sin(ry);
  B.cyl(.06, .04, h, x, y, z, 0x77736b, 6); { const g = new THREE.SphereGeometry(.1, 6, 5); g.translate(x, y + h, z); B.add(g, 0xd8b04a); }
  const put = (u0, u1, v0, v1, c) => { const g = new THREE.BoxGeometry(u1 - u0, v1 - v0, .05); g.translate((u0 + u1)/2, (v0 + v1)/2, 0); g.rotateY(ry); g.translate(x, y + h - fh - .1, z); B.add(g, c); };
  if (o.c != null) put(.05, w, 0, fh, o.c); else { put(.05, w*.12, 0, fh, 0xf1ede2); put(w*.12, w, fh/3, fh, 0xc8312b); put(w*.12, w, 0, fh/3, 0x3f8f4a); }
}
// lamp post with a globe or a cluster of globes
function lamp(B, x, z, h, o={}){ const c = o.c ?? 0x2f2c2a, n = o.n || 1, y = o.y || 0;
  B.cyl(.2, .14, .5, x, y, z, c, 8); B.cyl(.08, .06, h - .5, x, y + .5, z, c, 6);
  if (n === 1){ const g = new THREE.SphereGeometry(.3, 10, 8); g.translate(x, y + h + .2, z); B.add(g, 0xf7f1dc); }
  else for (let k=0;k<n;k++){ const a = k*Math.PI*2/n, px = x + Math.cos(a)*.55, pz = z + Math.sin(a)*.55; B.box(.06, .06, .6, (x + px)/2, y + h - .15, (z + pz)/2, c, -a + Math.PI/2);
    const g = new THREE.SphereGeometry(.24, 8, 6); g.translate(px, y + h + .1, pz); B.add(g, 0xf7f1dc); }
}
// arch of voussoirs round an opening of radius r springing at (x, y), on a wall facing +Z at z
function archivolt(B, x, y, z, r, w, c, o={}){ const n = o.n || Math.max(8, Math.round(r*5)), t = o.t ?? .2;
  for (let i=0;i<=n;i++){ const a = Math.PI*i/n, g = new THREE.BoxGeometry(Math.PI*(r + w/2)/n*1.12, w, t); g.rotateZ(a - Math.PI/2); g.translate(x + Math.cos(a)*(r + w/2), y + Math.sin(a)*(r + w/2), z + t/2); B.add(g, c); }
  if (o.key) B.box(w*1.1, w*1.9, t + .12, x, y + r - w*.2, z + t/2, o.key === true ? c : o.key);
}
// a lettered board: text drawn on a canvas, placed as a thin plane
function lettering(s, w, h, x, y, z, o={}){
  return canvasPlane(o.cw || 1024, o.ch || 128, (c, cw, ch) => { if (o.bg){ c.fillStyle = o.bg; c.fillRect(0, 0, cw, ch); } c.fillStyle = o.ink || '#4b3b22';
    c.font = (o.font || '700 {S}px Georgia, "Times New Roman", serif').replace('{S}', Math.round(ch*(o.size ?? .72))); c.textAlign = 'center'; c.textBaseline = 'middle';
    try { c.letterSpacing = (o.track ?? 10) + 'px'; } catch (e){}
    c.fillText(s, cw/2 + (o.track ?? 10)/2, ch/2 + ch*.04, cw*.97); }, w, h, x, y, z, o.ry || 0, { cut:!o.bg, metal:o.metal ?? 0 });
}
const done = B => ({ g:B.geometry() });

/* ---------------- the booth at Kamunistychnaya 20A, Asmolovka ----------------
   A small cream-painted brick booth between houses 20 and 22: rusticated corners, a cornice with dentils, a low
   pediment with a half-round vent, and an arched niche holding a double door under a dark fanlight, a round lamp
   at its crown. Checked against the 2026 panorama. */
const BOOTH = { id:'w531538364', o:[-264.86, 636.19], f:[-.612, -.791] };
function booth(){
  const B = new Builder(), CR = 0xe8dcb6, CR2 = 0xdccfa6, TR = 0xf1e8cb, RF = 0x8a8d8f, DK = 0x4a4038, DOOR = 0xd9cba0;
  const w = 1.5, d = 2.8, ev = 3.25;
  B.blk(-w - .08, w + .08, -d - .08, .08, -.6, .3, 0xb9ad8c);                                  // plinth
  B.blk(-w, w, -d, 0, .3, ev, CR);
  for (let y = .52; y < ev - .1; y += .22){ B.blk(-w - .012, w + .012, -d - .012, .012, y, y + .025, CR2); }      // brick courses
  for (const sx of [-1, 1]) for (const sz of [0, -d]) for (let k=0;k<9;k++){ const y = .34 + k*.32, L = k % 2 ? .44 : .3;   // rusticated corners
    B.blk(sx*w - (sx > 0 ? L : -.03), sx*w + (sx > 0 ? .03 : L), sz - (sz ? .03 : L*.9), sz + (sz ? L*.9 : .03), y, y + .26, TR); }
  cornice(B, -w, w, 0, ev, { h:.34, d:.24, c:TR, dent:.2, back:d }); cornice(B, -w, w, -d, ev, { h:.34, d:.24, c:TR, back:0 });
  B.blk(-w - .24, w + .24, -d - .24, .24, ev + .3, ev + .36, TR);
  // low pediment front and back, the gabled roof between them
  B.gable(2*w + .2, .9, .3, 0, ev + .34, 0, CR);
  B.gable(2*w + .56, 1.02, d + .3, 0, ev + .36, -d/2 - .05, RF);
  for (const s of [-1, 1]){ const L = Math.hypot(w + .28, 1.02), g = new THREE.BoxGeometry(L, .12, .18); g.rotateZ(s*Math.atan2(1.02, w + .28)); g.translate(-s*(w + .28)/2, ev + .36 + .53, .2); B.add(g, TR); }
  { const g = new THREE.CylinderGeometry(.34, .34, .08, 14, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(0, ev + .5, .17); B.add(g, TR);
    const g2 = new THREE.CylinderGeometry(.26, .26, .1, 14, 1, false, Math.PI/2, Math.PI); g2.rotateX(Math.PI/2); g2.translate(0, ev + .52, .19); B.add(g2, 0x8f8a78);
    for (const x of [-.12, 0, .12]) B.box(.025, .24, .04, x, ev + .52, .24, TR); }
  // the arched niche: surround, dark fanlight with its glazing bars, cream double door with panels
  const r = .78, sp = 2.02;
  B.blk(-r - .16, r + .16, 0, .07, .3, sp, TR); archivolt(B, 0, sp, 0, r, .17, TR, { n:12, t:.09 });
  B.blk(-r, r, .02, .1, .3, sp, DOOR);
  { const g = new THREE.CylinderGeometry(r, r, .08, 16, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(0, sp, .06); B.add(g, DK); }
  for (let i=1;i<5;i++){ const a = Math.PI*i/5, g = new THREE.BoxGeometry(.03, r - .05, .04); g.translate(0, (r - .05)/2, 0); g.rotateZ(a - Math.PI/2); g.translate(0, sp, .12); B.add(g, 0x8d8468); }
  { const g = new THREE.CylinderGeometry(r*.5, r*.5, .1, 12, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(0, sp, .07); B.add(g, 0x8d8468); const g2 = new THREE.CylinderGeometry(r*.44, r*.44, .11, 12, 1, false, Math.PI/2, Math.PI); g2.rotateX(Math.PI/2); g2.translate(0, sp, .075); B.add(g2, DK); }
  B.blk(-r, r, .1, .14, sp - .04, sp + .03, TR); B.blk(-.02, .02, .1, .13, .3, sp, 0xa89c78);
  for (const s of [-1, 1]) for (const [y0, y1] of [[.5, 1.05], [1.15, 1.9]]) { B.blk(s*.1, s*.68, .1, .125, y0, y1, 0xcbbd90); B.blk(s*.16, s*.62, .12, .135, y0 + .06, y1 - .06, DOOR); }
  B.blk(-.1, -.06, .12, .17, 1.1, 1.24, 0x6d6654);
  { const g = new THREE.SphereGeometry(.12, 10, 8); g.translate(0, sp + r + .26, .14); B.add(g, 0xf7f1dc); B.disc(.17, .05, 0, sp + r + .26, .05, 0, TR, 12); }
  B.blk(-r - .2, r + .2, 0, .42, 0, .3, 0xb9ad8c); B.blk(-r - .4, r + .4, .42, .78, 0, .15, 0xb9ad8c);   // two steps
  return done(B);
}

// the state emblem as a painted roundel: wheat wreath, rising sun over the globe, red star, red and green ribbon
function emblem(c, w){ const m = w/2, R = w*.47;
  c.clearRect(0, 0, w, w); c.fillStyle = '#6f5a2e'; c.beginPath(); c.arc(m, m, R, 0, 7); c.fill();
  const g = c.createLinearGradient(0, m - R, 0, m + R); g.addColorStop(0, '#cfe3ea'); g.addColorStop(1, '#f1e6b8'); c.fillStyle = g; c.beginPath(); c.arc(m, m, R*.8, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(m, m, R*.8, 0, 7); c.clip();
  c.strokeStyle = '#e3b23a'; c.lineWidth = w*.022; for (let i=0;i<13;i++){ const a = Math.PI + i*Math.PI/12; c.beginPath(); c.moveTo(m, m + R*.5); c.lineTo(m + Math.cos(a)*R*1.2, m + R*.5 + Math.sin(a)*R*1.2); c.stroke(); }
  c.fillStyle = '#e8b93c'; c.beginPath(); c.arc(m, m + R*.5, R*.3, 0, 7); c.fill();
  c.fillStyle = '#4f8f6a'; c.beginPath(); c.arc(m, m + R*1.15, R*.72, 0, 7); c.fill(); c.strokeStyle = '#d9c27a'; c.lineWidth = w*.012; c.beginPath(); c.arc(m, m + R*1.15, R*.72, 0, 7); c.stroke();
  c.fillStyle = '#3f7a50'; c.beginPath(); c.ellipse(m, m + R*.02, R*.3, R*.2, -.2, 0, 7); c.fill(); c.restore();
  for (const sd of [-1, 1]) for (let i=0;i<11;i++){ const a = Math.PI/2 + sd*(.42 + i*.22), px = m + Math.cos(a)*R*.9, py = m + Math.sin(a)*R*.9;
    c.save(); c.translate(px, py); c.rotate(a + sd*Math.PI/2 + sd*.5); c.fillStyle = '#e0b74a'; c.beginPath(); c.ellipse(0, 0, R*.075, R*.17, 0, 0, 7); c.fill(); c.restore(); }
  c.fillStyle = '#c8312b'; c.beginPath(); c.moveTo(m - R*.62, m + R*.6); c.quadraticCurveTo(m, m + R*1.02, m + R*.62, m + R*.6); c.lineTo(m + R*.5, m + R*.86); c.quadraticCurveTo(m, m + R*1.2, m - R*.5, m + R*.86); c.fill();
  c.fillStyle = '#3f8f4a'; c.beginPath(); c.moveTo(m - R*.5, m + R*.84); c.quadraticCurveTo(m, m + R*1.2, m + R*.5, m + R*.84); c.lineTo(m + R*.4, m + R*.96); c.quadraticCurveTo(m, m + R*1.26, m - R*.4, m + R*.96); c.fill();
  c.fillStyle = '#c8312b'; c.beginPath(); for (let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, q = i % 2 ? R*.075 : R*.19; c.lineTo(m + Math.cos(a)*q, m - R*.74 + Math.sin(a)*q); } c.fill();
}
// stained glass for a rose window: petals of coloured glass between dark leads
function roseGlass(c, w){ const m = w/2, R = w*.5; c.clearRect(0, 0, w, w);
  const cols = ['#2b3648', '#323f54', '#283244', '#3a3550', '#2f3a4c', '#3c3346'];
  for (let ring = 0; ring < 2; ring++) for (let i=0;i<16;i++){ const a0 = i*Math.PI/8, a1 = a0 + Math.PI/8, r0 = ring ? R*.56 : R*.2, r1 = ring ? R*.98 : R*.56;
    c.fillStyle = cols[(i*(ring + 1) + ring*2) % cols.length]; c.beginPath(); c.arc(m, m, r1, a0, a1); c.arc(m, m, r0, a1, a0, true); c.closePath(); c.fill(); }
  c.fillStyle = '#3e3a44'; c.beginPath(); c.arc(m, m, R*.2, 0, 7); c.fill();
  c.strokeStyle = '#e8dcc6'; c.lineWidth = w*.03; for (let i=0;i<16;i++){ const a = i*Math.PI/8; c.beginPath(); c.moveTo(m + Math.cos(a)*R*.2, m + Math.sin(a)*R*.2); c.lineTo(m + Math.cos(a)*R, m + Math.sin(a)*R); c.stroke(); }
  for (const r of [.2, .56, .98]){ c.beginPath(); c.arc(m, m, R*r, 0, 7); c.stroke(); }
}

/* ---------------- House of Government ----------------
   Added to the generic blocks and the glazed stair bays of landmarks.js: the crowns of the two stair towers with their
   row of small windows, the state emblem over the middle with the flag behind it, white piers between the window
   columns of the main front and white cap bands on the blocks. */
const GOV2 = { id:'w100041810', o:[-1619.76, -1108.67], f:[.4932, -.8699] };
function gov2(){
  const B = new Builder(), WH = 0xf6f2e8, W2 = 0xe6e1d4, GL = 0x56687e, planes = [];
  for (const [x0, x1] of [[-18.9, -12.4], [12.0, 19.2]]){ const z0 = -8.4, z1 = 5.2, w = x1 - x0;
    B.blk(x0 - .25, x1 + .25, z0 - .2, z1 + .35, 30.9, 31.35, WH);
    B.blk(x0 + .4, x1 - .4, z0 + .5, z1 - .3, 31.35, 34.6, W2);
    for (let i=0;i<4;i++){ const x = x0 + .4 + (i + .5)*(w - .8)/4; B.blk(x - .42, x + .42, z1 - .3, z1 - .22, 32.25, 33.55, GL); B.blk(x - .5, x + .5, z1 - .3, z1 - .18, 33.55, 33.7, WH); }
    for (const sx of [x0 + .4, x1 - .4]) for (let i=0;i<5;i++){ const z = z0 + 1.6 + i*2.4, s = sx < (x0 + x1)/2 ? -1 : 1; B.blk(sx - (s < 0 ? .08 : 0), sx + (s > 0 ? .08 : 0), z - .42, z + .42, 32.25, 33.55, GL); }
    B.blk(x0 + .15, x1 - .15, z0 + .25, z1 - .05, 34.6, 35.0, WH); }
  // white piers between the window columns: middle block, and the fronts of the two tower blocks
  for (const [x0, x1, z, n, y0, y1] of [[-12.4, 12.0, -1.4, 11, 3.95, 27.3], [-33.2, -18.9, 3.3, 6, .3, 30.7], [19.2, 33.3, 3.2, 6, .3, 30.7]])
    for (let i=0;i<=n;i++){ const x = x0 + i*(x1 - x0)/n; B.blk(x - .17, x + .17, z, z + .3, y0, y1, WH); }
  B.blk(-12.5, 12.1, -1.6, -.95, 27.3, 27.8, WH); B.blk(-33.4, -18.9, 3.0, 3.75, 30.6, 31.1, WH); B.blk(19.2, 33.5, 2.9, 3.65, 30.6, 31.1, WH);
  // the emblem on its stand above the middle, the flag behind it
  B.blk(-3.4, 3.4, -2.4, -1.2, 27.8, 28.5, WH); B.blk(-1.6, 1.6, -2.2, -1.4, 28.5, 29.0, WH);
  B.disc(2.95, .3, 0, 31.9, -1.85, 0, 0x7d6a3e, 28);
  planes.push(canvasPlane(256, 256, (c, w) => emblem(c, w), 5.6, 5.6, 0, 31.9, -1.68, 0, { cut:true }));
  flag(B, 0, 27.6, -6.5, 13.5, { w:6.4 });
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Red Church ----------------
   Added: stained glass in the three rose windows, pinnacles at the foot of every spire, stepped buttresses on the
   front, an arcaded brick frieze under the eaves, stone bands on the towers, cheek walls and lamps at the steps. */
const CHURCH2 = { id:'w100418249', o:[-1444.6, -1074.6], f:[.489, -.872] };
function church2(){
  const B = new Builder(), BR = 0x8e4a3a, BR2 = 0x7b3d2f, TILE = 0x9d5642, TRIM = 0xe2d2be, GOLD = 0xd8b04a, STONE = 0x8d857c, planes = [];
  const nw = 6.2, EV = 15.5, tz = -22.1, tw = 10.6;
  planes.push(canvasPlane(256, 256, (c, w) => roseGlass(c, w), 5.1, 5.1, 0, 11.6, .215, 0, { cut:true }));
  for (const s of [-1, 1]) planes.push(canvasPlane(256, 256, (c, w) => roseGlass(c, w), 3.7, 3.7, s*(tw + .215), 11.2, tz, s*Math.PI/2, { cut:true }));
  // the tracery over the glass again, so the leads stand in relief
  for (let i=0;i<8;i++){ const a = i*Math.PI/4, g = new THREE.BoxGeometry(.16, 1.9, .1); g.translate(0, 1.65, 0); g.rotateZ(a); g.translate(0, 11.6, .28); B.add(g, TRIM); } B.disc(.7, .12, 0, 11.6, .28, 0, TRIM);
  // pinnacles
  const pin = (x, z, y, s) => { B.box(s, s*2.1, s, x, y, z, BR); B.box(s*1.25, s*.22, s*1.25, x, y + s*2.1, z, TRIM); B.pyramid(s*1.2, s*3, x, y + s*2.3, z, TILE); { const g = new THREE.SphereGeometry(s*.2, 6, 5); g.translate(x, y + s*5.35, z); B.add(g, GOLD); } };
  for (const [sx, sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ pin(9.6 + sx*3.3, -7.8 + sz*3.3, 39.4, 1.0); for (const tx of [-5.4, 5.4]) pin(tx + sx*1.5, -35.4 + sz*1.5, 27.6, .55); }
  // buttresses stepping back as they rise, at the corners of the front and beside the porch
  for (const x of [-6.75, 6.75]){ B.blk(x - .55, x + .55, -1.0, .95, 0, 9.2, BR); B.shed(1.1, 1.3, .95, x, 9.2, 0, STONE); B.blk(x - .45, x + .45, -1.0, .5, 9.2, 14.2, BR); B.shed(.9, 1.1, .5, x, 14.2, 0, STONE); }
  // arcaded brick frieze under the eaves of the nave and along the front gable base
  for (const s of [-1, 1]) for (let z = -2.2; z > -16; z -= .9) B.win(s*(nw + .03), 14.35, z, .42, .5, s*Math.PI/2, { frame:false, glass:TRIM, arch:true, t:.08 });
  for (let x = -5.6; x <= 5.61; x += .8) B.win(x, 14.5, .03, .4, .5, 0, { frame:false, glass:TRIM, arch:true, t:.08 });
  B.blk(-nw - .35, nw + .35, -1.25, .14, 15.35, 15.6, TRIM);
  // stone bands and a corbel table on the bell tower
  { const tx = 9.6, tzc = -7.8, s = 6.9; for (const y of [5.6, 37.0]) B.box(s + .3, .28, s + .3, tx, y, tzc, STONE);
    for (let k=0;k<4;k++){ const ry = k*Math.PI/2, nx = Math.sin(ry), nz = Math.cos(ry), px = Math.cos(ry), pz = -Math.sin(ry);
      for (let u = -2.8; u <= 2.81; u += .8) B.win(tx + nx*(s/2 + .03) + px*u, 36.2, tzc + nz*(s/2 + .03) + pz*u, .4, .5, ry, { frame:false, glass:TRIM, arch:true, t:.08 }); } }
  // the steps: cheek walls with stone caps, a lamp on each, a cross over the porch gable
  for (const s of [-1, 1]){ B.blk(s*6.2, s*7.3, 3.6, 7.0, -2.5, 1.15, BR); B.blk(s*6.1, s*7.4, 3.5, 7.1, 1.15, 1.4, STONE); lamp(B, s*6.75, 6.4, 3.3, { y:1.4, n:3 }); }
  B.blk(-6.2, 6.2, 6.2, 7.0, -2.5, .06, STONE);
  crossOn(B, 0, 7.2, 3.3, .55, GOLD);
  // the Archangel Michael spearing the dragon, bronze on a granite block at the left front corner of the churchyard
  { const x = -13.5, z = 9.5, BZ = 0x4b4a3f; B.box(3.2, 1.6, 3.2, x, 0, z, 0x6f5a52); B.box(3.6, .3, 3.6, x, 1.6, z, 0x7d6a60);
    statue(B, x + .3, 1.9, z, 3.6, BZ, { ry:.5, lean:.12, wings:true, arms:[.3, 2.3], hold:{ side:1, len:2.4, tilt:2.6 } });
    const d = new THREE.TorusGeometry(.9, .32, 6, 14, Math.PI*1.4); d.rotateX(Math.PI/2); d.translate(x - .4, 2.2, z + .4); B.add(d, BZ);
    const hd = new THREE.ConeGeometry(.35, 1.1, 6); hd.rotateZ(1.2); hd.translate(x - 1.5, 2.4, z + .2); B.add(hd, BZ); }
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Main Post Office ----------------
   The wings take the sandy stone of the middle bay (they were a colder grey), and get the main cornice with dentils
   and the roof balustrade with vases on its pedestals. */
const POST2 = { id:'w25387549', o:[-1206.15, -1057.25], f:[-.6253, .7805] };
function post2(){
  const B = new Builder(), ST = 0xd9c49b, LT = 0xe8dabb, SH = 0xc8b388;
  for (const [x0, x1, z] of [[-56.2, -11.3, -3.3], [11.3, 52.9, -3.7]]){
    const n = Math.round((x1 - x0)/2.35), st = (x1 - x0)/n;
    // giant half-columns between each pair of windows, from the belt over the ground floor to the cornice
    for (let k=0;k<=n;k+=2){ const x = x0 + k*st; if (x < x0 + .5 || x > x1 - .5) continue;
      B.box(1.25, .5, .7, x, 6.0, z + .2, LT); B.cyl(.5, .44, 11.5, x, 6.5, z + .12, LT, 12); B.cyl(.44, .66, .85, x, 18.0, z + .12, LT, 10);
      for (let q=0;q<5;q++){ const a = -Math.PI/2 + q*Math.PI/4; B.box(.24, .5, .16, x + Math.sin(a)*.55, 18.05, z + .12 + Math.cos(a)*.55, LT, a); } B.box(1.45, .25, .85, x, 18.85, z + .2, LT); }
    B.blk(x0, x1, z, z + .25, 5.6, 6.0, LT);
    cornice(B, x0, x1, z, 19.1, { h:.85, d:.95, c:LT, dent:.62, back:.1 });
    // attic: a solid band with a raised block over each column, a sunk panel in each bay and a round medallion between
    B.blk(x0, x1, z - .3, z + .25, 19.95, 22.4, ST); B.blk(x0 - .2, x1 + .2, z - .3, z + .5, 22.4, 22.8, LT);
    for (let k=0;k<=n;k+=2){ const x = x0 + k*st; B.blk(x - .7, x + .7, z, z + .45, 19.95, 22.4, LT); }
    for (let k=1;k<n;k+=2){ const x = x0 + k*st; B.blk(x - 1.6, x + 1.6, z + .2, z + .3, 20.4, 21.95, SH); B.disc(.5, .18, x, 21.2, z + .38, 0, LT, 14); } }
  return done(B);
}
function postPrep(D, idOf){ for (const r of D.b) if (idOf(r) === POST2.id){ r[5] = '#dcc79a'; if (r[13]) r[13] = '#bea878'; r[21] = 1; } }

/* ---------------- Hotel Minsk ----------------
   Added: the main cornice, the belt over the stone base, the restaurant's gold lettering beside the entrance and
   the flags over the door. */
const MINSK2 = { id:'w25387608', o:[-1233.4, -1020.9], f:[.6691, -.7431] };
function minsk2(){
  const B = new Builder(), LT = 0xf1ecdd, SAND = 0xd9bd84, planes = [];
  cornice(B, -54.3, 54.4, 0, 28.95, { h:.9, d:1.05, c:LT, dent:.7, back:.1 });
  cornice(B, -55.4, 55.5, 0, 9.95, { h:.5, d:.45, c:LT, back:.1 });
  // the hotel's arched entrance: a two-storey glazed arch in a stone surround, its name either side, a canopy and flags
  { const x = -38.8, r = 2.9, sp = 6.3; B.blk(x - 4.1, x + 4.1, 0, .35, 0, 10.2, SAND); B.blk(x - r, x + r, .35, .42, .4, sp, 0x4e6278);
    { const g = new THREE.CylinderGeometry(r, r, .08, 20, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(x, sp, .39); B.add(g, 0x4e6278); }
    archivolt(B, x, sp, .35, r, .5, LT, { n:14, t:.16, key:true }); for (const s of [-1, 1]) B.blk(x + s*(r + .25) - .25, x + s*(r + .25) + .25, .35, .5, .4, sp, LT);
    for (let i=1;i<6;i++){ const a = Math.PI*i/6, g = new THREE.BoxGeometry(.08, r - .1, .06); g.translate(0, (r - .1)/2, 0); g.rotateZ(a - Math.PI/2); g.translate(x, sp, .45); B.add(g, LT); }
    for (const u of [-1.45, 0, 1.45]) B.blk(x + u - .05, x + u + .05, .42, .48, .4, sp, LT); B.blk(x - r, x + r, .42, .48, 3.3, 3.42, LT); B.blk(x - r, x + r, .42, .48, sp - .06, sp + .06, LT);
    B.blk(x - 3.4, x + 3.4, .35, 2.6, 3.42, 3.62, 0x6b5a3a); B.blk(x - 3.4, x + 3.4, 2.45, 2.62, 3.2, 3.62, 0xb48a2c);
    for (const s of [-1, 1]) flag(B, x + s*3.7, 10.2, .5, 4.4, { w:2.2, ry:s > 0 ? 0 : Math.PI }); }
  for (let k=0;k<=33;k++){ const x = -55.4 + k*110.9/34; if (Math.abs(x + 38.8) < 4.5) continue; B.disc(.55, .16, x, 7.1, .22, 0, LT, 14); B.disc(.36, .2, x, 7.1, .24, 0, SAND, 12); }
  for (const x of [-42, -22, 22, 42]){ B.blk(x - 1.9, x + 1.9, -.4, .3, 29.85, 30.5, LT); const g = new THREE.CylinderGeometry(1.5, 1.5, .6, 16, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(x, 30.5, -.05); B.add(g, LT);
    const g2 = new THREE.CylinderGeometry(.85, .85, .66, 12, 1, false, Math.PI/2, Math.PI); g2.rotateX(Math.PI/2); g2.translate(x, 30.5, -.05); B.add(g2, 0xd9bd84); }
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Independence Avenue 17 ----------------
   Added on the wings either side of the portico: white window hoods (pointed on the first floor up, round above),
   the belt over the ground floor, the cornice with dentils; on the portico lanterns, flags and bronze doors. */
const KGB2 = { id:'w35995634', o:[-975.85, -794.7], f:[.643, -.766] };
function kgb2(){
  const B = new Builder(), WH = 0xf1ecdf, YEL = 0xd2b673, PL = 0x8a4f43;
  for (const [x0, x1, z, n] of [[-37.6, -11.8, -9.9, 7], [12.2, 45.3, -9.5, 8]]){ const st = (x1 - x0)/n;
    B.blk(x0, x1, z, z + .3, 4.4, 4.95, WH); B.blk(x0 - .05, x1 + .05, z, z + .18, 0, 1.2, PL);
    cornice(B, x0, x1, z, 20.4, { h:1.2, d:1.1, c:WH, dent:.7, back:.1 }); B.blk(x0, x1, z, z + .25, 19.3, 19.6, WH);
    for (let i=0;i<=n;i++){ const x = x0 + i*st; if (i > 0 && i < n) continue; B.blk(x - .5, x + .5, z, z + .3, 4.95, 20.4, WH); }
    for (let i=0;i<n;i++){ const x = x0 + (i + .5)*st;
      B.gable(2.9, .95, .4, x, 9.5, z + .2, WH); B.blk(x - 1.55, x + 1.55, z, z + .5, 9.2, 9.5, WH); B.blk(x - 1.2, x + 1.2, z, z + .34, 5.85, 6.1, WH);
      for (const s of [-1, 1]) B.blk(x + s*1.25 - .14, x + s*1.25 + .14, z, z + .22, 6.1, 9.2, WH);
      { const g = new THREE.CylinderGeometry(1.35, 1.35, .4, 12, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.scale(1, .6, 1); g.translate(x, 14.85, z + .2); B.add(g, WH); }
      B.blk(x - 1.45, x + 1.45, z, z + .45, 14.6, 14.85, WH); B.blk(x - 1.2, x + 1.2, z, z + .34, 11.45, 11.7, WH); B.blk(x - 1.1, x + 1.1, z, z + .3, 17.0, 17.22, WH); } }
  // portico: lanterns on the cheeks of the steps, flags either side of the door
  for (const s of [-1, 1]){ lamp(B, s*9.6, 1.6, 3.4, { y:2.6, n:3 }); flag(B, s*2.9, 2.6, -6.9, 5.2, { w:2.6, ry:s > 0 ? 0 : Math.PI }); }
  B.disc(1.5, .14, 0, 23.15, 1.3, 0, 0x8a7440, 24);
  return { g:B.geometry(), extra:[canvasPlane(256, 256, (c, w) => emblem(c, w), 2.75, 2.75, 0, 23.15, 1.4, 0, { cut:true })] };
}

/* ---------------- GUM ----------------
   Added: the belt over the shop floor, the cornice under the top floor and the main cornice, the store's gold letters
   over the three entrance arches with a lantern on each pier, and the flags beside them. */
const GUM2 = { id:'w27422412', o:[-761.84, -626.85], f:[.6377, -.7701] };
function gumPrep(D, idOf){ for (const r of D.b) if (idOf(r) === GUM2.id){ r[5] = '#978a74'; r[21] = 1; r[11] = (r[11] || '').split(',').filter(t => t !== 'crests').join(','); } }
function gum2(){
  const B = new Builder(), LT = 0xeee9dc, LT2 = 0xf6f2e8, SH = 0x7f766a, BZ = 0x4a3a26, planes = [], x0 = -41.1, x1 = 41.1, ax = -7.3, nb = 13, sb = (x1 - x0)/nb;
  // the giant order made readable: pilasters standing out from the wall between the bays, with bases and capitals
  for (let k=1;k<nb;k++){ const x = x0 + k*sb;
    B.blk(x - .8, x + .8, .2, 1.0, 6.2, 6.65, LT); B.blk(x - .55, x + .55, .2, .85, 6.65, 15.75, LT2); B.blk(x - .85, x + .85, .2, 1.1, 15.75, 16.3, LT);
    for (let q=0;q<3;q++) B.box(.3, .4, .15, x - .45 + q*.45, 15.85, 1.12, LT2); }
  // a pediment over each bay of the second floor with a shadow under it
  for (let k=0;k<nb;k++){ const xc = x0 + (k + .5)*sb; B.blk(xc - 2.3, xc + 2.3, .2, 1.0, 16.3, 16.5, SH); B.blk(xc - 2.45, xc + 2.45, .2, 1.1, 16.5, 16.75, LT); B.gable(4.9, .85, .6, xc, 16.75, .75, LT2); }
  // a heavy cornice under the attic, its shadowed soffit and dentils
  B.blk(x0 - .4, x1 + .4, .2, 1.25, 21.55, 21.8, SH); B.blk(x0 - .7, x1 + .7, 0, 1.6, 21.8, 22.35, LT);
  for (let i=0;i<120;i++) B.box(.26, .22, .22, x0 + .3 + i*(x1 - x0 - .6)/119, 21.58, 1.3, LT);
  // urns on pedestals along the parapet, over every pilaster
  for (let k=0;k<=nb;k++){ const x = x0 + k*sb; B.box(1.0, 1.0, 1.0, x, 23.4, .2, LT); vase(B, x, 24.4, .2, 1.5, LT2); }
  // the entrance: three arches framed in dark bronze, a grid of glazing in each, the name over them, flags at the doors
  for (const u of [-5, 0, 5]){ const x = ax + u; archivolt(B, x, 3.0, .35, 1.55, .22, BZ, { n:12, t:.14 });
    B.blk(x - 1.55, x + 1.55, .38, .44, 0, 3.0, 0x3c4a56); { const g = new THREE.CylinderGeometry(1.55, 1.55, .06, 16, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(x, 3.0, .41); B.add(g, 0x3c4a56); }
    for (const v of [-.78, 0, .78]) B.blk(x + v - .05, x + v + .05, .44, .5, 0, 3.0 + Math.sqrt(Math.max(0, 1.55*1.55 - v*v)) - .1, BZ); for (const y of [1.2, 2.3]) B.blk(x - 1.55, x + 1.55, .44, .5, y - .05, y + .05, BZ); }
  for (const s of [-1, 1]){ const x = ax + s*7.6; flag(B, x, 2.3, .6, 2.6, { w:1.9, ry:-s*Math.PI/4 + (s < 0 ? Math.PI : 0) }); B.box(.3, .3, .5, x, 2.3, .4, 0x5a5650); }
  for (const u of [-7.5, -2.5, 2.5, 7.5]){ const x = ax + u; B.box(.12, .12, .7, x, 4.9, .6, 0x2f2c2a); const g = new THREE.SphereGeometry(.3, 8, 6); g.translate(x, 4.75, 1.0); B.add(g, 0xf7f1dc); }
  B.blk(x0, x1, .35, .7, 0, .9, 0x5e574f);
  return { g:B.geometry(), extra:planes };
}

/* ---------------- National Bank ----------------
   Added: the entrance portal with its pediment, bronze doors, lanterns and flags; the main cornice with dentils;
   the attic over the middle with the state emblem; the dark granite plinth. */
const BANK2 = { id:'w35995662', o:[-731.8, -662.35], f:[-.6221, .7829] };
function bankPrep(D, idOf){ for (const r of D.b) if (idOf(r) === BANK2.id){ r[5] = '#958b7c'; r[21] = 1; r[11] = (r[11] || '').split(',').filter(t => t && !t.startsWith('doorway@')).join(','); } }
function bank2(){
  const B = new Builder(), ST = 0xb9b2a2, LT = 0xd6d0c2, DK = 0x4a3a2c, planes = [], hw = 40.7;
  B.blk(-hw, hw, 0, .16, 0, 1.25, 0x6e6660);
  cornice(B, -hw, hw, 0, 22.3, { h:1.0, d:1.15, c:LT, dent:.75, back:.05 });
  B.blk(-9, 9, -1.2, .25, 23.3, 26.4, ST); B.blk(-9.3, 9.3, -1.3, .5, 26.4, 26.85, LT); B.blk(-9.2, 9.2, -1.2, .4, 23.3, 23.7, LT);
  B.disc(1.75, .2, 0, 24.95, .3, 0, 0x7d6a3e, 24); planes.push(canvasPlane(256, 256, (c, w) => emblem(c, w), 3.3, 3.3, 0, 24.95, .43, 0, { cut:true }));
  for (const s of [-1, 1]) flag(B, s*7.6, 26.85, -.6, 6.5, { w:3.2, ry:s > 0 ? 0 : Math.PI });
  // portal
  const px = 0;
  B.blk(px - 3.3, px + 3.3, 0, .55, 0, 7.9, ST); for (const s of [-1, 1]) pilaster(B, px + s*2.6, .55, .3, 7.3, .9, LT, { d:.35 });
  B.blk(px - 3.5, px + 3.5, 0, 1.0, 7.6, 8.3, LT); pediment(B, px - 3.5, px + 3.5, .95, 8.3, 1.7, { c:LT, tymp:ST, d:.35, back:.9, t:.3, base:false });
  B.blk(px - 1.7, px + 1.7, .55, .62, .3, 6.2, DK); for (const x of [-.85, 0, .85]) B.blk(px + x - .04, px + x + .04, .62, .68, .3, 6.2, 0xb48a2c); for (const y of [1.9, 3.5, 5.1]) B.blk(px - 1.7, px + 1.7, .62, .68, y - .04, y + .04, 0xb48a2c);
  B.blk(px - 4.2, px + 4.2, 0, 2.2, 0, .3, 0x6e6660); B.blk(px - 3.8, px + 3.8, 2.2, 3.0, 0, .15, 0x6e6660);
  for (const s of [-1, 1]){ lamp(B, px + s*4.6, 2.6, 4.0, { n:3 }); flag(B, px + s*3.9, 3.2, .8, 4.6, { w:2.2, ry:s > 0 ? 0 : Math.PI }); }
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Palace of the Republic ----------------
   Added: the bronze glass wall behind the pylons with its grid of mullions and the reflected sky, the row of glazed
   doors under their canopy, and tall lamp standards at the corners of the stairs. */
const REP2 = { id:'w25327560', o:[-581.7, -341.45], f:[.6046, -.7966] };
function rep2(){
  const B = new Builder(), planes = [];
  planes.push(canvasPlane(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4f5a63'); g.addColorStop(.4, '#2f363d'); g.addColorStop(1, '#22272c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(0, h*.55); c.lineTo(w*.4, 0); c.lineTo(w*.6, 0); c.lineTo(0, h*.85); c.fill();
    c.strokeStyle = '#5a4a36'; c.lineWidth = 4; for (let i=0;i<=36;i++){ c.beginPath(); c.moveTo(w*i/36, 0); c.lineTo(w*i/36, h); c.stroke(); } for (let j=0;j<=9;j++){ c.beginPath(); c.moveTo(0, h*j/9); c.lineTo(w, h*j/9); c.stroke(); } },
    66.8, 26.6, -.2, 16.6, .35));
  for (const [x, z] of [[-50, 20], [50, 20], [-50, -4], [50, -4]]) lamp(B, x, z, 9.5, { y:1, n:5 });
  return { g:B.geometry(), extra:planes };
}
function repPrep(D, idOf){ for (const r of D.b) if (idOf(r) === REP2.id && r[5] === '#faf4ef'){ r[5] = '#dcd8ce'; r[6] = '#dcd8ce'; r[21] = 1; } }

/* ---------------- Palace of Culture of the Trade Unions ----------------
   The figures along the roof and in the pediment were posts and blocks; now sculpture: the group over the apex,
   figures on the corners, a carved relief in the tympanum. Also leaf capitals on the front columns and lamps on the steps. */
const TU2 = { id:'w25327558', o:[-449.5, -327], f:[-.787, -.617] };
function tu2(){
  const B = new Builder(), LT = 0xf0ead8, SC = 0xdcd4bf, planes = [];
  const hw = 20.15, L = 82.6, pod = 2.4, ch = 12.2, ry0 = pod + ch + 2.9, ph = 5.4;
  for (const z of [.2, -L - .3]){ const ry = z > 0 ? 0 : Math.PI;
    B.box(4.6, .8, 1.5, 0, ry0 + ph - .5, z, LT); figure(B, 0, ry0 + ph + .3, z, 4.4, SC, { ry, arm:.9 }); figure(B, -1.6, ry0 + ph + .3, z, 3.3, SC, { ry }); figure(B, 1.6, ry0 + ph + .3, z, 3.3, SC, { ry, arm:-.9 });
    for (const s of [-1, 1]){ B.box(2.2, .8, 1.6, s*(hw - .6), ry0 - .1, z, LT); figure(B, s*(hw - .6), ry0 + .7, z, 3.4, SC, { ry, arm:s*.7 }); figure(B, s*(hw - 6.5), ry0 + 1.75, z, 2.6, SC, { ry }); } }
  B.gable(2*hw - 4.6, ph - 1.2, .12, 0, ry0 + .32, .68, 0xcbbf9f);
  planes.push(canvasPlane(1024, 160, (c, w, h) => { c.clearRect(0, 0, w, h);
    const man = (x, s, k) => { for (const [dx, col] of [[4, '#8f8468'], [0, '#fbf7ea']]){ c.fillStyle = col; c.beginPath(); c.arc(x + dx, h - s*1.0 + dx, s*.11, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + dx - s*.16, h - s*.86 + dx); c.lineTo(x + dx + s*.16, h - s*.86 + dx); c.lineTo(x + dx + s*.24, h); c.lineTo(x + dx - s*.24, h); c.fill();
      c.save(); c.translate(x + dx, h - s*.78 + dx); c.rotate(k); c.fillRect(-s*.04, -s*.5, s*.08, s*.5); c.restore(); } };
    c.save(); c.beginPath(); c.moveTo(18, h); c.lineTo(w/2, 8); c.lineTo(w - 18, h); c.closePath(); c.clip();
    for (let i=-7;i<=7;i++){ const t = Math.abs(i)/7.6; man(w/2 + i*w*.058, h*(1 - t)*.82, (i % 2 ? .5 : -.5)*(i < 0 ? 1 : -1)); } c.restore(); },
    2*hw - 6.2, 4.3, 0, ry0 + .3 + 2.15, .82, 0, { cut:true }));
  const cap = (x, z) => { B.cyl(.68, 1.02, 1.15, x, pod + ch - 1.45, z, LT, 12); for (let k=0;k<8;k++){ const a = k*Math.PI/4; B.box(.36, .7, .22, x + Math.sin(a)*.86, pod + ch - 1.4, z + Math.cos(a)*.86, LT, a); } };
  for (const x of [-17.6, -12.6, -7.55, -2.5, 2.5, 7.55, 12.6, 17.6]) cap(x, -1.7);
  for (const s of [-1, 1]) for (const z of [1.2, 4.6]) lamp(B, s*(hw + .8), z, 4.2, { y:.9, n:3 });
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Yanka Kupala Theatre ----------------
   Added: the two flags over the entrance, lamps along the steps, glazing in the tall first-floor windows (they read
   as brown boards), a lyre on the attic and the playbill stands beside the doors. */
const KUP2 = { id:'w25327619', o:[-461.8, -596.45], f:[-.197, -.980] };
function kup2(){
  const B = new Builder(), WH = 0xf5f1e4, GL = 0x5f7389, GOLD = 0xc9a24a, cx = 4.35, zf = 10.8, G = 5.5, planes = [];
  for (const s of [-1, 1]){ const x = cx + s*2.9, g = new THREE.CylinderGeometry(.05, .05, 3.4, 6); g.translate(0, 1.7, 0); g.rotateX(.6); g.translate(x, G + 1.0, zf + 4.4); B.add(g, 0x77736b);
    for (const [c, v0, v1] of [[0xc8312b, .32, 1.0], [0x3f8f4a, 0, .32]]){ const fl = new THREE.BoxGeometry(.05, v1 - v0, 1.9); fl.translate(0, -(v0 + v1)/2, .95); fl.rotateX(.6); fl.translate(x, G + 1.0 + 3.4*Math.cos(.6), zf + 4.4 + 3.4*Math.sin(.6) - 1.9); B.add(fl, c); } }
  for (const dx of [-8.4, -4.2, 0, 4.2, 8.4]) B.win(cx + dx, 7.0, zf + .06, 1.5, 3.0, 0, { frame:WH, glass:GL, t:.2 });
  for (const s of [-1, 1]){ lamp(B, cx + s*7.6, zf + 6.2, 3.6, { n:3 }); lamp(B, cx + s*12.5, zf + 2.2, 3.6, { n:3 });
    B.box(1.3, 1.9, .16, cx + s*5.6, 1.1, zf + 4.52, 0x5a3b2a); B.box(1.1, 1.6, .18, cx + s*5.6, 1.25, zf + 4.54, s > 0 ? 0xd8c9a0 : 0xb9c7d3); }
  planes.push(canvasPlane(128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.strokeStyle = '#c9a24a'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(40, 104); c.bezierCurveTo(4, 70, 20, 26, 36, 14); c.stroke(); c.beginPath(); c.moveTo(88, 104); c.bezierCurveTo(124, 70, 108, 26, 92, 14); c.stroke();
    c.beginPath(); c.moveTo(34, 106); c.lineTo(94, 106); c.stroke(); c.lineWidth = 4; for (const x of [50, 64, 78]){ c.beginPath(); c.moveTo(x, 104); c.lineTo(x, 30); c.stroke(); } c.beginPath(); c.moveTo(40, 30); c.lineTo(88, 30); c.stroke(); },
    1.7, 1.7, cx, 14.6, zf + .2, 0, { cut:true }));
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Central House of Officers (the front to Karl Marx Street) ----------------
   Added what the panoramas show there: the five tall arched windows with white archivolts and balustraded sills,
   the pediment and pilasters of the gabled block at the right, the main cornice, the terrace wall with its balusters. */
const OFF2 = { id:'w25327569', o:[-277, -449.7], f:[.6293, -.7771] };
function offPrep(D, idOf){ for (const r of D.b) if (idOf(r) === OFF2.id){ r[5] = '#cdbf9f'; r[21] = 1; } }
function off2(){
  const B = new Builder(), LT = 0xcfc6b2, ST = 0xc2b79f, GL = 0x55687c;
  B.blk(-8.2, 21.6, 0, .32, 5.6, 19.4, ST);
  for (let i=0;i<5;i++){ const x = -3.6 + i*5.0; B.win(x, 9.9, .32, 2.7, 4.4, 0, { frame:LT, glass:GL, arch:true, edge:.3, t:.2 });
    B.blk(x - 2.0, x + 2.0, .3, .95, 9.3, 9.55, LT); B.balustrade(x - 1.8, .85, x + 1.8, .85, 9.55, LT, .85); for (const s of [-1, 1]) B.box(.5, 1.3, .5, x + s*1.9, 8.1, .5, LT); }
  // the gabled block
  B.blk(22.0, 37.6, 0, .3, 0, 19.6, ST); for (const x of [22.6, 27.4, 32.2, 37.0]) pilaster(B, x, .3, 1.2, 17.6, 1.0, LT, { d:.3 });
  B.blk(21.8, 37.8, -.2, .75, 18.8, 19.7, LT); pediment(B, 21.8, 37.8, .7, 19.7, 3.6, { c:LT, tymp:ST, d:.5, back:1.2, base:false }); B.disc(.9, .2, 29.8, 20.9, .75, 0, LT);
  for (const x of [25.0, 29.8, 34.6]){ B.win(x, 2.2, .3, 1.5, 2.6, 0, { frame:LT, glass:GL }); B.win(x, 7.0, .3, 1.5, 3.0, 0, { frame:LT, glass:GL }); B.win(x, 12.2, .3, 1.5, 3.4, 0, { frame:LT, glass:GL, arch:true }); }
  B.blk(21.9, 37.7, 0, .42, 0, 1.2, 0x9a9184);
  // the low annex along the street in front of the hall: plain stone, a row of narrow slit windows, a cornice, steps at its end
  B.blk(-8.2, 15.5, 0, 6.5, 0, 5.2, ST); B.blk(-8.4, 15.7, -.1, 6.8, 5.2, 5.6, LT); B.blk(-8.3, 15.6, 6.5, 6.6, 0, .9, 0x9a9184);
  for (let i=0;i<9;i++) B.blk(-5.8 + i*2.2 - .3, -5.8 + i*2.2 + .3, 6.5, 6.58, 1.4, 4.4, GL);
  for (let i=0;i<4;i++) B.blk(15.5 + i*.0, 20.5, 2.2 + i*.6, 6.5, 0, 1.2 - i*.3, 0x9a9184);
  return done(B);
}

/* ---------------- State Circus ----------------
   Added: leaf capitals on the ten columns, the crown of the lantern, lamps on the steps, playbills between the pilasters. */
const CIR2 = { id:'w1118730334', o:[-126.3, -222.2], f:[Math.sin(-40.5*D2R), Math.cos(-40.5*D2R)] };
function cir2(){
  const B = new Builder(), LT = 0xe6e0d2, GOLD = 0xc9a24a, SILV = 0xdcdcd4, step = 7.2*D2R, rc = 32.8, planes = [];
  for (let i=0;i<10;i++){ const t = (i - 4.5)*step, x = rc*Math.sin(t), z = rc*Math.cos(t); B.cyl(.62, .98, 1.1, x, 10.85, z, LT, 12); for (let k=0;k<8;k++){ const a = k*Math.PI/4; B.box(.34, .66, .2, x + Math.sin(a)*.82, 10.9, z + Math.cos(a)*.82, LT, a + t); } }
  for (let i=0;i<20;i++){ const t = i*Math.PI/10; B.box(.16, 2.4, .16, 3.9*Math.sin(t), 30.6, 3.9*Math.cos(t), SILV, t); const g = new THREE.SphereGeometry(.22, 6, 5); g.translate(3.9*Math.sin(t), 33.1, 3.9*Math.cos(t)); B.add(g, SILV); }
  for (const yy of [31.1, 32.6]){ const g = new THREE.TorusGeometry(3.9, .1, 5, 32); g.rotateX(Math.PI/2); g.translate(0, yy, 0); B.add(g, SILV); }
  B.cyl(.18, .05, 3.4, 0, 31.9, 0, SILV, 6);
  for (const a of [-115, -65, 65, 115]){ const t = a*D2R, r = 26.6, x = r*Math.sin(t), z = r*Math.cos(t);
    B.cyl(1.0, 1.0, 1.5, x, 18.4, z, LT, 12); B.cyl(1.2, 1.2, .2, x, 19.9, z, LT, 12); B.dome(1.05, 1.1, x, 20.1, z, 0x5d646a, 12);
    B.cyl(.06, .06, .8, x, 21.1, z, 0x3a3632, 5); const g = new THREE.SphereGeometry(.28, 8, 6); g.translate(x, 22.0, z); B.add(g, 0xe9e3d4); }
  for (const s of [-1, 1]) for (const a of [26, 40]){ const t = s*a*D2R; lamp(B, 37.6*Math.sin(t), 37.6*Math.cos(t), 4.6, { n:3 }); }
  const bills = ['#b5362c', '#2f5fa8', '#d9a93a', '#3d7f5a'];
  for (const [i, k] of [[0, 0], [1, 1], [8, 2], [9, 3]]){ const t = (i - 4.5)*step, r = 28.62; planes.push(canvasPlane(96, 160, (c, w, h) => { c.fillStyle = bills[k]; c.fillRect(0, 0, w, h); c.fillStyle = '#f6efd8'; c.fillRect(8, 8, w - 16, h*.42);
      c.fillStyle = bills[(k + 2) % 4]; c.beginPath(); c.arc(w/2, h*.25, w*.22, 0, 7); c.fill(); c.fillStyle = '#f6efd8'; for (let j=0;j<4;j++) c.fillRect(14, h*.56 + j*15, w - 28 - j*10, 7); }, 1.7, 2.9, r*Math.sin(t), 3.2, r*Math.cos(t), t)); }
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Bolshoi Opera and Ballet Theatre ----------------
   Added: the theatre's name on the entrance, lamp standards with globes on the stair parapets, the flags over the
   entrance, granite cheek walls along the stairs. */
const OPERA2 = { id:'w25327478', o:[-530, 485], f:[-.5299, -.848] };
function operaPrep(D, idOf){ for (const r of D.b) if (idOf(r) === OPERA2.id) r[11] = (r[11] || '').replace(':gfs', ':s'); }
function opera2(){
  const B = new Builder(), LT = 0xf3f1ea, ST = 0xe2dfd6, planes = [], cx = .35, cz = -1.0;
  planes.push(lettering('НАЦЫЯНАЛЬНЫ АКАДЭМІЧНЫ', 9.4, .55, -.36, 10.05, 67.32, { ink:'#4b3d26', track:8, cw:1280, ch:80, bg:'#ecebe4' }));
  planes.push(lettering('ВЯЛІКІ ТЭАТР ОПЕРЫ І БАЛЕТА', 12.2, .62, -.36, 9.45, 67.32, { ink:'#4b3d26', track:8, cw:1536, ch:80, bg:'#ecebe4' }));
  const BZ = 0x3f4238, zg = 63.9;
  B.box(6.8, .9, 2.6, -.36, 11.5, zg, 0x9a958a);
  statue(B, -.36, 12.4, zg, 4.6, BZ, { arms:[2.5, 2.5] }); statue(B, -2.7, 12.4, zg + .2, 3.4, BZ, { lean:.32, arms:[1.6, .5] }); statue(B, 2.0, 12.4, zg + .2, 3.4, BZ, { lean:-.32, arms:[.5, 1.6] });
  for (const sx of [-16.5, -11, 11, 16.5]){ B.box(1.9, 1.4, 1.7, sx - .36, 8.8, 63.0, 0xd9d5cb); const pose = { '-16.5':[.15, .6], '-11':[.9, .2], '11':[.2, .9], '16.5':[.6, .15] }[sx]; statue(B, sx - .36, 10.2, 63.0, 3.3, BZ, { arms:pose, lean:sx < 0 ? -.05 : .05 }); }
  for (const s of [-1, 1]){ const x = s*4.02 - .36, z = 67.05;
    B.blk(x - .05, x + .05, z, z + .1, 6.2, 7.6, 0x77736b); B.blk(x - .7, x + .7, z + .05, z + .1, 6.9, 7.35, 0xc8312b);
    B.blk(x - .6, x + .6, z + .05, z + .1, 3.6, 6.9, 0xc8312b); B.blk(x - .6, x + .6, z + .05, z + .1, 2.4, 3.6, 0x3f8f4a); B.blk(x - .6, x - .38, z + .1, z + .13, 2.4, 6.9, 0xf1ede2); }
  for (const s of [-1, 1]) for (const z of [71, 78]){ B.box(1.6, 2.2, 1.6, s*11.5 - .36, 0, z, ST); lamp(B, s*11.5 - .36, z, 4.4, { y:2.2, n:5, c:0x3a3632 }); }
  for (const s of [-1, 1]){ B.blk(s*10.6 - .36 - .5, s*10.6 - .36 + .5, 69, 79, 0, 1.5, ST); B.blk(s*10.6 - .36 - .65, s*10.6 - .36 + .65, 68.9, 79.1, 1.5, 1.75, LT); }
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Holy Spirit Cathedral ----------------
   Its two bell towers ended in bare posts: now each carries its tiered baroque helmet with a lantern, a gilded ball and
   an Orthodox cross; the middle gable gets its cross too. */
const HSC2 = { id:'w538208752', o:[-900.1, -113.5], f:[-.952, .306] };
function hsc2(){
  const B = new Builder(), CAP = 0x3f4a48, WH = 0xf4f1e8, GOLD = 0xd8b04a;
  for (const s of [-1, 1]){ const x = s*7.24;
    B.box(3.5, .3, 3.5, x, 25.4, 0, WH); { const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI*2, 0, Math.PI/2); g.scale(2.35, 2.0, 2.35); g.translate(x, 25.6, 0); B.add(g, CAP); }
    B.cyl(1.0, 1.0, 2.6, x, 27.3, 0, WH, 8); for (let k=0;k<8;k++){ const a = k*Math.PI/4; B.win(x + Math.sin(a)*1.0, 27.7, Math.cos(a)*1.0, .36, 1.3, a, { frame:false, glass:0x4a5568, arch:true, t:.1 }); }
    B.cyl(1.25, 1.25, .25, x, 29.9, 0, WH, 12); { const g = new THREE.SphereGeometry(1, 14, 8); g.scale(1.25, 1.5, 1.25); g.translate(x, 31.3, 0); B.add(g, CAP); }
    B.cone(.5, 1.3, x, 32.4, 0, CAP, 10); { const g = new THREE.SphereGeometry(.3, 8, 6); g.translate(x, 33.8, 0); B.add(g, GOLD); } crossOn(B, x, 33.9, 0, .95, GOLD, { orth:true }); }
  crossOn(B, 0, 21.4, 2.2, .8, GOLD, { orth:true });
  return done(B);
}

/* ---------------- Archcathedral of the Virgin Mary ----------------
   The towers carried small red caps: now the dark baroque helmets with their lanterns, gilded balls and crosses,
   and a cross over the middle gable. */
const ARC2 = { id:'w482601336', o:[-980, -322], f:[.7771, .6293] };
function arc2(){
  const B = new Builder(), CAP = 0x3b4046, WH = 0xf1e6c6, GOLD = 0xd8b04a;
  for (const x of [9.4, -7.9]){ const z = 4.2;
    B.box(3.7, .35, 3.7, x, 31.9, z, WH); { const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI*2, 0, Math.PI/2); g.scale(2.3, 2.3, 2.3); g.translate(x, 32.2, z); B.add(g, CAP); }
    B.cyl(.95, .95, 2.0, x, 34.2, z, WH, 8); for (let k=0;k<8;k++){ const a = k*Math.PI/4; B.win(x + Math.sin(a)*.95, 34.5, z + Math.cos(a)*.95, .34, 1.1, a, { frame:false, glass:0x4a5568, arch:true, t:.1 }); }
    B.cyl(1.2, 1.2, .22, x, 36.2, z, WH, 12); { const g = new THREE.SphereGeometry(1, 14, 8); g.scale(1.15, 1.35, 1.15); g.translate(x, 37.5, z); B.add(g, CAP); }
    { const g = new THREE.SphereGeometry(.28, 8, 6); g.translate(x, 39.0, z); B.add(g, GOLD); } crossOn(B, x, 39.1, z, .9, GOLD); }
  crossOn(B, .8, 28.0, 6.0, .75, GOLD);
  return done(B);
}

/* ---------------- Town Hall ----------------
   Added: the balcony with its balustrade between the columns of the entrance portico, the city's arms in the
   pediment, lamps at the foot of the steps. */
const HALL2 = { id:'w25387231', o:[-893.7, -278.8], f:[-.4338, .9011] };
function hall2(){
  const B = new Builder(), WH = 0xf3f1ea, WH2 = 0xd8d3c6, planes = [], cx = .8, zc = 15.6;
  for (const k of [-1.5, -.5, .5, 1.5]){ const x = cx + k*11.4/4.15;
    for (const s of [-1, 1]){ const vx = x + s*.92; B.disc(.56, .5, vx, 9.15, zc + .4, 0, WH, 18);
      const t = new THREE.TorusGeometry(.36, .07, 5, 16, Math.PI*1.6); t.rotateZ(s > 0 ? .4 : 2.6); t.translate(vx, 9.15, zc + .68); B.add(t, 0x8f8a7e);
      const t2 = new THREE.TorusGeometry(.18, .05, 5, 12, Math.PI*1.5); t2.rotateZ(s > 0 ? 1.4 : 3.6); t2.translate(vx, 9.15, zc + .7); B.add(t2, 0x8f8a7e); B.disc(.07, .1, vx, 9.15, zc + .7, 0, 0x8f8a7e, 8); }
    B.box(2.4, .3, 1.2, x, 9.5, zc, WH);
    B.box(1.9, .22, 1.3, x, 9.66, zc, WH);
    // shading down both flanks of the round shaft, so the column reads as round and free-standing
    for (const sd of [-1, 1]){ const g = new THREE.CylinderGeometry(.73, .85, 7.6, 12, 1, true, sd > 0 ? Math.PI*.28 : Math.PI*1.22, Math.PI*.5); g.translate(x, 1.3 + 3.8, zc); B.add(g, 0xbfb9ad); } }
  // the wall behind the colonnade in the porch's shade
  B.blk(cx - 5.4, cx + 5.4, 12.78, 12.86, .7, 9.25, 0xb9b3a6);
  planes.push(canvasPlane(512, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f6f4ee';
    c.fillRect(0, 0, w, 9); c.fillRect(0, h - 8, w, 8);
    for (let i=0;i<22;i++){ const x = 12 + i*(w - 24)/21; c.beginPath(); c.moveTo(x - 4, 9); c.quadraticCurveTo(x - 11, 30, x - 5, h - 14); c.lineTo(x - 7, h - 8); c.lineTo(x + 7, h - 8); c.lineTo(x + 5, h - 14); c.quadraticCurveTo(x + 11, 30, x + 4, 9); c.fill(); } },
    10.2, 1.05, cx, 5.95, zc - .02, 0, { cut:true }));
  planes.push(canvasPlane(256, 256, (c, w) => { c.clearRect(0, 0, w, w);
    const sh = () => { c.beginPath(); c.moveTo(24, 16); c.lineTo(232, 16); c.lineTo(232, 140); c.quadraticCurveTo(232, 226, 128, 248); c.quadraticCurveTo(24, 226, 24, 140); c.closePath(); };
    c.fillStyle = '#d9b24c'; sh(); c.fill(); c.save(); c.translate(128, 132); c.scale(.9, .9); c.translate(-128, -132); c.fillStyle = '#2f5fa8'; sh(); c.fill(); c.restore();
    c.fillStyle = '#e9c45a'; c.beginPath(); c.arc(128, 66, 17, 0, 7); c.fill(); c.strokeStyle = '#f3dc8a'; c.lineWidth = 5; c.beginPath(); c.arc(128, 66, 27, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(108, 88); c.quadraticCurveTo(128, 80, 148, 88); c.lineTo(162, 200); c.quadraticCurveTo(128, 214, 94, 200); c.closePath(); c.fill();
    c.fillStyle = '#f3ead2'; for (const sx of [-1, 1]){ c.beginPath(); c.arc(128 + sx*62, 150, 10, 0, 7); c.fill(); c.beginPath(); c.ellipse(128 + sx*72, 140, 16, 7, sx*.6, 0, 7); c.fill(); c.beginPath(); c.arc(128 + sx*58, 96, 8, 0, 7); c.fill(); c.beginPath(); c.ellipse(128 + sx*67, 88, 13, 6, sx*.6, 0, 7); c.fill(); } },
    2.5, 2.5, cx, 11.75, 16.95, 0, { cut:true }));
  for (const s of [-1, 1]) lamp(B, cx + s*7.4, 18.6, 3.6, { n:3, y:.2 });
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Cathedral of Saints Peter and Paul ----------------
   Added: bells in the belfry openings, lamps and steps at the west door, gilded balls under the crosses. */
const PP2 = { id:'w25387312', o:[-1199.56, -157.23], f:[-.96943, -.24537] };
function pp2(){
  const B = new Builder(), GOLD = 0xd9b24c, BR = 0xb08a3c, BASE = 0xd2c8ae;
  for (const s of [-1, 1]){ const cx = s*8.5, cz = -4.6;
    for (let k=0;k<4;k++){ const ry = k*Math.PI/2, x = cx + Math.sin(ry)*1.75, z = cz + Math.cos(ry)*1.75; B.cyl(.42, .2, .62, x, 20.2, z, BR, 10); B.cyl(.05, .05, .5, x, 20.8, z, 0x3a3632, 5); const g = new THREE.SphereGeometry(.09, 6, 5); g.translate(x, 20.12, z); B.add(g, 0x3a3632); }
    { const g = new THREE.SphereGeometry(.34, 10, 8); g.translate(cx, 24.3 + 3.75, cz); B.add(g, GOLD); }
    lamp(B, s*4.4, 2.2, 3.4, { n:3, y:.3 }); }
  B.blk(-3.2, 3.2, 0, 1.6, -2.5, .3, BASE); B.blk(-3.8, 3.8, 1.6, 2.6, -2.5, .15, BASE);
  const WH = 0xf7f3e6;
  for (const s of [-1, 1]){ for (const x of [s*6.75, s*10.3]) B.blk(x - .5, x + .5, -2.5, -1.95, .45, 17.6, WH);
    for (const y of [9.1, 17.4]) B.blk(s*6.0, s*11.0, -2.6, -1.8, y, y + .6, WH);
    for (const [y, h] of [[2.8, 2.4], [10.6, 2.1]]){ archivolt(B, s*8.5, y + h, -2.48, .48, .26, WH, { n:8, t:.12, key:true }); B.blk(s*8.5 - .75, s*8.5 + .75, -2.5, -2.2, y - .35, y - .15, WH); } }
  B.blk(-6.6, 6.6, -6.4, -5.9, 16.9, 17.5, WH);
  archivolt(B, 0, 11.4, -6.32, .95, .34, WH, { n:10, t:.14, key:true });
  // the towers: cornices that stand out and cast a shadow between the tiers, white surrounds on the belfry arches
  for (const s of [-1, 1]){ const cx = s*8.5, cz = -4.6;
    for (const [y, e] of [[9.15, .8], [17.45, .95], [23.95, .7]]){ B.box(4.2 + 2*e - .3, .2, 4.2 + 2*e - .3, cx, y - .2, cz, 0x9d968a); B.box(4.2 + 2*e, .6, 4.2 + 2*e, cx, y, cz, WH); }
    for (const [y, h, w] of [[2.8, 2.4, .9], [10.6, 2.1, .85]]){ const fz = cz + 2.16; for (const sx of [-1, 1]) B.box(.22, h, .2, cx + sx*(w/2 + .2), y, fz, WH); B.box(w + .7, .2, .26, cx, y - .25, fz, WH);
      const t = new THREE.TorusGeometry(w/2 + .2, .12, 5, 10, Math.PI); t.translate(cx, y + h, fz); B.add(t, WH); }
    for (let k=0;k<4;k++){ const ry = k*Math.PI/2, nx = Math.sin(ry), nz = Math.cos(ry), f = 2.14;
      const g = new THREE.TorusGeometry(.72, .16, 5, 12, Math.PI); g.translate(0, 22.2, 0); g.rotateY(ry); g.translate(cx + nx*f, 0, cz + nz*f); B.add(g, WH); } }
  // the long side to Nemiga: white surrounds round each pair of tall windows and a deeper cornice under the roof
  for (const sd of [-1, 1]){ const x = sd*5.52;
    for (const zc of [-10.3, -15.6, -20.9, -26.2]){ for (const dz of [-1.45, 0, 1.45]) B.box(.3, 2.55, dz ? .3 : .22, x + sd*.15, 13.3, zc + dz, WH);
      B.box(.32, .25, 3.5, x + sd*.16, 13.15, zc, WH);
      const t = new THREE.TorusGeometry(1.45, .16, 5, 14, Math.PI); t.rotateY(Math.PI/2); t.translate(x + sd*.15, 15.85, zc); B.add(t, WH); }
    B.box(.9, .55, 25.4, sd*(5.5 + .35), 16.95, -19.15, WH); }
  const planes = [];
  return { g:B.geometry(), extra:planes };
}

/* ---------------- Hotel Europe ----------------
   Added at the rounded corner: the glass canopy over the entrance, the row of flags above it, the lanterns. */
const EUR2 = { id:'w25327595', o:[-855.6, -377.1], f:[0, -1] };
function eur2(){
  const B = new Builder(), cxx = 5.7, czz = .8, R = 4.0, am = Math.atan2(.8, -5.7);
  const at = (a, r) => [cxx + r*Math.cos(a), czz - r*Math.sin(a)];
  { const s = new THREE.Shape(), N = 14; for (let i=0;i<=N;i++){ const a = am - .7 + 1.4*i/N, [x, z] = at(a, R + 2.6); i ? s.lineTo(x, -z) : s.moveTo(x, -z); } for (let i=N;i>=0;i--){ const a = am - .7 + 1.4*i/N, [x, z] = at(a, R - .1); s.lineTo(x, -z); }
    const g = new THREE.ExtrudeGeometry(s, { depth:.14, bevelEnabled:false }); g.rotateX(-Math.PI/2); g.translate(0, 3.55, 0); B.add(g, 0x9fc2cf);
    const g2 = new THREE.ExtrudeGeometry(s, { depth:.1, bevelEnabled:false }); g2.rotateX(-Math.PI/2); g2.translate(0, 3.45, 0); B.add(g2, 0x2f2c2a); }
  for (let i=0;i<3;i++){ const a = am - .45 + i*.45, [x, z] = at(a, R + 2.45); flag(B, x, 3.69, z, 3.3, { w:1.6, ry:a }); }
  for (const da of [-.75, .75]){ const [x, z] = at(am + da, R + 2.9); lamp(B, x, z, 3.6, { n:3 }); }
  const WH = 0xf4f0e6, run = (pts, fn) => { for (let i=0;i<pts.length - 1;i++){ const [xa, za] = pts[i], [xb, zb] = pts[i + 1], L = Math.hypot(xb - xa, zb - za); fn((xa + xb)/2, (za + zb)/2, L, Math.atan2(-(zb - za), xb - xa), xa, za, xb, zb); } };
  const lenina = [[2.5, 3.2], [23.5, 30.4]];
  for (const pts of [lenina]) run(pts, (mx, mz, L, ry, xa, za, xb, zb) => { const nx = -(zb - za)/L, nz = (xb - xa)/L, o = (d) => [mx + nx*d, mz + nz*d];
    let [x, z] = o(.25); B.box(L + .3, .35, .5, x, 4.5, z, WH, ry); [x, z] = o(.4); B.box(L + .6, .55, .8, x, 21.5, z, WH, ry); [x, z] = o(.2); B.box(L, .9, .4, x, 0, z, 0x8f8578, ry); });
  // the terrace: a low stone deck, a brick base with a cast-iron fence along the street, white umbrellas over the tables
  { const [xa, za] = lenina[0], [xb, zb] = lenina[1], L = Math.hypot(xb - xa, zb - za), ux = (xb - xa)/L, uz = (zb - za)/L, nx = -uz, nz = ux, ry = Math.atan2(-uz, ux);
    const at2 = (t, d) => [xa + ux*t + nx*d, za + uz*t + nz*d];
    { const [x, z] = at2(18, 3.6); B.box(24, .25, 6.4, x, 0, z, 0xbfb6a6, ry); const [fx, fz] = at2(18, 6.8); B.box(24, .6, .45, fx, 0, fz, 0x5a3229, ry); B.box(24, .1, .12, fx, 1.45, fz, 0x1d1b1a, ry); B.box(24, .08, .1, fx, .7, fz, 0x1d1b1a, ry); }
    for (let t = 6.2; t <= 29.9; t += .35){ const [x, z] = at2(t, 6.8); B.box(.06, .9, .06, x, .6, z, 0x1d1b1a); }
    for (let t = 6; t <= 30.1; t += 4){ const [x, z] = at2(t, 6.8); B.box(.6, 1.7, .6, x, 0, z, 0x5a3229); B.box(.72, .12, .72, x, 1.7, z, 0x4a2a22); }
    for (let t = 9; t <= 28; t += 4.7){ const [x, z] = at2(t, 3.6); B.cyl(.06, .06, 2.5, x, .25, z, 0x6b655d, 5); B.cone(1.6, .7, x, 2.5, z, 0xefe9dc, 10); B.cyl(.5, .5, .08, x, .95, z, 0x7a5a3c, 10); B.cyl(.06, .06, .7, x, .25, z, 0x3a3632, 5); } }
  return done(B);
}

/* ---------------- National Art Museum ----------------
   Added: the sculpture group over the middle of the attic, the wreaths on the attic's ends, the white statues in
   their niches on the side bays, the painted banners hung between the columns, the wide steps. */
const ART2 = { id:'w25327627', o:[-567, -831], f:[.7986, .6018] };
function artPrep(D, idOf){ for (const r of D.b) if (idOf(r) === ART2.id){ r[5] = '#9f998c'; r[21] = 1; } }
function art2(){
  const B = new Builder(), ST = 0x9f998c, LT = 0xcbc5b7, WHT = 0xece8dc, planes = [];
  B.blk(-13.5, 13.5, -1, .9, 14.0, 16.4, ST); B.blk(-13.8, 13.8, -1.1, 1.2, 16.4, 16.85, LT); B.blk(-4.5, 4.5, -.8, .9, 16.85, 17.6, ST); B.blk(-2.2, 2.2, -.6, .8, 17.6, 18.1, LT);
  figure(B, 0, 18.1, .1, 3.0, WHT, { plinth:false, arm:.8 }); for (const s of [-1, 1]){ B.box(1.3, .9, .9, s*1.5, 18.1, .1, WHT); figure(B, s*1.5, 18.6, .1, 1.7, WHT, { plinth:false }); }
  for (const s of [-1, 1]){ B.disc(.95, .16, s*10.2, 15.2, .95, 0, LT, 16); B.disc(.6, .2, s*10.2, 15.2, .95, 0, ST, 16); }
  for (const s of [-1, 1]){ const x = s*20.2; B.blk(x - 3.0, x + 3.0, .3, .62, 0, 13.6, ST); B.blk(x - 2.1, x + 2.1, .62, .85, 3.0, 9.2, LT); B.blk(x - 1.4, x + 1.4, .85, .92, 3.4, 8.0, 0x6f6a60);
    { const g = new THREE.CylinderGeometry(1.4, 1.4, .1, 14, 1, false, Math.PI/2, Math.PI); g.rotateX(Math.PI/2); g.translate(x, 8.0, .88); B.add(g, 0x6f6a60); }
    pediment(B, x - 2.3, x + 2.3, .9, 9.9, 1.1, { c:LT, tymp:ST, d:.3, back:.3, t:.24, base:false }); B.blk(x - 2.3, x + 2.3, .6, 1.15, 9.6, 9.9, LT);
    B.box(1.5, 1.6, 1.1, x, 1.6, 1.25, LT); statue(B, x, 3.2, 1.25, 3.6, WHT, { arms:[.2, 1.1] }); }
  const pics = [['#8a3b2e', '#d9b27a'], ['#3d5f4a', '#c9c08a'], ['#2f4f7a', '#d8c7a0'], ['#6a4a2e', '#b8c2a0'], ['#7a2f3a', '#e0c890']];
  for (let i=0;i<5;i++) planes.push(canvasPlane(96, 64, (c, w, h) => { c.fillStyle = pics[i][0]; c.fillRect(0, 0, w, h); c.fillStyle = pics[i][1]; c.beginPath(); c.ellipse(w*(.3 + .1*i), h*.55, w*.28, h*.3, 0, 0, 7); c.fill(); c.fillStyle = pics[(i + 2) % 5][0]; c.fillRect(w*.6, h*.2, w*.25, h*.5); c.strokeStyle = '#c9a24a'; c.lineWidth = 5; c.strokeRect(2, 2, w - 4, h - 4); },
    2.4, 1.7, -9.4 + i*4.7, 9.2, .56));
  B.blk(-11.7, 11.7, .38, .5, 1.6, 12.9, 0x77706a);
  for (let i=0;i<4;i++){ const x = -7.05 + i*4.7; B.blk(x - .8, x + .8, .5, .56, 1.6, 4.9, 0x5a3e2c); }
  for (let i=0;i<4;i++) B.blk(-11.5 - i*.4, 11.5 + i*.4, 1.5, 3.6 + i*.5, 0, 1.6 - i*.4, 0x9a9488);
  return { g:B.geometry(), extra:planes };
}

/* ---------------- the houses on Victory Square ----------------
   Added along the curved fronts that carry the slogan: a deeper cornice, pedestals with vases on the parapet, and
   the steel frame behind the red letters. */
const VIC2 = { id:'w25431445', o:[430, 330], f:[0, -1] };
const VIC_FRONTS = [[23.4, [[23.0, -11.9], [0.1, 13.4], [1.6, 18.1], [3.7, 28.1], [4.3, 32.3], [4.6, 43.3], [2.8, 56.5], [0.7, 64.3], [-2.9, 72.7], [20.2, 99.1]], 1],
  [23.2, [[-22.3, -66.4], [-58.3, -21.9], [-62.8, -24.0], [-70.8, -26.1], [-76.8, -26.8], [-82.7, -26.9], [-87.4, -26.7], [-92.1, -25.8], [-96.6, -24.4], [-101.6, -22.0], [-138.8, -66.2]], -1]];
function vic2(){
  const B = new Builder(), LT = 0xeee8d6, IR = 0x4a4744;
  for (const [h, pts] of VIC_FRONTS){ let cxm = 0, czm = 0; for (const p of pts){ cxm += p[0]; czm += p[1]; } cxm /= pts.length; czm /= pts.length;
    for (let i=0;i<pts.length - 1;i++){ const [xa, za] = pts[i], [xb, zb] = pts[i + 1], L = Math.hypot(xb - xa, zb - za), ry = Math.atan2(-(zb - za), xb - xa);
      // outward normal: away from the middle of the house (the far ends of the chain lie behind it)
      let nx = (zb - za)/L, nz = -(xb - xa)/L; const mx = (xa + xb)/2, mz = (za + zb)/2;
      const out = VIC_OUT[pts === VIC_FRONTS[0][1] ? 0 : 1]; if (nx*out[0] + nz*out[1] < 0){ nx = -nx; nz = -nz; }
      B.box(L + .6, .45, 1.5, mx + nx*.4, h - 1.0, mz + nz*.4, LT, ry); B.box(L + .9, .3, 2.0, mx + nx*.55, h - .55, mz + nz*.55, LT, ry);
      const n = Math.max(1, Math.round(L/6)); for (let k=0;k<=n;k++){ const t = k/n, x = xa + (xb - xa)*t + nx*.25, z = za + (zb - za)*t + nz*.25; if (k === n && i < pts.length - 2) continue; B.box(.8, 1.5, .8, x, h - .25, z, LT, ry); vase(B, x, h + 1.25, z, 1.2, LT); }
    } }
  return done(B);
}
const VIC_OUT = [[1, 0], [0, 1]];

/* ---------------- registry ---------------- */
const EXTRAS = [
  { ...BOOTH, model:booth, replace:true, h:5 },
  { ...GOV2, model:gov2 }, { ...CHURCH2, model:church2 }, { ...POST2, model:post2, prep:postPrep }, { ...MINSK2, model:minsk2 }, { ...KGB2, model:kgb2 },
  { ...GUM2, model:gum2, prep:gumPrep }, { ...BANK2, model:bank2, prep:bankPrep }, { ...REP2, model:rep2, prep:repPrep }, { ...TU2, model:tu2 }, { ...KUP2, model:kup2 }, { ...OFF2, model:off2, prep:offPrep },
  { ...CIR2, model:cir2 }, { ...OPERA2, model:opera2, prep:operaPrep }, { ...HSC2, model:hsc2 }, { ...ARC2, model:arc2 }, { ...HALL2, model:hall2 }, { ...PP2, model:pp2 },
  { ...EUR2, model:eur2 }, { ...ART2, model:art2, prep:artPrep }, { ...VIC2, model:vic2 },
];
// rows that a model replaces leave the general list (their ground plans stay as walls for walking)
export function prepExtras(D, pis){
  const idOf = r => D.bp[r[3]]?.id, gone = new Set(EXTRAS.filter(e => e.replace).map(e => e.id)), solid = D.walkAround || (D.walkAround = []);
  for (const r of D.b){ const e = EXTRAS.find(e => e.id === idOf(r)); if (e && pis[e.id] == null) pis[e.id] = r[3]; }
  D.b = D.b.filter(r => { if (!gone.has(idOf(r))) return true; if ((r[2] || 0) < 2.4) solid.push(r[0][0]); return false; });
  for (const e of EXTRAS) if (e.prep) e.prep(D, idOf);
}
export function extraLandmarks(kit){ Builder = kit.Builder; canvasPlane = kit.canvasPlane; return EXTRAS; }
