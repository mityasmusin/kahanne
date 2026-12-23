/* Third set of hand-built landmarks (23 December 2026): Saint Roch's church on Zalataja Horka and the Kamarouka market hall.
   Same frame as the others: +Z out of the main front, +X to the right as seen from the front, Y up, the origin on the ground
   at the middle of the front. Every measure and colour below is listed with its source in tools/districts/kamarouka_facts.json
   (ground plans from OpenStreetMap, shapes and colours from the 2026 street panoramas and from photographs); the checker
   tools/districts/check_facts.py fails when a number here is not accounted for there. */
import * as THREE from 'three';
let Builder, canvasPlane, K;
export function setKit3(kit){ Builder = kit.Builder; canvasPlane = kit.canvasPlane; K = kit; }
const R90 = Math.PI/2;
// flat faces turned so that they face upwards (roofs) or away from the point `from` (walls)
function tris(B, T, c, from){
  const p = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (const t of T){ a.set(t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]); b.set(t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]); n.crossVectors(a, b);
    const out = from ? n.x*(t[0][0] - from[0]) + n.y*(t[0][1] - from[1]) + n.z*(t[0][2] - from[2]) : n.y;
    p.push(...t[0], ...(out >= 0 ? t[1] : t[2]), ...(out >= 0 ? t[2] : t[1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return B.add(g, c);
}
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
function letters(s, w, h, x, y, z, ink, ry = 0){
  return canvasPlane(2048, 160, (c, cw, ch) => { c.fillStyle = ink; c.font = '800 ' + Math.round(ch*.8) + 'px "Arial Narrow", Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    try { c.letterSpacing = '14px'; } catch (e){}
    c.fillText(s, cw/2, ch*.54, cw*.97); }, w, h, x, y, z, ry, { cut:true });
}

/* ---------------- Saint Roch's (the Holy Trinity) on Zalataja Horka, 1861 to 1864 ----------------
   A small white neo-Gothic church under a red roof: a square tower grows out of the middle of the gabled front, with a
   pointed door, a lancet over it, a belfry with pointed openings, pinnacles and a dark spire; five lancets between
   stepped buttresses on each side; a lower chancel with a three-sided apse and a lean-to sacristy on either side. */
const ROCH = { id:'w25325882', o:[672.55, 553.0], f:[-.825, .566] };
function stRoch(){
  const B = new Builder(), { lancet } = K, WH = 0xf3f1ea, TRIM = 0xe2dfd4, RED = 0x8e3f2e, SPIRE = 0x3b3d42, GL = 0x4a5f8a, DOOR = 0x35507a;
  // the buttresses a shade darker than the wall and their set-offs darker still, so they read from the side (review of 24 December 2026)
  const BUT = 0xdedad0, SET = 0xc4bfb2;
  const hw = 7.5, len = 20.2, EV = 12.0, RIDGE = 4.5;                                      // the nave: 15 m wide, 20.2 m long, tall for its plan
  B.blk(-hw - .2, hw + .2, -len - .2, .2, 0, .6, WH); B.blk(-hw, hw, -len, 0, .6, EV, WH);
  B.blk(-hw - .15, hw + .15, -len - .1, .1, EV - .3, EV, TRIM);
  // the red roof stops behind the two white gable walls, which stand a little above it
  B.gable(2*hw + .6, RIDGE, len - .9, 0, EV, -len/2, RED); B.gable(2*hw + .7, RIDGE + .35, .5, 0, EV, -.25, WH); B.gable(2*hw + .7, RIDGE + .35, .45, 0, EV, -len + .22, WH);
  for (const s of [-1, 1]){
    for (let i=0;i<=5;i++){ const z = -i*len/5; B.box(.9, 7.4, .8, s*(hw + .45), 0, z, BUT, 0); B.box(.55, 3.4, .7, s*(hw + .27), 7.4, z, BUT, 0); B.box(.75, .2, .9, s*(hw + .4), 7.4, z, SET, 0); B.box(.6, .2, .8, s*(hw + .3), 10.8, z, SET, 0); }
    for (let i=0;i<5;i++) lancet(B, s*(hw + .02), 4.5, -(i + .5)*len/5, 1.5, 4.2, s*R90, { frame:TRIM, glass:GL, bars:true });
    B.box(1.1, EV + .4, 1.1, s*hw, 0, 0, WH, Math.PI/4); B.pyramid(1.0, 1.6, s*hw, EV + .4, 0, SPIRE, Math.PI/4);   // the front corners: a turret with a dark cap
    lancet(B, s*5.0, 4.5, .02, 1.3, 4.2, 0, { frame:TRIM, glass:GL, bars:true });                                  // a tall lancet in each side bay of the front
  }
  // the tower: its front is the middle bay of the front wall
  const tw = 2.9, T1 = 19.0, T2 = 24.0;
  B.blk(-tw, tw, -5.3, .5, 0, T1, WH);
  for (const y of [EV, 15.5, T1]) B.blk(-tw - .12, tw + .12, -5.42, .62, y, y + .25, TRIM);
  lancet(B, 0, .6, .52, 1.9, 2.9, 0, { frame:TRIM, glass:DOOR }); lancet(B, 0, 6.4, .52, 1.3, 3.6, 0, { frame:TRIM, glass:GL, bars:true });
  for (const d of [-.75, .75]) for (const [x, z, ry] of [[d, .52, 0], [d, -5.32, Math.PI], [tw + .02, -2.4 + d, R90], [-tw - .02, -2.4 + d, -R90]]) lancet(B, x, 16.0, z, .7, 1.8, ry, { frame:TRIM, glass:GL });   // two narrow lancets a face
  for (const sx of [-1, 1]) for (const z of [.2, -5.0]){ B.box(.6, 1.4, .6, sx*(tw - .3), T1, z, WH); B.pyramid(.6, 1.2, sx*(tw - .3), T1 + 1.4, z, SPIRE); }
  B.blk(-2.1, 2.1, -4.5, -.3, T1, T2, WH);
  for (const [x, z, ry] of [[0, -.28, 0], [0, -4.52, Math.PI], [2.12, -2.4, R90], [-2.12, -2.4, -R90]]) lancet(B, x, T1 + .9, z, .9, 2.4, ry, { frame:TRIM, glass:GL, bars:true });   // belfry openings glazed, never a black hole
  B.blk(-2.3, 2.3, -4.7, -.1, T2, T2 + .3, TRIM);
  B.pyramid(4.6, 5.5, 0, T2 + .3, -2.4, SPIRE);
  B.box(.14, 1.9, .14, 0, T2 + 5.7, -2.4, 0x2a2a2a); B.box(.9, .14, .14, 0, T2 + 6.8, -2.4, 0x2a2a2a);
  // the chancel and its three-sided apse, almost as tall as the nave; a lower sacristy on either side
  const CE = 11.0, SE = 7.5, c0 = -4.8, c1 = 4.5, cz = -26.7, az = -30.6;
  B.blk(c0, c1, cz, -len, 0, CE, WH); B.gable(c1 - c0 + .5, 4.5, -(cz + len) + .3, (c0 + c1)/2, CE, (cz - len)/2, RED);
  const ap = [[c0, cz], [-2.9, az], [2.2, az], [c1, cz]], W = [], Rf = [], apex = [(c0 + c1)/2, CE + 4.3, cz];
  for (let i=0;i<3;i++){ const a = ap[i], b = ap[i + 1]; W.push(...quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], CE, b[1]], [a[0], CE, a[1]])); Rf.push([[a[0], CE, a[1]], [b[0], CE, b[1]], apex]); }
  tris(B, W, WH, [0, 3, cz + 1]); tris(B, Rf, RED);
  lancet(B, -.35, 4.0, az - .02, 1.2, 4.0, Math.PI, { frame:TRIM, glass:GL });
  B.blk(-9.9, c0, cz, -len, 0, SE, WH); B.shed(-(cz + len), 2.2, 5.3, c0, SE, (cz - len)/2, RED, -R90);
  B.blk(c1, 10.0, cz, -len, 0, SE, WH); B.shed(-(cz + len), 2.2, 5.7, c1, SE, (cz - len)/2, RED, R90);
  for (const y of [1.6, 4.6]){ B.win(-9.92, y, (cz - len)/2, 1.0, 1.6, -R90, { frame:TRIM, glass:GL }); B.win(10.02, y, (cz - len)/2, 1.0, 1.6, R90, { frame:TRIM, glass:GL }); }
  B.blk(-3.4, 3.4, .5, 1.7, 0, .3, WH); B.blk(-3.0, 3.0, .5, 1.3, .3, .6, WH);                     // two steps to the door
  return { g:B.geometry() };
}

