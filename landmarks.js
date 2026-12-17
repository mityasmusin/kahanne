/* Signature buildings modelled by hand from street panoramas instead of from OpenStreetMap outlines:
   the Belarusian State Circus, the Yanka Kupala National Theatre, the Red Church (Saints Simon and Helena),
   the Palace of Culture of the Trade Unions,
   and the portico and corner tower of the building at Independence Avenue 17.
   Each model is built in its own frame: +Z points out of the main front, +X to the right as seen from the front, Y up. */
import * as THREE from 'three';

const D2R = Math.PI/180;

class Builder {
  constructor(){ this.L = []; }
  add(g, c){ this.L.push([g, c]); return g; }
  put(g, x, y, z, ry, c){ if (ry) g.rotateY(ry); g.translate(x, y, z); return this.add(g, c); }
  box(w, h, d, x, y, z, c, ry=0){ const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h/2, 0); return this.put(g, x, y, z, ry, c); }
  // box given by its x and z extents
  blk(x0, x1, z0, z1, y0, y1, c){ return this.box(Math.abs(x1-x0), y1-y0, Math.abs(z1-z0), (x0+x1)/2, y0, (z0+z1)/2, c); }
  cyl(r0, r1, h, x, y, z, c, seg=16, open=false, t0=0, tl=Math.PI*2){ const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open, t0, tl); g.translate(x, y + h/2, z); return this.add(g, c); }
  // annular sector between radii r0 < r1 and angles t0..t1 (0 = front, positive to the right), from y to y + h
  ring(r0, r1, t0, t1, h, y, c, seg=24){
    const s = new THREE.Shape(), n = Math.max(2, Math.round(seg*Math.abs(t1-t0)/Math.PI)), pt = (r, t) => [r*Math.sin(t), -r*Math.cos(t)];
    for (let i=0;i<=n;i++){ const [a, b] = pt(r1, t0 + (t1-t0)*i/n); i ? s.lineTo(a, b) : s.moveTo(a, b); }
    for (let i=n;i>=0;i--){ const [a, b] = pt(r0, t0 + (t1-t0)*i/n); s.lineTo(a, b); }
    const g = new THREE.ExtrudeGeometry(s, { depth:h, bevelEnabled:false }); g.rotateX(-Math.PI/2); g.translate(0, y, 0); return this.add(g, c);
  }
  // triangular prism: gable w wide and h high, len deep along Z
  gable(w, h, len, x, y, z, c, ry=0){
    const s = new THREE.Shape(); s.moveTo(-w/2, 0); s.lineTo(w/2, 0); s.lineTo(0, h); s.lineTo(-w/2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth:len, bevelEnabled:false }); g.translate(0, 0, -len/2); return this.put(g, x, y, z, ry, c);
  }
  // lean-to roof: high at the back (z = 0), falling to the front (z = d)
  shed(w, h, d, x, y, z, c, ry=0){
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(d, 0); s.lineTo(0, h); s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth:w, bevelEnabled:false }); g.translate(0, 0, -w/2); g.rotateY(-Math.PI/2); return this.put(g, x, y, z, ry, c);
  }
  // hipped roof over a w x d rectangle, ridge along the longer side
  hip(w, d, h, x, y, z, c, ry=0){
    if (d > w) return this.hip(d, w, h, x, y, z, c, ry + Math.PI/2);
    const a = w/2, b = d/2, r = a - b, V = [[-a,0,b],[a,0,b],[a,0,-b],[-a,0,-b],[-r,h,0],[r,h,0]];
    const F = [[0,1,5],[0,5,4],[2,3,4],[2,4,5],[1,2,5],[3,0,4]], p = [];
    for (const f of F) for (const i of f) p.push(...V[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return this.put(g, x, y, z, ry, c);
  }
  pyramid(s, h, x, y, z, c, ry=0){ const g = new THREE.ConeGeometry(s/Math.SQRT2, h, 4, 1); g.rotateY(Math.PI/4); g.translate(0, h/2, 0); return this.put(g, x, y, z, ry, c); }
  cone(r, h, x, y, z, c, seg=16){ const g = new THREE.ConeGeometry(r, h, seg, 1); g.translate(x, y + h/2, z); return this.add(g, c); }
  dome(r, h, x, y, z, c, seg=24){ const g = new THREE.SphereGeometry(1, seg, 8, 0, Math.PI*2, 0, Math.PI/2); g.scale(r, h, r); g.translate(x, y, z); return this.add(g, c); }
  // window on a wall facing ry: frame and glass; o.arch = round head, o.frame = frame colour (false for none)
  win(x, y, z, w, h, ry, o={}){
    const fc = o.frame === undefined ? 0xf3efe2 : o.frame, gc = o.glass ?? 0x62788e, t = o.t ?? .16, e = o.edge ?? .18;
    const mk = (ww, hh, dd, col) => {
      const g = new THREE.BoxGeometry(ww, hh, dd); g.translate(0, hh/2, 0); this.put(g, x, y, z, ry, col);
      if (o.arch){ const a = new THREE.CylinderGeometry(ww/2, ww/2, dd, 12, 1, false, Math.PI/2, Math.PI); a.rotateX(Math.PI/2); a.translate(0, hh, 0); this.put(a, x, y, z, ry, col); }
    };
    if (fc !== false) mk(w + 2*e, h + e, t, fc);
    // window glass reads as glass, never as a black hole (review of 16 December 2026): bluish glass is lifted towards the
    // blue of the painted windows round it, and framed windows get white glazing bars; doors (brown or yellow) keep their colour
    const g0 = new THREE.Color(gc), isGlass = g0.b > g0.r + .02;
    mk(w, h, t + .08, isGlass ? g0.lerp(new THREE.Color(0x5f86b8), .5).getHex() : gc);
    if (isGlass && fc !== false && w >= .8 && !o.nobars){ const tb = t + .14, bw = Math.min(.12, w*.08);
      const bar = (ww, hh, yy) => { const g = new THREE.BoxGeometry(ww, hh, tb); g.translate(0, yy + hh/2, 0); this.put(g, x, y, z, ry, fc); };
      bar(bw, h + (o.arch ? w/2 : 0) - .05, 0); bar(w, bw, h*.64); }
    if (o.sill) this.box(w + .5, .16, .3, x, y - .16, z, fc, ry);
  }
  disc(r, t, x, y, z, ry, c, seg=20){ const g = new THREE.CylinderGeometry(r, r, t, seg); g.rotateX(Math.PI/2); return this.put(g, x, y, z, ry, c); }
  // row of balusters with a rail, from (x0, z0) to (x1, z1), standing on y
  balustrade(x0, z0, x1, z1, y, c, hgt=.95){
    const L = Math.hypot(x1-x0, z1-z0), ry = Math.atan2(-(z1-z0), x1-x0), mx = (x0+x1)/2, mz = (z0+z1)/2;
    this.box(L, .14, .3, mx, y, mz, c, ry); this.box(L, .16, .34, mx, y + hgt - .16, mz, c, ry);
    const n = Math.max(1, Math.round(L/.45));
    for (let i=0;i<n;i++){ const t = (i + .5)/n; this.box(.16, hgt - .3, .16, x0 + (x1-x0)*t, y + .14, z0 + (z1-z0)*t, c, ry); }
    for (const t of [0, 1]) this.box(.42, hgt + .12, .42, x0 + (x1-x0)*t, y, z0 + (z1-z0)*t, c, ry);
  }
  geometry(){
    const pos = [], nor = [], col = [], c = new THREE.Color();
    for (const [g0, color] of this.L){ const g = g0.index ? g0.toNonIndexed() : g0; c.set(color);
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i=0;i<g.attributes.position.count;i++) col.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
}

/* ---------------- Belarusian State Circus (1959) ----------------
   Round stone drum; ten columns on a stepped podium carry a tall curved entablature with the name in Belarusian;
   a low ribbed dark-grey dome with a glazed lantern. */
const CIRCUS = { id:'w1118730334', o:[-126.3, -222.2], bearing:-40.5, R:28.5 };
function circus(){
  const B = new Builder(), R = CIRCUS.R, STONE = 0xd6cfbe, STONE2 = 0xc4bcaa, LIGHT = 0xe6e0d2, DARK = 0x4a5560, DOME = 0x5d646a, DOME2 = 0x6b7379, GL = 0x3b4a58;
  B.cyl(R + .4, R + .4, 3.6, 0, -3, 0, 0xa59d8d, 64);                       // plinth, sunk so the slope never shows a gap
  B.cyl(R, R, 15.4, 0, .6, 0, STONE, 72);
  // podium and steps across the front
  const A = 50*D2R;
  B.ring(R - .5, 35.2, -A, A, 1.2, 0, STONE2); B.ring(R - .5, 36.1, -A - .02, A + .02, .8, 0, STONE2); B.ring(R - .5, 37, -A - .04, A + .04, .4, 0, STONE2);
  // ten columns on square bases with block capitals
  const step = 7.2*D2R, rc = 32.8, colTop = 12.7;
  for (let i=0;i<10;i++){ const t = (i - 4.5)*step, x = rc*Math.sin(t), z = rc*Math.cos(t);
    B.box(1.7, .5, 1.7, x, 1.2, z, STONE2, t); B.cyl(.72, .62, 10.2, x, 1.7, z, LIGHT, 14); B.box(1.75, .8, 1.75, x, 11.9, z, LIGHT, t); }
  // solid end pylons closing the colonnade, and the pilasters on the wall behind it
  for (const s of [-1, 1]) B.ring(R - .5, 34.3, s*37.5*D2R, s*45*D2R, colTop - 1.2, 1.2, STONE);
  for (let i=0;i<=10;i++){ const t = (i - 5)*step; B.box(1.3, colTop - 1.2, .5, (R + .15)*Math.sin(t), 1.2, (R + .15)*Math.cos(t), LIGHT, t); }
  // tall glazed bays between the pilasters: doors below, windows above
  for (let i=0;i<10;i++){ const t = (i - 4.5)*step, x = (R + .02)*Math.sin(t), z = (R + .02)*Math.cos(t);
    B.win(x, 1.3, z, 2.1, 3.6, t, { glass:i > 2 && i < 7 ? 0x3a2a22 : GL, frame:LIGHT }); B.win(x, 6.2, z, 2.1, 4.6, t, { glass:GL, frame:LIGHT }); }
  // entablature with a projecting cornice
  B.ring(R - .5, 34.3, -45*D2R, 45*D2R, 2.9, colTop, STONE, 40); B.ring(R - .5, 35, -45.5*D2R, 45.5*D2R, .5, colTop + 2.9, LIGHT, 40);
  // the rest of the drum: pilasters and two rows of windows
  for (let a = 54; a <= 306; a += 9){ const t = a*D2R; B.box(1.1, 14, .4, (R + .1)*Math.sin(t), .6, (R + .1)*Math.cos(t), LIGHT, t);
    if (a < 306){ const m = (a + 4.5)*D2R, x = (R + .02)*Math.sin(m), z = (R + .02)*Math.cos(m);
      B.win(x, 3.2, z, 1.7, 3.6, m, { glass:GL, frame:LIGHT }); B.win(x, 9.4, z, 1.7, 2.6, m, { glass:GL, frame:LIGHT }); } }
  B.cyl(R + .55, R + .55, .6, 0, 15.5, 0, LIGHT, 72);                       // main cornice
  B.cyl(R - 1.2, R - 1.2, 2.5, 0, 16.1, 0, STONE, 72); B.cyl(R - .8, R - .8, .4, 0, 18.4, 0, LIGHT, 72);   // attic
  B.cyl(R - 2.2, R - 2.4, .9, 0, 18.8, 0, DARK, 72);
  // ribbed dome: 28 gores in two close greys
  const N = 28, rd = R - 2.6;
  for (let i=0;i<N;i++){ const g = new THREE.SphereGeometry(1, 2, 9, i*Math.PI*2/N, Math.PI*2/N, 0, Math.PI/2); g.scale(rd, 8.3, rd); g.translate(0, 19.7, 0); B.add(g, i % 2 ? DOME : DOME2); }
  // lantern: glazed drum, dark cap, finial
  B.cyl(3.6, 3.6, .5, 0, 27.6, 0, DARK, 20); B.cyl(3.2, 3.2, 2.3, 0, 28.1, 0, 0x8ea2ad, 20);
  for (let i=0;i<10;i++){ const t = i*Math.PI/5; B.box(.3, 2.3, .3, 3.2*Math.sin(t), 28.1, 3.2*Math.cos(t), LIGHT, t); }
  B.cyl(3.7, 3.7, .3, 0, 30.4, 0, LIGHT, 20); B.dome(3.5, 1.5, 0, 30.7, 0, DARK, 20); B.cyl(.1, .06, 1.6, 0, 32.2, 0, DARK, 6);
  return { g:B.geometry(), text:{ s:'БЕЛАРУСКІ ДЗЯРЖАЎНЫ ЦЫРК', r:34.36, y:colTop + .4, h:2.1, arc:74*D2R, ink:0x4b443a } };
}

/* ---------------- Yanka Kupala National Theatre (1890, rebuilt) ----------------
   Pale yellow with white trim. A two-storey entrance block: banded ground floor with arched doors, a balustraded
   terrace, pilasters and medallions above, a parapet with a curved attic piece. Behind it the taller auditorium
   front with three arched niches, the long hall and the fly tower, under grey metal roofs. */
const KUPALA = { id:'w25327619', o:[-461.8, -596.45], f:[-.197, -.980] };
function kupala(){
  const B = new Builder(), YEL = 0xe8da9c, YEL2 = 0xdccd8c, WH = 0xf5f1e4, ROOF = 0x858c91, DOOR = 0x45302b, GL = 0x5f7389, BASE = 0xb8b2a4;
  const FRAME = { frame:WH, glass:GL }, cx = 4.35;
  // --- main body with side projections, string courses and cornice
  const H = 13.4;
  B.blk(-18.4, 18.4, -46.5, 0, -2.5, H, YEL); B.blk(-22.9, 22.9, -31, -10.5, -2.5, H, YEL); B.blk(-12, 14, -49.8, -46.5, -2.5, H, YEL);
  for (const [x0, x1, z0, z1] of [[-18.4, 18.4, -46.5, 0], [-22.9, 22.9, -31, -10.5], [-12, 14, -49.8, -46.5]]){
    B.blk(x0 - .08, x1 + .08, z0 - .08, z1 + .08, 0, .9, BASE);
    B.blk(x0 - .12, x1 + .12, z0 - .12, z1 + .12, 5.3, 5.6, WH); B.blk(x0 - .1, x1 + .1, z0 - .1, z1 + .1, 9.3, 9.5, WH);
    B.blk(x0 - .45, x1 + .45, z0 - .45, z1 + .45, H - .1, H + .4, WH); }
  B.hip(37.6, 47.3, 3.4, 0, H + .4, -23.25, ROOF); B.hip(46.6, 21.3, 3.0, 0, H + .4, -20.75, ROOF);
  // side elevations: three rows of windows between white pilasters
  const side = (x, z0, z1, ry) => { const n = Math.round(Math.abs(z1 - z0)/4.1), dz = (z1 - z0)/n;
    for (let i=0;i<=n;i++) B.box(.7, H - 1, .3, x, .9, z0 + dz*i, WH, ry);
    for (let i=0;i<n;i++){ const z = z0 + dz*(i + .5);
      B.win(x, 1.9, z, 1.5, 2.5, ry, { ...FRAME, arch:true }); B.win(x, 6.3, z, 1.5, 2.4, ry, FRAME); B.win(x, 10.2, z, 1.5, 1.9, ry, FRAME); } };
  side(18.42, -1.5, -10, Math.PI/2); side(22.92, -11.5, -30, Math.PI/2); side(18.42, -32, -45.5, Math.PI/2);
  side(-18.42, -1.5, -10, -Math.PI/2); side(-22.92, -11.5, -30, -Math.PI/2); side(-18.42, -32, -45.5, -Math.PI/2);
  // the part of the main front left of the entrance block (plain, two windows per floor) and the rear
  for (const x of [-15.2, -11.4]){ B.win(x, 1.9, .02, 1.4, 2.5, 0, { ...FRAME, arch:true }); B.win(x, 6.3, .02, 1.4, 2.4, 0, FRAME); B.win(x, 10.2, .02, 1.4, 1.9, 0, FRAME); }
  for (let x = -9; x <= 11; x += 4){ B.win(x, 2, -49.82, 1.5, 2.4, Math.PI, FRAME); B.win(x, 6.3, -49.82, 1.5, 2.4, Math.PI, FRAME); B.win(x, 10.2, -49.82, 1.5, 1.9, Math.PI, FRAME); }
  // --- fly tower
  B.blk(-7.6, 10.7, -30.6, -15.2, H, 21.5, YEL); B.blk(-8, 11.1, -31, -14.8, 21.3, 21.8, WH); B.hip(19.2, 16.2, 2.4, 1.55, 21.8, -22.9, ROOF);
  for (const x of [-4, 1.5, 7]){ B.box(.6, 7.4, .25, x - 2.75, H + .4, -15.18, WH); B.win(x, 16.6, -15.18, 1.6, 2.6, 0, { frame:WH, glass:YEL2, arch:true }); }
  // --- auditorium front rising behind the entrance block, with three tall arched niches
  const AH = 18;
  B.blk(cx - 10.4, cx + 10.4, -9, .4, H, AH, YEL); B.blk(cx - 10.9, cx + 10.9, -9.4, .9, AH - .1, AH + .45, WH); B.hip(21.8, 10.3, 2.2, cx, AH + .45, -4.25, ROOF);
  for (const s of [-1, 1]) B.box(1.1, AH - H, .4, cx + s*9.8, H, .45, WH);
  for (const dx of [-5.6, 0, 5.6]){ B.win(cx + dx, 13.9, .42, 2.5, 2.4, 0, { frame:WH, glass:YEL2, arch:true, edge:.3 }); B.box(.5, 3.9, .3, cx + dx - 2.8, 13.6, .45, WH); B.box(.5, 3.9, .3, cx + dx + 2.8, 13.6, .45, WH); }
  // --- entrance block: two storeys in the middle, one-storey terraces on both sides, porch in front
  const G = 5.5, T = 12.2, hw = 10.75, zf = 10.8;
  B.blk(cx - hw, cx + hw, 0, zf, -2.5, T, YEL); B.blk(cx - 15.35, cx + 15.35, 0, zf - 1.2, -2.5, G, WH); B.blk(cx - 6.6, cx + 6.6, zf, zf + 4.4, -2.5, G, WH);
  // banded ground floor: white with thin yellow courses
  B.blk(cx - hw - .02, cx + hw + .02, 0, zf + .02, 0, G, WH);
  for (let y = 1.25; y < G - .4; y += .78){ B.blk(cx - hw - .05, cx + hw + .05, 0, zf + .05, y, y + .2, YEL); B.blk(cx - 15.4, cx + 15.4, 0, zf - 1.15, y, y + .2, YEL); B.blk(cx - 6.65, cx + 6.65, zf, zf + 4.45, y, y + .2, YEL); }
  B.blk(cx - 15.45, cx + 15.45, -.05, zf - 1.1, 0, .9, BASE); B.blk(cx - hw - .1, cx + hw + .1, 0, zf + .1, 0, .9, BASE); B.blk(cx - 6.7, cx + 6.7, zf, zf + 4.5, 0, .9, BASE);
  // cornice over the ground floor and terrace balustrades
  B.blk(cx - 15.7, cx + 15.7, -.1, zf - .85, G, G + .3, WH); B.blk(cx - hw - .3, cx + hw + .3, 0, zf + .3, G, G + .3, WH); B.blk(cx - 6.95, cx + 6.95, zf, zf + 4.75, G, G + .3, WH);
  const yb = G + .3;
  B.balustrade(cx - 6.6, zf + 4.4, cx + 6.6, zf + 4.4, yb, WH); B.balustrade(cx - 6.6, zf + .4, cx - 6.6, zf + 4.4, yb, WH); B.balustrade(cx + 6.6, zf + .4, cx + 6.6, zf + 4.4, yb, WH);
  for (const s of [-1, 1]){ B.balustrade(cx + s*(hw + .4), zf - 1.5, cx + s*15.1, zf - 1.5, yb, WH); B.balustrade(cx + s*15.1, .5, cx + s*15.1, zf - 1.5, yb, WH); }
  // ground-floor openings: three arched doors in the porch, arched windows beside and on the terraces
  for (const dx of [-4, 0, 4]) B.win(cx + dx, .9, zf + 4.42, 1.8, 2.9, 0, { frame:WH, glass:DOOR, arch:true, edge:.25 });
  B.box(4.2, .16, 1.5, cx, 4.35, zf + 5.1, 0x4a4f55);                                  // entrance canopy
  for (const s of [-1, 1]){ B.win(cx + s*8.8, 1.4, zf + .04, 1.5, 2.5, 0, { frame:WH, glass:DOOR, arch:true });
    B.win(cx + s*13.1, 1.4, zf - 1.16, 1.5, 2.5, 0, { frame:WH, glass:DOOR, arch:true });
    for (const z of [2.4, 6.4]) B.win(cx + s*15.38, 1.4, z, 1.5, 2.5, s*Math.PI/2, { frame:WH, glass:DOOR, arch:true });
    for (const z of [zf + 2.2]) B.win(cx + s*6.63, 1.4, z, 1.3, 2.5, s*Math.PI/2, { frame:WH, glass:DOOR, arch:true }); }
  // upper floor: pilasters, tall windows with cornices and round medallions
  const bays = [-8.6, -4.3, 0, 4.3, 8.6];
  for (let i=0;i<=5;i++) B.box(.75, T - G - .9, .3, cx - hw + .4 + i*(2*hw - .8)/5, G + .3, zf + .08, WH);
  for (const dx of bays){ B.win(cx + dx, G + 1.5, zf + .04, 1.5, 2.9, 0, { frame:WH, glass:DOOR, sill:true }); B.box(2.3, .22, .4, cx + dx, G + 4.75, zf + .1, WH);
    B.disc(.62, .16, cx + dx, G + 5.75, zf + .08, 0, WH); B.disc(.4, .2, cx + dx, G + 5.75, zf + .1, 0, YEL2); }
  for (const s of [-1, 1]){ for (let i=0;i<=2;i++) B.box(.3, T - G - .9, .75, cx + s*(hw + .08), G + .3, .5 + i*4.6, WH);
    for (const z of [2.8, 7.4]){ B.win(cx + s*(hw + .04), G + 1.5, z, 1.5, 2.9, s*Math.PI/2, { frame:WH, glass:DOOR, sill:true }); B.disc(.6, .16, cx + s*(hw + .08), G + 5.75, z, s*Math.PI/2, WH); } }
  // main cornice, parapet balustrade with pedestals and urns, curved attic piece with a cartouche
  B.blk(cx - hw - .15, cx + hw + .15, 0, zf + .15, T - .65, T - .35, WH); B.blk(cx - hw - .55, cx + hw + .55, -.3, zf + .55, T - .2, T + .3, WH);
  const yp = T + .3;
  B.balustrade(cx - hw, zf + .1, cx - 3.6, zf + .1, yp, WH); B.balustrade(cx + 3.6, zf + .1, cx + hw, zf + .1, yp, WH);
  for (const s of [-1, 1]){ B.balustrade(cx + s*hw, .6, cx + s*hw, zf + .1, yp, WH); B.box(.7, 1.3, .7, cx + s*hw, yp, zf + .1, WH); B.cone(.28, .9, cx + s*hw, yp + 1.3, zf + .1, 0x4d4a48, 8); }
  B.box(7.2, 1.5, .6, cx, yp, zf + .1, WH); B.box(5.2, .9, .6, cx, yp + 1.5, zf + .1, YEL);
  { const a = new THREE.CylinderGeometry(2.6, 2.6, .6, 20, 1, false, Math.PI/2, Math.PI); a.rotateX(Math.PI/2); a.scale(1, .62, 1); B.put(a, cx, yp + 2.4, zf + .1, 0, WH); }
  B.disc(.75, .7, cx, yp + 2.7, zf + .1, 0, 0xcdb98a); B.cone(.3, 1, cx, yp + 4.0, zf + .1, 0x4d4a48, 8);
  for (const s of [-1, 1]){ B.box(.7, 1.9, .7, cx + s*3.6, yp, zf + .1, WH); B.cone(.26, .8, cx + s*3.6, yp + 1.9, zf + .1, 0x4d4a48, 8); }
  B.hip(2*hw, zf, 1.3, cx, T + .3, zf/2, ROOF);
  return { g:B.geometry() };
}

/* ---------------- Church of Saints Simon and Helena, the Red Church (1910) ----------------
   Red brick under red tile roofs: nave and transept with rose-window gables, a 50 m bell tower beside the front,
   two slimmer towers flanking the apse, low aisles and a gabled porch. */
const CHURCH = { id:'w100418249', o:[-1444.6, -1074.6], f:[.489, -.872] };
function church(){
  const B = new Builder(), BR = 0x8e4a3a, BR2 = 0x7b3d2f, TILE = 0x9d5642, TRIM = 0xe2d2be, GL = 0x2f3038, GOLD = 0xd8b04a, STONE = 0x8d857c;
  const W = { frame:TRIM, glass:GL, arch:true, edge:.14 }, nw = 6.2, EV = 15.5, RH = 6.5;
  const cross = (x, y, z, s=1) => { B.box(.14*s, 2*s, .14*s, x, y, z, GOLD); B.box(1.1*s, .14*s, .14*s, x, y + 1.35*s, z, GOLD); };
  B.blk(-nw - .2, nw + .2, -34.2, .2, -2.5, .8, STONE);
  // nave and choir
  B.blk(-nw, nw, -34, 0, 0, EV, BR); B.gable(2*nw + .8, RH, 34.6, 0, EV, -17.1, TILE);
  // front: gable wall rising above the roof, rose window, arcaded frieze, portal
  B.blk(-nw - .3, nw + .3, -1.2, 0, 0, EV + .3, BR); B.gable(2*nw + .6, RH + 1.2, 1.2, 0, EV + .3, -.6, BR); B.gable(2*nw + 1.4, RH + 1.5, .5, 0, EV + .45, -.1, BR2);
  B.gable(2*nw + .5, RH + 1.15, .56, 0, EV + .3, -.1, BR);
  cross(0, EV + RH + 1.6, -.6);
  B.disc(3.1, .3, 0, 11.6, .02, 0, TRIM); B.disc(2.6, .36, 0, 11.6, .02, 0, GL); B.disc(.7, .42, 0, 11.6, .02, 0, TRIM);
  for (let i=0;i<8;i++){ const a = i*Math.PI/4, g = new THREE.BoxGeometry(.16, 1.9, .12); g.translate(0, 1.65, 0); g.rotateZ(a); g.translate(0, 11.6, .2); B.add(g, TRIM); }
  for (let x = -4.8; x <= 4.8; x += 1.2) B.win(x, 6.6, .02, .55, 1.3, 0, { frame:false, glass:BR2, arch:true });   // blind arcade under the rose
  B.blk(-nw - .35, nw + .35, -1.25, .12, 8.6, 8.85, TRIM); B.blk(-nw - .35, nw + .35, -1.25, .12, 6.1, 6.3, TRIM);
  // porch: three arches under a tiled lean-to roof with a small gable
  B.blk(-5.4, 5.4, 0, 3.6, 0, 4.6, BR); B.shed(11.2, 1.7, 4, 0, 4.6, 0, TILE); B.gable(4.6, 2.3, .5, 0, 4.6, 3.5, BR); B.gable(5.2, 2.6, .4, 0, 4.7, 3.2, TILE);
  B.win(0, .6, 3.62, 2.2, 2.6, 0, { frame:TRIM, glass:0x3a2620, arch:true, edge:.22 });
  for (const s of [-1, 1]) B.win(s*3.5, .9, 3.62, 1.3, 2, 0, W);
  B.blk(-6.2, 6.2, 3.6, 5.4, -2.5, .35, STONE); B.blk(-5, 5, 5.4, 6.2, -2.5, .18, STONE);
  // transept with rose-window gables at both ends
  const tz0 = -27.9, tz1 = -16.3, tw = 10.6, tz = (tz0 + tz1)/2;
  B.blk(-tw, tw, tz0, tz1, 0, EV, BR); B.gable(tz1 - tz0 + .8, RH, 2*tw + .6, 0, EV, tz, TILE, Math.PI/2);
  for (const s of [-1, 1]){ const ry = s*Math.PI/2, x = s*(tw + .02);
    B.gable(tz1 - tz0 + .5, RH + 1, .6, s*(tw - .1), EV + .3, tz, BR, Math.PI/2); B.box(.6, .3, tz1 - tz0 + .6, s*tw, EV, tz, TRIM);
    B.disc(2.3, .3, x, 11.2, tz, ry, TRIM); B.disc(1.9, .36, x, 11.2, tz, ry, GL); B.disc(.5, .42, x, 11.2, tz, ry, TRIM);
    for (const dz of [-3, 0, 3]) B.win(x, 3, tz + dz, .9, 3.4, ry, W);
    cross(s*tw, EV + RH + 1.2, tz, .8); }
  // clerestory windows and brick buttresses along the nave
  for (const z of [-3.2, -7.4, -11.6, -30.4]) for (const s of [-1, 1]) B.win(s*(nw + .02), 10.2, z, 1, 3.2, s*Math.PI/2, W);
  // side aisles with lean-to roofs
  for (const s of [-1, 1]){ const x0 = s*nw, x1 = s*(nw + 3.9);
    B.blk(x0, x1, -16.3, -1.2, 0, 6.2, BR); B.shed(15.1, 2.6, 4.2, x0, 6.2, -8.75, TILE, s*Math.PI/2);
    for (const z of [-3.6, -7.6, -11.6]) B.win(x1 + s*.02, 1.8, z, .9, 2.6, s*Math.PI/2, W);
    B.blk(x0, s*(nw + 3.2), -34, -27.9, 0, 5.4, BR); B.shed(6.1, 2.2, 3.5, x0, 5.4, -30.95, TILE, s*Math.PI/2); }
  // low wing with a large arched window to the left of the front
  B.blk(-22, -nw, -.6, 3, 0, 4.6, BR); B.gable(4.2, 1.9, 16, -14, 4.6, 1.2, TILE, Math.PI/2);
  for (let x = -20; x <= -8; x += 3) B.win(x, 1.1, 3.02, 1.4, 2.2, 0, W);
  // --- main bell tower, right of the front
  { const tx = 9.6, tzc = -7.8, s = 6.9, h = 38, f = s/2 + .02;
    B.box(s, h + 2.5, s, tx, -2.5, tzc, BR);
    for (const y of [13.8, 22.4, 30.2]) B.box(s + .4, .32, s + .4, tx, y, tzc, TRIM);
    B.box(s + .7, .5, s + .7, tx, h - .25, tzc, TRIM);
    for (let k=0;k<4;k++){ const ry = k*Math.PI/2, nx = Math.sin(ry), nz = Math.cos(ry), px = Math.cos(ry), pz = -Math.sin(ry);
      const at = (u, y, w, hh, o) => B.win(tx + nx*f + px*u, y, tzc + nz*f + pz*u, w, hh, ry, o);
      at(0, 3, 1.1, 3.4, W); at(0, 9, 1.1, 3, W);
      for (const u of [-1.1, 1.1]) at(u, 15.6, .8, 4.2, W);
      for (const u of [-1.7, 0, 1.7]) at(u, 24, .8, 4, { ...W, glass:0x221f24 });
      for (const u of [-1.7, 0, 1.7]) at(u, 31.6, .9, 4.4, { ...W, glass:0x221f24 });
      for (let u = -2.8; u <= 2.8; u += .8) at(u, 20.4, .36, 1, { frame:false, glass:BR2, arch:true });
      B.gable(s + .3, 3.6, .5, tx + nx*(s/2 - .2), h + .25, tzc + nz*(s/2 - .2), BR, ry);
      B.disc(.8, .3, tx + nx*(s/2 + .06), h + 1.5, tzc + nz*(s/2 + .06), ry, TRIM); }
    B.pyramid(s + .5, 11.5, tx, h + .25, tzc, TILE); cross(tx, h + 11.6, tzc, 1.1); }
  // --- two slim towers flanking the apse
  for (const sx of [-1, 1]){ const tx = sx*5.4, tzc = -35.4, s = 3.3, h = 27.5, f = s/2 + .02;
    B.box(s, h + 2.5, s, tx, -2.5, tzc, BR);
    for (const y of [16, 21.5]) B.box(s + .3, .26, s + .3, tx, y, tzc, TRIM);
    B.box(s + .5, .4, s + .5, tx, h - .2, tzc, TRIM);
    for (let k=0;k<4;k++){ const ry = k*Math.PI/2, nx = Math.sin(ry), nz = Math.cos(ry);
      B.win(tx + nx*f, 17, tzc + nz*f, .7, 3, ry, W); B.win(tx + nx*f, 22.6, tzc + nz*f, .8, 3.6, ry, { ...W, glass:0x221f24 });
      B.gable(s + .2, 1.9, .4, tx + nx*(s/2 - .15), h + .2, tzc + nz*(s/2 - .15), BR, ry); }
    B.pyramid(s + .4, 8.2, tx, h + .2, tzc, TILE); cross(tx, h + 8.3, tzc, .8); }
  // end gable of the choir, apse with half-cone roof, lower ambulatory
  B.blk(-nw, nw, -35.2, -34, 0, EV + .3, BR); B.gable(2*nw + .5, RH + 1, 1.2, 0, EV + .3, -34.6, BR);
  const az = -36.9;
  B.cyl(5.1, 5.1, 14.5, 0, -2.5 + 2.5, az, BR, 20, false, Math.PI/2, Math.PI); B.cyl(5.5, 5.5, .35, 0, 14.3, az, TRIM, 20, false, Math.PI/2, Math.PI);
  { const g = new THREE.ConeGeometry(5.5, 5, 20, 1, false, Math.PI/2, Math.PI); g.translate(0, 14.65 + 2.5, az); B.add(g, TILE); }
  B.cyl(8.6, 8.6, 10.5, 0, -2.5, az, BR, 24, false, Math.PI/2, Math.PI);
  { const g = new THREE.CylinderGeometry(5.2, 8.9, 2.6, 24, 1, false, Math.PI/2, Math.PI); g.translate(0, 8 + 1.3, az); B.add(g, TILE); }
  for (let a = 105; a <= 255; a += 25){ const t = a*D2R; B.win(8.62*Math.sin(t), 2.4, az + 8.62*Math.cos(t), .9, 2.8, t, W); B.win(5.12*Math.sin(t), 10.6, az + 5.12*Math.cos(t), .7, 2.4, t, W); }
  return { g:B.geometry() };
}

/* ---------------- Independence Avenue 17: portico and corner tower ----------------
   Four giant white columns on a broad flight of steps carry a pediment with an emblem; on the corner block a square
   belvedere with arched openings, a balustrade and a small dome with a spire. */
const KGB = { id:'w35995634', portico:{ o:[-975.85, -794.7], f:[.643, -.766] }, tower:{ o:[-936.5, -766.1], f:[.495, -.869] }, eave:21.6, wingEave:19.6 };
function kgbPortico(){
  const B = new Builder(), WH = 0xf1ecdf, YEL = 0xd2b673, STEP = 0xb9b2a6, DOOR = 0x4a2d22, top = KGB.eave;
  const pod = 2.6, ch = top - pod - 2.6;                                   // columns reach the entablature at the eaves
  // steps fanning out in front
  for (let i=0;i<7;i++) B.blk(-11.5 - i*.5, 11.5 + i*.5, -8, 1.5 + i*.55, -3, pod - .37*(i + 1) + .37, STEP);
  B.blk(-9.2, 9.2, -8.2, .6, -3, pod, STEP);
  // back wall of the porch with the entrance, flanked by yellow wall
  B.blk(-7.75, 7.75, -8.2, -7.2, pod, top, YEL); B.win(0, pod, -7.18, 2.4, 4.4, 0, { frame:WH, glass:DOOR, edge:.35 });
  for (const s of [-1, 1]){ B.win(s*4.8, pod + .6, -7.18, 1.3, 2.6, 0, { frame:WH }); B.win(s*4.8, pod + 6, -7.18, 1.3, 2.6, 0, { frame:WH }); B.win(0, pod + 6.6, -7.18, 1.5, 2.6, 0, { frame:WH });
    B.win(s*4.8, pod + 10.6, -7.18, 1.3, 2, 0, { frame:WH }); }
  B.win(0, pod + 10.6, -7.18, 1.5, 2, 0, { frame:WH });
  // four columns in front and two pilaster piers against the wall on each side
  const col = (x, z) => { B.box(2.3, .6, 2.3, x, pod, z, WH); B.cyl(.98, .84, ch - 1.9, x, pod + .6, z, WH, 18); B.cyl(.86, 1.2, .9, x, pod + ch - 1.3, z, WH, 12); B.box(2.4, .4, 2.4, x, pod + ch - .4, z, WH); };
  for (const x of [-6.6, -2.3, 2.3, 6.6]) col(x, -.6);
  for (const s of [-1, 1]) B.blk(s*5.9, s*7.4, -7.3, -6.4, pod, pod + ch, WH);
  // entablature, pediment with raking cornice and emblem
  B.blk(-8, 8, -8.2, .5, pod + ch, pod + ch + 2.2, WH); B.blk(-8.6, 8.6, -8.2, 1.1, pod + ch + 2.2, pod + ch + 2.7, WH);
  const py = pod + ch + 2.7;
  B.gable(17.2, 4, 9.3, 0, py, -3.55, WH); B.gable(15.4, 3.4, .2, 0, py + .15, 1.12, 0xe6dfcf);
  B.disc(1.15, .3, 0, py + 1.5, 1.2, 0, WH); B.disc(.85, .36, 0, py + 1.5, 1.2, 0, 0xb08a3c);
  return { g:B.geometry() };
}
function kgbTower(){
  const B = new Builder(), WH = 0xf1ecdf, YEL = 0xd2b673, GL = 0x3b4654, DOME = 0xb9b5a6, y0 = KGB.wingEave;
  // lower stage with corner piers, balustrade around the gallery
  B.box(10.4, 4.6, 10.4, 0, y0 - .2, 0, YEL); B.box(11.2, .5, 11.2, 0, y0 + 4.4, 0, WH);
  for (const [sx, sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) B.box(1.3, 4.6, 1.3, sx*4.7, y0 - .2, sz*4.7, WH);
  const yg = y0 + 4.9, e = 5.2;
  B.balustrade(-e, e, e, e, yg, WH); B.balustrade(-e, -e, e, -e, yg, WH); B.balustrade(e, -e, e, e, yg, WH); B.balustrade(-e, -e, -e, e, yg, WH);
  for (let k=0;k<4;k++){ const ry = k*Math.PI/2, nx = Math.sin(ry), nz = Math.cos(ry), px = Math.cos(ry), pz = -Math.sin(ry);
    for (const u of [-2.4, 2.4]) B.win(nx*5.22 + px*u, y0 + .9, nz*5.22 + pz*u, 1.2, 2.2, ry, { frame:WH, glass:GL });
    B.win(nx*5.22, y0 + .9, nz*5.22, 1.2, 2.2, ry, { frame:WH, glass:GL }); }
  // belvedere: arched openings between columns on every side
  const s = 7.4, bh = 7.2, f = s/2;
  B.box(s, bh, s, 0, yg, 0, YEL);
  for (let k=0;k<4;k++){ const ry = k*Math.PI/2, nx = Math.sin(ry), nz = Math.cos(ry), px = Math.cos(ry), pz = -Math.sin(ry);
    for (const u of [-1.95, 0, 1.95]) B.win(nx*(f + .02) + px*u, yg + 1.2, nz*(f + .02) + pz*u, 1.25, 3.7, ry, { frame:WH, glass:GL, arch:true, edge:.2 });
    for (const u of [-2.95, -.98, .98, 2.95]) B.cyl(.26, .23, bh - .6, nx*(f + .25) + px*u, yg, nz*(f + .25) + pz*u, WH, 8);
    B.box(s + .3, .35, .5, nx*(f + .05), yg + .85, nz*(f + .05), WH, ry); }
  for (const [sx, sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) B.box(1, bh, 1, sx*(f - .3), yg, sz*(f - .3), WH);
  B.box(s + 1.1, .7, s + 1.1, 0, yg + bh - .1, 0, WH); B.box(s + 1.7, .3, s + 1.7, 0, yg + bh + .6, 0, WH);
  const yt = yg + bh + .9, e2 = s/2 + .5;
  B.balustrade(-e2, e2, e2, e2, yt, WH, .8); B.balustrade(-e2, -e2, e2, -e2, yt, WH, .8); B.balustrade(e2, -e2, e2, e2, yt, WH, .8); B.balustrade(-e2, -e2, -e2, e2, yt, WH, .8);
  // drum, dome, spire with star
  B.cyl(2.7, 2.7, 2, 0, yt, 0, YEL, 16); B.cyl(2.95, 2.95, .3, 0, yt + 2, 0, WH, 16);
  for (let i=0;i<8;i++){ const t = i*Math.PI/4; B.win(2.72*Math.sin(t), yt + .4, 2.72*Math.cos(t), .6, 1.2, t, { frame:WH, glass:GL, arch:true, edge:.1 }); }
  B.dome(2.75, 2.5, 0, yt + 2.3, 0, DOME, 16); B.cyl(.4, .3, .8, 0, yt + 4.7, 0, DOME, 8); B.cyl(.12, .04, 4.2, 0, yt + 5.5, 0, 0xc9a850, 6);
  return { g:B.geometry() };
}

/* ---------------- Palace of Culture of the Trade Unions (1956) ----------------
   A temple-like block on a stepped base: giant columns across the front to October Square and down both long sides,
   a pediment with a relief and sculpture groups on the roof line. */
const PALACE = { id:'w25327558', o:[-449.5, -327], f:[-.787, -.617] };
function palace(){
  const B = new Builder(), ST = 0xe7e0cd, LT = 0xf1ecdd, BASE = 0xb9b2a4, ROOF = 0x9b9d99, DOOR = 0x4c3a2c, GL = 0x55697d, SC = 0xd8d0bc;
  const hw = 20.15, L = 82.6, pod = 2.4, ch = 12.2, cw = 16.4;
  B.blk(-hw, hw, -L, 0, -2.5, pod, BASE);
  for (let i=0;i<7;i++) B.blk(-hw - .0, hw + .0, 0, .5 + i*.55, -2.5, pod - .34*(i + 1) + .34, BASE);       // front steps
  for (const s of [-1, 1]) B.blk(s*hw, s*(hw + 1.6), -L, 1.5, -2.5, .9, BASE);
  // inner block with three rows of windows between the columns (arched at the foot); full-width closed end at the back
  B.blk(-cw, cw, -L + 6, -6.2, pod, pod + ch + .4, ST); B.blk(-hw + .5, hw - .5, -L + .4, -L + 7, pod, pod + ch + .4, ST);
  const nSide = 16, z0 = -1.7, z1 = -L + 7.6, dz = (z1 - z0)/(nSide - 1);
  const col = (x, z) => { B.box(1.9, .5, 1.9, x, pod, z, LT); B.cyl(.78, .66, ch - 1.5, x, pod + .5, z, LT, 14); B.cyl(.7, .98, .7, x, pod + ch - 1, z, LT, 10); B.box(1.95, .3, 1.95, x, pod + ch - .3, z, LT); };
  for (const x of [-17.6, -12.6, -7.55, -2.5, 2.5, 7.55, 12.6, 17.6]) col(x, z0);
  for (const s of [-1, 1]) for (let i=1;i<nSide;i++) col(s*17.6, z0 + dz*i);
  for (const s of [-1, 1]) for (let i=1;i<nSide-1;i++){ const z = z0 + dz*(i + .5), x = s*(cw + .02), ry = s*Math.PI/2;
    B.box(.3, ch, .9, s*(cw + .1), pod, z0 + dz*i, LT);
    B.win(x, pod + 1.2, z, 1.9, 3.1, ry, { frame:LT, glass:GL, arch:true, edge:.22 }); B.win(x, pod + 5.5, z, 1.9, 2.3, ry, { frame:LT, glass:GL }); B.win(x, pod + 8.8, z, 1.9, 2.3, ry, { frame:LT, glass:GL }); }
  // front wall: three tall doors, windows over them
  for (const dx of [-10, -5, 0, 5, 10]){ const door = Math.abs(dx) <= 5;
    B.win(dx, pod + (door ? 0 : 1.4), -6.18, door ? 2.4 : 1.9, door ? 5.2 : 4.4, 0, { frame:LT, glass:door ? DOOR : GL, arch:true, edge:.25 }); B.win(dx, pod + 8.3, -6.18, 1.9, 2.4, 0, { frame:LT, glass:GL }); }
  for (let i=0;i<=6;i++) B.box(.9, ch, .3, -15 + i*5, pod, -6.12, LT);
  // rear and its pilasters
  for (let x = -17.5; x <= 17.5; x += 5){ B.box(1.1, ch, .35, x, pod, -L + .35, LT, Math.PI); if (x < 17) { B.win(x + 2.5, pod + 1.6, -L + .38, 1.8, 3.6, Math.PI, { frame:LT, glass:GL }); B.win(x + 2.5, pod + 8.3, -L + .38, 1.8, 2.4, Math.PI, { frame:LT, glass:GL }); } }
  // entablature, cornice, roof and pediments
  const ey = pod + ch;
  B.blk(-hw + .4, hw - .4, -L + .2, -.4, ey, ey + 2.4, ST); B.blk(-hw + .25, hw - .25, -L + .05, -.25, ey + .9, ey + 1.1, LT); B.blk(-hw - .5, hw + .5, -L - .6, .5, ey + 2.4, ey + 2.9, LT);
  const ry0 = ey + 2.9, ph = 5.4;
  B.gable(2*hw + 1, ph, L + 1.1, 0, ry0, -L/2 - .05, ROOF);
  for (const [z, ry] of [[.3, 0], [-L - .4, Math.PI]]){ B.gable(2*hw + 1.1, ph + .05, .7, 0, ry0, z, LT, ry); B.gable(2*hw - 4.4, ph - 1.1, .3, 0, ry0 + .3, z + (ry ? -.25 : .25), SC, ry); }
  // long sides (building review of 17 December 2026): an attic row of small square windows in the frieze, one per bay, and three low
  // pediments with a round window in each rising over the cornice, at the middle and 20 m either side of it (seen from the avenue)
  for (const s of [-1, 1]){ const ry = s*Math.PI/2;
    for (let i=1;i<nSide;i++) B.win(s*(hw - .38), ey + 1.2, z0 + dz*(i - .5), 1.0, .85, ry, { frame:LT, glass:GL });
    for (const z of [-L/2 - 20, -L/2, -L/2 + 20]){ B.gable(13, 3.0, 3.0, s*(hw - 1.0), ry0, z, LT, ry); B.disc(.8, .2, s*(hw + .55), ry0 + 1.1, z, ry, GL); } }
  // relief figures in the front pediment
  for (const [x, h] of [[0, 2.9], [-2.2, 2.4], [2.2, 2.4], [-4.6, 1.9], [4.6, 1.9], [-7.2, 1.4], [7.2, 1.4], [-10, .9], [10, .9]]){ B.box(.9, h, .35, x, ry0 + .4, .8, LT); B.cyl(.3, .3, .5, x, ry0 + .4 + h, .8, LT, 8); }
  // sculpture groups on the roof line, front and back
  const fig = (x, y, z, k=1) => { B.box(1.3*k, .7*k, 1.3*k, x, y, z, LT); B.cyl(.42*k, .3*k, 2.2*k, x, y + .7*k, z, SC, 8); const h = new THREE.SphereGeometry(.3*k, 8, 6); h.translate(x, y + 3.15*k, z); B.add(h, SC); };
  for (const z of [.2, -L - .3]){ fig(0, ry0 + ph - .1, z, 1.25); fig(-1.9, ry0 + ph - 1, z, 1); fig(1.9, ry0 + ph - 1, z, 1); for (const s of [-1, 1]) fig(s*(hw - .4), ry0 - .1, z, 1.05); }
  return { g:B.geometry() };
}

/* ---------------- Entrance arch of the Central Children's Park (Gorky Park), 1950s ----------------
   Two massive pylons with garland reliefs, six pairs of columns between them, a tall entablature with the park's
   name in script, and a balustrade with urns along the top. */
const GATE = { id:'r11788611', o:[212.7, 71.3], f:[.784, .62] };
function parkGate(){
  const B = new Builder(), ST = 0xc3bcac, LT = 0xd6d0c2, DK = 0xa9a294;
  const px = 15.5, pw = 4.9, pd = 8.4, H = 11.6, E = 15.6;   // narrow pylons, a colonnade about 70% of the width (night review of 17 December 2026)
  for (const s of [-1, 1]){ const x0 = s*px - pw/2, x1 = s*px + pw/2;
    B.blk(x0 - .4, x1 + .4, -pd/2 - .4, pd/2 + .4, -2.5, .35, DK);
    B.blk(x0, x1, -pd/2, pd/2, 0, E, ST); B.blk(x0 - .15, x1 + .15, -pd/2 - .15, pd/2 + .15, 0, 1.3, DK); B.blk(x0 - .12, x1 + .12, -pd/2 - .12, pd/2 + .12, H - .3, H + .1, LT);
    for (const z of [pd/2 + .02, -pd/2 - .02]){ const ry = z > 0 ? 0 : Math.PI;                    // recessed panel with a garland on each face
      B.box(pw - 1.6, 4.6, .12, s*px, 5.4, z, LT, ry); B.box(pw - 2.2, 4.0, .16, s*px, 5.7, z, ST, ry);
      for (const dx of [-1, 0, 1]){ const g = new THREE.SphereGeometry(.42, 8, 5); g.scale(1.25, .8, .35); B.put(g, s*px + dx, H - 1.3 - (dx ? 0 : .35), z, ry, LT); } } }
  // two rows of eight columns on low plinths standing on the pavement, a wider passage in the middle
  B.blk(-px + pw/2, px - pw/2, -3, 3, -2.5, .02, DK);
  for (const x of [-11.6, -8.4, -5.2, -2.6, 2.6, 5.2, 8.4, 11.6]) for (const z of [-1.75, 1.75]){
    B.box(1.5, .5, 1.5, x, 0, z, DK); B.cyl(.6, .52, H - 1.4, x, .5, z, LT, 14); B.box(1.45, .5, 1.45, x, H - .9, z, LT); B.box(1.6, .4, 1.6, x, H - .4, z, LT); }
  // entablature between the pylons, cornice, parapet with balustrade, pedestals and urns
  B.blk(-px + pw/2 - .1, px - pw/2 + .1, -2.65, 2.65, H, E, ST); B.blk(-px + pw/2, px - pw/2, -2.8, 2.8, H + .5, H + .8, LT);
  B.blk(-px - pw/2 - .5, px + pw/2 + .5, -pd/2 - .5, pd/2 + .5, E, E + .5, LT); B.blk(-px + pw/2, px - pw/2, -3.2, 3.2, E, E + .5, LT);
  const yp = E + .5, xe = px + pw/2 - .6, xs = [0, 1, 2, 3, 4, 5, 6].map(i => -xe + i*xe/3);
  for (const z of [-2.6, 2.6]){ for (let i=0;i<xs.length-1;i++) B.balustrade(xs[i] + .5, z, xs[i+1] - .5, z, yp, LT, 1.05);
    for (const x of xs){ B.box(1, 1.3, 1, x, yp, z, LT); B.cyl(.18, .3, .3, x, yp + 1.3, z, LT, 8); const u = new THREE.SphereGeometry(.42, 8, 6); u.scale(1, 1.15, 1); u.translate(x, yp + 2.0, z); B.add(u, LT); B.cyl(.34, .42, .16, x, yp + 2.4, z, LT, 8); } }
  for (const s of [-1, 1]) B.balustrade(s*xe, -2.1, s*xe, 2.1, yp, LT, 1.05);
  return { g:B.geometry(), flat:{ s:'Центральный детский парк', w:25, h:2.6, x:0, y:H + 1.9, z:2.72, ink:0x6a6865 } };
}

/* Remove the OpenStreetMap parts these models replace, and pull back the portico's mass on No. 17 so the hand-built
   porch stands free. Call once on the freshly parsed data, before anything is built from it. */
/* ---------------- shared: textured planes for reliefs, emblems, clocks and lettering ---------------- */
function canvasPlane(cw, ch, draw, w, h, x, y, z, ry=0, o={}){
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; draw(c.getContext('2d'), cw, ch);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map:t, transparent:!!o.cut, alphaTest:o.cut ? .3 : 0, roughness:.8, metalness:o.metal ?? 0 }));
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; return m;
}
const star5 = (x, cx, cy, R, r) => { x.beginPath(); for (let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, q = i % 2 ? r : R; x.lineTo(cx + Math.cos(a)*q, cy + Math.sin(a)*q); } x.closePath(); };
// a carved stone wreath of wheat ears, drawn as a relief: light top edges, shaded undersides
function wreath(x, cx, cy, R, stone, shade){
  for (const sd of [-1, 1]) for (let i=0;i<14;i++){ const a = Math.PI/2 + sd*(.35 + i*.17), px = cx + Math.cos(a)*R, py = cy + Math.sin(a)*R;
    x.save(); x.translate(px, py); x.rotate(a + sd*Math.PI/2 + sd*.5); x.fillStyle = shade; x.beginPath(); x.ellipse(1.5, 2, R*.07, R*.16, 0, 0, 7); x.fill();
    x.fillStyle = stone; x.beginPath(); x.ellipse(0, 0, R*.07, R*.16, 0, 0, 7); x.fill(); x.restore(); }
}

/* ---------------- Main Post Office, Independence Avenue 10 (1953) ----------------
   Five storeys of sandy stone with a giant Corinthian order. The middle of the front is a tall arch, two storeys of
   doors under a fan window, the clock and the word ПАШТАМТ; two giant columns flank it; over the cornice an attic
   with a framed panel, side attics with star-and-wreath reliefs. */
const POST = { id:'w25387549', o:[-1206.15, -1057.25], f:[-.6253, .7805] };
function postOffice(){
  const B = new Builder(), ST = 0xd9c49b, LT = 0xe8dabb, BS = 0xb7a27b, GL = 0x3f4c59, DOOR = 0x3a2c22, BR = 0x8a6a3c;
  const W = 11, back = -3.6, RA = 4.6, spring = 9.7, ah = spring + RA;
  // the risalit, built round the arch
  B.blk(-W, -RA - .9, back, 0, 0, 20, ST); B.blk(RA + .9, W, back, 0, 0, 20, ST);
  B.blk(-RA - .9, RA + .9, back, 0, ah + .5, 20, ST);
  for (let i=0;i<16;i++){ const x0 = -RA + i*RA*2/16, x1 = x0 + RA*2/16, xm = (x0 + x1)/2, top = spring + Math.sqrt(Math.max(0, RA*RA - xm*xm));
    B.blk(x0, x1, back, 0, top, ah + .5, ST); }
  for (const sd of [-1, 1]) B.blk(sd*RA, sd*(RA + .9), -2.4, 0, 0, spring, ST);                  // arch jambs
  // archivolt: a band of stones round the arch, and the keystone
  for (let i=0;i<=18;i++){ const a = Math.PI*i/18, x = Math.cos(a)*(RA + .35), y = spring + Math.sin(a)*(RA + .35);
    const g = new THREE.BoxGeometry(.95, .55, .25); g.rotateZ(a - Math.PI/2); g.translate(x, y, .1); B.add(g, LT); }
  B.box(1.1, 1.5, .5, 0, ah - .3, .15, LT);
  // inside the arch: fan window, clock, lettering band, and a little colonnade before the doors
  const ib = -2.3;
  B.blk(-RA, RA, ib - .3, ib, 0, ah, LT);
  B.blk(-RA + .25, RA - .25, ib, ib + .05, spring + .1, ah - .2, GL);
  for (let i=1;i<8;i++){ const a = Math.PI*i/8, g = new THREE.BoxGeometry(.12, RA - .3, .1); g.translate(0, (RA - .3)/2, 0); g.rotateZ(a - Math.PI/2); g.translate(0, spring + .1, ib + .1); B.add(g, LT); }
  B.blk(-RA, RA, ib, ib + .2, spring, spring + .25, LT);
  B.blk(-RA + .2, RA - .2, ib, ib + .06, 7.2, spring - .1, GL);                                      // upper glazing
  for (let i=-3;i<=3;i++) B.box(.14, spring - 7.3, .14, i*1.2, 7.2, ib + .12, LT);
  B.blk(-RA, RA, ib, .0 + ib + .25, 6.3, 7.2, LT);                                                  // lettering band
  for (const x of [-3.4, -1.15, 1.15, 3.4]){ B.box(.9, .35, .9, x, 0, -1.2, LT); B.cyl(.33, .28, 5.2, x, .35, -1.2, LT, 12); B.cyl(.28, .45, .5, x, 5.55, -1.2, LT, 10); }
  B.blk(-RA, RA, -1.8, -.6, 6.05, 6.3, LT);
  for (const x of [-2.3, 0, 2.3]) B.blk(x - .8, x + .8, ib, ib + .08, 0, 4.6, DOOR);
  B.blk(-RA, RA, -1.4, 0, 0, .18, BS); B.blk(-RA - .6, RA + .6, 0, 1.2, 0, .3, BS); B.blk(-RA - .3, RA + .3, 1.2, 2.2, 0, .15, BS);
  // giant columns either side of the arch, with their own breaks in the entablature
  for (const sd of [-1, 1]){ const x = sd*6.6;
    B.box(2.1, 1.3, 2.1, x, 0, 1.0, BS); B.box(1.9, .35, 1.9, x, 1.3, 1.0, LT);
    B.cyl(.78, .66, 13.4, x, 1.65, 1.0, LT, 18);
    B.cyl(.66, .98, 1.3, x, 15.05, 1.0, LT, 14);                                                  // Corinthian bell
    for (let k=0;k<8;k++){ const a = k*Math.PI/4; B.box(.34, .7, .22, x + Math.sin(a)*.82, 15.1, 1.0 + Math.cos(a)*.82, LT, a); }  // acanthus leaves
    B.box(2.2, .35, 2.2, x, 16.35, 1.0, LT);
    B.blk(x - 1.3, x + 1.3, back, 2.2, 16.7, 19.1, LT);
    B.box(.9, .5, 2.6, x, 18.2, 1.0, BS); }
  // outer bays: rusticated ground floor, framed windows, small balconies under the second-floor windows
  for (const sd of [-1, 1]){ const x = sd*9.2;
    for (let r=0;r<5;r++) B.blk(sd*7.8, sd*W, 0, .12, r*.95, r*.95 + .1, BS);
    B.win(x, 1.4, .05, 1.5, 2.6, 0, { frame:LT, glass:GL, arch:true });
    B.win(x, 5.9, .05, 1.5, 2.9, 0, { frame:LT, glass:GL, sill:true }); B.blk(x - .9, x + .9, .05, .4, 8.95, 9.35, LT);
    B.win(x, 10.3, .05, 1.5, 2.6, 0, { frame:LT, glass:GL, sill:true });
    B.win(x, 14.2, .05, 1.4, 1.9, 0, { frame:LT, glass:GL }); }
  B.blk(-W, W, back, .12, 4.9, 5.25, LT);                                                          // belt over the ground floor
  // entablature, dentils, cornice
  B.blk(-W - .1, W + .1, back, .4, 17.0, 19.1, ST); B.blk(-W - .2, W + .2, back, .55, 17.0, 17.4, LT);
  for (let i=0;i<44;i++) B.box(.22, .32, .3, -W + .25 + i*(2*W - .5)/43, 18.75, .6, LT);
  B.blk(-W - .6, W + .6, back, 1.4, 19.1, 19.75, LT); B.blk(-W - .4, W + .4, back, 1.1, 19.75, 20.1, ST);
  // attics
  B.blk(-6.4, 6.4, back, .3, 20.1, 25.6, ST); B.blk(-6.7, 6.7, back, .65, 25.6, 26.1, LT); B.blk(-6.4, 6.4, back, .4, 20.1, 20.6, LT);
  for (const sd of [-1, 1]){ B.blk(sd*7.6, sd*11.2, back, .3, 20.1, 23.6, ST); B.blk(sd*7.4, sd*11.4, back, .55, 23.6, 24.0, LT); }
  const stone = '#e9dcbd', shade = '#a8936b', planes = [];
  B.blk(-5.6, 5.6, .3, .45, 20.9, 25.0, 0xe8dabb); B.blk(-5.1, 5.1, .45, .5, 21.4, 24.5, 0xd9c49b);       // plain framed panel on the attic
  for (const sd of [-1, 1]) planes.push(canvasPlane(256, 220, (x, w, h) => { x.fillStyle = '#d9c49b'; x.fillRect(0, 0, w, h);
    x.strokeStyle = shade; x.lineWidth = 5; x.strokeRect(10, 10, w - 20, h - 20); wreath(x, w/2, 112, 70, stone, shade);
    x.fillStyle = shade; star5(x, w/2 + 3, 115, 46, 19); x.fill(); x.fillStyle = stone; star5(x, w/2, 112, 46, 19); x.fill(); },
    3.2, 2.75, sd*9.4, 21.85, .32));
  // review fix (Dec 2026): the attic panel carries a carved emblem between draped banners, and two flagpoles stand on the attic
  planes.push(canvasPlane(640, 200, (x, w, h) => { x.fillStyle = '#d9c49b'; x.fillRect(0, 0, w, h);
    for (const sd of [-1, 1]) for (let i=0;i<4;i++){ const bx = w/2 + sd*(92 + i*52), tilt = sd*(.18 + i*.1);   // banners fanning out either side
      x.save(); x.translate(bx, 150); x.rotate(tilt); x.fillStyle = shade; x.fillRect(-3 + 2, -128 + 2, 6, 150); x.fillStyle = stone; x.fillRect(-3, -128, 6, 150);
      x.fillStyle = shade; x.beginPath(); x.moveTo(3, -122); x.quadraticCurveTo(sd*40 + 3, -112, sd*30 + 3, -62); x.lineTo(3, -70); x.fill();
      x.fillStyle = stone; x.beginPath(); x.moveTo(0, -125); x.quadraticCurveTo(sd*40, -115, sd*30, -65); x.lineTo(0, -73); x.fill(); x.restore(); }
    wreath(x, w/2, 104, 66, stone, shade);
    x.fillStyle = shade; x.beginPath(); x.arc(w/2 + 3, 107, 40, 0, 7); x.fill(); x.fillStyle = stone; x.beginPath(); x.arc(w/2, 104, 40, 0, 7); x.fill();
    x.fillStyle = shade; star5(x, w/2 + 2, 106, 24, 10); x.fill(); x.fillStyle = '#d9c49b'; star5(x, w/2, 104, 24, 10); x.fill(); },
    9.8, 3.06, 0, 22.95, .52));
  for (const sd of [-1, 1]){ B.cyl(.07, .05, 5.2, sd*4.6, 26.1, -.8, 0x6a665e, 8); B.box(1.7, 1.0, .05, sd*4.6 + .9, 30.1, -.8, 0xb3261e); }
  planes.push(canvasPlane(1024, 128, (x, w, h) => { x.fillStyle = '#e8dabb'; x.fillRect(0, 0, w, h); x.fillStyle = '#6b4e22';
    x.font = '700 92px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '48px'; } catch(e){}
    x.fillText('ПАШТАМТ', w/2 + 24, h/2 + 4); }, 8.6, .85, 0, 6.75, ib + .27, 0, { metal:.2 }));
  planes.push(canvasPlane(128, 128, (x, w) => { const c = w/2; x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, w, w); x.fillStyle = '#efe9dc'; x.beginPath(); x.arc(c, c, 56, 0, 7); x.fill();
    x.strokeStyle = '#6b4e22'; x.lineWidth = 4; x.beginPath(); x.arc(c, c, 56, 0, 7); x.stroke();
    x.fillStyle = '#3a2c1c'; for (let i=0;i<12;i++){ const a = i/12*Math.PI*2; x.fillRect(c + Math.cos(a)*46 - 3, c + Math.sin(a)*46 - 3, 6, 6); }
    x.lineCap = 'round'; x.strokeStyle = '#3a2c1c'; x.lineWidth = 6; x.beginPath(); x.moveTo(c, c); x.lineTo(c - 22, c - 18); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(c, c); x.lineTo(c + 30, c - 26); x.stroke(); },
    1.7, 1.7, 0, 8.4, ib + .3));
  return { g:B.geometry(), extra:planes };
}

/* ---------------- House of Government, Savieckaja 11 (1934, Iosif Langbard) ----------------
   Over the generic blocks: the two tall towers' glazed stair bays
   and the pillared entrance between the towers. */
const GOV = { id:'w100041810', o:[-1619.76, -1108.67], f:[.4932, -.8699] };
function govHouse(){
  const B = new Builder(), WH = 0xf2eee4, GL = 0x5a6c82, MU = 0xeeeae0, DK = 0x3b4450;
  // each stair tower has one narrow strip of glazing up its middle (about two fifths of the tower's width, as on the panoramas):
  // blue-grey glass in small panes behind a white grid, set between two slim white piers
  for (const [x0, x1, z] of [[-18.9, -12.4, 5.1], [12.0, 19.2, 5.2]]){
    const c = (x0 + x1)/2, hw = (x1 - x0)*.21, a = c - hw, b = c + hw;
    B.blk(a, b, z, z + .25, 4.2, 29.6, GL);
    for (let y = 4.2, k = 0; y <= 29.7; y += 3.43/2, k++) B.blk(a, b, z + .2, z + .38, y - (k % 2 ? .05 : .13), y + (k % 2 ? .05 : .13), MU);
    for (const t of [1/3, 2/3]) B.blk(a + (b - a)*t - .06, a + (b - a)*t + .06, z + .2, z + .36, 4.2, 29.6, MU);
    for (const x of [a - .18, b + .18]) B.blk(x - .18, x + .18, z, z + .4, 3.9, 29.9, WH);
    B.blk(a - .36, b + .36, z, z + .4, 29.6, 29.95, WH); B.blk(a - .36, b + .36, z, z + .4, 3.85, 4.2, WH);
    for (const x of [x0 + .25, x1 - .25]) B.blk(x - .25, x + .25, z, z + .4, 0, 30.9, WH);       // the tower's own white corners
    B.blk(x0, x1, z, z + .5, 30.2, 31.1, WH); }
  // entrance: square pillars in front of a recess in shade with glazed doors between them (not a black hole: review of 16 December 2026)
  B.blk(-12.2, 12.0, 4.9, 5.25, .4, 3.2, 0x8a8780);
  for (let i=0;i<8;i++){ const x = -11.8 + (i + .5)*2.95; B.blk(x - .85, x + .85, 5.25, 5.32, .45, 2.9, 0x5f86b8); B.blk(x - .05, x + .05, 5.25, 5.36, .45, 2.9, MU); }
  for (let i=0;i<=8;i++){ const x = -11.8 + i*2.95; B.blk(x - .4, x + .4, 5.0, 5.8, 0, 3.7, WH); }
  B.blk(-12.4, 12.0, 4.9, 6.0, 3.5, 3.95, WH); B.blk(-12.4, 12.0, 5.0, 8.5, 0, .25, 0xc9c4b8); B.blk(-12.4, 12.0, 8.5, 9.6, 0, .12, 0xc9c4b8);
  return { g:B.geometry() };
}