/* ---------------- the Kamarouka market hall, 1979 ----------------
   One concrete shell over a square 108.6 m across, standing on its four corners: each side is a shallow arch with a deep
   white edge, glazed below; the roof is dull green, with a white box on its crown. The front faces Very Kharuzhaj Street
   and carries the market's name in green letters and a red greeting over the doors. */
const HALL = { id:'w26475910', o:[462.5, 1475.25], f:[-.683, -.731] };
const A = 54.3, HC = 23.5, RISE = 9.0, FT = 1.0, IN = 4.0;
const shell = (u, v) => HC - RISE*(u*u + v*v);                                               // corners 5.5 m, middle of a side 14.5 m, crown 23.5 m
function marketHall(){
  const B = new Builder(), WHT = 0xf2f2ee, SOFF = 0xe4decb, ROOF = 0x5d6653, GLASS = 0x61738a, SHOP = 0x3d4a57, MULL = 0xe9e9e4, CAP = 0xe6e6e2;
  const n = 12, R = [], pt = (u, v) => [u*A, shell(u, v), v*A - A];
  for (let i=0;i<n;i++) for (let j=0;j<n;j++){ const u0 = -1 + 2*i/n, u1 = u0 + 2/n, v0 = -1 + 2*j/n, v1 = v0 + 2/n; R.push(...quad(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1))); }
  tris(B, R, ROOF);
  // each side: the thin white edge of the shell, its deep shaded soffit, and the wall set back under it. The wall is dark
  // glass to 2.2 m, white panels and a canopy to 5 m, and glass above that up to the soffit; the north-west side, towards
  // Kujbysheva Street, has a blank light base with a few small windows instead of shop glass
  const m = 24, side = (t, k, inset, y) => { const q = t*A, d = A - inset; return k === 0 ? [q, y, -inset] : k === 1 ? [d, y, -A - q] : k === 2 ? [-q, y, -2*A + inset] : [-d, y, -A + q]; };
  const edge = t => HC - RISE*(1 + t*t), LOW = 2.2, MID = 5.0;
  for (let k=0;k<4;k++){ const F = [], S = [], G = [], G0 = [], P = [], ry = -k*R90, mid = [0, 8, -A];
    for (let i=0;i<m;i++){ const t0 = -1 + 2*i/m, t1 = t0 + 2/m, e0 = edge(t0), e1 = edge(t1), y0 = Math.max(0, e0 - FT), y1 = Math.max(0, e1 - FT), cut = (a, b) => [Math.min(b, Math.max(a, y0)), Math.min(b, Math.max(a, y1))];
      F.push(...quad(side(t0, k, 0, e0 - FT), side(t1, k, 0, e1 - FT), side(t1, k, 0, e1 + .05), side(t0, k, 0, e0 + .05)));
      S.push(...quad(side(t0, k, 0, e0 - FT), side(t1, k, 0, e1 - FT), side(t1, k, IN, e1 - FT), side(t0, k, IN, e0 - FT)));
      const band = (a, b, L) => { const [h0, h1] = cut(a, b); if (Math.max(h0, h1) > a + .01) L.push(...quad(side(t0, k, IN, a), side(t1, k, IN, a), side(t1, k, IN, h1), side(t0, k, IN, h0))); };
      band(0, LOW, k === 3 ? P : G0); band(LOW, MID, P); band(MID, 40, G);
      const p = side(t0, k, IN - .15, 0); if (i && y0 > MID) B.box(.35, y0 - MID, .3, p[0], MID, p[2], MULL, ry);
      const c = side((t0 + t1)/2, k, IN - .7, 4.2), ym = Math.min(y0, y1), w = 2*A/m + .05;
      if (ym > 5.2) B.box(w, .8, 1.4, c[0], 4.2, c[2], WHT, ry);
      if (ym > 9.3){ const c2 = side((t0 + t1)/2, k, IN - .2, 8.6); B.box(w, .3, .4, c2[0], 8.6, c2[2], MULL, ry); }
      if (k === 3 && i % 4 === 2 && ym > 3){ const q = side((t0 + t1)/2, k, IN - .03, 0); B.win(q[0], .9, q[2], 1.3, 1.0, ry, { frame:WHT, glass:GLASS }); } }
    tris(B, F, WHT, mid); tris(B, S.map(t => [t[0], t[2], t[1]]), SOFF, [0, 30, -A]); tris(B, G, GLASS, mid); tris(B, G0, SHOP, mid); tris(B, P, WHT, mid); }
  for (const sx of [-1, 1]) for (const sz of [0, 1]) B.box(2.4, 5.0, 2.4, sx*(A - 1.5), 0, sz ? -2*A + 1.5 : -1.5, WHT, Math.PI/4);      // the four corner piers
  B.blk(-7.5, 7.5, -A - 7.5, -A + 7.5, shell(.14, .14) - .4, 26, CAP);                             // the box on the crown
  // the front: name board, greeting over the doors, four glazed doors; the name stands on the north-west side too
  B.blk(-15, 15, -IN + .3, -IN + .7, 9.6, 12.6, WHT); B.blk(-13, 13, -IN + .2, -IN + 2.2, 4.2, 5.4, WHT);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) B.win(x, 0, -IN + .12, 2.0, 2.6, 0, { frame:WHT, glass:0x4d5b68 });
  B.blk(-A + IN - .7, -A + IN - .3, -1.67*A - 9.5, -1.67*A + 9.5, 6.3, 8.1, WHT);
  const planes = [letters('КОМАРОВСКИЙ РЫНОК', 27, 2.1, 0, 11.1, -IN + .74, '#2f8a3c'), letters('САРДЭЧНА ЗАПРАШАЕМ', 22, .85, 0, 4.8, -IN + 2.24, '#c0392b'),
    letters('КОМАРОВСКИЙ РЫНОК', 17.5, 1.3, -A + IN - .74, 7.2, -1.67*A, '#2f8a3c', -R90)];
  return { g:B.geometry(), extra:planes };
}
function hallPrep(D){ (D.walkAround || (D.walkAround = [])).push([576.8, 1517.6, 502.7, 1438.3, 422.3, 1512.2, 496.3, 1591.6]); }

export const EXTRAS3 = [
  { ...ROCH, model:stRoch, replace:true, h:32 },
  { ...HALL, model:marketHall, replace:true, h:26, prep:hallPrep },
];