/* ---------------- Pedagogical University tower, Savieckaja 18 ----------------
   One sheer prism of cream stone: window columns in pairs with ochre spandrels between narrow pilasters, a dark
   glazed entrance at the foot, a taller crown on the front with the arms of Minsk, and masts on the roof. */
const BSPU = { id:'r21416', o:[-1602.05, -1278.45], f:[.86196, .50698] };
function bspuTower(){
  const outer = [[15.58, -22.45], [15.47, 2.2], [10.22, 2.24], [10.15, 0], [-10.15, 0], [-10.15, 1.98], [-15.93, 1.94], [-15.75, -22.43]];
  const crown = [[10.15, 0], [-10.15, 0], [-10.05, -19.89], [10.34, -19.85]];
  const shape = (pts, grow=0) => { const s = new THREE.Shape(); let cx = 0, cz = 0; for (const [x, z] of pts){ cx += x/pts.length; cz += z/pts.length; }
    pts.forEach(([x, z], i) => { const gx = x + Math.sign(x - cx)*grow, gz = z + Math.sign(z - cz)*grow; i ? s.lineTo(gx, -gz) : s.moveTo(gx, -gz); }); return s; };
  const prism = (pts, y0, y1, mats, grow=0) => { const g = new THREE.ExtrudeGeometry(shape(pts, grow), { depth:y1 - y0, bevelEnabled:false }); g.rotateX(-Math.PI/2); g.translate(0, y0, 0); return new THREE.Mesh(g, mats); };
  const tile = (draw, rx, ry) => { const c = document.createElement('canvas'); c.width = 128; c.height = 160; draw(c.getContext('2d'), 128, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1/rx, 1/ry); t.anisotropy = 8; return t; };
  const facade = tile((x, w, h) => { x.fillStyle = '#efe6d0'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#dcc192'; x.fillRect(18, 0, w - 36, h);                                       // ochre spandrel column
    x.fillStyle = '#f6f1e4'; x.fillRect(18, 22, w - 36, 98); x.fillStyle = '#2d3e55'; x.fillRect(24, 28, w - 48, 86);
    x.fillStyle = '#f6f1e4'; x.fillRect(w/2 - 3, 28, 6, 86); x.fillRect(24, 60, w - 48, 5);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(26, 30, 30, 26); x.fillStyle = '#e4d9bf'; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h); }, 2.6, 3.5);
  const plain = (c) => new THREE.MeshStandardMaterial({ color:c, roughness:.85 });
  const wall = new THREE.MeshStandardMaterial({ map:facade, roughness:.8 }), cream = plain(0xeee6d2), roof = plain(0xd9d5cc), stoneB = plain(0xb9b0a0);
  const meshes = [];
  meshes.push(prism(outer, 0, 6.8, [roof, stoneB], .2));
  meshes.push(prism(outer, 6.8, 57.6, [roof, wall]));
  meshes.push(prism(outer, 57.6, 60.0, [roof, cream], .05));
  meshes.push(prism(crown, 60.0, 64.2, [roof, cream]));
  const B = new Builder(), WH = 0xf4efe2, GL = 0x4a6a8e, DK = 0x6e6c68;   // glass and canopy soffit lifted from near black (review of 16 December 2026)
  // entrance: dark glazed front with a deep canopy under the crown
  B.blk(-8.6, 8.6, .0, .35, .3, 6.4, GL); for (let i=0;i<=8;i++) B.blk(-8.6 + i*2.15 - .08, -8.6 + i*2.15 + .08, .3, .45, .3, 6.4, 0xb8b2a6);
  B.blk(-10.2, 10.2, .0, 3.6, 6.4, 7.2, DK); B.blk(-10.2, 10.2, 3.2, 3.6, 5.9, 6.4, DK);
  B.blk(-9.5, 9.5, .0, 5.0, 0, .3, 0xc9c4b8);
  // white pilaster strips at the corners and a parapet with copings
  for (const x of [-10.15, 10.15]) B.blk(x - .35, x + .35, 0, .3, 6.8, 64.2, WH);
  for (const [x, z] of [[15.5, 2.2], [-15.9, 1.95]]) B.blk(x - .4, x + .4, z - .4, z + .1, 6.8, 60, WH);
  B.blk(-10.4, 10.4, -.1, .35, 63.9, 64.5, WH); B.blk(-16.2, 15.9, -22.6, 2.4, 59.7, 60.1, WH);
  // masts and boxes on the roof
  for (const [x, z, h] of [[-4, -12, 9], [3, -15, 7], [6, -6, 5], [-8, -4, 6]]) B.cyl(.12, .08, h, x, 64.2, z, 0x8a8f96, 6);
  B.blk(-3, 3, -18, -12, 64.2, 66.4, 0xd9d5cc);
  meshes.push(new THREE.Mesh(B.geometry(), new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.8 })));
  // the arms of Minsk on the crown: a blue shield in a gilt frame
  meshes.push(canvasPlane(256, 300, (x, w, h) => { x.clearRect(0, 0, w, h);
    const sh = () => { x.beginPath(); x.moveTo(20, 20); x.lineTo(w - 20, 20); x.lineTo(w - 20, 170); x.quadraticCurveTo(w - 20, 255, w/2, 285); x.quadraticCurveTo(20, 255, 20, 170); x.closePath(); };
    x.fillStyle = '#d7b04a'; sh(); x.fill(); x.save(); x.translate(w/2, h/2); x.scale(.86, .88); x.translate(-w/2, -h/2); x.fillStyle = '#2f5da8'; sh(); x.fill(); x.restore();
    x.fillStyle = '#d7b04a'; x.beginPath(); x.arc(w/2, 92, 22, 0, 7); x.fill();
    x.fillStyle = '#f1ead6'; x.beginPath(); x.moveTo(w/2, 110); x.lineTo(w/2 + 34, 230); x.lineTo(w/2 - 34, 230); x.closePath(); x.fill();
    x.fillStyle = '#f6efe0'; x.beginPath(); x.arc(w/2, 96, 13, 0, 7); x.fill();
    for (const sd of [-1, 1]){ x.fillStyle = '#f1ead6'; x.beginPath(); x.ellipse(w/2 + sd*68, 150, 13, 40, sd*.25, 0, 7); x.fill(); x.fillStyle = '#d7b04a'; x.beginPath(); x.ellipse(w/2 + sd*84, 138, 8, 26, sd*.6, 0, 7); x.fill(); }
    x.fillStyle = '#d7b04a'; x.fillRect(w/2 - 50, 236, 100, 8); }, 4.4, 5.2, 0, 61.6, .32, 0, { cut:true, metal:.25 }));
  for (const m of meshes){ m.castShadow = true; m.receiveShadow = true; }
  return { meshes };
}

export function prepLandmarks(D){
  const idOf = r => D.bp[r[3]]?.id, cen = r => { const v = r[0][0]; let x = 0, y = 0; for (let i=0;i<v.length;i+=2){ x += v[i]; y += v[i+1]; } return [x/(v.length/2), y/(v.length/2)]; };
  const cb = CIRCUS.bearing*D2R, cf = [Math.sin(cb), Math.cos(cb)], pis = {};
  // the houses that are drawn by hand leave the general list, but their ground plans are kept: on foot they are still walls (walk.js)
  const solid = D.walkAround = [], sift = keep => { D.b = D.b.filter(r => { const k = keep(r); if (!k && (r[2] || 0) < 2.4 && idOf(r) !== 'w155145676') solid.push(r[0][0]); return k; }); };
  sift(r => { const id = idOf(r);
    if (id === KUPALA.id || id === CHURCH.id || id === PALACE.id || id === GATE.id){ pis[id] = r[3]; return false; }
    if (id === CIRCUS.id){ pis[id] = r[3]; const [x, y] = cen(r), dx = x - CIRCUS.o[0], dy = y - CIRCUS.o[1], d = Math.hypot(dx, dy), along = dx*cf[0] + dy*cf[1];
      return !(d < 31.5 && along > -14) && !(d < 41 && along > 8); }
    if (id === 'w155145676') return false;                               // a kiosk beside the circus that the data turns into a six-storey block
    return true; });
  // fountains drawn on the river itself (floating jets in the Svislač) are not basins on land: drop them
  const wat = (D.flat.water || []).map(w => Array.isArray(w[0]) ? w : [w]);
  D.fountains = D.fountains.filter(f => { const [cx, cy] = ringCen(f[0]); return !wat.some(w => inRing(w[0], cx, cy) && !w.slice(1).some(h => inRing(h, cx, cy))); });
  fixComplex32A(D); groundFloating(D); clearMetros(D); alignBenches(D);
  // the university tower is drawn by hand; its lower wings stay with the map
  sift(r => { if (idOf(r) === BSPU.id && r[1] > 40){ pis[BSPU.id] = r[3]; return false; } return true; });
  // the Post Office keeps its walls from the map; its middle bay, arch, attic and statues are drawn by hand in front of them
  for (const r of D.b) if (idOf(r) === POST.id){ pis[POST.id] = r[3];
    r[11] = (r[11] || '').split(',').filter(f => f && !/^(portal|attic|statues)/.test(f)).join(',');
    const v = r[0][0], f = POST.f;
    for (let i=0;i<v.length;i+=2) for (const [px, py] of [[-1214.7, -1064.1], [-1197.6, -1050.4]])
      if (Math.hypot(v[i] - px, v[i+1] - py) < .6){ v[i] -= f[0]*3.3; v[i+1] -= f[1]*3.3; } }
  for (const r of D.b) if (idOf(r) === GOV.id) pis[GOV.id] = r[3];
  const n = KGB.portico.f;
  for (const r of D.b) if (idOf(r) === KGB.id){ pis[KGB.id] = r[3]; const v = r[0][0];
    for (let i=0;i<v.length;i+=2) for (const [px, py] of [[-969.9, -789.7], [-981.8, -799.7]])
      if (Math.hypot(v[i] - px, v[i+1] - py) < .6){ v[i] -= n[0]*8.2; v[i+1] -= n[1]*8.2; } }
  D.landmarkPi = pis;
}

export function buildLandmarks(ctx){
  const { P, snowy } = ctx, pis = ctx.D.landmarkPi || {};
  const group = new THREE.Group(), meshes = [];
  const mat = snowy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85, metalness:0 }), .9);
  const place = (model, o, f, pi) => {
    if (model.meshes || model.extra){ const holder = new THREE.Group(); holder.position.copy(P(o[0], o[1], 0)); holder.rotation.y = Math.atan2(f[0], -f[1]);
      for (const x of (model.meshes || []).concat(model.extra || [])){ if (x.material && !Array.isArray(x.material) && x.material.map) x.userData.tex = true;
        x.userData.pi = pi; holder.add(x); if (model.meshes && model.meshes.includes(x)){ const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach(mm => snowy(mm, .9)); meshes.push(x); } }
      group.add(holder); if (!model.g) return holder; }
    const g = model.g, m = new THREE.Mesh(g, mat);
    // keep the true colours, and a near-white set for the map and paper-model looks
    const ca = g.attributes.color, plain = new Float32Array(ca.count*3);
    for (let i=0;i<ca.count;i++){ const l = ca.getX(i)*.3 + ca.getY(i)*.59 + ca.getZ(i)*.11, v = .8 + .18*l; plain[i*3] = plain[i*3+1] = plain[i*3+2] = v; }
    g.userData.colors = [ca, new THREE.BufferAttribute(plain, 3)];
    m.position.copy(P(o[0], o[1], 0)); m.rotation.y = Math.atan2(f[0], -f[1]);
    m.castShadow = m.receiveShadow = true; m.userData.pi = pi; group.add(m); meshes.push(m);
    if (model.text){ const T = model.text, cv = document.createElement('canvas'); cv.width = 4096; cv.height = 128;
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.font = '700 96px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      try { x.letterSpacing = '22px'; } catch(e){}
      x.fillText(T.s, 2048, 68);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const tg = new THREE.CylinderGeometry(T.r, T.r, T.h, 48, 1, true, -T.arc/2, T.arc); tg.translate(0, T.y + T.h/2, 0);
      const tm = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color:T.ink, map:tex, alphaMap:tex, transparent:true, alphaTest:.08, depthWrite:false, roughness:.5, metalness:.4 }));
      tm.position.copy(m.position); tm.rotation.y = m.rotation.y; tm.userData.tmOf = pi; group.add(tm); }
    if (model.flat){ const T = model.flat, cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256;
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.font = 'italic 600 150px "Snell Roundhand", "Segoe Script", "Brush Script MT", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(T.s, 1024, 132, 1980);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const tm = new THREE.Mesh(new THREE.PlaneGeometry(T.w, T.h), new THREE.MeshStandardMaterial({ color:T.ink, map:tex, alphaMap:tex, transparent:true, alphaTest:.08, depthWrite:false, roughness:.6 }));
      tm.position.set(T.x, T.y, T.z); const holder = new THREE.Group(); holder.position.copy(m.position); holder.rotation.y = m.rotation.y; holder.add(tm); holder.userData.tmOf = pi; group.add(holder); }
    return m;
  };
  const cb = CIRCUS.bearing*D2R;
  place(circus(), CIRCUS.o, [Math.sin(cb), Math.cos(cb)], pis[CIRCUS.id]);
  place(kupala(), KUPALA.o, KUPALA.f, pis[KUPALA.id]);
  place(church(), CHURCH.o, CHURCH.f, pis[CHURCH.id]);
  place(palace(), PALACE.o, PALACE.f, pis[PALACE.id]);
  place(parkGate(), GATE.o, GATE.f, pis[GATE.id]);
  place(kgbPortico(), KGB.portico.o, KGB.portico.f, pis[KGB.id]);
  place(kgbTower(), KGB.tower.o, KGB.tower.f, pis[KGB.id]);
  place(postOffice(), POST.o, POST.f, pis[POST.id]);
  place(govHouse(), GOV.o, GOV.f, pis[GOV.id]);
  place(bspuTower(), BSPU.o, BSPU.f, pis[BSPU.id]);
  const heights = {}; heights[pis[CIRCUS.id]] = 32; heights[pis[KUPALA.id]] = 24; heights[pis[CHURCH.id]] = 50; heights[pis[PALACE.id]] = 26; heights[pis[GATE.id]] = 20;
  return { group, meshes, heights, setPlain(on){ for (const m of meshes){ const c = m.geometry.userData.colors; if (c) m.geometry.setAttribute('color', c[on ? 1 : 0]); } } };
}

/* ---- data repairs applied to the whole map ---- */
const inRing = (v, x, y) => { let c = false; for (let i=0, j=v.length-2; i<v.length; j=i, i+=2) if ((v[i+1] > y) !== (v[j+1] > y) && x < (v[j]-v[i])*(y-v[i+1])/(v[j+1]-v[i+1]) + v[i]) c = !c; return c; };
const ringArea = v => { let a = 0; for (let i=0, j=v.length-2; i<v.length; j=i, i+=2) a += v[j]*v[i+1] - v[i]*v[j+1]; return Math.abs(a)/2; };
const ringCen = v => { let x = 0, y = 0; for (let i=0;i<v.length;i+=2){ x += v[i]; y += v[i+1]; } return [x/(v.length/2), y/(v.length/2)]; };
// a large upper part whose lower storeys are missing from the data would hang in the air: bring it down to the ground
function groundFloating(D){
  for (const r of D.b){ if (!(r[2] > 3) || r[1] - r[2] < 9) continue; const v = r[0][0]; if (ringArea(v) < 250) continue;
    const [cx, cy] = ringCen(v);
    const held = D.b.some(o => o !== r && o[2] < r[2] - 1 && o[1] >= r[2] - 2 && inRing(o[0][0], cx, cy));
    if (!held) r[2] = 0; }
}
const segNear = (c, x, y) => { let best = null; for (let i=0;i+3<c.length;i+=2){ const ax = c[i], ay = c[i+1], dx = c[i+2]-ax, dy = c[i+3]-ay, L2 = dx*dx + dy*dy || 1;
    const t = Math.max(0, Math.min(1, ((x-ax)*dx + (y-ay)*dy)/L2)), qx = ax + dx*t, qy = ay + dy*t, d = Math.hypot(x-qx, y-qy);
    if (!best || d < best.d) best = { d, qx, qy, ux:dx/Math.sqrt(L2), uy:dy/Math.sqrt(L2) }; } return best; };
// metro stairs never open onto a carriageway: slide any that do sideways onto the pavement
function clearMetros(D){
  for (const o of D.objects){ if (o[0] !== 'metro') continue;
    for (let pass = 0; pass < 3; pass++){ let worst = null;
      for (const [cls, w, , c] of D.roadlines){ const n = segNear(c, o[1], o[2]); if (!n) continue; const need = w/2 + 4.2; if (n.d < need && (!worst || need - n.d > worst.push)) worst = { ...n, push:need - n.d }; }
      if (!worst) break;
      let nx = o[1] - worst.qx, ny = o[2] - worst.qy; const L = Math.hypot(nx, ny);
      if (L < .05){ nx = -worst.uy; ny = worst.ux; } else { nx /= L; ny /= L; }
      o[1] += nx*worst.push; o[2] += ny*worst.push; } }
}
// benches stand along the edge of the nearest path or paved area, facing it
function alignBenches(D){
  const polys = [...(D.flat.road_path || []), ...(D.flat.plaza || []), ...(D.flat.sidewalk || [])].map(p => Array.isArray(p[0]) ? p : [p]).filter(p => p[0].length >= 6);
  const boxes = polys.map(p => { const v = p[0]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i=0;i<v.length;i+=2){ a = Math.min(a, v[i]); c = Math.max(c, v[i]); b = Math.min(b, v[i+1]); d = Math.max(d, v[i+1]); } return [a, b, c, d]; });
  for (const o of D.objects){ if (o[0] !== 'bench' || o[5] >= 0) continue; const x = o[1], y = o[2]; let best = null, bi = -1;
    polys.forEach((p, i) => { const bb = boxes[i]; if (x < bb[0] - 14 || x > bb[2] + 14 || y < bb[1] - 14 || y > bb[3] + 14) return;
      for (const v of p){ const n = segNear([...v, v[0], v[1]], x, y); if (n && (!best || n.d < best.d)){ best = n; bi = i; } } });
    if (!best || best.d > 14) continue;
    const p = polys[bi], inside = inRing(p[0], x, y) && !p.slice(1).some(h => inRing(h, x, y)); let nx = x - best.qx, ny = y - best.qy; const L = Math.hypot(nx, ny);
    if (L < .05){ nx = -best.uy; ny = best.ux; } else { nx /= L; ny /= L; }
    if (inside){ nx = -nx; ny = -ny; }                                   // (nx, ny) now points from the edge out onto the grass
    o[1] = best.qx + nx*.7; o[2] = best.qy + ny*.7;
    o[5] = (Math.atan2(nx, ny)*180/Math.PI + 360) % 360; }               // the seat faces back towards the path
}
// the office complex behind the circus (No. 32A): the data gives the round corner block twice the height it has.
// From the avenue it is a stone drum of eight storeys with two glazed green storeys on top; the wings are eight storeys.
function fixComplex32A(D){
  const tower = D.b.filter(r => D.bp[r[3]]?.id === 'w374949646').sort((a, b) => ringArea(b[0][0]) - ringArea(a[0][0]));
  if (tower[0]){ const lo = tower[0]; lo[2] = 0; lo[1] = 31; lo[8] = 3.7; lo[5] = '#d3c7af'; lo[21] = 1; }
  if (tower[1]){ const up = tower[1]; up[2] = 31; up[1] = 38.5; up[8] = 3.7; up[10] = 'C'; up[5] = '#6fb8a6'; up[21] = 1; }
  for (const r of D.b) if (['r13411625', 'w342737718', 'w342737719'].includes(D.bp[r[3]]?.id)){ r[8] = 3.3; r[5] = '#d3c7af'; r[21] = 1; }
}
