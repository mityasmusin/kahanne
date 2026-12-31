/* Architectural detail generator.
   Builds real geometry on top of the extruded buildings: cornices, plinths, belt courses, attics, pilasters,
   balconies with stone balustrades, dormers, chimneys, balustrades, porticos, colonnades, towers and spires,
   shop awnings and roof lettering. Driven by each building's style class (S Stalinist, K constructivist,
   H historic, M Soviet modernist, C contemporary, V villa, R religious, I utility), its features and the walls
   that face a street. */
import * as THREE from 'three';

const CLS = { S:1, K:2, H:3, M:4, C:5, V:6, R:7, I:8 };
export { CLS };

/* ---------- small geometry helpers ---------- */
function makeBuilder(){
  const pos = [], nor = [], col = [], fid = [], uv = [];
  const ranges = [];                // [start, count, role, infoIndex]
  let cur = null;
  const v3 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const B = {
    pos, nor, col, fid, uv, ranges,
    begin(role, ii, id){ cur = [pos.length/3, 0, role, ii, id]; },
    end(){ if (!cur) return; cur[1] = pos.length/3 - cur[0]; if (cur[1]) ranges.push(cur); cur = null; },
    tri(A, Bv, C, n){
      if (!n){ a.subVectors(Bv, A); b.subVectors(C, A); n = v3.crossVectors(a, b).normalize(); }
      for (const p of [A, Bv, C]){ pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(1,1,1); fid.push(cur ? cur[4] : 0); uv.push(0,0); }
    },
    quad(A, Bv, C, E, n){ B.tri(A, Bv, C, n); B.tri(A, C, E, n); },
    // axis-aligned-in-local-frame box: centre c (Vector3), along unit u (horizontal Vector3), size [len, height, depth], depth along n
    box(c, u, n, len, h, d){
      const up = new THREE.Vector3(0,1,0), hl = len/2, hd = d/2;
      const P = (s, y, t) => c.clone().addScaledVector(u, s).addScaledVector(up, y).addScaledVector(n, t);
      const c000 = P(-hl,0,-hd), c100 = P(hl,0,-hd), c110 = P(hl,h,-hd), c010 = P(-hl,h,-hd);
      const c001 = P(-hl,0,hd), c101 = P(hl,0,hd), c111 = P(hl,h,hd), c011 = P(-hl,h,hd);
      const nn = n.clone(), un = u.clone();
      B.quad(c001, c101, c111, c011, nn);                          // front
      B.quad(c100, c000, c010, c110, nn.clone().negate());         // back
      B.quad(c101, c100, c110, c111, un);                          // right
      B.quad(c000, c001, c011, c010, un.clone().negate());         // left
      B.quad(c011, c111, c110, c010, up);                          // top
      B.quad(c000, c100, c101, c001, up.clone().negate());         // bottom
    },
    // prism along u: triangle profile in (n, y), used for pediments
    pediment(c, u, n, len, h, d){
      const up = new THREE.Vector3(0,1,0), hl = len/2;
      const P = (s, y, t) => c.clone().addScaledVector(u, s).addScaledVector(up, y).addScaledVector(n, t);
      const fL = P(-hl,0,d), fR = P(hl,0,d), fT = P(0,h,d), bL = P(-hl,0,0), bR = P(hl,0,0), bT = P(0,h,0);
      B.tri(fL, fR, fT, n.clone());
      const sl = new THREE.Vector3().subVectors(fT, fL), nl = new THREE.Vector3().crossVectors(sl, n).normalize();
      if (nl.y < 0) nl.negate();
      B.quad(bL, fL, fT, bT); B.quad(fR, bR, bT, fT);
    },
    cylinder(base, r, h, seg=10, r2=null){
      r2 = r2 ?? r;
      for (let i=0;i<seg;i++){
        const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2;
        const p0 = new THREE.Vector3(Math.cos(a0)*r, 0, Math.sin(a0)*r).add(base), p1 = new THREE.Vector3(Math.cos(a1)*r, 0, Math.sin(a1)*r).add(base);
        const q0 = new THREE.Vector3(Math.cos(a0)*r2, h, Math.sin(a0)*r2).add(base), q1 = new THREE.Vector3(Math.cos(a1)*r2, h, Math.sin(a1)*r2).add(base);
        const n0 = new THREE.Vector3(Math.cos((a0+a1)/2), (r-r2)/h, Math.sin((a0+a1)/2)).normalize();
        B.quad(p0, q0, q1, p1, n0);
      }
    },
    // flat round plate in the facade plane (spanned by u and up), facing n
    disc(c, u, n, r, seg=14){
      const up = new THREE.Vector3(0,1,0);
      const pt = (a) => c.clone().addScaledVector(u, Math.cos(a)*r).addScaledVector(up, Math.sin(a)*r);
      for (let i=0;i<seg;i++){ const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2; B.tri(c, pt(a0), pt(a1), n.clone()); }
    },
    cone(base, r, h, seg=8){
      const top = base.clone().add(new THREE.Vector3(0,h,0));
      for (let i=0;i<seg;i++){
        const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2;
        const p0 = new THREE.Vector3(Math.cos(a0)*r, 0, Math.sin(a0)*r).add(base), p1 = new THREE.Vector3(Math.cos(a1)*r, 0, Math.sin(a1)*r).add(base);
        B.tri(p0, top, p1);
      }
    },
    dome(base, r, h, seg=10, rings=4){
      for (let j=0;j<rings;j++){
        const t0 = j/rings*Math.PI/2, t1 = (j+1)/rings*Math.PI/2;
        for (let i=0;i<seg;i++){
          const a0 = i/seg*Math.PI*2, a1 = (i+1)/seg*Math.PI*2;
          const P = (a, t) => new THREE.Vector3(Math.cos(a)*Math.cos(t)*r, Math.sin(t)*h, Math.sin(a)*Math.cos(t)*r).add(base);
          B.quad(P(a0,t0), P(a0,t1), P(a1,t1), P(a1,t0));
        }
      }
    },
    geometry(){
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      g.userData.fid = new Uint32Array(fid);
      g.computeBoundingSphere();
      return g;
    }
  };
  return B;
}

/* miter-offset a CCW ring (Vector2 list, data coords) outward by d */
function offsetRing(ring, d){
  const n = ring.length, out = [];
  for (let i=0;i<n;i++){
    const p0 = ring[(i-1+n)%n], p = ring[i], p1 = ring[(i+1)%n];
    const e0 = p.clone().sub(p0).normalize(), e1 = p1.clone().sub(p).normalize();
    const n0 = new THREE.Vector2(e0.y, -e0.x), n1 = new THREE.Vector2(e1.y, -e1.x);
    const m = n0.clone().add(n1); const ml = m.length();
    if (ml < 1e-3){ out.push(p.clone().addScaledVector(n1, d)); continue; }
    m.divideScalar(ml);
    const k = Math.min(3, 1/Math.max(.35, m.dot(n1)));
    out.push(p.clone().addScaledVector(m, d*k));
  }
  return out;
}

/* ---------- canvas textures (alpha-tested patterns) ---------- */
function canvasTex(w, h, draw, repeat=true){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat){ t.wrapS = THREE.RepeatWrapping; }
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const balusterTex = () => canvasTex(64, 64, (x, w, h) => {   // classical balusters
  x.clearRect(0,0,w,h); x.fillStyle = '#fff';
  x.fillRect(0,0,w,9); x.fillRect(0,h-7,w,7);
  for (const cx of [16, 48]){ x.beginPath(); x.moveTo(cx-6, h-7); x.quadraticCurveTo(cx-13, 38, cx-4, 26); x.quadraticCurveTo(cx-7, 16, cx-5, 9);
    x.lineTo(cx+5, 9); x.quadraticCurveTo(cx+7, 16, cx+4, 26); x.quadraticCurveTo(cx+13, 38, cx+6, h-7); x.closePath(); x.fill(); }
});
const ironTex = () => canvasTex(64, 64, (x, w, h) => {      // wrought iron: top and bottom rails, a middle bar, thin uprights
  x.clearRect(0,0,w,h); x.fillStyle = '#fff';
  x.fillRect(0,0,w,5); x.fillRect(0,h-5,w,4); x.fillRect(0,36,w,3);
  for (let cx=2; cx<w; cx+=8) x.fillRect(cx,0,2,h);
  x.strokeStyle = '#fff'; x.lineWidth = 2; for (const cx of [16, 48]){ x.beginPath(); x.arc(cx, 22, 7, 0, 7); x.stroke(); }
});
// awning canvas is neutral and takes each house's colour per instance ('awn:rrggbb' in its features; dark green when none is given)
const awningTex = () => canvasTex(64, 32, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#c4c4c4'; x.fillRect(0, h-6, w, 6); x.fillStyle = '#f6f1e4'; x.fillRect(0, h-8, w, 1.5);
});

/* ---------- instanced parts ---------- */
/* New Year shop-window displays, four designs: a decorated fir, a greeting under snowflakes, a stack of presents,
   and a clock at midnight with baubles. Lit from inside, framed in gold. */
function newYearTex(v){
  return canvasTex(256, 192, (x, w, h) => {
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d2350'); bg.addColorStop(1, '#2a4b8d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const glow = x.createRadialGradient(w/2, h*.6, 10, w/2, h*.6, w*.6); glow.addColorStop(0, 'rgba(255,214,150,.55)'); glow.addColorStop(1, 'rgba(255,214,150,0)');
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    const R = (a) => { let t = Math.sin(a*12.9898 + v*78.233)*43758.5453; return t - Math.floor(t); };
    const flake = (cx, cy, r) => { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = Math.max(1, r/5); x.beginPath();
      for (let k=0;k<6;k++){ const a = k*Math.PI/3; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a)*r, cy + Math.sin(a)*r);
        const bx = cx + Math.cos(a)*r*.6, by = cy + Math.sin(a)*r*.6;
        for (const d of [-.6, .6]){ x.moveTo(bx, by); x.lineTo(bx + Math.cos(a+d)*r*.3, by + Math.sin(a+d)*r*.3); } }
      x.stroke(); };
    for (let k=0;k<14;k++) flake(R(k)*w, R(k+50)*h*.75, 3 + R(k+90)*6);
    const ball = (cx, cy, r, c) => { const gr = x.createRadialGradient(cx - r*.35, cy - r*.35, r*.1, cx, cy, r);
      gr.addColorStop(0, '#fff'); gr.addColorStop(.25, c); gr.addColorStop(1, '#300'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    const star = (cx, cy, r) => { x.fillStyle = '#ffd34d'; x.beginPath();
      for (let k=0;k<10;k++){ const a = -Math.PI/2 + k*Math.PI/5, rr = k%2 ? r*.45 : r; x.lineTo(cx + Math.cos(a)*rr, cy + Math.sin(a)*rr); } x.fill(); };
    // a white snowdrift along the bottom of every window
    x.fillStyle = '#f4f8ff'; x.beginPath(); x.moveTo(0, h);
    for (let i=0;i<=8;i++) x.quadraticCurveTo(i*w/8 - w/16, h - 22 - R(i+7)*14, i*w/8, h - 14);
    x.lineTo(w, h); x.fill();
    if (v === 0){   // fir tree
      x.fillStyle = '#5a3a1e'; x.fillRect(w/2 - 8, h - 40, 16, 22);
      x.fillStyle = '#1f7a3a';
      for (let t=0;t<3;t++){ const y0 = 38 + t*36, hw = 34 + t*20; x.beginPath(); x.moveTo(w/2, y0 - 22); x.lineTo(w/2 + hw, y0 + 38); x.lineTo(w/2 - hw, y0 + 38); x.fill(); }
      const cs = ['#e63946', '#ffd166', '#4cc9f0', '#f77f00', '#ff4d9d'];
      for (let k=0;k<16;k++){ const t = R(k+20), yy = 40 + t*105, hw = 10 + t*70; ball(w/2 + (R(k+30)*2 - 1)*hw*.85, yy, 5 + R(k)*3, cs[k%5]); }
      star(w/2, 18, 15);
    } else if (v === 1){   // greeting
      x.fillStyle = '#ffe9b0'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'bold italic 34px Georgia, serif'; x.shadowColor = '#ffcc66'; x.shadowBlur = 14;
      x.fillText('З Новым', w/2, 58); x.fillText('годам!', w/2, 98);
      x.font = 'bold 30px Georgia, serif'; x.fillStyle = '#ffd34d'; x.fillText('2027', w/2, 140); x.shadowBlur = 0;
      flake(30, 40, 16); flake(w - 30, 44, 16);
    } else if (v === 2){   // presents
      const box = (bx, by, bw, bh, c, rb) => { x.fillStyle = c; x.fillRect(bx, by, bw, bh); x.fillStyle = rb;
        x.fillRect(bx + bw/2 - 4, by, 8, bh); x.fillRect(bx, by + bh/2 - 4, bw, 8);
        x.beginPath(); x.ellipse(bx + bw/2 - 9, by - 5, 10, 6, -.5, 0, 7); x.ellipse(bx + bw/2 + 9, by - 5, 10, 6, .5, 0, 7); x.fill(); };
      box(36, 108, 70, 62, '#d62839', '#ffd166'); box(150, 100, 76, 70, '#2a9d8f', '#ffffff');
      box(96, 56, 66, 58, '#f4a261', '#c1121f'); box(118, 20, 34, 32, '#7b2cbf', '#ffd166');
      for (let k=0;k<5;k++) ball(30 + k*48, 12, 6, ['#e63946','#ffd166','#4cc9f0','#f77f00','#ff4d9d'][k]);
    } else {   // clock at midnight
      const cx = w/2, cy = 84, r = 52;
      x.fillStyle = '#fdf3dc'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      x.lineWidth = 6; x.strokeStyle = '#d4a017'; x.stroke();
      x.fillStyle = '#5a3a1e'; for (let k=0;k<12;k++){ const a = k*Math.PI/6; x.beginPath(); x.arc(cx + Math.sin(a)*r*.8, cy - Math.cos(a)*r*.8, k%3 ? 2 : 4, 0, 7); x.fill(); }
      x.strokeStyle = '#2b1a0c'; x.lineCap = 'round'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, cy - r*.5); x.stroke();
      x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 3, cy - r*.75); x.stroke();
      for (const [bx, by, c] of [[34, 40, '#e63946'], [w - 34, 40, '#4cc9f0'], [30, 120, '#ffd166'], [w - 30, 120, '#ff4d9d']]){
        x.strokeStyle = '#ddd'; x.lineWidth = 1; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx, by - 10); x.stroke(); ball(bx, by, 12, c); }
    }
    // fir garland across the top with small lights, and a gold frame
    x.fillStyle = '#1d6b34'; x.beginPath(); x.moveTo(0, 0);
    for (let i=0;i<=4;i++) x.quadraticCurveTo(i*w/4 - w/8, 26, i*w/4, 4); x.lineTo(w, 0); x.fill();
    for (let k=0;k<12;k++){ const t = (k + .5)/12, yy = 6 + Math.abs(Math.sin(t*Math.PI*4))*10;
      x.fillStyle = ['#ffd27a','#ff5a4e','#7fd6ff'][k%3]; x.beginPath(); x.arc(t*w, yy, 3, 0, 7); x.fill(); }
    x.strokeStyle = '#c9a227'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
  }, false);
}
function ringArea(r){ let a=0; for (let i=0;i<r.length;i++){ const p=r[i], q=r[(i+1)%r.length]; a += p.x*q.y - q.x*p.y; } return Math.abs(a)/2; }
function dormerGeometry(){
  // half-round "eyebrow" dormer, 1.5 m wide, facing +z; window panel at the front
  const parts = [];
  const body = new THREE.BoxGeometry(1.5, 1.1, 1.6); body.translate(0, .55, 0); parts.push(body.toNonIndexed());
  // half-cylinder cap bulging upward, its axis running front-to-back
  const capG = new THREE.CylinderGeometry(.75, .75, 1.6, 10, 1, false, -Math.PI/2, Math.PI); capG.rotateX(-Math.PI/2); capG.translate(0, 1.1, 0);
  parts.push(capG.toNonIndexed());
  const win = new THREE.PlaneGeometry(.8, .95); win.translate(0, .9, .81); parts.push(win.toNonIndexed());
  const cols = [];
  // body takes the instance colour (wall trim), the cap is tinted darker like roof metal, the window is dark glass
  parts.forEach((g, k) => { for (let i=0;i<g.attributes.position.count;i++){ if (k === 2) cols.push(.16,.2,.27); else if (k === 1) cols.push(.62,.63,.65); else cols.push(1,1,1); } });
  const merged = mergeList(parts);
  merged.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return merged;
}
function mergeList(list){
  const pos = [], nor = [];
  for (const g of list){ pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
function statueGeometry(){
  // a small standing figure on a plinth (for roof sculptures and monuments)
  const pts = [[0,0],[.32,0],[.32,.12],[.22,.14],[.2,.8],[.26,1.25],[.22,1.45],[.12,1.55],[.13,1.62],[.11,1.78],[0,1.82]];
  const g = new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x, y)), 8);
  return g.toNonIndexed();
}

/* ---------- main entry ---------- */
export function buildDetails(ctx){
  const { D, P, ringV2, bInfo, renderer } = ctx;
  const B = makeBuilder();
  const inst = { balcony:[], rail:[], dormer:[], chimney:[], column:[], awning:[], statue:[] };
  const xmas = { win:[], bulbs:[] };   // New Year window displays and strings of lights ('newyear' feature: GUM)
  const balRuns = [];   // baluster parapet strips: [x0,y0,x1,y1, z, h, infoIndex]
  const letters = [], decor = [], signs = [];   // signs: one-line facade lettering (review fixes)      // decor: clock dials and round windows on corner towers
  const up = new THREE.Vector3(0,1,0);
  // half ring in the facade plane (an archivolt): centre c on the springing line, radii r0 < r1, facing n
  const archBand = (c, u, n, r0, r1, seg=10) => { const pt = (a, r) => c.clone().addScaledVector(u, Math.cos(a)*r).add(new THREE.Vector3(0, Math.sin(a)*r, 0));
    for (let k=0;k<seg;k++){ const a0 = Math.PI*k/seg, a1 = Math.PI*(k+1)/seg; B.quad(pt(a0, r0), pt(a0, r1), pt(a1, r1), pt(a1, r0), n.clone()); } };
  const hash = (i) => ((i*2654435761)>>>0) / 4294967296;
  /* openings are never black holes (Mitya, 16 December 2026): an arch or a loggia is a recess in shade with something
     in it, a passage shows the light of the courtyard at its far end, a window is glass like the painted windows round it.
     Roles: 8 = recess wall in shade (the wall colour, darkened), 9 = daylight beyond a passage, 10 = a wooden door. */
  // an arch-shaped face: a rectangle up to the springing line 'rise' and a half disc of radius r over it; c = bottom centre
  const archFace = (c, u, n, r, rise, seg=12) => { const Q = (s, y) => c.clone().addScaledVector(u, s).addScaledVector(up, y);
    if (rise > 0) B.quad(Q(-r, 0), Q(r, 0), Q(r, rise), Q(-r, rise), n.clone());
    for (let k=0;k<seg;k++){ const a0 = Math.PI*k/seg, a1 = Math.PI*(k+1)/seg; B.tri(Q(0, rise), Q(Math.cos(a0)*r, rise + Math.sin(a0)*r), Q(Math.cos(a1)*r, rise + Math.sin(a1)*r), n.clone()); } };
  // a carriage passage seen from the street: the vault in shade, the courtyard light at the far end, paving running in
  const passage = (c, u, n, r, rise, bi, id) => {
    B.begin(8, bi, id); archFace(c, u, n, r, rise); B.end();
    B.begin(9, bi, id); archFace(c.clone().addScaledVector(n, .015).addScaledVector(up, .02), u, n, r*.56, Math.max(.4, rise*.66)); B.end();
    B.begin(2, bi, id); B.quad(c.clone().addScaledVector(u, -r).addScaledVector(n, .03), c.clone().addScaledVector(u, r).addScaledVector(n, .03),
      c.clone().addScaledVector(u, r*.56).addScaledVector(n, .03).addScaledVector(up, .02), c.clone().addScaledVector(u, -r*.56).addScaledVector(n, .03).addScaledVector(up, .02), n.clone()); B.end(); };
  // an arched entrance: the reveal in shade, a wooden double door with glass panels, a glazed fanlight in the arch head
  const doorArch = (c, u, n, r, rise, bi, id) => { const dw = Math.min(r*1.6, 2.6), dh = Math.min(rise, 3.1), C = (s, y, d) => c.clone().addScaledVector(u, s).addScaledVector(up, y).addScaledVector(n, d);
    B.begin(8, bi, id); archFace(c, u, n, r, rise); B.end();
    B.begin(10, bi, id); B.box(C(0, 0, .03), u, n, dw, dh, .04); B.end();
    B.begin(6, bi, id); for (const sx of [-1, 1]) B.box(C(sx*dw/4, dh*.4, .06), u, n, dw*.3, dh*.46, .02);
      if (rise - dh > .2) B.box(C(0, dh + .12, .05), u, n, 2*r*.86, rise - dh - .12, .02);
      archFace(C(0, rise, .05), u, n, r*.86, 0); B.end();
    B.begin(5, bi, id); B.box(C(0, Math.max(dh, rise - .06), .07), u, n, 2*r*.9, .1, .02); B.box(C(0, rise, .07), u, n, .08, r*.85, .02); B.end(); };
  // a glazed window with a white frame and glazing bars, bottom centre c
  const frameWin = (c, u, n, w, h, bi, id) => { const C = (s, y, d) => c.clone().addScaledVector(u, s).addScaledVector(up, y).addScaledVector(n, d);
    B.begin(5, bi, id); B.box(C(0, -.14, 0), u, n, w + .28, h + .28, .02); B.end();
    B.begin(6, bi, id); B.box(C(0, 0, .02), u, n, w, h, .02); B.end();
    B.begin(5, bi, id); B.box(C(0, 0, .04), u, n, .08, h, .02); B.box(C(0, h*.64, .04), u, n, w, .08, .02); B.end(); };
  // a recessed loggia or opening one storey high: the back wall in shade with a balcony door and a window in it (w by h, bottom centre c)
  const recess = (c, u, n, w, h, bi, id) => {
    B.begin(8, bi, id); B.box(c, u, n, w, h, .04); B.end();
    const f = c.clone().addScaledVector(n, .04), dh = Math.min(2.2, h*.84), wh = Math.min(1.5, h*.5);
    if (w >= 2.4){ frameWin(f.clone().addScaledVector(u, -w*.24), u, n, .8, dh, bi, id); frameWin(f.clone().addScaledVector(u, w*.16).addScaledVector(up, dh - wh), u, n, Math.min(1.4, w*.34), wh, bi, id); }
    else if (h > 1.2) frameWin(f.clone().addScaledVector(up, Math.max(.15, (h - wh)*.45)), u, n, Math.min(1.2, w*.6), Math.min(wh, h*.7), bi, id); };
  // a tall recess spanning several storeys (an open column loggia): shaded back wall, windows on each storey between the columns
  const recessWall = (c, u, n, L, H, fh, bi, id) => {
    B.begin(8, bi, id); B.box(c, u, n, L, H, .04); B.end();
    const nf = Math.max(1, Math.round(H/Math.max(2.6, fh))), sh = H/nf, nw = Math.max(1, Math.round(L/2.8));
    for (let f=0; f<nf; f++) for (let k=0; k<nw; k++){ const wh = Math.min(1.7, sh*.5);
      frameWin(c.clone().addScaledVector(n, .04).addScaledVector(u, (k - (nw-1)/2)*L/nw).addScaledVector(up, f*sh + sh*.3), u, n, Math.min(1.3, L/nw*.5), wh, bi, id); } };

  // once-per-building features (portico, tower, statues, lettering) go on the part with the best main facade
  const bestPart = new Map();
  D.b.forEach((e, bi) => { const pi = e[3], ml = e[16] || 0; const cur = bestPart.get(pi); if (!cur || ml > cur[1]) bestPart.set(pi, [bi, ml]); });
  const one = (e, bi) => {
    const [rings, eave, mh, pi, est, wc, rc, ri, fl, win, cls, featStr, facing, wc2, focus, mainIdx, mainLen, gh, bayWs, shopM, tarch, surv, tv, balList, bt] = e;
    const flY = (f) => Math.max(mh,0) + (gh ? (f <= 0 ? 0 : gh + (f-1)*fl) : f*fl);   // height of floor f's slab
    const once = bestPart.get(pi)?.[0] === bi;
    const info = bInfo[bi]; if (!info || e.out) return;   // grey massing outside the focus area
    const feats = new Set((featStr || '').split(',').filter(Boolean));
    const outer = ringV2(rings[0], true);
    const n = outer.length;
    const H = eave - mh;
    if (H < 2.5 || n < 3) return;
    const rich = cls === 'S' || cls === 'H' || cls === 'R';
    const detailOK = rich || cls === 'K' || cls === 'V';
    // facing edge lookup by endpoints (ring order may have been flipped)
    const src = rings[0], fset = new Set();
    for (const i of (facing || [])){ const m = src.length/2, j = (i+1)%m;
      fset.add(`${src[2*i].toFixed(1)},${src[2*i+1].toFixed(1)}|${src[2*j].toFixed(1)},${src[2*j+1].toFixed(1)}`); }
    const isFacing = (p, q) => fset.has(`${p.x.toFixed(1)},${p.y.toFixed(1)}|${q.x.toFixed(1)},${q.y.toFixed(1)}`) || fset.has(`${q.x.toFixed(1)},${q.y.toFixed(1)}|${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    const edges = [];
    for (let i=0;i<n;i++){ const p = outer[i], q = outer[(i+1)%n], L = p.distanceTo(q);
      const u = new THREE.Vector3(q.x-p.x, 0, -(q.y-p.y)).normalize(), nn = new THREE.Vector3(u.z, 0, -u.x);   // scene-space outward normal
      // check outward sign: for CCW data ring outward data normal = (dy,-dx) -> scene (dy, 0, dx)
      const nd = new THREE.Vector3((q.y-p.y)/L, 0, (q.x-p.x)/L);
      edges.push({ p, q, L, u, n: nd, facing: isFacing(p, q), i }); }
    const id = pi;

    // 'plinth:H[:r]' = a granite plinth H metres high (default .9) with a small basement window under every window bay; r = dark red granite
    // (night review of 17 December 2026)
    const plinthF = [...feats].find(f => f.startsWith('plinth:')), plinthH = plinthF ? +plinthF.split(':')[1] || 0 : 0, plinthRed = !!plinthF && plinthF.split(':')[2] === 'r';
    /* --- cornice, belt course, plinth, attic --- */
    if (detailOK && H >= 5){
      const cd = cls === 'S' ? .55 : cls === 'H' ? .4 : cls === 'R' ? .35 : .25;
      const ringAt = (d) => offsetRing(outer, d);
      const band = (h0, h1, d, role) => {
        const o = ringAt(d);
        B.begin(role, bi, id);
        for (let i=0;i<n;i++){
          const a = outer[i], b2 = outer[(i+1)%n], oa = o[i], ob = o[(i+1)%n];
          const A0 = P(oa.x, oa.y, h0), B0 = P(ob.x, ob.y, h0), B1 = P(ob.x, ob.y, h1), A1 = P(oa.x, oa.y, h1);
          const nd = edges[i].n;
          B.quad(A0, B0, B1, A1, nd);                                                              // outer face
          B.quad(P(a.x,a.y,h1), A1, B1, P(b2.x,b2.y,h1), up);                                     // top
          B.quad(P(a.x,a.y,h0), P(b2.x,b2.y,h0), B0, A0, up.clone().negate());                    // underside
        }
        B.end();
      };
      // two-step cornice under the eaves
      band(eave - .75, eave - .45, cd*.45, 1);
      band(eave - .45, eave, cd, 1);
      if (cls === 'S' || cls === 'H'){
        // belt course above the ground floor and a granite plinth
        if (mh < 1) band(flY(1) - .1, flY(1) + .18, .12, 1);
        if (mh < 1) band(0, plinthH || .9, .14, plinthRed ? 12 : 2);
        if (cls === 'S' && H > 14 && mh < 1) band(flY(2) - .05, flY(2) + .1, .08, 1);
      }
      if (feats.has('attic')) band(eave, eave + 1.4, .05, 0);
      // 'belts:A+B' = string courses round the house at the top of floors A, B, … (review of 17 December 2026, No. 28)
      const blF = [...feats].find(f => f.startsWith('belts:'));
      if (blF) for (const k of blF.slice(6).split('+').map(Number)) if (k >= 1 && flY(k) < eave - 1) band(flY(k) - .08, flY(k) + .16, .1, 1);
      // 'heavybelt:F' = a heavy moulded cornice round the house at the top of floor F, deep enough to split the front in two, with a row
      // of dentils under its soffit on the facing walls (Karla Marksa 26, review of 25 December 2026)
      const hbF = [...feats].find(f => f.startsWith('heavybelt:'));
      if (hbF){ const k = +hbF.slice(10), yb = flY(k); if (k >= 1 && yb < eave - 1.5){ band(yb - .3, yb + .1, .22, 1); band(yb + .1, yb + .42, .5, 1);
        B.begin(1, bi, id); for (const ed of edges){ if (!ed.facing || ed.L < 3) continue; const nD = Math.floor(ed.L/.45);
          for (let j=0; j<nD; j++){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, (j + .5)/nD); B.box(P(c2.x, c2.y, yb - .05).addScaledVector(ed.n, .16), ed.u, ed.n, .22, .15, .32); } }
        B.end(); } }
    }

    /* 'quoins' = rusticated corners: long and short stone blocks in turn, in the cornice colour, up every outside corner
       from the plinth to the cornice (Asmolovka, 2026 panoramas). */
    if (feats.has('quoins') && H >= 4){
      const top = eave - .8, bh = .44, gap = .1, d = .07;
      B.begin(1, bi, id);
      for (let i=0;i<n;i++){
        const eIn = edges[(i + n - 1) % n], eOut = edges[i], p = outer[i];
        const ax = eIn.q.x - eIn.p.x, ay = eIn.q.y - eIn.p.y, bx = eOut.q.x - eOut.p.x, by = eOut.q.y - eOut.p.y;
        if (ax*by - ay*bx <= 0 || eIn.L < 2.5 || eOut.L < 2.5) continue;          // outside corners only (the ring runs anticlockwise)
        let k = 0;
        for (let y = Math.max(mh, 0) + .9; y + bh <= top; y += bh + gap, k++){
          const lo = k % 2 ? .55 : .95, la = k % 2 ? .95 : .55;                 // the long block swaps sides course by course
          const cOut = new THREE.Vector2(p.x + (eOut.q.x - p.x)/eOut.L*lo/2, p.y + (eOut.q.y - p.y)/eOut.L*lo/2);
          const cIn = new THREE.Vector2(p.x - (p.x - eIn.p.x)/eIn.L*la/2, p.y - (p.y - eIn.p.y)/eIn.L*la/2);
          B.box(P(cOut.x, cOut.y, y).addScaledVector(eOut.n, d/2), eOut.u, eOut.n, lo, bh, d);
          B.box(P(cIn.x, cIn.y, y).addScaledVector(eIn.n, d/2), eIn.u, eIn.n, la, bh, d);
        }
      }
      B.end();
    }

    /* 'banded[:S]' = channelled rustication over the whole height of the facing walls: a shallow groove in shade every S metres (default
       .55) from the plinth to the cornice, so the wall reads as long courses of stone (Internatsyanalnaya 25, review of 28 December 2026) */
    // 'banded:S:A-B' = only over floors A to B (Internatsyanalnaya 31, review of 28 December 2026)
    { const bdF = [...feats].find(f => f === 'banded' || f.startsWith('banded:'));
      if (bdF && H >= 2.5){ const gS = Math.max(.3, +bdF.split(':')[1] || .55), bdR = (bdF.split(':')[2] || '').split('-').map(Number);
        const yLo = bdR[0] >= 1 ? flY(bdR[0] - 1) + .25 : Math.max(mh, 0) + .9, yHi = bdR[1] >= 1 ? Math.min(eave - .8, flY(bdR[1]) - .2) : eave - .8; B.begin(8, bi, id);
        for (const ed of edges){ if (!ed.facing || ed.L < 2) continue; const nb = win ? Math.max(1, Math.round(ed.L/(bayWs || 3.3))) : 1, bw = ed.L/nb;
          // the grooves stop at the window columns (the middle 46 % of every bay)
          for (let k=0;k<nb;k++) for (const [a0, a1] of (win ? [[0, .27], [.73, 1]] : [[0, 1]])){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, (k + (a0 + a1)/2)*bw/ed.L);
            for (let y = yLo; y < yHi; y += gS) B.box(P(c2.x, c2.y, y).addScaledVector(ed.n, .02), ed.u, ed.n, (a1 - a0)*bw, .05, .03); } }
        B.end(); } }

    /* 'lunette' = a half-round moulding in each gable end of a gabled roof, standing on the cornice (Asmolovka). The gable ends
       are the short sides of a four-sided house; the arch stays inside the gable triangle. */
    /* with 'lunette', a small half-moon window sits inside the moulding of each gable (Kamunistychnaya 34, 17 December 2026) */
    if (feats.has('lunette') && n === 4 && ri >= 0){
      const L01 = edges[0].L + edges[2].L, L12 = edges[1].L + edges[3].L, ends = L01 >= L12 ? [edges[1], edges[3]] : [edges[0], edges[2]];
      for (const ed of ends){
        const c = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), C0 = P(c.x, c.y, eave - .05), U = new THREE.Vector3(0, 1, 0), K = 16, Rg = ed.L*.085;
        const at = (r, a, t) => C0.clone().addScaledVector(ed.u, r*Math.cos(a)).addScaledVector(U, r*Math.sin(a)).addScaledVector(ed.n, t);
        B.begin(6, bi, id); for (let k=0;k<K;k++) B.quad(at(0, 0, .05), at(Rg, Math.PI*k/K, .05), at(Rg, Math.PI*(k+1)/K, .05), at(0, 0, .05)); B.end();
        B.begin(1, bi, id); B.box(at(0, 0, .02).addScaledVector(U, -.12), ed.u, ed.n, 2*Rg + .4, .12, .14); B.box(at(0, 0, .07), ed.u, ed.n, .07, Rg, .04); B.end();
      }
    }
    if (feats.has('lunette') && n === 4 && ri >= 0){
      const L01 = edges[0].L + edges[2].L, L12 = edges[1].L + edges[3].L, ends = L01 >= L12 ? [edges[1], edges[3]] : [edges[0], edges[2]];
      B.begin(1, bi, id);
      for (const ed of ends){
        const hw = ed.L/2, R = hw*.4, K = 16, th = .2, d = .08, c = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), C0 = P(c.x, c.y, eave - .05), U = new THREE.Vector3(0, 1, 0);
        const at = (r, a, t) => C0.clone().addScaledVector(ed.u, r*Math.cos(a)).addScaledVector(U, r*Math.sin(a)).addScaledVector(ed.n, t);
        for (let k=0;k<K;k++){
          const a0 = Math.PI*k/K, a1 = Math.PI*(k+1)/K, Ro = R + th/2, Ri = R - th/2;
          B.quad(at(Ri, a0, d), at(Ro, a0, d), at(Ro, a1, d), at(Ri, a1, d), ed.n);                                 // front of the moulding
          B.quad(at(Ro, a0, d), at(Ro, a0, 0), at(Ro, a1, 0), at(Ro, a1, d));                                       // its outer edge
          B.quad(at(Ri, a1, d), at(Ri, a1, 0), at(Ri, a0, 0), at(Ri, a0, d));                                       // its inner edge
        }
      }
      B.end();
    }

    /* --- per facing edge: pilasters, balconies, awnings --- */
    const floors = gh ? 1 + Math.max(0, Math.round((eave - Math.max(mh, 0) - gh) / fl)) : Math.max(1, Math.round((eave - Math.max(mh, 0)) / fl));
    let mainEd = null;
    if (mainIdx >= 0){ const m0 = src.length/2, j = (mainIdx+1) % m0;
      const A = new THREE.Vector2(src[2*mainIdx], src[2*mainIdx+1]), Bv = new THREE.Vector2(src[2*j], src[2*j+1]);
      mainEd = edges.find(e => (e.p.distanceTo(A) < .2 && e.q.distanceTo(Bv) < .2) || (e.p.distanceTo(Bv) < .2 && e.q.distanceTo(A) < .2)) || null; }
    for (const ed of edges){
      if (!ed.facing || ed.L < 8) continue;
      const cnt = win ? (bayWs ? Math.max(1, Math.round(ed.L / bayWs)) : Math.round(ed.L / 3.3)) : 0; if (!cnt) continue;
      const bayW = ed.L / cnt;
      const at = (s) => new THREE.Vector2().lerpVectors(ed.p, ed.q, s / ed.L);
      // 'colbands[:A[:W]]' = every window column of the street fronts sits in a plain white plaster band W bays wide (default .5) running from
      // floor A (default 2) to just under the eaves, on a brick or coloured wall; the band carries its own framed windows, one per floor, since it
      // hides the windows painted on the wall behind it (Kirava 11, review of 31 December 2026)
      const cbTok = [...feats].find(f => f === 'colbands' || f.startsWith('colbands:'));
      if (cbTok && floors >= 2){ const cbP = cbTok.split(':'), cA = Math.max(1, +cbP[1] || 2), cW = Math.min(.9, +cbP[2] || .5)*bayW, y0 = flY(cA - 1), y1 = eave - .6;
        for (let k=0; k<cnt; k++){ const c2 = at((k + .5)*bayW), C = P(c2.x, c2.y, y0);
          B.begin(5, bi, id); B.box(C.clone().addScaledVector(ed.n, .05), ed.u, ed.n, cW, y1 - y0, .1); B.end();
          for (let f = cA - 1; f < floors; f++){ const fb = flY(f), ft = f < floors - 1 ? flY(f + 1) : eave - .6, fh = ft - fb, wh = Math.min(2.1, fh*.56);
            const ww = Math.min(1.3, cW*.62), top = f === floors - 1, wh2 = top ? wh - ww/2 : wh, wc = P(c2.x, c2.y, fb + fh*.22).addScaledVector(ed.n, .11);
            frameWin(wc, ed.u, ed.n, ww, wh2, bi, id);
            if (top){ B.begin(6, bi, id); archFace(wc.clone().addScaledVector(ed.n, .02).add(new THREE.Vector3(0, wh2, 0)), ed.u, ed.n, ww/2, 0, 8); B.end();   // the top floor's windows have round heads
              B.begin(5, bi, id); archBand(wc.clone().addScaledVector(ed.n, .03).add(new THREE.Vector3(0, wh2, 0)), ed.u, ed.n, ww/2, ww/2 + .1, 8); B.end(); } } } }
      // pilasters between bays
      const pierF = [...feats].find(f => f.startsWith('piers:'));   // 'piers:W:D' = heavy stone piers W wide and D deep in the plinth colour instead of pilaster strips (Beltelecom, review of 17 December 2026)
      if (pierF){ const [pw, pd] = pierF.slice(6).split(':').map(Number);
        B.begin(2, bi, id);
        for (let k=1; k<cnt; k++){ const c2 = at(k*bayW); B.box(P(c2.x, c2.y, Math.max(mh, 0)).addScaledVector(ed.n, (pd || .5)/2), ed.u, ed.n, pw || 1.2, (eave - .75) - Math.max(mh, 0), pd || .5); }
        B.end();
      } else if (feats.has('pilasters') || (!surv && ((cls === 'S' && focus && ed.L > 18) || (cls === 'H' && ed.L > 14)))){
        const step = feats.has('pilasters') ? 1 : 2, pilW = feats.has('pilw');   // 'pilw' = deep flat piers in the base storeys' colour (wc2, set it close to the wall colour), instead of pale strips (Karla Marksa 31, review of 23 December 2026)
        B.begin(pilW ? 14 : 1, bi, id);
        for (let k=step; k<cnt; k+=step){
          const c2 = at(k*bayW), base = P(c2.x, c2.y, mh < 1 ? Math.max(flY(1) + .18, wc2 && bt ? bt + .1 : 0) : mh);   // pilasters start above a stone-faced base
          base.addScaledVector(ed.n, .09);
          B.box(pilW ? base.clone().addScaledVector(ed.n, .14) : base, ed.u, ed.n, pilW ? .9 : .55, (eave - .75) - base.y, pilW ? .5 : .18);
        }
        B.end();
      }
      /* --- landmark facade vocabulary (from surveyed photos):
         giant:A-B  engaged columns between every bay from the base of floor A to the top of floor B, with an entablature
         oculi:F    round windows in every bay of floor F, set in the wall (GUM)
         pedim:N    triangular pediments over every N-th bay on top of the giant order's entablature
         crests     cartouche crests on the parapet above the columns */
      const tok = (name) => { for (const f of feats) if (f.startsWith(name + ':')) return f.slice(name.length + 1); return null; };
      const giant = tok('giant');
      if (giant && ed.facing){
        const [grng, gstp] = giant.split(':'), gstep = Math.max(1, +gstp || 1), [fa, fb] = grng.split('-').map(Number), y0 = flY(fa - 1), y1 = flY(fb);   // 'giant:A-B:2' = a column every second bay (paired windows)
        B.begin(1, bi, id);
        for (let k=0; k<=cnt; k++){ if (k % gstep && k !== cnt) continue;
          const c2 = at(Math.min(ed.L - .5, Math.max(.5, k*bayW)));
          const b0 = P(c2.x, c2.y, y0).addScaledVector(ed.n, .32);
          B.box(P(c2.x, c2.y, y0 - .1).addScaledVector(ed.n, .2), ed.u, ed.n, 1.25, .55, .45);          // plinth block
          B.cylinder(b0.clone().add(new THREE.Vector3(0, .45, 0)), .34, (y1 - y0) - 1.3, 10, .3);       // shaft
          B.box(P(c2.x, c2.y, y1 - .85).addScaledVector(ed.n, .2), ed.u, ed.n, 1.05, .5, .5);           // capital
          B.box(P(c2.x, c2.y, y0).addScaledVector(ed.n, .08), ed.u, ed.n, .95, y1 - y0, .16);           // pilaster behind
        }
        // entablature: architrave, frieze and projecting cornice along the whole edge
        const mid = at(ed.L/2);
        B.box(P(mid.x, mid.y, y1 - .35).addScaledVector(ed.n, .2), ed.u, ed.n, ed.L, .55, .4);
        B.box(P(mid.x, mid.y, y1 + .2).addScaledVector(ed.n, .38), ed.u, ed.n, ed.L + .6, .35, .76);
        B.box(P(mid.x, mid.y, y0 - .3).addScaledVector(ed.n, .14), ed.u, ed.n, ed.L, .3, .28);         // belt under the order
        B.end();
        const ped = tok('pedim');
        if (ped){ const step = Math.max(1, +ped);
          B.begin(1, bi, id);
          for (let k=0; k<cnt; k+=step){ const c2 = at((k+.5)*bayW);
            B.pediment(P(c2.x, c2.y, y1 + .55).addScaledVector(ed.n, .05), ed.u, ed.n, bayW*.92, 1.25, .55); }
          B.end();
        }
      }
      const oc = tok('oculi');
      if (oc && ed.facing){
        const f = +oc, yc = (flY(f - 1) + flY(f))/2 + .15, r = Math.min(bayW*.22, (flY(f) - flY(f - 1))*.3);
        const ostep = tok('pedim') ? Math.max(1, +tok('pedim')) : 1;   // with pediments, oculi sit only in the pedimented bays
        for (let k=0; k<cnt; k+=ostep){ const c2 = at((k+.5)*bayW), c = P(c2.x, c2.y, yc);
          B.begin(0, bi, id); B.box(P(c2.x, c2.y, flY(f - 1) + .2).addScaledVector(ed.n, .03), ed.u, ed.n, bayW*.62, flY(f) - flY(f - 1) - .5, .05); B.end();   // wall over the plain window
          B.begin(1, bi, id); B.disc(c.clone().addScaledVector(ed.n, .1), ed.u, ed.n, r + .28, 16);
            for (const sx of [-1, 1]) B.box(P(c2.x, c2.y, yc - r - .2).addScaledVector(ed.u, sx*(r + .45)).addScaledVector(ed.n, .12), ed.u, ed.n, .3, 2*r + .4, .2);   // garland pilasters
          B.end();
          B.begin(6, bi, id); B.disc(c.clone().addScaledVector(ed.n, .13), ed.u, ed.n, r, 16); B.end();
        }
      }
      if (feats.has('crests') && ed.facing){
        const step = giant ? 1 : 2;
        B.begin(1, bi, id);
        for (let k=0; k<=cnt; k+=step){ const c2 = at(Math.min(ed.L - .6, Math.max(.6, k*bayW))), top = eave + (feats.has('attic') ? 1.4 : 0);
          B.box(P(c2.x, c2.y, top).addScaledVector(ed.n, .1), ed.u, ed.n, 1.1, .9, .7);
          B.pediment(P(c2.x, c2.y, top + .9).addScaledVector(ed.n, -.2), ed.u, ed.n, 1.2, .9, .8);
          B.cylinder(P(c2.x, c2.y, top + 1.6).addScaledVector(ed.n, .2), .22, .5, 8, .05); }
        B.end();
      }
      // balconies (wrought iron) on residential classical buildings
      const balc = feats.has('balconies') || feats.has('loggias') || (!surv && cls === 'S' && focus && hash(pi) < .7);
      if (balList && floors >= 3){
        // surveyed balcony stacks: listed bays of the main facade, every upper floor but the top one
        if (ed === mainEd){
          const balFl = (() => { const f = [...feats].find(f => f.startsWith('balfloors:')); return f ? f.slice(10).split('+').map(Number) : null; })(), solidBal = feats.has('balsolid');
          const nb = Math.max(1, Math.round(ed.L / (bayWs || 3.3))), bw2 = ed.L / nb;
          for (const k of balList){ if (k >= nb) continue;
            const c2 = at((k+.5)*bw2);
            for (let f=1; f<(balFl ? floors : floors-1); f++){ const y = flY(f); if (y > eave - 2) continue;
              if (balFl && !balFl.includes(f + 1)) continue;   // 'balfloors:3+5' = the stacks have balconies on floors 3 and 5 only
              const bw3 = Math.min(bw2*.9, 2.8);
              inst.balcony.push([c2.x, c2.y, y, ed.u, ed.n, bw3, bi]);
              // 'balsolid' = post-war balconies with solid pale fronts (concrete or sheet panels) instead of open balusters, so the stacks
              // read as light boxes on the wall from across the street (Haradski Val 9, review of 23 December 2026)
              // 'balfront[:r]' gives these listed stacks solid pale or (r) dark red sheet fronts too (Internatsyanalnaya 15, review of 31 December 2026)
              const bfS = feats.has('balfront:r') ? 12 : feats.has('balfront') ? 1 : 0;
              if (solidBal || bfS){ const Q = (sx, d) => P(c2.x, c2.y, y + .12).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
                B.begin(bfS || 1, bi, id); B.box(Q(0, .9), ed.u, ed.n, bw3, 1.0, .1); for (const sx of [-1, 1]) B.box(Q(sx*(bw3/2 - .05), .47), ed.u, ed.n, .1, 1.0, .86); B.end(); }
              else inst.rail.push([c2.x, c2.y, y + .12, ed.u, ed.n, bw3, bi]); } }
          // 'widewin:k+k:F' = a wide three-light window with an arched hood on floor F in the listed bays of the main front (Valadarskaha 7, review of 17 December 2026)
          const wwF = [...feats].find(f => f.startsWith('widewin:'));
          if (wwF){ const [lst, f0] = wwF.slice(8).split(':'), F = Math.max(1, +f0 || 2) - 1, y0 = flY(F), fh = (F < floors - 1 ? flY(F+1) : eave - .75) - y0, w = bw2*.82, hh = fh*.56, yb = y0 + fh*.2;
            for (const k of lst.split('+').map(Number)){ if (k < 0 || k >= nb) continue; const c2 = at((k+.5)*bw2), Q = (sx, yy, d) => P(c2.x, c2.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
              B.begin(0, bi, id); B.box(Q(0, y0 + .15, .03), ed.u, ed.n, bw2*.96, fh - .3, .05); B.end();
              B.begin(7, bi, id); B.box(Q(0, yb, .07), ed.u, ed.n, w, hh, .03); B.end();
              B.begin(1, bi, id); for (const sx of [-.5, -1/6, 1/6, .5]) B.box(Q(sx*w, yb, .09), ed.u, ed.n, .16, hh, .05);
                B.box(Q(0, yb - .16, .09), ed.u, ed.n, w + .3, .16, .12); archBand(Q(0, yb + hh + .05, .09), ed.u, ed.n, w/2 - .05, w/2 + .2, 12); B.end(); } }
          if (feats.has('balcrown')){   // 'balcrown' = a round-headed stone surround over the top-floor window of each balcony stack (Kisialiova 3, review of 17 December 2026)
            const fT = floors - 1, yT = flY(fT), fh = eave - .75 - yT, r = Math.min(bw2*.32, .95);
            B.begin(1, bi, id);
            for (const k of balList){ if (k >= nb) continue; const c2 = at((k+.5)*bw2), cc = P(c2.x, c2.y, yT + fh*.72 - r*.2).addScaledVector(ed.n, .06);
              archBand(cc, ed.u, ed.n, r, r + .3, 10); for (const sx of [-1, 1]) B.box(cc.clone().addScaledVector(ed.u, sx*(r + .15)).add(new THREE.Vector3(0, -fh*.5, 0)), ed.u, ed.n, .3, fh*.5, .1); }
            B.end();
          }
          if (feats.has('loggiaframes')){
            // deep loggia stacks framed in stone (No. 14): piers up the sides of each run of balcony bays, an arch over each bay at the top
            const ks = balList.filter(k => k < nb).sort((a, b2) => a - b2), yA = flY(1), yB = flY(floors - 1);
            B.begin(1, bi, id);
            for (let i=0;i<ks.length;i++){ const k = ks[i], first = i === 0 || ks[i-1] !== k - 1, last = i === ks.length - 1 || ks[i+1] !== k + 1;
              const cL = at(k*bw2 + .18), cR = at((k+1)*bw2 - .18), cE = at((k+1)*bw2), cM = at((k+.5)*bw2);
              if (first) B.box(P(cL.x, cL.y, yA).addScaledVector(ed.n, .5), ed.u, ed.n, .36, yB - yA, 1.0);
              if (last) B.box(P(cR.x, cR.y, yA).addScaledVector(ed.n, .5), ed.u, ed.n, .36, yB - yA, 1.0);
              else B.box(P(cE.x, cE.y, yA).addScaledVector(ed.n, .5), ed.u, ed.n, .3, yB - yA, 1.0);
              archBand(P(cM.x, cM.y, yB - bw2*.5 - .1).addScaledVector(ed.n, 1.01), ed.u, ed.n, bw2*.5 - .55, bw2*.5 - .15);
              B.box(P(cM.x, cM.y, yB - .3).addScaledVector(ed.n, .5), ed.u, ed.n, bw2, .3, 1.0);
            }
            B.end();
          }
          /* from the building review of 17 December 2026 (Nos. 37 and 40):
             'loggiastacks' = the listed balcony bays are recessed loggias: a dark recess on every upper floor, wall piers
             standing forward on each side of each run of bays (so the run reads as set back) and a balcony on the top floor too;
             'projbays:k+k+…[:D]' = the listed bays of the main facade stand D metres forward (default .6) from the first upper
             floor to the cornice, framed by pilaster strips, with their own windows and a single balcony on the top floor */
          const nOut = (() => { const mp = at(ed.L/2), t2 = new THREE.Vector2(mp.x + ed.n.x*1.5, mp.y - ed.n.z*1.5); let c = false;
            for (let i=0, j=n-1; i<n; j=i++){ const a1 = outer[i], b1 = outer[j]; if ((a1.y > t2.y) !== (b1.y > t2.y) && t2.x < (b1.x - a1.x)*(t2.y - a1.y)/(b1.y - a1.y) + a1.x) c = !c; }
            return c ? ed.n.clone().negate() : ed.n.clone(); })();
          const nd2 = new THREE.Vector2(nOut.x, -nOut.z), yTop = flY(floors - 1);
          if (feats.has('loggiastacks')){
            const ks = balList.filter(k => k < nb).sort((a, b2) => a - b2), yA = flY(1);
            for (let i=0;i<ks.length;i++){ const k = ks[i], first = i === 0 || ks[i-1] !== k - 1, last = i === ks.length - 1 || ks[i+1] !== k + 1, cM = at((k+.5)*bw2);
              for (let f=1; f<floors-1; f++){ const y0 = flY(f) + .15, y1 = flY(f+1) - .35; recess(P(cM.x, cM.y, y0).addScaledVector(nOut, .04), ed.u, nOut, bw2 - .5, y1 - y0, bi, id); }
              B.begin(0, bi, id);
              if (first){ const c2 = at(k*bw2 + .2); B.box(P(c2.x, c2.y, yA).addScaledVector(nOut, .35), ed.u, nOut, .5, yTop - yA, .7); }
              if (last){ const c2 = at((k+1)*bw2 - .2); B.box(P(c2.x, c2.y, yA).addScaledVector(nOut, .35), ed.u, nOut, .5, yTop - yA, .7); }
              B.end();
              B.begin(1, bi, id); B.box(P(cM.x, cM.y, yTop - .35).addScaledVector(nOut, .36), ed.u, nOut, bw2 + (first ? .3 : 0) + (last ? .3 : 0), .35, .72); B.end();
              inst.balcony.push([cM.x, cM.y, yTop, ed.u, nOut, Math.min(bw2*.9, 2.8), bi]); inst.rail.push([cM.x, cM.y, yTop + .12, ed.u, nOut, Math.min(bw2*.9, 2.8), bi]);
            }
          }
          const pbF = tok('projbays');
          // a third field 'k+k' = these bays carry a balcony stack on the front of the projection, on every upper floor (or the floors
          // of 'balfloors'), instead of the single top-floor balcony on each (Kamsamolskaya 26, review of 23 December 2026)
          if (pbF){ const [lst, d0, st0] = pbF.split(':'), D2 = +d0 || .6, yA = flY(1), yB = eave - .75, stk = st0 ? st0.split('+').map(Number) : null,
              pbFl = (() => { const f = [...feats].find(f => f.startsWith('balfloors:')); return f ? f.slice(10).split('+').map(Number) : null; })();
            for (const k of lst.split('+').map(Number).filter(k => k >= 0 && k < nb)){ const cM = at((k+.5)*bw2), w = bw2 + .5;
              B.begin(0, bi, id); B.box(P(cM.x, cM.y, yA).addScaledVector(nOut, D2/2), ed.u, nOut, w, yB - yA, D2); B.end();
              B.begin(1, bi, id); for (const sx of [-1, 1]) B.box(P(cM.x, cM.y, yA).addScaledVector(ed.u, sx*(w/2 + .1)).addScaledVector(nOut, (D2 + .15)/2), ed.u, nOut, .5, yB - yA, D2 + .15); B.end();
              B.begin(7, bi, id);   // glazed like the painted windows round them
              for (let f=1; f<floors; f++){ const fh = (f < floors - 1 ? flY(f+1) : eave - .75) - flY(f), y0 = flY(f) + fh*.24, hh = Math.min(2.0, fh*.5);
                B.box(P(cM.x, cM.y, y0).addScaledVector(nOut, D2 + .03), ed.u, nOut, Math.min(1.45, bw2*.42), hh, .03); }
              B.end();
              B.begin(5, bi, id);   // white frames round those windows
              for (let f=1; f<floors; f++){ const fh = (f < floors - 1 ? flY(f+1) : eave - .75) - flY(f), y0 = flY(f) + fh*.24, hh = Math.min(2.0, fh*.5);
                B.box(P(cM.x, cM.y, y0 - .18).addScaledVector(nOut, D2 + .01), ed.u, nOut, Math.min(1.45, bw2*.42) + .36, hh + .36, .03);
                B.box(P(cM.x, cM.y, y0).addScaledVector(nOut, D2 + .05), ed.u, nOut, .12, hh, .03); B.box(P(cM.x, cM.y, y0 + hh*.62).addScaledVector(nOut, D2 + .05), ed.u, nOut, Math.min(1.45, bw2*.42), .12, .03); }
              B.end();
              const bc = cM.clone().addScaledVector(nd2, D2);
              if (stk){ if (!stk.includes(k)) continue;
                for (let f=1; f<floors; f++){ if (pbFl ? !pbFl.includes(f + 1) : false) continue; const y = flY(f); if (y > eave - 2) continue;
                  inst.balcony.push([bc.x, bc.y, y, ed.u, nOut, Math.min(bw2*.9, 2.6), bi]); inst.rail.push([bc.x, bc.y, y + .12, ed.u, nOut, Math.min(bw2*.9, 2.6), bi]); } }
              else { inst.balcony.push([bc.x, bc.y, yTop, ed.u, nOut, Math.min(bw2*.9, 2.6), bi]); inst.rail.push([bc.x, bc.y, yTop + .12, ed.u, nOut, Math.min(bw2*.9, 2.6), bi]); }
            }
          }
        }
      } else if (balc && floors >= 3){
        // 'balmany' = iron balconies in every other bay on every floor but the top one (the Europe hotel, review of 19 December 2026)
        const many = feats.has('balmany');
        const pattern = (k) => many ? (k % 2 === 1) : cls === 'M' ? (k % 2 === 1) : feats.has('loggias') ? (k % 3 === 1) : (k === Math.floor(cnt/2) || (cnt > 6 && (k === 1 || k === cnt-2)) || (cnt > 12 && k % 5 === 2));
        // 'balfront[:r]' = these balconies have solid sheet fronts instead of railings, pale or (r) dark red, and with 'balfloors:A+B' they
        // hang on floors A and B only (Very Kharuzhaj 9, 29 December 2026)
        const bfr = feats.has('balfront:r') ? 12 : feats.has('balfront') ? 1 : 0, bfl = bfr ? (() => { const f = [...feats].find(f => f.startsWith('balfloors:')); return f ? f.slice(10).split('+').map(Number) : null; })() : null;
        for (let k=0;k<cnt;k++){
          if (!pattern(k)) continue;
          const c2 = at((k+.5)*bayW);
          for (let f=1; f<floors-(cls==='M' || bfl ? 0 : 1); f++){   // listed floors may include the top one
            if (bfl ? !bfl.includes(f + 1) : (cls !== 'M' && !many && !feats.has('loggias') && !feats.has('balconies_all') && f !== 1 && f !== floors-2)) continue;
            const y = flY(f);
            if (y > eave - 2) continue;
            const w = Math.min(bayW*.8, 2.6);
            inst.balcony.push([c2.x, c2.y, y, ed.u, ed.n, w, bi]);
            if (bfr){ const Q = (sx, d) => P(c2.x, c2.y, y + .12).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
              B.begin(bfr, bi, id); B.box(Q(0, .9), ed.u, ed.n, w, 1.0, .1); for (const sx of [-1, 1]) B.box(Q(sx*(w/2 - .05), .47), ed.u, ed.n, .1, 1.0, .86); B.end(); }
            else inst.rail.push([c2.x, c2.y, y + .12, ed.u, ed.n, w, bi]);
          }
        }
      }
      // glazed bay windows in vertical strips (Hotel Minsk): 'baywins:A-B:step:first' = floors A to B, every step-th bay from bay first
      const bwin = tok('baywins');
      if (bwin && ed.L >= 12){ const [rng2, st2, of2] = bwin.split(':'), [fa2, fb2] = rng2.split('-').map(Number), stp = Math.max(2, +st2 || 4);
        for (let k = (+of2 || 1); k < cnt - 1; k += stp){ const c2 = at((k+.5)*bayW), y0 = flY(fa2 - 1), y1 = Math.min(flY(fb2), eave - .9), w = Math.min(bayW*.94, 3.2);
          B.begin(1, bi, id); B.box(P(c2.x, c2.y, y0 - .25).addScaledVector(ed.n, .42), ed.u, ed.n, w, y1 - y0 + .5, .84); B.end();
          B.begin(6, bi, id);
          for (let f = fa2; f <= fb2; f++){ const ya = flY(f - 1) + .7, yb = Math.min(flY(f), y1) - .35; if (yb - ya < .8) continue;
            B.box(P(c2.x, c2.y, ya).addScaledVector(ed.n, .86), ed.u, ed.n, w - .36, yb - ya, .04);
            B.end(); B.begin(1, bi, id);                                                              // white glazing bars
            for (const sx of [-1, 1]) B.box(P(c2.x, c2.y, ya).addScaledVector(ed.u, sx*(w - .36)/6).addScaledVector(ed.n, .88), ed.u, ed.n, .14, yb - ya, .05);
            B.box(P(c2.x, c2.y, ya + (yb - ya)*.68).addScaledVector(ed.n, .88), ed.u, ed.n, w - .36, .12, .05);
            B.end(); B.begin(6, bi, id);
            for (const sx of [-1, 1]) B.box(P(c2.x, c2.y, ya).addScaledVector(ed.u, sx*(w/2 + .01)).addScaledVector(ed.n, .45), ed.n, ed.u.clone().negate(), .5, yb - ya, .04); }
          B.end(); } }
      // 'pierpanels:A-B' = a coloured panel on the wall between each pair of windows of floors A to B on the street fronts, in the base
      // storeys' colour (wc2; give the house no base band, bt 0): the tiled panels of post-war office fronts (Muliavina 6, review of 24 December 2026)
      const ppF = tok('pierpanels');
      if (ppF && ed.facing && floors >= 2){ const [pa, pb] = ppF.split('-').map(Number);
        B.begin(14, bi, id);
        for (let f = Math.max(2, pa); f <= Math.min(pb, floors); f++){ const y0 = flY(f - 1), fh = (f < floors ? flY(f) : eave - .75) - y0;
          for (let k=1; k<cnt; k++){ const c2 = at(k*bayW); B.box(P(c2.x, c2.y, y0 + fh*.18).addScaledVector(ed.n, .04), ed.u, ed.n, bayW*.42, fh*.62, .06); } }
        B.end(); }
      // 'sillpanels:F' = a band of red-brown panels at the foot of floor F on the street fronts: a long panel under each window and a short
      // one on each pier between them, terracotta inlays on a stucco front (Karla Marksa 3, review of 27 December 2026)
      const spF = tok('sillpanels');
      if (spF && ed.facing && floors >= 2){ const F = Math.max(2, Math.min(floors, +spF || 2)), ph = Math.min(.6, fl*.16), y0 = flY(F - 1) - ph + .05;
        B.begin(15, bi, id);
        for (let k=0; k<cnt; k++){ const c2 = at((k + .5)*bayW); B.box(P(c2.x, c2.y, y0).addScaledVector(ed.n, .1), ed.u, ed.n, bayW*.5, ph, .14); }
        for (let k=1; k<cnt; k++){ const c2 = at(k*bayW); B.box(P(c2.x, c2.y, y0).addScaledVector(ed.n, .1), ed.u, ed.n, bayW*.22, ph, .14); }
        B.end(); }
      // small pedimented surrounds round the windows of the balcony bays on the floor under the top one (No. 13)
      if (feats.has('aedicules') && floors >= 4){
        B.begin(1, bi, id);
        for (let k=0;k<cnt;k++){ if (!(k === Math.floor(cnt/2) || (cnt > 6 && (k === 1 || k === cnt-2)) || (cnt > 12 && k % 5 === 2))) continue;
          const c2 = at((k+.5)*bayW), y = flY(floors - 2), hh = flY(floors - 1) - y;
          for (const sx of [-1, 1]) B.box(P(c2.x, c2.y, y + .15).addScaledVector(ed.u, sx*bayW*.36).addScaledVector(ed.n, .1), ed.u, ed.n, .26, hh*.78, .2);
          B.box(P(c2.x, c2.y, y + .15 + hh*.78).addScaledVector(ed.n, .12), ed.u, ed.n, bayW*.86, .22, .26);
          B.pediment(P(c2.x, c2.y, y + .37 + hh*.78).addScaledVector(ed.n, .02), ed.u, ed.n, bayW*.86, .6, .24); }
        B.end();
      }
      /* from the night review of 17 December 2026 (Kamsamolskaya 30):
         'archhoods:F[+F…]' = a round-headed hood over every window of the listed floors (ground floor = 1) on the facing walls:
         a tympanum standing a little forward of the wall, springing from the window head, framed by an archivolt */
      const ahF = tok('archhoods');
      if (ahF && win && floors >= 2){
        for (const F of ahF.split('+').map(Number)){ if (!(F >= 1 && F <= floors)) continue;
          const y0 = flY(F - 1), fh = (F < floors ? flY(F) : eave - .75) - y0, yT = y0 + fh*.8, r = Math.min(bayW*.24 + .2, fh*.36);
          for (let k=0;k<cnt;k++){ const c2 = at((k+.5)*bayW), cc = P(c2.x, c2.y, yT).addScaledVector(ed.n, .05);
            B.begin(0, bi, id); archFace(cc, ed.u, ed.n, r, 0, 10); B.end();
            B.begin(1, bi, id); archBand(cc.clone().addScaledVector(ed.n, .02), ed.u, ed.n, r, r + .2, 10);
              B.box(cc.clone().addScaledVector(ed.n, -.03), ed.u, ed.n, 2*r + .5, .14, .12); B.end(); } } }
      if (plinthH > 1.2 && win && mh < 1 && (cls === 'S' || cls === 'H')){
        for (let k=0;k<cnt;k++){ const c2 = at((k+.5)*bayW); frameWin(P(c2.x, c2.y, plinthH*.3).addScaledVector(ed.n, .15), ed.u, ed.n, Math.min(bayW*.3, 1.1), plinthH*.42, bi, id); } }
      // 'bigwin:A-B:a' = one tall arched window per bay spanning floors A to B (National Bank);
      // 'bigwin:A-B:r' = one wide three-part window per bay on each of floors A to B (GUM). A wall patch hides the painted windows behind.
      const bigw = tok('bigwin');
      if (bigw){ const [rngW, kindW] = bigw.split(':'), [wa, wb] = rngW.split('-').map(Number);
        for (let k=0;k<cnt;k++){ const c2 = at((k+.5)*bayW);
          if (kindW === 'a'){ const y0 = flY(wa - 1) + .45, y1 = flY(wb) - .55, w = Math.min(bayW*.56, 2.6), r = w/2, rise = (y1 - y0) - r;
            const Pt = (s, y, d) => P(c2.x, c2.y, y0 + y).addScaledVector(ed.u, s).addScaledVector(ed.n, d);
            B.begin(0, bi, id); B.box(P(c2.x, c2.y, flY(wa - 1) + .2).addScaledVector(ed.n, .03), ed.u, ed.n, bayW*.74, flY(wb) - flY(wa - 1) - .5, .06); B.end();
            B.begin(6, bi, id); B.quad(Pt(-r, 0, .09), Pt(r, 0, .09), Pt(r, rise, .09), Pt(-r, rise, .09), ed.n.clone());
            for (let q2=0;q2<10;q2++){ const a0 = Math.PI*q2/10, a1 = Math.PI*(q2+1)/10; B.tri(Pt(0, rise, .09), Pt(Math.cos(a0)*r, rise + Math.sin(a0)*r, .09), Pt(Math.cos(a1)*r, rise + Math.sin(a1)*r, .09), ed.n.clone()); }
            B.end();
            B.begin(1, bi, id); archBand(Pt(0, rise, .11), ed.u, ed.n, r, r + .22, 10);
            for (const sx of [-1, 1]) B.box(Pt(sx*(r + .11), 0, .08), ed.u, ed.n, .22, rise, .08);
            B.box(Pt(0, -.22, .1), ed.u, ed.n, w + .7, .22, .2);
            B.box(Pt(0, 0, .1), ed.u, ed.n, .1, rise + r*.95, .04); for (const fy of [.36, .7]) B.box(Pt(0, rise*fy, .1), ed.u, ed.n, w, .1, .04);
            B.end();
          // 'bigwin:A-B:b' = band windows: a wide window of four lights filling nearly the whole bay on each of floors A to B, so each floor
          // reads as one glazed band between narrow piers (Zalataya Horka 17, review of 27 December 2026)
          } else for (let f = wa; f <= wb; f++){ const band = kindW === 'b', ya = flY(f - 1), hh = (band && f >= floors ? eave - .6 : flY(f)) - ya, w = bayW*(band ? .88 : .74), y0 = ya + hh*(band ? .16 : .2), wh = hh*(band ? .64 : .6);
            B.begin(0, bi, id); B.box(P(c2.x, c2.y, ya + .25).addScaledVector(ed.n, .03), ed.u, ed.n, bayW*(band ? .98 : .82), hh - .6, .06); B.end();
            B.begin(6, bi, id); B.box(P(c2.x, c2.y, y0).addScaledVector(ed.n, .08), ed.u, ed.n, w, wh, .04); B.end();
            B.begin(1, bi, id);
            for (const sx of (band ? [-.5, -.25, 0, .25, .5] : [-.5, -1/6, 1/6, .5])) B.box(P(c2.x, c2.y, y0).addScaledVector(ed.u, sx*w).addScaledVector(ed.n, .1), ed.u, ed.n, .14, wh, .05);
            for (const fy of [0, .72, 1]) B.box(P(c2.x, c2.y, y0 + wh*fy - .07).addScaledVector(ed.n, .1), ed.u, ed.n, w + .14, .14, .05);
            B.end(); }
        }
      }
      // 'bigarches:W[:G[:A-B[:R[:k+k[:r]]]]]' = the ground floor redrawn as wide arched shop windows about W metres apart, with a door between them;
      // with G, every (G+1)-th place is plain wall with a door, so the arches stand in groups of G (Nos. 16 and 22)
      const bga = tok('bigarches');
      if (bga && mh < 1 && ed.L >= 12){ const [bw0, grp, rg, r0, sk0, k0] = bga.split(':'), N = Math.max(1, Math.round(ed.L / +bw0)), slot = ed.L / N, top = flY(1) - .12;
        // optional fifth field 'k+k' = places left out (a portal or a passage stands there), sixth 'r' = the ground storey is an arcade in
        // dark red-brown rusticated stone: the wall between the arches dark granite, the surrounds a shade lighter (No. 42, review of 24 December 2026)
        const skip = new Set((sk0 || '').split('+').filter(Boolean).map(Number)), dark = (k0 || '').includes('r'), rW = dark ? 12 : (k0 || '').includes('b') ? 14 : 0, rS = dark ? 2 : 1;   // b = the arcade storey in the base storeys' colour (wc2) (Kazlova 2, review of 27 December 2026)
        // optional A-B = arches only in places A to B along the wall (the other places keep the painted windows); R = arch half-width,
        // with a surround as thick as a quarter of it (Kamunistychnaya 8, review of 19 December 2026)
        const [pA, pB] = rg ? rg.split('-').map(Number) : [0, N - 1], rIn = +r0 || 0, bt2 = rIn ? Math.max(.3, rIn*.25) : .3;
        const r = rIn || Math.min(slot/2 - .9, (top - 1.2)*.55), rise = top - .75 - r - .95, mid = at((pA + pB + 1)*slot/2);
        B.begin(rW, bi, id); B.box(P(mid.x, mid.y, dark ? 0 : .9).addScaledVector(ed.n, .06), ed.u, ed.n, (pB - pA + 1)*slot - .1, top - (dark ? 0 : .9), .12); B.end();
        const door = (s) => { const c2 = at(s); B.begin(rS, bi, id); B.box(P(c2.x, c2.y, .9).addScaledVector(ed.n, .13), ed.u, ed.n, 1.9, 2.75, .06); B.end();
          B.begin(10, bi, id); B.box(P(c2.x, c2.y, .9).addScaledVector(ed.n, .16), ed.u, ed.n, 1.5, 2.5, .05); B.end(); };
        for (let i=0;i<N;i++){ const s = (i + .5)*slot; if (i < pA || i > pB) continue;
          // on a dark stone base a left-out place gets two plain framed windows, since the stone hides the painted ones (No. 47, review of 24 December 2026)
          if (skip.has(i)){ if (dark){ const c2 = at(s); for (const sx of [-1, 1]) frameWin(P(c2.x, c2.y, 1.0).addScaledVector(ed.u, sx*slot/4).addScaledVector(ed.n, .2), ed.u, ed.n, Math.min(1.3, slot*.2), Math.min(2.4, top - 2.0), bi, id); } continue; }
          if (+grp && i % (+grp + 1) === +grp){ door(s); continue; }
          const c2 = at(s), Pt = (sx, y, d) => P(c2.x, c2.y, .95 + y).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
          B.begin(6, bi, id); B.quad(Pt(-r, 0, .14), Pt(r, 0, .14), Pt(r, rise, .14), Pt(-r, rise, .14), ed.n.clone());
          for (let q2=0;q2<12;q2++){ const a0 = Math.PI*q2/12, a1 = Math.PI*(q2+1)/12; B.tri(Pt(0, rise, .14), Pt(Math.cos(a0)*r, rise + Math.sin(a0)*r, .14), Pt(Math.cos(a1)*r, rise + Math.sin(a1)*r, .14), ed.n.clone()); }
          B.end();
          B.begin(rS, bi, id); archBand(Pt(0, rise, .16), ed.u, ed.n, r, r + bt2, 12);
          for (const sx of [-1, 1]){ B.box(Pt(sx*(r + bt2/2), 0, .13), ed.u, ed.n, bt2, rise, .1); B.box(Pt(sx*r/3, 0, .16), ed.u, ed.n, .1, rise + r*.9, .04); }
          B.box(Pt(0, rise - .06, .16), ed.u, ed.n, 2*r, .12, .04);
          B.end();
          if (!+grp && slot - 2*r > 3.2 && i < pB && !skip.has(i + 1)) door((i + 1)*slot);
        }
      }
      // New Year decoration: lit display in every shop window, swags of fairy lights under the belt course
      if (feats.has('newyear') && mh < 1 && ed.L > 8){
        const top = (gh || fl), wy0 = Math.max(.95, top*.1 + .1), wy1 = Math.min(top - .2, 3.4) - .15;
        for (let k=0;k<cnt;k++){
          const c2 = at((k+.5)*bayW);
          xmas.win.push([c2.x, c2.y, wy0, ed.u, ed.n, Math.min(bayW*.72, 4.2), wy1 - wy0, (k + bi) % 4]);
          // one sagging swag per bay just under the belt course, bulbs every 0.3 m
          const y = top - .35, sag = .75, m = Math.max(8, Math.round(bayW / .3));
          for (let j=0;j<=m;j++){ const t = j/m, p2 = at((k + t)*bayW);
            xmas.bulbs.push([p2.x, p2.y, y - sag*4*t*(1-t), ed.n, (j + k) % 5]); }
          // a short drop of lights hanging between bays
          const d2 = at(k*bayW); for (let j=1;j<=4;j++) xmas.bulbs.push([d2.x, d2.y, y - j*.32, ed.n, (j + 2) % 5]);
        }
      }
      // 'shutters' = a pale shutter leaf on each side of every window of the street fronts (wooden houses; review of 17 December 2026, No. 31A)
      //   'shutters:A-B[:w[m]]' = only on floors A to B; w = in brown painted wood (role 10) instead of pale; m = on the main front only (Internatsyanalnaya 6, review of 31 December 2026)
      const shutTok = [...feats].find(f => f === 'shutters' || f.startsWith('shutters:')), shP = (shutTok || '').split(':');
      if (shutTok && win && !((shP[2] || '').includes('m') && ed !== mainEd)){
        const ww = Math.min(1.25, bayW*.42), shR = (shP[1] || '').split('-').map(Number), shA = shR[0] || 1, shB = shR[1] || shR[0] || floors;
        B.begin((shP[2] || '').includes('w') ? 10 : 5, bi, id);
        for (let k=0;k<cnt;k++){ const c2 = at((k+.5)*bayW);
          for (let f=0; f<floors; f++){ if (f + 1 < shA || f + 1 > shB) continue; const fb = flY(f), ft = f < floors - 1 ? flY(f+1) : eave, hh = (ft - fb)*.5, y0 = fb + (ft - fb)*.22;
            for (const sx of [-1, 1]) B.box(P(c2.x, c2.y, y0).addScaledVector(ed.u, sx*(ww/2 + .3)).addScaledVector(ed.n, .06), ed.u, ed.n, .5, hh, .08); } }
        B.end();
      }
      // shop awnings on busy ground floors
      if (feats.has('awnings') && mh < 1 && ed.L > 12){
        const awTok = [...feats].find(f => f.startsWith('awn:')), awC = awTok ? parseInt(awTok.slice(4), 16) : 0x1f5a3c;
        for (let k=0;k<cnt;k++){
          if (k % 2) continue;
          const c2 = at((k+.5)*bayW);
          inst.awning.push([c2.x, c2.y, Math.min((gh || fl) - .2, 3.4), ed.u, ed.n, bayW*.85, awC, bi]);   // the house index stays last (the time machine reads it there)
        }
      }
      // 'awnfloors:F+F[:m]' = awnings over every window of upper floors F as well; m = not on the main front (Yanki Kupaly 25, review of 19 December 2026)
      const awfTok = [...feats].find(f => f.startsWith('awnfloors:'));
      if (awfTok && feats.has('awnings') && ed.L > 12 && !(awfTok.split(':')[2] === 'm' && ed === mainEd)){ const awTok = [...feats].find(f => f.startsWith('awn:')), awC = awTok ? parseInt(awTok.slice(4), 16) : 0x1f5a3c;
        for (const F of awfTok.slice(10).split(':')[0].split('+').map(Number)){ if (!(F >= 2 && F <= floors)) continue; const yA = (F < floors ? flY(F) : eave - .75) - .45;
          for (let k=0;k<cnt;k++){ const c2 = at((k+.5)*bayW); inst.awning.push([c2.x, c2.y, yA, ed.u, ed.n, Math.min(bayW*.8, 2.2), awC, bi]); } } }
    }

    /* --- porticos and colonnades on the main facing edge --- */
    let main = null;
    if (mainIdx >= 0){ const m0 = src.length/2, j = (mainIdx+1) % m0;
      const A = new THREE.Vector2(src[2*mainIdx], src[2*mainIdx+1]), Bv = new THREE.Vector2(src[2*j], src[2*j+1]);
      main = edges.find(e => (e.p.distanceTo(A) < .2 && e.q.distanceTo(Bv) < .2) || (e.p.distanceTo(Bv) < .2 && e.q.distanceTo(A) < .2)); }
    if (!main) main = edges.filter(e => e.facing).sort((a, b2) => b2.L - a.L)[0] || edges.slice().sort((a, b2) => b2.L - a.L)[0];
    if (main){   // make sure the main facade's normal points out of the building (ring winding is not always reliable)
      const inside = (x, y) => { let c = false; for (let i=0, j=n-1; i<n; j=i++){ const a1 = outer[i], b1 = outer[j];
        if ((a1.y > y) !== (b1.y > y) && x < (b1.x - a1.x)*(y - a1.y)/(b1.y - a1.y) + a1.x) c = !c; } return c; };
      const mp = new THREE.Vector2().lerpVectors(main.p, main.q, .5);
      if (inside(mp.x + main.n.x*1.5, mp.y - main.n.z*1.5)) main = { ...main, n: main.n.clone().negate() };
    }
    const portico = [...feats].find(f => /^portico\d/.test(f));
    if (once && main && (portico || feats.has('colonnade'))){
      const nCol = portico ? +portico.slice(7) : Math.max(6, Math.round(main.L*.8/3.2));
      // 'portico_wide' = the colonnade runs across the whole main front, the columns spaced to fill it (TV centre, review of 23 December 2026)
      const span = feats.has('portico_wide') ? main.L*.92 : Math.min(main.L*.85, (nCol-1)*3.1 + 1.2);
      const puF = [...feats].find(f => f === 'portico_upper' || f.startsWith('portico_upper:'));   // 'portico_upper:N' = the portico stands on the lowest N floors (default 1)
      // 'portico_on:N' = the columns rise from the top of floor N on a shallow balustraded ledge, with plain wall below (No. 36, review of 17 December 2026)
      const poF = [...feats].find(f => f.startsWith('portico_on:')), onN = poF ? Math.max(1, +poF.slice(11) || 1) : 0;
      const up0 = onN ? flY(onN) - Math.max(mh,0) - .9 : puF ? flY(Math.max(1, +puF.split(':')[1] || 1)) - Math.max(mh,0) : 0;   // portico standing on the rusticated ground floor
      const colH = portico ? Math.max(5, Math.min(H - 2.2 - up0, 18)) : Math.min(8, H*.5, 16);
      const mid = new THREE.Vector2().lerpVectors(main.p, main.q, .5);
      const front = onN ? 1.1 : 2.6;
      for (let k=0;k<nCol;k++){
        const s = -span/2 + .6 + k*(span-1.2)/(nCol-1);
        const c2 = mid.clone().addScaledVector(new THREE.Vector2(main.u.x, -main.u.z), s);
        const base = P(c2.x, c2.y, Math.max(mh, 0) + up0 + .9).addScaledVector(main.n, front);
        inst.column.push([base, colH, .42*Math.max(1, colH/10), bi]);
      }
      // stylobate steps, entablature and pediment
      B.begin(up0 > 2 && !onN ? 2 : 1, bi, id);   // a raised portico stands on a rusticated stone base in the plinth colour
      const c0 = P(mid.x, mid.y, Math.max(mh,0)).addScaledVector(main.n, front*.6);
      if (onN){ B.box(c0.clone().add(new THREE.Vector3(0, up0 + .45, 0)), main.u, main.n, span + 1.2, .45, front*1.5);
        const e0 = c0.clone().addScaledVector(main.u, -(span/2 + .5)).addScaledVector(main.n, front*.7), e1 = c0.clone().addScaledVector(main.u, span/2 + .5).addScaledVector(main.n, front*.7);
        balRuns.push([e0.x, -e0.z, e1.x, -e1.z, Math.max(mh,0) + up0 + .9, 1.0, bi]); }
      else B.box(c0, main.u, main.n, span + 1.2, .9 + up0, front*1.5);
      if (up0 > 2 && !onN){ B.end(); B.begin(6, bi, id);
        for (let k=0;k<nCol-1;k++){ const s = -span/2 + .6 + (k+.5)*(span-1.2)/(nCol-1);
          const c3 = P(mid.x, mid.y, Math.max(mh,0) + .9).addScaledVector(main.n, front*.6 + front*.75 + .03).addScaledVector(main.u, s);
          const dw = Math.min(2.2, (span-1.2)/(nCol-1)*.5), dh = up0*.72, rr = dw/2;
          B.box(c3, main.u, main.n, dw, dh - rr, .05);
          const top = c3.clone().add(new THREE.Vector3(0, dh - rr, 0));
          for (let q2=0;q2<8;q2++){ const a0 = Math.PI*q2/8, a1 = Math.PI*(q2+1)/8;   // arched heads on the doors
            B.tri(top.clone().addScaledVector(main.n, .03), top.clone().addScaledVector(main.u, Math.cos(a0)*rr).add(new THREE.Vector3(0, Math.sin(a0)*rr, 0)).addScaledVector(main.n, .03),
                  top.clone().addScaledVector(main.u, Math.cos(a1)*rr).add(new THREE.Vector3(0, Math.sin(a1)*rr, 0)).addScaledVector(main.n, .03), main.n); } }
        B.end(); B.begin(1, bi, id); }
      const ent = P(mid.x, mid.y, Math.max(mh,0) + up0 + .9 + colH).addScaledVector(main.n, front*.55);
      B.box(ent, main.u, main.n, span + .6, 1.3, front*1.25 + .4);
      if (portico && !feats.has('portico_flat')) B.pediment(P(mid.x, mid.y, Math.max(mh,0) + up0 + .9 + colH + 1.3).addScaledVector(main.n, -.1), main.u, main.n, span + .6, Math.min(4.5, span*.2), front + .5);
      B.end();
      // 'portico_oculus' = a round window in a white moulded ring in the middle of the pediment's tympanum (Academy of Music, review of 29 December 2026)
      if (portico && !feats.has('portico_flat') && feats.has('portico_oculus')){ const ph = Math.min(4.5, span*.2), rr = Math.min(1.1, ph*.3);
        const oc = P(mid.x, mid.y, Math.max(mh,0) + up0 + .9 + colH + 1.3 + ph*.38).addScaledVector(main.n, front + .42);
        B.begin(5, bi, id); B.disc(oc, main.u, main.n, rr + .22, 18); B.end();
        B.begin(6, bi, id); B.disc(oc.clone().addScaledVector(main.n, .03), main.u, main.n, rr, 18); B.end();
        B.begin(5, bi, id); B.box(oc.clone().addScaledVector(main.n, .05).addScaledVector(up, -rr), main.u, main.n, .07, 2*rr, .02); B.box(oc.clone().addScaledVector(main.n, .05).addScaledVector(up, -.035), main.u, main.n, 2*rr, .07, .02); B.end(); }
    }

    /* --- raised corner block (GUM): 'raise:H' lifts a square block H metres above the eaves at the tower vertex --- */
    const raise = [...feats].find(f => f.startsWith('raise:'));
    if (raise && tv >= 0 && tv < src.length/2){
      const Hr = +raise.slice(6), tp = new THREE.Vector2(src[2*tv], src[2*tv+1]);
      const touching = edges.filter(e => e.p.distanceTo(tp) < .3 || e.q.distanceTo(tp) < .3);
      if (touching.length === 2){
        const dir = (e) => (e.p.distanceTo(tp) < .3 ? new THREE.Vector2().subVectors(e.q, e.p) : new THREE.Vector2().subVectors(e.p, e.q)).normalize();
        const s1 = Math.min(15, touching[0].L*.4), s2 = Math.min(15, touching[1].L*.4);
        const cen = tp.clone().addScaledVector(dir(touching[0]), s1/2).addScaledVector(dir(touching[1]), s2/2);
        const e0 = touching[0], uu = e0.u, nn = e0.n;
        const y0 = eave - .8;
        B.begin(0, bi, id); B.box(P(cen.x, cen.y, y0), uu, nn, s1 + .3, Hr + .8, s2 + .3); B.end();
        B.begin(1, bi, id);
        B.box(P(cen.x, cen.y, y0 + Hr + .5), uu, nn, s1 + 1.2, .5, s2 + 1.2);                  // crowning cornice
        B.box(P(cen.x, cen.y, y0 + Hr + 1.0), uu, nn, s1 - 1, 1.6, s2 - 1);                  // attic
        for (const [e, s3, so] of [[touching[0], s1, s2], [touching[1], s2, s1]]){
          const d = dir(e), mid2 = tp.clone().addScaledVector(d, s3/2), nOut = e.n;
          const back = new THREE.Vector2(-nOut.x, nOut.z).multiplyScalar(0);   // face sits on the building edge
          B.pediment(P(mid2.x, mid2.y, y0 + Hr + 1.0).addScaledVector(nOut, .2), e.u, nOut, s3*.7, 2.2, .7);
          for (const sx of [-1, 1]) B.box(P(mid2.x, mid2.y, y0).addScaledVector(e.u, sx*(s3/2 - .9)).addScaledVector(nOut, .2), e.u, nOut, 1.4, Hr + .8, .5);
        }
        B.end();
        B.begin(6, bi, id);
        for (const [e, s3] of [[touching[0], s1], [touching[1], s2]]){ const d = dir(e), mid2 = tp.clone().addScaledVector(d, s3/2);
          for (const sx of [-1, 1]) B.box(P(mid2.x, mid2.y, y0 + 1.4).addScaledVector(e.u, sx*s3*.2).addScaledVector(e.n, .17), e.u, e.n, 1.3, Hr - 2, .05); }
        B.end();
      }
    }

    /* --- round colonnade (Circus), carriage arch, vertical fins, loggia bands --- */
    if (once && (feats.has('colonnade_round') || feats.has('colonnade_front'))){
      const front = feats.has('colonnade_front');
      const cH = front ? H - 2.4 : Math.min(12, H*.7);
      for (const ed of edges){ if (front && (!ed.facing || ed.L < 2)) continue; const nC = Math.max(1, Math.round(ed.L/3.6));
        for (let k=0;k<nC;k++){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, (k+.5)/nC);
          inst.column.push([P(c2.x, c2.y, Math.max(mh,0) + .6).addScaledVector(ed.n, 2.4), cH, .42, bi]); } }
      B.begin(1, bi, id);
      const ring2 = offsetRing(outer, 3.4);
      for (let i=0;i<n;i++){ if (front && !edges[i].facing) continue; const a = ring2[i], b2 = ring2[(i+1)%n];
        const A0 = P(a.x, a.y, Math.max(mh,0) + .6 + cH), B0 = P(b2.x, b2.y, Math.max(mh,0) + .6 + cH), A1 = P(a.x, a.y, Math.max(mh,0) + 1.8 + cH), B1 = P(b2.x, b2.y, Math.max(mh,0) + 1.8 + cH);
        B.quad(A0, B0, B1, A1, edges[i].n); B.quad(A1, B1, P(outer[(i+1)%n].x, outer[(i+1)%n].y, Math.max(mh,0) + 1.8 + cH), P(outer[i].x, outer[i].y, Math.max(mh,0) + 1.8 + cH), up); }
      B.end();
    }
    const portal = [...feats].find(f => f.startsWith('portal:'));
    if (once && portal && main && mh < 1){
      { const lf = main.L < 6 ? edges.filter(e => e.facing).sort((x, y) => y.L - x.L)[0] : null; if (lf) { main = lf;
          const inside = (x, y) => { let c = false; for (let i=0, j=n-1; i<n; j=i++){ const a1 = outer[i], b1 = outer[j];
            if ((a1.y > y) !== (b1.y > y) && x < (b1.x - a1.x)*(y - a1.y)/(b1.y - a1.y) + a1.x) c = !c; } return c; };
          const mp = new THREE.Vector2().lerpVectors(main.p, main.q, .5);
          if (inside(mp.x + main.n.x*1.5, mp.y - main.n.z*1.5)) main = { ...main, n: main.n.clone().negate() }; } }
      // monumental arched portal several storeys high (Main Post Office): glazed arch in a stone frame, flanked by columns
      const [pw, ph] = portal.slice(7).split('x').map(Number);
      const mid = new THREE.Vector2().lerpVectors(main.p, main.q, .5), r = pw/2, rise = ph - r;
      const c0 = P(mid.x, mid.y, 0).addScaledVector(main.n, .35);
      B.begin(1, bi, id);
      B.box(c0.clone(), main.u, main.n, pw + 3.2, ph + 1.6, .7);
      for (const sx of [-1, 1]){ const cb = c0.clone().addScaledVector(main.u, sx*(r + 1.1)).addScaledVector(main.n, .55);
        B.cylinder(cb.clone().add(new THREE.Vector3(0, .8, 0)), .42, rise + r*.55, 12, .38); B.box(cb, main.u, main.n, 1.2, .8, 1.2); }
      B.end();
      B.begin(6, bi, id);
      const base = c0.clone().addScaledVector(main.n, .37);
      const Pt = (s2, y) => base.clone().addScaledVector(main.u, s2).add(new THREE.Vector3(0, y, 0));
      B.quad(Pt(-r, 0), Pt(r, 0), Pt(r, rise), Pt(-r, rise), main.n);
      for (let k=0;k<14;k++){ const a0 = Math.PI*k/14, a1 = Math.PI*(k+1)/14;
        B.tri(Pt(0, rise), Pt(Math.cos(a0)*r, rise + Math.sin(a0)*r), Pt(Math.cos(a1)*r, rise + Math.sin(a1)*r), main.n); }
      B.end();
      B.begin(1, bi, id);   // glazing bars across the arch
      for (const y of [rise*.33, rise*.66, rise]) B.box(Pt(0, y).addScaledVector(main.n, .03), main.u, main.n, pw, .18, .06);
      for (const sx of [-.5, 0, .5]) B.box(Pt(sx*r, 0).addScaledVector(main.n, .03), main.u, main.n, .18, rise + (sx ? r*.86 : r), .06);
      B.end();
    }
    if (once && feats.has('arch') && main && main.L > 14 && mh < 1){
      // dark arched carriage passage in the middle of the main facade, with a light stone surround
      const mid = new THREE.Vector2().lerpVectors(main.p, main.q, .5), aw = 4.4, ah = Math.min(fl*1.8, 6.5);
      const c0 = P(mid.x, mid.y, 0).addScaledVector(main.n, .03);
      B.begin(1, bi, id); B.box(c0.clone(), main.u, main.n, aw + 1.4, ah + .7, .06); B.end();
      const r = aw/2; passage(c0.clone().addScaledVector(main.n, .05), main.u, main.n, r, ah - r, bi, id);
    }
    /* --- from the building review of December 2026: cinema arcade, entrance canopy, gateway wall --- */
    const arcF = [...feats].find(f => f.startsWith('arcade:'));
    if (once && arcF && main && mh < 1){
      // 'arcade:NxW@x/y=WORD|word': N tall arches W metres apart, centred near the data point (x, y), with lettering above (cinema in No. 13)
      const m = /^arcade:(\d+)x([\d.]+)@(-?[\d.]+)\/(-?[\d.]+)(?:=(.*))?$/.exec(arcF);
      if (m){ const N = +m[1], bw = +m[2], C = new THREE.Vector2(+m[3], +m[4]), dir = new THREE.Vector2().subVectors(main.q, main.p).normalize();
        const t = THREE.MathUtils.clamp(C.clone().sub(main.p).dot(dir), N*bw/2 + .5, main.L - N*bw/2 - .5), mid = main.p.clone().addScaledVector(dir, t);
        const top = flY(1) - .2, r = bw/2 - 1.15, rise = top - 1.0 - r, c0 = P(mid.x, mid.y, 0);
        B.begin(2, bi, id); B.box(c0.clone().addScaledVector(main.n, .07), main.u, main.n, N*bw + .6, top, .14); B.end();
        for (let i=0;i<N;i++){ const cx = c0.clone().addScaledVector(main.u, (i - (N-1)/2)*bw);
          const Pt = (s, y, dd) => cx.clone().addScaledVector(main.u, s).add(new THREE.Vector3(0, y, 0)).addScaledVector(main.n, dd);
          B.begin(8, bi, id); B.quad(Pt(-r, 0, .16), Pt(r, 0, .16), Pt(r, rise, .16), Pt(-r, rise, .16), main.n);
          for (let k=0;k<12;k++){ const a0 = Math.PI*k/12, a1 = Math.PI*(k+1)/12; B.tri(Pt(0, rise, .16), Pt(Math.cos(a0)*r, rise + Math.sin(a0)*r, .16), Pt(Math.cos(a1)*r, rise + Math.sin(a1)*r, .16), main.n); }
          B.end();
          B.begin(1, bi, id); archBand(Pt(0, rise, .19), main.u, main.n, r, r + .42, 12);
          for (const sx of [-1, 1]) B.box(Pt(sx*(r + .21), 0, .12), main.u, main.n, .42, rise, .16);
          B.end();
          B.begin(6, bi, id); B.box(Pt(0, 0, .2), main.u, main.n, r*1.5, Math.min(3.1, rise), .04); B.end();   // glazed doors at the back of each arch
        }
        const words = (m[5] || '').split('|').filter(Boolean), sy = new THREE.Vector3(0, top - .5, 0);
        if (words[0]) signs.push({ text:words[0], c:c0.clone().add(sy).addScaledVector(main.n, .2), n:main.n.clone(), w:bw*.86, h:.8, ink:'#b3261e' });
        if (words[1] && N >= 5) for (const sx of [-1, 1]) signs.push({ text:words[1], c:c0.clone().addScaledVector(main.u, sx*bw).add(sy).addScaledVector(main.n, .2), n:main.n.clone(), w:bw*.7, h:.7, ink:'#3a2f28' });
      }
    }
    if (once && feats.has('canopy') && mh < 1){
      // flat entrance canopy on two posts in the middle of the longest street front (Hotel Minsk)
      const ce = edges.filter(e => e.facing).sort((a, b2) => b2.L - a.L)[0];
      if (ce){ const mid = new THREE.Vector2().lerpVectors(ce.p, ce.q, .5), c0 = P(mid.x, mid.y, 0);
        B.begin(1, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, 3.7, 0)).addScaledVector(ce.n, 1.7), ce.u, ce.n, 11, .4, 3.4); B.end();
        B.begin(6, bi, id); B.box(c0.clone().addScaledVector(ce.n, .1), ce.u, ce.n, 5, 3.3, .1); B.end();   // glazed entrance
        B.begin(4, bi, id); for (const sx of [-1, 1]) B.cylinder(c0.clone().addScaledVector(ce.u, sx*5).addScaledVector(ce.n, 3.1), .12, 3.7, 8);
        B.end(); }
    }
    if (feats.has('gateway') && mh > 2.5){
      // a wall across the gap between two houses with a tall arched carriage gate through it (between Nos. 12 and 14):
      // the part itself is the wall above the arch; piers and the arch's curve are added here
      const le = edges.slice().sort((a, b2) => b2.L - a.L).slice(0, 2), L0 = le[0].L, dep = ringArea(outer)/L0, pw = Math.min(1.3, L0*.18);
      const rx = L0/2 - pw, ry = Math.min(rx, mh - 2.4), spring = mh - ry;
      B.begin(0, bi, id);
      for (const s of [pw/2, L0 - pw/2]){ const c2 = new THREE.Vector2().lerpVectors(le[0].p, le[0].q, s/L0); B.box(P(c2.x, c2.y, 0).addScaledVector(le[0].n, -dep/2), le[0].u, le[0].n, pw, mh, dep); }
      for (const ed of le){ const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), c0 = P(mid.x, mid.y, 0);
        const Pt = (a, hi) => c0.clone().addScaledVector(ed.u, Math.cos(a)*rx).add(new THREE.Vector3(0, hi ? mh : spring + Math.sin(a)*ry, 0));
        for (let k=0;k<12;k++){ const a0 = Math.PI*(1 - k/12), a1 = Math.PI*(1 - (k+1)/12); B.quad(Pt(a0, 0), Pt(a1, 0), Pt(a1, 1), Pt(a0, 1), ed.n.clone()); } }
      B.end();
      B.begin(1, bi, id);
      for (const ed of le){ const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5); archBand(P(mid.x, mid.y, spring).addScaledVector(ed.n, .04), ed.u, ed.n, Math.min(rx, ry), Math.min(rx, ry) + .35, 12); }
      B.end();
    }
    if (feats.has('fins')){
      B.begin(feats.has('darkfins') ? 4 : 1, bi, id);   // 'darkfins': the fins are dark, not trim-coloured (the bank on Ramanauskaja Slabada)
      const fb = feats.has('finbays') && bayWs;   // 'finbays': one deep fin on every bay line, so the fins frame the glazed bays (City Executive Committee)
      for (const ed of edges){ if (!ed.facing || ed.L < 10) continue; const nF = fb ? Math.max(1, Math.round(ed.L/bayWs)) : Math.round(ed.L/2.2);
        const ucF = [...feats].find(f => f.startsWith('undercroft')), f0 = ucF ? +(ucF.split(':')[1]) || fl : (fb ? .9 : fl);   // over an undercroft the fins start on its band
        const fw = +([...feats].find(f => f.startsWith('finw:')) || 'finw:0').slice(5) || (fb ? .3 : .25);   // 'finw:W' = fins W metres wide
        for (let k=1;k<nF;k++){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, k/nF); B.box(P(c2.x, c2.y, Math.max(mh,0) + f0).addScaledVector(ed.n, fb ? .42 : .3), ed.u, ed.n, fw, eave - f0 - Math.max(mh,0) - .3, fb ? .84 : .6); } }
      B.end();
    }

    // 'medallions' = a small white medallion on the panel between the floors in every window column of the facing walls, a disc, a
    // diamond and a square in turn (the panels themselves are the wall between the windows; Kamsamolskaya 21, review of 20 December 2026)
    if (feats.has('medallions') && floors >= 2){
      B.begin(1, bi, id);
      for (const ed of edges){ if (!ed.facing || ed.L < 10) continue; const nbM = Math.max(1, Math.round(ed.L/(bayWs || 3.3)));
        for (let k=0;k<nbM;k++){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, (k + .5)/nbM);
          for (let f=1; f<floors; f++){ const cc = P(c2.x, c2.y, flY(f) - .05).addScaledVector(ed.n, .06), kind = (k + f) % 3;
            if (kind === 0) B.disc(cc, ed.u, ed.n, .36, 14);
            else if (kind === 1){ const a = .46, U = ed.u.clone().multiplyScalar(a), V = up.clone().multiplyScalar(a);
              B.quad(cc.clone().sub(V), cc.clone().add(U), cc.clone().add(V), cc.clone().sub(U), ed.n.clone()); }
            else B.box(cc.clone().addScaledVector(up, -.3).addScaledVector(ed.n, -.03), ed.u, ed.n, .6, .6, .06); } } }
      B.end();
    }

    // 'clerestory[:H]' = a glazed strip H metres high (default 1.6) along the top of every facing wall, under the eaves, in pale frames
    // 'roofslab[:D[:w]]' = a thin flat roof slab overhanging every wall by D metres (default 1.2) as a cantilevered eave; w = in the base
    // storeys' colour (wc2) instead of the trim colour (Palace of Arts, review of 25 December 2026)
    { const clF = [...feats].find(f => f === 'clerestory' || f.startsWith('clerestory:'));
      if (clF){ const cH = +clF.split(':')[1] || 1.6, y0 = eave - .3 - cH;
        for (const ed of edges){ if (!ed.facing || ed.L < 4) continue; const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), Q = (yy, d) => P(mid.x, mid.y, yy).addScaledVector(ed.n, d);
          B.begin(6, bi, id); B.box(Q(y0, .05), ed.u, ed.n, ed.L - .2, cH, .06); B.end();
          B.begin(5, bi, id); B.box(Q(y0 - .1, .09), ed.u, ed.n, ed.L - .2, .12, .04); B.box(Q(y0 + cH - .02, .09), ed.u, ed.n, ed.L - .2, .12, .04); B.end(); } }
      const rsF = [...feats].find(f => f === 'roofslab' || f.startsWith('roofslab:'));
      if (rsF){ const [, d0, k0] = rsF.split(':'), Dr = +d0 || 1.2; B.begin((k0 || '').includes('w') ? 14 : 1, bi, id);
        for (const ed of edges){ if (ed.L < .5) continue; const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5);
          B.box(P(mid.x, mid.y, eave - .05).addScaledVector(ed.n, Dr/2 - .3), ed.u, ed.n, ed.L + 2*Dr, .4, Dr + .6); }
        B.end(); } }
    // 'topband[:H]' = a deep cornice band H metres high (default 1.1) under the eaves all round, in the base storeys' colour (wc2), for
    // houses whose cornice and ground floor share one trim colour (Kamsamolskaya 34, review of 20 December 2026)
    { const tbF = [...feats].find(f => f === 'topband' || f.startsWith('topband:'));
      // 'topband:H:c' = the band in the cornice colour instead: a white frieze under the cornice (Kamunistychnaya 1, review of 28 December 2026)
      // 'topband:H:w' = the band in the wall colour: a tall blank attic over the top row of windows; with 'v' as well (e.g. 'wv'), a sparse row
      // of small square vents in pairs along it on the facing walls (Bersana 1A, review of 28 December 2026)
      if (tbF){ const tbH = +tbF.split(':')[1] || 1.1, tk = tbF.split(':')[2] || ''; B.begin(tk.includes('c') ? 1 : tk.includes('w') ? 0 : 14, bi, id);
        for (const ed of edges){ if (ed.L < 1) continue; const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5);
          B.box(P(mid.x, mid.y, eave - tbH).addScaledVector(ed.n, .2), ed.u, ed.n, ed.L + .4, tbH, .4); }
        B.end();
        if (tk.includes('v')){ B.begin(8, bi, id);
          for (const ed of edges){ if (!ed.facing || ed.L < 6) continue; const nv = Math.max(1, Math.round(ed.L/6));
            for (let k=0;k<nv;k++) for (const dx of [-.45, .45]){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, (k + .5)/nv);
              B.box(P(c2.x, c2.y, eave - tbH*.62).addScaledVector(ed.u, dx).addScaledVector(ed.n, .42), ed.u, ed.n, .55, .55, .04); } }
          B.end(); } } }

    /* --- from the building review of 15 December 2026: features placed at a data point 'name@x/y' or 'name:x/y:…' on the nearest wall --- */
    {
      const insideR = (x, y) => { let c = false; for (let i=0, j=n-1; i<n; j=i++){ const a1 = outer[i], b1 = outer[j];
        if ((a1.y > y) !== (b1.y > y) && x < (b1.x - a1.x)*(y - a1.y)/(b1.y - a1.y) + a1.x) c = !c; } return c; };
      const edgeAt = (x, y) => { const pt = new THREE.Vector2(x, y); let best = null;
        for (const ed of edges){ if (ed.L < 1) continue; const d = new THREE.Vector2().subVectors(ed.q, ed.p).divideScalar(ed.L);
          const t = THREE.MathUtils.clamp(pt.clone().sub(ed.p).dot(d), 0, ed.L), c = ed.p.clone().addScaledVector(d, t), dist = c.distanceTo(pt);
          if (!best || dist < best.dist) best = { ed, t, c, dist }; }
        if (!best) return null; const nn = best.ed.n.clone(); if (insideR(best.c.x + nn.x, best.c.y - nn.z)) nn.negate();
        return { c: best.c, u: best.ed.u, n: nn, L: best.ed.L, t: best.t }; };
      const all = (name) => [...feats].filter(f => f.startsWith(name + ':') || f.startsWith(name + '@')).map(f => f.slice(name.length + 1).split(':'));
      const xy = (s) => s.split('/').map(Number);
      const z0 = Math.max(mh, 0), topY = eave + (feats.has('attic') ? 1.4 : 0);
      // 'archat:x/y:w:h[:w][g]' = an arched gateway with a pale stone surround (g: shut by a wooden gate); a fourth value 'w' draws the surround in the wall's own
      // colour (the base storeys' colour on a two-tone house) instead, as an arch cut into a rendered wall (Chycherina 2, review of 20 December 2026)
      for (const [pt, w0, h0, k0] of all('archat')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const aw = +w0 || 4.4, ah = +h0 || 6.5, r = aw/2, rise = ah - r;
        const c0 = P(s.c.x, s.c.y, z0), Pt = (sx, yy, d) => c0.clone().addScaledVector(s.u, sx).add(new THREE.Vector3(0, yy, 0)).addScaledVector(s.n, d);
        B.begin((k0 || '').includes('w') ? 14 : 1, bi, id); B.box(Pt(0, 0, .24), s.u, s.n, aw + 1.5, ah + .75, .1); B.end();
        if ((k0 || '').includes('g')){ B.begin(8, bi, id); archFace(Pt(0, 0, .31), s.u, s.n, r, rise); B.end();   // g: shut by a wooden gate (Karla Marksa 1, review of 21 December 2026)
          B.begin(10, bi, id); archFace(Pt(0, 0, .34), s.u, s.n, r - .18, rise); B.end();
          B.begin(8, bi, id); B.box(Pt(0, 0, .37), s.u, s.n, .08, rise + r - .25, .02); for (const yy of [rise*.35, rise*.75]) B.box(Pt(0, yy, .37), s.u, s.n, 2*r - .5, .08, .02); B.end(); }
        else if ((k0 || '').includes('i')){   // i: an open carriage passage shut by wrought-iron gates: the courtyard light shows between the bars (Kruger House, Karla Marksa 21, review of 26 December 2026)
          passage(Pt(0, 0, .31), s.u, s.n, r, rise, bi, id);
          B.begin(4, bi, id); const nbv = Math.max(6, Math.round(aw/.24));
          for (let k=1; k<nbv; k++){ const sx = -r + k*aw/nbv, top = rise + Math.sqrt(Math.max(0, r*r - sx*sx)) - .08; B.box(Pt(sx, .05, .42), s.u, s.n, .05, top - .05, .05); }
          for (const yy of [.15, rise*.5, rise]) B.box(Pt(0, yy, .44), s.u, s.n, aw - .1, .07, .05);
          B.box(Pt(0, .05, .45), s.u, s.n, .1, rise + r - .1, .06); archBand(Pt(0, rise, .44), s.u, s.n, r - .12, r - .02, 12); B.end(); }
        else if ((k0 || '').includes('f')){   // f: a flat-topped carriage passage cut straight into the wall, no arch (Karla Marksa 34, review of 26 December 2026)
          B.begin(8, bi, id); B.box(Pt(0, 0, .31), s.u, s.n, aw, ah, .02); B.end();
          B.begin(2, bi, id); B.quad(Pt(-aw/2, ah, .33), Pt(-aw*.22, ah*.66, .33), Pt(aw*.34, ah*.66, .33), Pt(aw/2, ah, .33), s.n.clone()); B.end();   // the soffit running in, in deeper shade
          B.begin(9, bi, id); B.box(Pt(aw*.06, .02, .34), s.u, s.n, aw*.56, ah*.64, .02); B.end();
          B.begin(2, bi, id); B.quad(Pt(-aw/2, .03, .35), Pt(aw/2, .03, .35), Pt(aw*.31, .05, .35), Pt(-aw*.19, .05, .35), s.n.clone()); B.end(); }
        else { passage(Pt(0, 0, .31), s.u, s.n, r, rise, bi, id);
          if ((k0 || '').includes('l')){   // l: an open passage with a wrought-iron grille filling only its arch head, on a bar at the springing line (Internatsyanalnaya 14, review of 31 December 2026)
            B.begin(4, bi, id); B.box(Pt(0, rise - .05, .4), s.u, s.n, aw - .1, .08, .05); const nr = 9;
            for (let k=1; k<nr; k++){ const a = Math.PI*k/nr, cx = Math.cos(a)*(r - .1), cy = Math.sin(a)*(r - .1);
              const c0 = Pt(cx*.18, rise + cy*.18, .42), c1 = Pt(cx, rise + cy, .42), w = new THREE.Vector3().crossVectors(s.n, c1.clone().sub(c0)).normalize().multiplyScalar(.03);
              B.quad(c0.clone().sub(w), c1.clone().sub(w), c1.clone().add(w), c0.clone().add(w), s.n.clone()); }
            archBand(Pt(0, rise, .41), s.u, s.n, r*.4, r*.47, 10); archBand(Pt(0, rise, .41), s.u, s.n, r - .14, r - .04, 12); B.end(); } }
        if (ah > 7){ inst.balcony.push([s.c.x, s.c.y, z0 + ah + 1.3, s.u, s.n, Math.min(aw, 2.8), bi]); inst.rail.push([s.c.x, s.c.y, z0 + ah + 1.42, s.u, s.n, Math.min(aw, 2.8), bi]); }
      }
      // 'archdoor@x/y:W:H[:t|r[:F]]' = a tall arched main entrance W metres wide and H high at the point: a deep stone surround with jambs
      // in the base storeys' colour (t = in the pale trim colour) with a darker outer ring and a keystone, a wooden door at the foot and the rest of the arch glazed
      // with glazing bars, as on the granite bases of post-war office fronts (Lenina 14, review of 22 December 2026)
      // a fifth value F carries the surround's stone up through floor F as a rusticated panel the width of the bay, the windows of
      // floors 2 to F glazed in it and a small cornice on top: a portal bay rising out of a stone base (No. 42, review of 24 December 2026)
      for (const [pt, w0, h0, k0, f0] of all('archdoor')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const aw = +w0 || 4, ah = +h0 || 7, r = aw/2, rise = Math.max(1, ah - r);
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        const PF = Math.min(+f0 || 0, floors - 1);
        if (PF >= 2){ const pw = aw + 2.2, top = flY(PF) - z0 - .15, rr = (k0 || '').includes('r') ? 12 : 14;
          B.begin(rr, bi, id); B.box(Q(0, 0, .07), s.u, s.n, pw, top, .14); B.end();
          B.begin(2, bi, id); for (let yy = ah + .2; yy < top - .3; yy += .75) B.box(Q(0, yy, .15), s.u, s.n, pw, .07, .02);
            B.box(Q(0, top, .15), s.u, s.n, pw + .5, .28, .3); B.end();
          for (let f = 2; f <= PF; f++){ const ya = flY(f - 1) - z0, fh = flY(f) - flY(f - 1); if (ya + fh*.25 < ah + .2) continue;
            frameWin(Q(0, ya + fh*.25, .16), s.u, s.n, Math.min(1.4, aw*.45), fh*.5, bi, id); } }
        // r = the surround in dark red-brown rusticated stone, as in a dark stone arcade (No. 42, review of 24 December 2026)
        B.begin((k0 || '').includes('t') ? 1 : (k0 || '').includes('r') ? 12 : 14, bi, id); archBand(Q(0, rise, .3), s.u, s.n, r, r + .8, 14);
          for (const sx of [-1, 1]) B.box(Q(sx*(r + .4), 0, .15), s.u, s.n, .8, rise, .3); B.end();
        B.begin(2, bi, id); archBand(Q(0, rise, .34), s.u, s.n, r + .8, r + 1.0, 14); B.box(Q(0, rise + r - .1, .36), s.u, s.n, .7, 1.0, .3);   // a darker outer ring and the keystone
          for (const sx of [-1, 1]) B.box(Q(sx*(r + .9), 0, .2), s.u, s.n, .2, rise, .35); B.end();
        doorArch(Q(0, 0, .1), s.u, s.n, r - .1, rise - .1, bi, id); }
      // 'upper:x/y:W:D:H' = a block of extra storeys on the roof, set back from the facade, with its own cornice and windows;
      // a fifth field with b = a blank attic without windows, f = flush with the facade below (review of 19 December 2026), a = arched windows, r = a balustrade on top
      for (const [pt, w0, d0, h0, k0] of all('upper')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0, Dp = +d0, Hh = +h0, blank = (k0 || '').includes('b'), back = (k0 || '').includes('f') ? -(Dp/2) + .05 : -(Dp/2 + 1.6);
        const c0 = P(s.c.x, s.c.y, eave - .3).addScaledVector(s.n, back);
        B.begin(0, bi, id); B.box(c0, s.u, s.n, W, Hh + .3, Dp); B.end();
        B.begin(1, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, Hh + .3, 0)), s.u, s.n, W + .7, .45, Dp + .7); B.box(c0.clone().add(new THREE.Vector3(0, .3, 0)), s.u, s.n, W + .3, .25, Dp + .3); B.end();
        // r = a baluster parapet along its front edge, as on the raised corner attic of a balustraded house (Masherava 2, review of 24 December 2026)
        if ((k0 || '').includes('r')){ const f0 = c0.clone().addScaledVector(s.n, Dp/2 + .2), e0 = f0.clone().addScaledVector(s.u, -W/2), e1 = f0.clone().addScaledVector(s.u, W/2);
          balRuns.push([e0.x, -e0.z, e1.x, -e1.z, eave - .3 + Hh + .75, .9, bi]); }
        const nw = blank ? 0 : Math.max(1, Math.floor(W/3)), rows = Math.max(1, Math.floor(Hh/3.3));
        // a = round-arched windows in a light surround instead of square ones (the raised towers of No. 43, review of 24 December 2026)
        if ((k0 || '').includes('a') && !blank){ for (let k=0;k<nw;k++) for (let q2=0;q2<rows;q2++){ const wc0 = c0.clone().addScaledVector(s.u, (k - (nw-1)/2)*(W/nw)).add(new THREE.Vector3(0, 1.0 + q2*(Hh/rows), 0)).addScaledVector(s.n, Dp/2), r = .6, rise = Math.max(.4, Math.min(1.9, Hh/rows - 1.2) - r);
            B.begin(1, bi, id); archBand(wc0.clone().add(new THREE.Vector3(0, rise, 0)).addScaledVector(s.n, .03), s.u, s.n, r, r + .2, 10); B.end();
            B.begin(6, bi, id); archFace(wc0.clone().addScaledVector(s.n, .02), s.u, s.n, r, rise, 10); B.end(); } }
        // p = full-size framed windows with glazing bars and a flat pilaster between each pair, as the pilastered top storey of a
        // Stalin-era centre section (Kazlova 2, review of 27 December 2026)
        else if ((k0 || '').includes('p') && !blank){ const nb = Math.max(1, Math.round(W/3.3)), bw = W/nb, f0 = c0.clone().addScaledVector(s.n, Dp/2);
          for (let k=0;k<nb;k++) frameWin(f0.clone().addScaledVector(s.u, (k + .5)*bw - W/2).add(new THREE.Vector3(0, .9, 0)).addScaledVector(s.n, .03), s.u, s.n, Math.min(1.4, bw*.45), Math.min(2.3, Hh - 1.0), bi, id);
          B.begin(1, bi, id); for (let k=0;k<=nb;k++) B.box(f0.clone().addScaledVector(s.u, k*bw - W/2).add(new THREE.Vector3(0, .3, 0)), s.u, s.n, .5, Hh, .2); B.end(); }
        else { B.begin(6, bi, id);
        for (let k=0;k<nw;k++) for (let q2=0;q2<rows;q2++) B.box(c0.clone().addScaledVector(s.u, (k - (nw-1)/2)*(W/nw)).add(new THREE.Vector3(0, 1.3 + q2*(Hh/rows), 0)).addScaledVector(s.n, Dp/2 + .02), s.u, s.n, 1.2, Math.min(1.8, Hh/rows - 1.3), .04);
        B.end(); }
      }
      // 'emblem@x/y:dy:flag' = a round emblem on a block above the parapet (dy metres higher when it stands on an 'upper' block), with an optional flagpole
      // no emblems or flagpoles on buildings (owner's wish, 20 December 2026): the tokens stay in the data but draw nothing
      for (const [pt, dy0, flag] of all('emblem').filter(() => false)){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const dy = +dy0 || 0, back = dy ? -2.2 : .15;
        const c0 = P(s.c.x, s.c.y, topY + dy).addScaledVector(s.n, back);
        B.begin(1, bi, id); B.box(c0, s.u, s.n, 4.2, .7, .7); B.disc(c0.clone().add(new THREE.Vector3(0, 2.3, 0)).addScaledVector(s.n, .3), s.u, s.n, 1.7, 18); B.box(c0.clone().addScaledVector(s.n, -.1), s.u, s.n, .8, 2.4, .3); B.end();
        B.begin(4, bi, id); B.disc(c0.clone().add(new THREE.Vector3(0, 2.3, 0)).addScaledVector(s.n, .34), s.u, s.n, 1.25, 18);
        if (flag) B.cylinder(c0.clone().addScaledVector(s.n, -1.6), .09, 8.5, 6);
        B.end();
      }
      // 'porch@x/y:W' = a dark projecting entrance porch with a flat roof on square posts (BSU main building)
      for (const [pt, w0] of all('porch')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 14, hP = 4.4, dP = 3.6;
        const c0 = P(s.c.x, s.c.y, z0).addScaledVector(s.n, dP/2);
        B.begin(8, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, .5, 0)), s.u, s.n, W - .8, hP - .5, dP - .5); B.end();
        B.begin(2, bi, id); B.box(c0, s.u, s.n, W + 1.6, .5, dP + 1.6); B.end();
        B.begin(1, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, hP, 0)), s.u, s.n, W + .6, .55, dP + .6);
        const np = Math.max(2, Math.round(W/3.4)); for (let k=0;k<=np;k++) B.box(c0.clone().addScaledVector(s.u, (k/np - .5)*(W - .5)).add(new THREE.Vector3(0, .5, 0)).addScaledVector(s.n, dP/2 - .2), s.u, s.n, .45, hP - .5, .45);
        B.end();
        B.begin(6, bi, id); for (let k=0;k<np;k++) B.box(c0.clone().addScaledVector(s.u, ((k + .5)/np - .5)*(W - .5)).add(new THREE.Vector3(0, .6, 0)).addScaledVector(s.n, dP/2 - .22), s.u, s.n, (W - .5)/np - .7, hP - 1.3, .04); B.end();
      }
      // 'doorway@x/y' = a stone entrance portal with a dark door under a small pediment (National Bank)
      // 'doorway@x/y:W:H' = the same portal W metres wide and H high (defaults 5.2 and 5.6), scaled, for a slim ground-floor entrance
      // that stays under the windows of floor 2: two pilasters standing well out, a lintel and the pediment, no slab behind (Chyrvonaarmeiskaya 7, review of 30 December 2026)
      for (const [pt, w0, h0] of all('doorway')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const Wd = +w0 || 5.2, Hd = +h0 || 5.6, k = Wd/5.2, kh = Hd/5.6, c0 = P(s.c.x, s.c.y, z0).addScaledVector(s.n, .35*k);
        B.begin(1, bi, id); if (!w0) B.box(c0, s.u, s.n, Wd, Hd, .7*k); else B.box(c0.clone().add(new THREE.Vector3(0, Hd - .45, 0)), s.u, s.n, Wd, .45, .7*k); B.pediment(c0.clone().add(new THREE.Vector3(0, Hd, 0)).addScaledVector(s.n, -.35*k), s.u, s.n, 6*k, 1.5*kh, .9*k);
        for (const sx of [-1, 1]) B.box(c0.clone().addScaledVector(s.u, sx*2.3*k).addScaledVector(s.n, w0 ? .1 : .3*k), s.u, s.n, w0 ? .55 : .6*k, Hd, w0 ? .9 : .5*k);
        B.end();
        B.begin(10, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, .3*kh, 0)).addScaledVector(s.n, .36*k), s.u, s.n, 2.8*k, 4.4*kh, .06); B.end();
      }
      // 'canopy@x/y:W[:D[:N[:d]]]' = a flat concrete entrance canopy W metres wide standing D metres out (default 4) from the nearest wall
      // at ground-floor height, on N slender square piers (default 6) along its front, under a plain pale fascia; d = two glazed doors in
      // the wall behind it (Zalataya Horka 17, review of 27 December 2026)
      for (const [pt, w0, d0, n0, k0] of all('canopy')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 12, Dp = +d0 || 4, N = Math.max(2, +n0 || 6), yC = Math.max(z0 + 2.8, flY(1) - .35), Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        // c = a cantilevered canopy with no piers (House of Writers, review of 28 December 2026)
        B.begin(1, bi, id); if (!(k0 || '').includes('c')) for (let k=0;k<N;k++) B.box(Q((k/(N - 1) - .5)*(W - .8), z0, Dp - .4), s.u, s.n, .55, yC - z0, .55);
          B.box(Q(0, yC, Dp/2), s.u, s.n, W + .2, .75, Dp + .1); B.end();
        B.begin(2, bi, id); B.box(Q(0, z0, Dp/2), s.u, s.n, W + .6, .15, Dp + .4); B.end();
        if ((k0 || '').includes('d')) for (const sx of [-W/4, W/4]) frameWin(Q(sx, z0 + .15, .16), s.u, s.n, 1.6, Math.min(2.4, yC - z0 - .5), bi, id); }
      // 'pierporch@x/y:W:H:N[:fs]' = a porch W metres wide and H high standing out from the wall at the point on N square piers, under a
      // plain entablature and parapet, the doors in shade behind; 'g' a bronze group over the middle, 'f' four single bronze figures on the
      // ledge beside the porch, 's' broad stone steps down in front between side walls (the opera's entrance and stage porch, panoramas of 2023 and 2019)
      for (const [pt, w0, h0, n0, fl0] of all('pierporch')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 20, Hp = +h0 || 9, N = Math.max(2, +n0 || 6), dP = 5, fl = fl0 || '', U = new THREE.Vector3(0, 1, 0);
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(1, bi, id);
        const pw = Math.min(1.6, (W - 1.6)/(N - 1)*.45);                                           // piers never fill more than about half the bay
        for (let k=0;k<N;k++) B.box(Q((k/(N - 1) - .5)*(W - 1.6), .4, dP - .8), s.u, s.n, pw, Hp - .4, pw);
        B.box(Q(0, Hp, dP/2), s.u, s.n, W + .5, 1.5, dP + .5); B.box(Q(0, Hp + 1.5, dP/2), s.u, s.n, W - .6, 1.0, dP - .4); B.end();
        B.begin(2, bi, id); B.box(Q(0, 0, dP/2), s.u, s.n, W + .8, .4, dP + .8);
        if (fl.includes('s')) for (let k=1;k<=4;k++) B.box(Q(0, -.45*k, dP/2 + 1.3*k), s.u, s.n, W + 6 + 2.2*k, .45, dP + .8); B.end();
        B.begin(8, bi, id); B.box(Q(0, .4, .06), s.u, s.n, W - 2, Hp - .4, .08); B.end();                     // the wall behind, in shade
        B.begin(10, bi, id); for (let k=0;k<N-1;k++) B.box(Q(((k + .5)/(N - 1) - .5)*(W - 1.6), .4, .12), s.u, s.n, 1.5, 3.2, .06); B.end();   // doors
        B.begin(6, bi, id); for (let k=0;k<N-1;k++) B.box(Q(((k + .5)/(N - 1) - .5)*(W - 1.6), 4.3, .12), s.u, s.n, 1.5, Math.max(1, Hp - 5.6), .06); B.end();   // windows over them
        // a bronze figure: plinth, robe, shoulders, head (dark metal, role 4)
        const fig = (sx, yy, d, k) => { B.box(Q(sx, yy, d), s.u, s.n, 1.3*k, .3*k, 1.1*k); B.box(Q(sx, yy + .3*k, d), s.u, s.n, .85*k, 1.3*k, .7*k);
          B.box(Q(sx, yy + 1.6*k, d), s.u, s.n, 1.05*k, .75*k, .6*k); B.box(Q(sx, yy + 2.35*k, d), s.u, s.n, .42*k, .5*k, .42*k); };
        if (fl.includes('g')){ B.begin(1, bi, id); B.box(Q(0, Hp + 2.5, dP/2 - .6), s.u, s.n, 6.5, .9, 2.4); B.end();           // the group over the middle, on its base
          B.begin(4, bi, id); fig(0, Hp + 3.4, dP/2 - .6, 1.45); fig(-2.1, Hp + 3.4, dP/2 - .4, 1.05); fig(2.1, Hp + 3.4, dP/2 - .4, 1.05); B.end(); }
        if (fl.includes('f')){ B.begin(4, bi, id);                                                                                 // four single figures on the ledge, two each side of the porch
          for (const sx of [-W/2 - 9, -W/2 - 3.5, W/2 + 3.5, W/2 + 9]) fig(sx, Hp + 1.2, 1.0, 1.15); B.end();
          B.begin(1, bi, id); for (const sx of [-W/2 - 9, -W/2 - 3.5, W/2 + 3.5, W/2 + 9]) B.box(Q(sx, Hp - .2, 1.0), s.u, s.n, 1.9, 1.4, 1.7); B.end(); }
        if (fl.includes('s')){ B.begin(2, bi, id);                                                                                 // side walls of the steps
          for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + 9.5), -1.9, dP/2 + 4), s.u, s.n, 1.2, 2.6, dP + 9); B.end(); }
      }
      // 'colporch@x/y:W:H:N[:D]' = a classical porch of N round columns the full height H against the nearest wall at the point, W metres wide,
      // D deep (default 3.2): bases, shafts with a slight taper, capitals, a plain entablature and cornice, a balcony slab at half height
      // with a white balustrade between the columns, a door under a fanlight in the middle and a window over it, a low metal roof
      // (the Town Hall on Freedom Square, panoramas of 2019 and 2026 from four sides); a fifth field 't' = a one-storey porch whose roof is a balcony
      // with balusters along its edge, no slab half way up (Haradski Val 6, review of 23 December 2026)
      for (const [pt, w0, h0, n0, d0, o0] of all('colporch')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 10, Hp = +h0 || 9, N = Math.max(2, +n0 || 4), dP = +d0 || 3.2, rC = Math.min(.62, W/N*.2), yB = Hp*.47, topB = (o0 || '').includes('t');
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        const cx = (k) => (k/(N - 1) - .5)*(W - 2*rC - .5);
        B.begin(1, bi, id);
        for (let k=0;k<N;k++){ B.box(Q(cx(k), .3, dP - rC - .25), s.u, s.n, 2*rC + .45, .35, 2*rC + .45);
          B.cylinder(Q(cx(k), .65, dP - rC - .25), rC, Hp - 1.45, 12, rC*.86);
          B.box(Q(cx(k), Hp - .8, dP - rC - .25), s.u, s.n, 2*rC + .35, .3, 2*rC + .35); }
        B.box(Q(0, Hp - .5, dP/2), s.u, s.n, W + .2, 1.15, dP + .2); B.box(Q(0, Hp + .65, dP/2), s.u, s.n, W + .9, .3, dP + .9);      // entablature, cornice
        if (topB){ const yT = Hp + .8, nb = Math.max(6, Math.round(W/.32));   // 't' = a one-storey porch with the balcony on its roof: balusters along the front and sides of the cornice
          B.box(Q(0, yT + .9, dP + .2), s.u, s.n, W + .7, .14, .26); for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + .25), yT + .9, dP/2 + .2), s.u, s.n, .26, .14, dP);
          for (let j=0;j<nb;j++) B.cylinder(Q(-W/2 + (j + .5)*W/nb, yT + .15, dP + .2), .085, .75, 6, .06);
          for (const sx of [-1, 1]) for (let j=0;j<5;j++) B.cylinder(Q(sx*(W/2 + .25), yT + .15, .5 + j*(dP - .3)/5), .085, .75, 6, .06); }
        else B.box(Q(0, yB, (dP - rC)/2), s.u, s.n, W - .3, .28, dP - rC);                                                                   // balcony slab
        if (!topB) for (let k=0;k<N-1;k++){ const a0 = cx(k) + rC + .1, a1 = cx(k + 1) - rC - .1, L = a1 - a0, nb = Math.max(3, Math.round(L/.38));
          B.box(Q((a0 + a1)/2, yB + 1.0, dP - rC - .25), s.u, s.n, L, .14, .3);
          for (let j=0;j<nb;j++) B.cylinder(Q(a0 + (j + .5)*L/nb, yB + .28, dP - rC - .25), .085, .72, 6, .06); }
        B.end();
        B.begin(2, bi, id); B.box(Q(0, 0, dP/2), s.u, s.n, W + .8, .3, dP + .8); B.box(Q(0, -.25, dP/2 + .5), s.u, s.n, W + 1.6, .25, dP + 1.6); B.end();
        B.begin(3, bi, id); B.box(Q(0, Hp + .95, dP/2), s.u, s.n, W + .5, .22, dP + .5); B.box(Q(0, Hp + 1.17, dP/2 - .3), s.u, s.n, W - 1.4, .2, dP - 1.0); B.end();
        B.begin(10, bi, id); B.box(Q(0, .3, .1), s.u, s.n, 1.5, 2.7, .06); B.end();
        B.begin(6, bi, id); B.box(Q(0, 3.05, .1), s.u, s.n, 1.5, .55, .06); if (!topB) B.box(Q(0, yB + .6, .1), s.u, s.n, 1.3, 2.0, .06); B.end();
      }
      // 'housedoor@x/y' = a house door in the wall at the point: a wooden door in a light surround under a small pediment, one step up
      // (the street entrances of Kamunistychnaya 26 and 28, panoramas of 2010 and 2019)
      for (const [pt] of all('housedoor')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const c0 = P(s.c.x, s.c.y, z0).addScaledVector(s.n, .09);
        B.begin(1, bi, id); B.box(c0, s.u, s.n, 2.0, 2.9, .18); B.pediment(c0.clone().add(new THREE.Vector3(0, 2.9, 0)).addScaledVector(s.n, -.09), s.u, s.n, 2.6, .7, .45); B.end();
        B.begin(2, bi, id); B.box(c0.clone().addScaledVector(s.n, .5), s.u, s.n, 2.4, .18, .9); B.end();
        B.begin(10, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, .18, 0)).addScaledVector(s.n, .1), s.u, s.n, 1.3, 2.3, .04); B.end();
      }
      // 'quoinstrip@x/y[:W[:F]]' = a vertical strip of rusticated blocks, wide and narrow in turn, W metres wide (default 1), up the nearest
      // wall at the point from the plinth to the cornice, framing a bay the way the corner quoins frame the house; with F, only up the
      // lowest F floors (Kamunistychnaya 34, Kuibysheva 27: night review of 18 December 2026)
      for (const [pt, w0, f0] of all('quoinstrip')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 1, top = +f0 ? Math.min(eave - .8, flY(+f0) - .25) : eave - .8, bh = .44, gap = .1, d = .07;
        B.begin(1, bi, id); let k = 0;
        for (let yy = z0 + .9; yy + bh <= top; yy += bh + gap, k++) B.box(P(s.c.x, s.c.y, yy).addScaledVector(s.n, d/2), s.u, s.n, k % 2 ? W*.62 : W, bh, d);
        B.end(); }
      // 'archhood@x/y:F' = a round-headed hood (tympanum and archivolt) over the one window of floor F nearest the point, snapped to the
      // window grid of that wall, as 'archhoods' draws over whole rows (Chycherina 3, review of 20 December 2026)
      for (const [pt, f0] of all('archhood')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const F = Math.max(1, Math.min(floors, +f0 || 2));
        const nbh = Math.max(1, Math.round(s.L/(bayWs || 3.3))), bwh = s.L/nbh, kh = Math.min(nbh - 1, Math.max(0, Math.floor(s.t/bwh))), dt = (kh + .5)*bwh - s.t;
        const yA = flY(F - 1), fh = (F < floors ? flY(F) : eave - .75) - yA, yT = yA + fh*.8, r = Math.min(bwh*.24 + .2, fh*.36);
        const cc = P(s.c.x, s.c.y, yT).addScaledVector(s.u, dt).addScaledVector(s.n, .05);
        B.begin(0, bi, id); archFace(cc, s.u, s.n, r, 0, 10); B.end();
        B.begin(1, bi, id); archBand(cc.clone().addScaledVector(s.n, .02), s.u, s.n, r, r + .2, 10);
          B.box(cc.clone().addScaledVector(s.n, -.03), s.u, s.n, 2*r + .5, .14, .12); B.end(); }
      // 'eaves:D' = a deep eave standing D metres out (default .9) along every street front at the top of the wall, its soffit in shade,
      // carried on a row of small white brackets about 1.3 m apart, as under the low metal roofs of the 1930s blocks (Kruger House, Karla Marksa 21, review of 26 December 2026)
      for (const [d0] of all('eaves')){ const ED = Math.min(1.6, +d0 || .9);
        for (const ed of edges){ if (!ed.facing || ed.L < 3) continue; const c = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), Q = (sx, yy, d) => P(c.x, c.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
          B.begin(2, bi, id); B.box(Q(0, eave - .05, ED/2), ed.u, ed.n, ed.L + ED*2, .3, ED); B.end();
          B.begin(1, bi, id); const nk = Math.max(2, Math.round(ed.L/1.3)); for (let k=0; k<=nk; k++) B.box(Q(-ed.L/2 + k*ed.L/nk, eave - .5, ED*.42), ed.u, ed.n, .16, .45, ED*.84); B.end(); } }
      // 'floorband:A-B:k' = floors A to B of the wall are one unbroken band from end to end instead of separate windows (several may be given):
      // k = d: open decks, as of a multi-storey car park or the balcony rings of a tower: on every floor a dark slot over a parapet in the
      // wall colour, a thin post every six metres; k = g: one sheet of blue mirrored glass over all those floors with a frame line at every
      // floor and thin mullions; k = k: the same in black glass (Kamarouka, 29 December 2026)
      for (const fbT of [...feats].filter(f => f.startsWith('floorband:'))) for (const ed of edges){ const [, rngF, kF] = fbT.split(':'), [fa, fb] = rngF.split('-').map(Number);
        if (!ed.facing || ed.L < 2 || !(fb >= fa)) continue;                                             // short walls too: a round tower is all short walls
        const at = (d) => new THREE.Vector2().lerpVectors(ed.p, ed.q, d/ed.L), mid = at(ed.L/2);
        const yA = flY(fa - 1), yB = Math.min(flY(fb), eave - .15), Q = (yy, d) => P(mid.x, mid.y, yy).addScaledVector(ed.n, d);
        if (kF === 'd'){
          B.begin(0, bi, id); B.box(Q(yA, .04), ed.u, ed.n, ed.L - .04, yB - yA, .06); B.end();
          B.begin(4, bi, id); for (let f = fa; f <= fb; f++){ const y0 = flY(f - 1) + (flY(f) - flY(f - 1))*.46, y1 = Math.min(flY(f) - .22, eave - .3); if (y1 - y0 > .3) B.box(Q(y0, .07), ed.u, ed.n, ed.L - .5, y1 - y0, .05); } B.end();
          B.begin(0, bi, id); const np = Math.max(1, Math.round(ed.L/6)); for (let k=0; k<=np; k++){ const c2 = at(Math.min(ed.L - .25, Math.max(.25, k*ed.L/np))); B.box(P(c2.x, c2.y, yA).addScaledVector(ed.n, .1), ed.u, ed.n, .34, yB - yA, .06); } B.end();
        } else {
          B.begin(kF === 'k' ? 16 : 7, bi, id); B.box(Q(yA + .12, .05), ed.u, ed.n, ed.L - .1, yB - yA - .24, .06); B.end();
          B.begin(13, bi, id); for (let f = fa; f < fb; f++) B.box(Q(flY(f) - .05, .09), ed.u, ed.n, ed.L - .1, .1, .04);
          const nm = Math.max(1, Math.round(ed.L/2.4)); for (let k=1; k<nm; k++){ const c2 = at(k*ed.L/nm); B.box(P(c2.x, c2.y, yA + .12).addScaledVector(ed.n, .09), ed.u, ed.n, .07, yB - yA - .24, .04); } B.end();
        } }
      // 'vaults:N[:R[:O]]' = the roof is N barrel vaults side by side along the outline's longest wall, each running square to it from
      // wall to wall and O metres on past both (default .8), rising R metres over the eaves (default 2.2), in the roof colour; a
      // segmental gable in the base storeys' colour (wc2) closes each end and a pale rib marks every valley (the covered rows of the
      // Kamarouka market: long glazed vaults over lines of stalls, 29 December 2026); a fourth value 'l' turns the vaults to run along
      // the longest wall instead (one long vault over a narrow pavilion: 'vaults:1:R:O:l')
      for (const [n0, r0, o0, k0] of all('vaults')){ const NV = Math.max(1, Math.round(+n0 || 4)), RV = +r0 || 2.2, OV = o0 === undefined || o0 === '' ? .8 : +o0;
        const le = edges.reduce((m, e2) => e2.L > m.L ? e2 : m, edges[0]), lv = le.q.clone().sub(le.p).normalize(), along = (k0 || '').includes('l'), ax = along ? new THREE.Vector2(-lv.y, lv.x) : lv, bx = along ? lv : new THREE.Vector2(-lv.y, lv.x);
        let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of outer){ const a = q.dot(ax), b = q.dot(bx); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
        const wv = (a1 - a0)/NV, SG = 8, at = (a, b, h) => P(ax.x*a + bx.x*b, ax.y*a + bx.y*b, h), A3 = P(ax.x, ax.y, 0).sub(P(0, 0, 0)), B3 = P(bx.x, bx.y, 0).sub(P(0, 0, 0)), UP = new THREE.Vector3(0, 1, 0);
        const face = (p1, p2, p3, p4, nn) => { const cr = new THREE.Vector3().crossVectors(p2.clone().sub(p1), p3.clone().sub(p1)); if (cr.dot(nn) >= 0) B.quad(p1, p2, p3, p4, nn); else B.quad(p1, p4, p3, p2, nn); };
        for (let k=0; k<NV; k++){ const ac = a0 + (k + .5)*wv, rr = wv/2 - .12;
          B.begin(3, bi, id);
          for (let j=0; j<SG; j++){ const t0 = Math.PI*j/SG, t1 = Math.PI*(j + 1)/SG, tm = (t0 + t1)/2, nn = A3.clone().multiplyScalar(-Math.cos(tm)).addScaledVector(UP, Math.sin(tm)).normalize();
            const u0 = ac - rr*Math.cos(t0), u1 = ac - rr*Math.cos(t1), h0 = eave + RV*Math.sin(t0), h1 = eave + RV*Math.sin(t1);
            face(at(u0, b0 - OV, h0), at(u0, b1 + OV, h0), at(u1, b1 + OV, h1), at(u1, b0 - OV, h1), nn); }
          B.end();
          B.begin(14, bi, id);                                           // the two gables, set a little inside the ends of the vault
          for (const [bb, sg] of [[b0 - OV + .25, -1], [b1 + OV - .25, 1]]){ const nn = B3.clone().multiplyScalar(sg), c0 = at(ac, bb, eave);
            for (let j=0; j<SG; j++){ const t0 = Math.PI*j/SG, t1 = Math.PI*(j + 1)/SG, p1 = at(ac - rr*Math.cos(t0), bb, eave + RV*Math.sin(t0)), p2 = at(ac - rr*Math.cos(t1), bb, eave + RV*Math.sin(t1));
              const cr = new THREE.Vector3().crossVectors(p1.clone().sub(c0), p2.clone().sub(c0)); if (cr.dot(nn) >= 0) B.tri(c0, p1, p2, nn); else B.tri(c0, p2, p1, nn); } }
          B.end(); }
        B.begin(1, bi, id);                                              // gutters in the valleys and along the two outer edges
        for (let k=0; k<=NV; k++){ const c = at(a0 + k*wv, (b0 + b1)/2, eave - .05); B.box(c, B3.clone().normalize(), A3.clone().normalize(), b1 - b0 + 2*OV, .22, .34); }
        B.end(); }
      // 'archwin@x/y:F[:m]' = the one window of floor F nearest the point, snapped to the window grid of that wall, redrawn as a tall
      // round-arched window as 'archwins:F' draws whole rows (glazed head with bars, pale moulded surround, keystone); m = a round stucco
      // medallion over the crown instead of the keystone (arched windows in single pilastered bays, Karla Marksa 34, review of 26 December 2026)
      for (const [pt, f0, k0] of all('archwin')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const Q0 = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d); const F = Math.max(1, Math.min(floors, +f0 || 2));
        const nbh = Math.max(1, Math.round(s.L/(bayWs || 3.3))), bwh = s.L/nbh, kh = Math.min(nbh - 1, Math.max(0, Math.floor(s.t/bwh))), dt = (kh + .5)*bwh - s.t;
        const wide = (k0 || '').includes('w'), ya = flY(F - 1), hh = (F < floors ? flY(F) : eave - .75) - ya, w = wide ? Math.min(bwh*.72, 2.8) : Math.min(bwh*.5, 1.6), r = w/2, y0 = ya + hh*(wide ? .1 : .16), rise = Math.max(.6, Math.min(hh*.84 - r - .25, hh*(wide ? .5 : .62)));
        // w = a wide arched shop window in a deep arch of rusticated stones fanning round it (the side lane of Leninhradskaya 1, review of 26 December 2026)
        if (wide){ B.begin(2, bi, id); archBand(Q0(dt, y0 + rise, .05), s.u, s.n, r + .15, r + .75, 9); B.end();
          B.begin(1, bi, id); for (let q=0;q<9;q++){ const a = Math.PI*(q + .5)/9; B.box(Q0(dt + Math.cos(a)*(r + .45), y0 + rise + Math.sin(a)*(r + .45) - .04, .1), s.u, s.n, .07, .08, .04); } B.end(); }
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, dt + sx).addScaledVector(s.n, d), med = (k0 || '').includes('m');
        // f = the window itself stays rectangular: a bold white surround runs up both sides from the sill and round a half-round head
        // over it, the tympanum plain wall (Valadarskaha 3, review of 26 December 2026)
        if ((k0 || '').includes('f')){ const ww = Math.min(bwh*.5, 1.5), top = ya + hh*.8, rr = ww/2 + .25, ys = ya + hh*.12;
          B.begin(5, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(rr - .1), ys, .06), s.u, s.n, .22, top - ys, .12);
            archBand(Q(0, top, .08), s.u, s.n, rr - .2, rr + .02, 12); B.box(Q(0, ys - .14, .1), s.u, s.n, 2*rr + .3, .16, .2); B.end();
          B.begin(0, bi, id); archFace(Q(0, top, .05), s.u, s.n, rr - .2, 0, 12); B.end(); continue; }
        B.begin(1, bi, id); archFace(Q(0, y0 - .2, .03), s.u, s.n, r + .26, rise + .2); B.box(Q(0, y0 - .32, .09), s.u, s.n, w + .7, .14, .16);
          if (med) B.disc(Q(0, y0 + rise + r + .5, .1), s.u, s.n, .34, 14); else B.box(Q(0, y0 + rise + r + .02, .07), s.u, s.n, .3, .36, .1); B.end();
        B.begin(6, bi, id); archFace(Q(0, y0, .06), s.u, s.n, r, rise); B.end();
        B.begin(5, bi, id); B.box(Q(0, y0, .08), s.u, s.n, .08, rise + r*.95, .03); B.box(Q(0, y0 + rise, .08), s.u, s.n, w, .08, .03); B.box(Q(0, y0 + rise*.5, .08), s.u, s.n, w, .07, .03); B.end(); }
      // 'stairbay@x/y[:W[:k]]' = the staircase column of a post-war house, on the window bay of the nearest wall nearest the point: a
      // moulded frame W metres wide (default 2) from the ground to under the cornice, the landing windows set half a storey off the floors
      // (framed glass with crossed bars), a round rosette on the wall between each pair of them, and at its foot the entrance: a wooden
      // door under a small gabled canopy; k = n leaves out the canopy (Leninhradskaya 3, review of 29 December 2026)
      //   k = g: the 1930s kind instead, one tall glazed strip of small square panes from over the door to under the cornice, under a
      //   flat metal canopy (Leninhradskaya 5, review of 29 December 2026)
      for (const [pt, w0, k0] of all('stairbay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const nbh = Math.max(1, Math.round(s.L/(bayWs || 3.3))), bwh = s.L/nbh, kh = Math.min(nbh - 1, Math.max(0, Math.floor(s.t/bwh))), dt = (kh + .5)*bwh - s.t;
        const W = Math.min(+w0 || 2, bwh*.9), top = eave - .9, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx + dt).addScaledVector(s.n, d);
        B.begin(0, bi, id); B.box(Q(0, z0, .03), s.u, s.n, W, top - z0, .06); B.end();                         // the column's wall hides the painted windows
        B.begin(1, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(W/2 - .14), z0 + 3.2, .1), s.u, s.n, .28, top - z0 - 3.2, .1);
          B.box(Q(0, top - .3, .1), s.u, s.n, W, .3, .12); B.end();
        const ww = Math.min(1.1, W - .8), wh = Math.min(1.7, fl*.48), glz = (k0 || '').includes('g');
        if (glz){ const gw = Math.max(.8, W - .7), g0 = z0 + 3.0, g1 = top - .5;
          B.begin(5, bi, id); B.box(Q(0, g0 - .12, .07), s.u, s.n, gw + .24, g1 - g0 + .24, .04); B.end();
          B.begin(6, bi, id); B.box(Q(0, g0, .1), s.u, s.n, gw, g1 - g0, .03); B.end();
          B.begin(5, bi, id); const nv = Math.max(2, Math.round(gw/.45)); for (let q=1;q<nv;q++) B.box(Q(-gw/2 + q*gw/nv, g0, .13), s.u, s.n, .05, g1 - g0, .02);
            for (let yy = g0 + .5; yy < g1 - .1; yy += .5) B.box(Q(0, yy, .13), s.u, s.n, gw, .05, .02); B.end(); }
        for (let f=1; f<(glz ? 0 : floors); f++){ const yc = flY(f) - fl*.05; if (yc + wh/2 > top - .4) break;
          frameWin(Q(0, yc - wh/2, .08), s.u, s.n, ww, wh, bi, id);
          B.begin(5, bi, id); for (const sg of [-1, 1]) for (let q=1;q<4;q++) B.box(Q(sg*(ww/2 - ww*q/4), yc - wh/2 + wh*q/4 - .03, .13), s.u, s.n, .05, .06, .02); B.end();   // a hint of the crossed bars
          const yr = yc + fl*.5; if (f < floors - 1 && yr < top - .6){ B.begin(1, bi, id); B.disc(Q(0, yr, .14), s.u, s.n, .32, 14); B.end(); B.begin(8, bi, id); B.disc(Q(0, yr, .16), s.u, s.n, .16, 10); B.end(); } }
        const dw = Math.min(1.5, W - .5), dh = 2.4;
        B.begin(5, bi, id); B.box(Q(0, z0, .07), s.u, s.n, dw + .3, dh + .2, .05); B.end();
        B.begin(10, bi, id); B.box(Q(0, z0, .1), s.u, s.n, dw, dh, .04); B.end();
        B.begin(6, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*dw/4, z0 + dh*.45, .13), s.u, s.n, dw*.3, dh*.4, .02); B.end();
        if (glz && !(k0 || '').includes('n')){ B.begin(2, bi, id); B.box(Q(0, z0 + dh + .3, .7), s.u, s.n, dw + 1.0, .22, 1.4); B.end(); }
        else if (!(k0 || '').includes('n')){ B.begin(1, bi, id); B.box(Q(0, z0 + dh + .25, .55), s.u, s.n, dw + 1.2, .14, 1.1);
          B.pediment(Q(0, z0 + dh + .39, 0), s.u, s.n, dw + 1.3, .7, 1.15); B.end(); } }
      // 'wincol@x/y[:W[:H]]' = one column of plain framed windows W metres wide (default 1.2) and H high (default half a storey, at most
      // 1.8) on every floor of the nearest wall at the point, not snapped to the bay grid; with 'blank@x/y' on that wall it draws the few
      // windows of an end wall where they really are (Leninhradskaya 1A, review of 29 December 2026)
      for (const [pt, w0, h0] of all('wincol')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 1.2, Hh = +h0 || Math.min(1.8, fl*.5);
        for (let f=0; f<floors; f++){ const y0 = flY(f), y1 = f < floors - 1 ? flY(f + 1) : eave; if (y1 - y0 < Hh + .6) continue;
          frameWin(P(s.c.x, s.c.y, y0 + (y1 - y0 - Hh)*.55).addScaledVector(s.n, .04), s.u, s.n, W, Hh, bi, id); } }
      // 'garage@x/y[:W[:H[:N]]]' = a drive-in passage W metres wide (default 5) and H high (default 2.9) under the floor above on the nearest
      // wall: the reveal and soffit in shade, N wooden garage doors at its back (default 2), a plain lintel over it (Rumiantsava 3, review of 29 December 2026)
      for (const [pt, w0, h0, n0] of all('garage')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 5, Hg = +h0 || 2.9, N = Math.max(1, +n0 || 2);
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(8, bi, id); B.box(Q(0, 0, .03), s.u, s.n, W, Hg, .05); B.end();
        B.begin(10, bi, id); const dw = (W - .3*(N + 1))/N; for (let k=0;k<N;k++) B.box(Q(-W/2 + .3 + dw/2 + k*(dw + .3), 0, .07), s.u, s.n, dw, Hg - .35, .04); B.end();
        B.begin(5, bi, id); for (let k=0;k<N;k++) for (let q=1;q<5;q++) B.box(Q(-W/2 + .3 + dw/2 + k*(dw + .3), (Hg - .35)*q/5, .1), s.u, s.n, dw, .04, .02); B.end();
        B.begin(1, bi, id); B.box(Q(0, Hg, .08), s.u, s.n, W + .4, .35, .16); B.end(); }
      // 'strip@x/y[:W[:A[:t]]]' = a plain flat pilaster strip W metres wide (default .8) up the nearest wall at the point from floor A (default 1)
      // to the cornice, in a deeper shade of the wall, dividing a long front into sections (Karla Marksa 3, review of 20 December 2026)
      // (a fourth value may also hold w, a column of windows up the strip, see below)
      // a fourth value t draws the strip in the pale trim colour, standing a little further out (white pilaster strips on a red school, No. 45, review of 24 December 2026)
      for (const [pt, w0, a0, k0] of all('strip')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || .8, y0 = Math.max(z0 + .3, flY(Math.max(1, +a0 || 1) - 1)), y1 = eave - .75, pale = (k0 || '').includes('t');
        B.begin(pale ? 1 : 2, bi, id); B.box(P(s.c.x, s.c.y, y0).addScaledVector(s.n, .07), s.u, s.n, W, y1 - y0, .14); B.end();
        // w = a window stripe: one column of framed single windows up the strip, one per floor from floor A, with darker panels
        // between them (Zalataya Horka 3, review of 30 December 2026)
        if ((k0 || '').includes('w')){ const ww = Math.max(.5, W - .5);
          for (let f = Math.max(0, (+a0 || 1) - 1); f < floors; f++){ const ya = flY(f), yb = f < floors - 1 ? flY(f + 1) : eave - .75, hh = Math.min(1.7, (yb - ya)*.5);
            frameWin(P(s.c.x, s.c.y, ya + (yb - ya - hh)*.55).addScaledVector(s.n, .15), s.u, s.n, ww, hh, bi, id);
            if (f < floors - 1){ B.begin(8, bi, id); B.box(P(s.c.x, s.c.y, ya + (yb - ya - hh)*.55 + hh + .15).addScaledVector(s.n, .145), s.u, s.n, ww, (yb - ya) - hh - .3, .01); B.end(); } } } }
      // 'winped@x/y:F' = a small triangular pediment on a cornice ledge over the one window of floor F nearest the point, snapped to the
      // window grid of that wall; 'spandrel@x/y:W' = dark grey panels between the floors in every window column over a stretch W metres
      // wide centred on the point, set in recessed bays between the piers (Chycherina 5, Academy of Music, review of 20 December 2026)
      const snapW = (s) => { const nbw = Math.max(1, Math.round(s.L/(bayWs || 3.3))), bww = s.L/nbw; return { nbw, bww, k: Math.min(nbw - 1, Math.max(0, Math.floor(s.t/bww))) }; };
      for (const [pt, f0] of all('winped')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const F = Math.max(1, Math.min(floors, +f0 || 2));
        const { bww, k } = snapW(s), dt = (k + .5)*bww - s.t, yA = flY(F - 1), fh = (F < floors ? flY(F) : eave - .75) - yA, yT = yA + fh*.82, w = Math.min(bww*.72, 2.2);
        const cc = P(s.c.x, s.c.y, yT).addScaledVector(s.u, dt);
        B.begin(1, bi, id); B.box(cc.clone().addScaledVector(s.n, .12), s.u, s.n, w + .3, .16, .24); B.pediment(cc.clone().add(new THREE.Vector3(0, .16, 0)).addScaledVector(s.n, .02), s.u, s.n, w + .3, .55, .22); B.end(); }
      // an optional third value H gives the panels' height (default .9), centred a little under the floor line, and narrows them to the window's
      // width, flush with the wall, so the window columns read as recessed vertical bands of glass and grey panels (Chycherina 5, review of 30 December 2026)
      for (const [pt, w0, h0] of all('spandrel')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s || floors < 3) continue; const W = +w0 || 10, Hs = +h0 || 0;
        const { nbw, bww } = snapW(s), lo = s.t - W/2, hi = s.t + W/2;
        B.begin(8, bi, id);
        for (let k=0;k<nbw;k++){ const tc = (k + .5)*bww; if (tc < lo || tc > hi) continue; const dt = tc - s.t;
          for (let f=2; f<floors; f++){ const yS = Hs ? flY(f) - Hs*.5 : flY(f) - .95; B.box(P(s.c.x, s.c.y, yS).addScaledVector(s.u, dt).addScaledVector(s.n, Hs ? .012 : .03), s.u, s.n, Hs ? Math.min(1.5, bww*.42) : bww*.62, Hs || .9, Hs ? .015 : .04); } }
        B.end(); }
      // 'gate@x/y[:W[:H]]' = a tall double metal gate W wide and H high (default 3 by 4.2) in a plain stone surround: dark painted
      // panelled leaves with a gilt medallion on each and a gilt rail along the top (Haradski Val 2, night review of 17 December 2026)
      for (const [pt, w0, h0] of all('gate')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const gw = +w0 || 3, gh2 = +h0 || 4.2;
        const C = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(1, bi, id); B.box(C(0, 0, .12), s.u, s.n, gw + 1.1, gh2 + .55, .24); B.end();
        B.begin(8, bi, id); B.box(C(0, 0, .25), s.u, s.n, gw, gh2, .04); B.end();
        B.begin(4, bi, id); for (const sx of [-1, 1]){ B.box(C(sx*gw/4, .05, .28), s.u, s.n, gw/2 - .08, gh2 - .1, .05);
          for (const fy of [.08, .55]) B.box(C(sx*gw/4, gh2*fy, .32), s.u, s.n, gw/2 - .45, gh2*.34, .04); } B.end();
        B.begin(11, bi, id);
        for (const sx of [-1, 1]){ const mc = C(sx*gw/4, gh2*.6, .37), r = Math.min(gw*.13, .42);
          for (let q=0;q<12;q++){ const a0 = 2*Math.PI*q/12, a1 = 2*Math.PI*(q+1)/12;
            B.tri(mc, mc.clone().addScaledVector(s.u, Math.cos(a0)*r).add(new THREE.Vector3(0, Math.sin(a0)*r, 0)), mc.clone().addScaledVector(s.u, Math.cos(a1)*r).add(new THREE.Vector3(0, Math.sin(a1)*r, 0)), s.n.clone()); }
          B.box(C(sx*gw/4, gh2*.36, .36), s.u, s.n, gw/2 - .6, .1, .04); }
        B.box(C(0, gh2 - .32, .36), s.u, s.n, gw - .2, .12, .05); B.box(C(0, .05, .36), s.u, s.n, .08, gh2 - .4, .04);
        B.end(); }
      // 'entrance@x/y[:W[:H[:opts]]]' = a plain ground-floor entrance W metres wide (default 3.2) in the nearest wall: a glazed double door
      // under a flat canopy slab at H metres (default 3); opts: r = the entrance section faced in dark red, b = the canopy in the roof colour
      // instead of dark red, g = a glazed canopy on metal brackets (Muliavina 7 and Karla Marksa 24, review of 25 December 2026)
      for (const [pt, w0, h0, k0] of all('entrance')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 3.2, Hc = +h0 || 3, k = k0 || '';
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        if (k.includes('r')){ B.begin(12, bi, id); B.box(Q(0, 0, .05), s.u, s.n, W, Hc + .2, .1); B.end(); }
        const dw = Math.min(1.8, W*.6), dh = Math.min(2.4, Hc - .4);
        B.begin(10, bi, id); B.box(Q(0, 0, .12), s.u, s.n, dw + .2, dh + .1, .04); B.end();
        B.begin(6, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*dw/4, .3, .15), s.u, s.n, dw*.38, dh - .5, .02); B.end();
        B.begin(k.includes('g') ? 6 : k.includes('b') ? 3 : 12, bi, id); B.box(Q(0, Hc, .7), s.u, s.n, W + .5, .22, 1.4); B.end();
        if (k.includes('g')){ B.begin(4, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + .2), Hc + .1, .9), s.u, s.n, .06, .5, 1.6); B.end(); }   // g: a glazed canopy on slim metal brackets
      }
      // 'tallarch@x/y:W:A-B[:b]' = a tall round-headed surround W metres wide (default 2.6) spanning floors A to B (default 2-3) on the
      // nearest wall: a moulded archivolt on jambs round a panel that hides the painted windows, a framed window on each floor inside and
      // an arched one on floor B; b = a balcony on floor B inside the arch (Masherava 4, review of 25 December 2026)
      for (const [pt, w0, rng, k0] of all('tallarch')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 2.6, [fa, fb] = (rng || '2-3').split('-').map(Number), Fa = Math.max(1, fa) - 1, Fb = Math.min(floors, Math.max(fa, fb)) - 1;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), y0 = flY(Fa) + .1, yT = (Fb < floors - 1 ? flY(Fb + 1) : eave - .8) - .15, r = W/2, rise = Math.max(.5, yT - r - y0);
        B.begin(0, bi, id); archFace(Q(0, y0, .05), s.u, s.n, r, rise); B.end();
        B.begin(1, bi, id); archBand(Q(0, y0 + rise, .09), s.u, s.n, r, r + .35, 14);
          for (const sx of [-1, 1]) B.box(Q(sx*(r + .17), y0 - .1, .09), s.u, s.n, .34, rise + .1, .1);
          B.box(Q(0, y0 - .25, .1), s.u, s.n, W + .9, .2, .16); B.end();
        for (let f = Fa; f <= Fb; f++){ const fy = flY(f), fh = (f < floors - 1 ? flY(f + 1) : eave - .8) - fy;
          if (f === Fb){ const r2 = Math.min(W*.3, .8), ya = fy + fh*.14, rise2 = Math.max(.4, Math.min(yT - r2 - .2, fy + fh*.86) - r2 - ya);
            B.begin(5, bi, id); archFace(Q(0, ya - .08, .08), s.u, s.n, r2 + .1, rise2 + .08); B.end();
            B.begin(6, bi, id); archFace(Q(0, ya, .1), s.u, s.n, r2, rise2); B.end();
            B.begin(5, bi, id); B.box(Q(0, ya, .12), s.u, s.n, .07, rise2 + r2*.9, .02); B.box(Q(0, ya + rise2, .12), s.u, s.n, 2*r2, .07, .02); B.end(); }
          else frameWin(Q(0, fy + fh*.22, .1), s.u, s.n, Math.min(1.3, W*.46), fh*.52, bi, id); }
        if ((k0 || '').includes('b')){ const yb = flY(Fb), bw = Math.min(W*.9, 2.6); inst.balcony.push([s.c.x, s.c.y, yb, s.u, s.n, bw, bi]); inst.rail.push([s.c.x, s.c.y, yb + .12, s.u, s.n, bw, bi]); } }
      // 'relief@x/y:F[:W]' = a sculpted stucco surround round the window of floor F nearest the point: a raised panel W metres wide
      // (default 3.2) in white, scrolls curling up each side, a crest on top and a hanging garland under the sill
      // (Karla Marksa 16, review of 25 December 2026)
      for (const [pt, f0, w0] of all('relief')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const F = Math.max(1, Math.min(floors, +f0 || 3)) - 1, W = +w0 || 3.2;
        const y0 = flY(F), fh = (F < floors - 1 ? flY(F + 1) : eave - .8) - y0, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        const wW = Math.min(1.4, W*.4), wH = fh*.52, wy = y0 + fh*.24;
        B.begin(5, bi, id);
        for (const sx of [-1, 1]){ B.box(Q(sx*(wW/2 + .4), wy - .4, .1), s.u, s.n, .6, wH + .8, .2);                 // jambs
          for (let k=0; k<3; k++) B.disc(Q(sx*(wW/2 + .95 + k*.15), wy + wH*(.1 + k*.4), .22), s.u, s.n, .45 - k*.08, 12); }   // scrolls
        B.box(Q(0, wy + wH + .05, .1), s.u, s.n, wW + 1.4, .3, .2); B.pediment(Q(0, wy + wH + .35, .1), s.u, s.n, wW + 1.0, .7, .2);   // crest
        B.disc(Q(0, wy + wH + .7, .22), s.u, s.n, .28, 12);
        B.box(Q(0, wy - .55, .1), s.u, s.n, wW + .6, .2, .2); for (const sx of [-.3, 0, .3]) B.disc(Q(sx*wW, wy - .75, .18), s.u, s.n, .18, 10);   // garland under the sill
        B.end();
        frameWin(Q(0, wy, .12), s.u, s.n, wW, wH, bi, id); }
      // 'gableporch@x/y:W:H' = a small projecting entrance porch, W metres wide and H high, under its own gabled roof (wooden houses)
      for (const [pt, w0, h0] of all('gableporch')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 3.2, Hh = +h0 || 2.8, dP = 1.6;
        const c0 = P(s.c.x, s.c.y, z0).addScaledVector(s.n, dP/2);
        B.begin(0, bi, id); B.box(c0, s.u, s.n, W, Hh, dP); B.end();
        B.begin(1, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, Hh, 0)), s.u, s.n, W + .4, .16, dP + .3);
        for (const sx of [-1, 1]) B.box(c0.clone().addScaledVector(s.u, sx*(W/2 - .12)).addScaledVector(s.n, dP/2), s.u, s.n, .24, Hh, .12);
        B.end();
        B.begin(3, bi, id); B.pediment(P(s.c.x, s.c.y, z0 + Hh + .16), s.u, s.n, W + .6, W*.34, dP + .35); B.end();
        B.begin(10, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, .15, 0)).addScaledVector(s.n, dP/2 + .02), s.u, s.n, 1.1, Math.min(2.1, Hh - .5), .05); B.end();
      }
      /* 'cornerset@x/y[:F[:K[:W]]]' = the corner of the 1950s Victory Square houses as one composition, on the cut corner whose
         face is nearest the data point (cut the outline's corner in the data first): two tall arches side by side with a
         carved shield over the pier between them, a stone balustrade, and an open loggia of free-standing columns from
         floor F (default: the top two floors) up to the cornice; when the loggia starts on floor 4 or higher, the floor
         under it stands forward with deep square openings. On top, centred over the corner, a square turret W metres wide:
         K 'p' (default) a small stage with a pediment on each side and a spire (Nos. 31, 34), K 'o' a wider stage with a
         round window in each side, pinnacles on its corners and a pyramid roof with a spire (Nos. 35, 38). From the review of 17 December 2026. */
      for (const [pt, f0, k0, w0] of all('cornerset')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const L = s.L, F = Math.min(floors, Math.max(3, +f0 || floors - 1)), block = F >= 4, yL = flY(F - 1), yO = block ? flY(F - 2) : yL, yA = block ? flY(2) - .35 : yL - 1.3, yT = eave - .75;
        const Pt = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        // plain wall over the painted windows of the cut face, up to the loggia
        B.begin(0, bi, id); B.box(Pt(0, 0, .05), s.u, s.n, L - .1, yL - z0, .1); B.end();
        // two arches side by side, a stone shield over the pier between them, granite steps
        const aw = Math.min(3.2, (L - 2.2)/2), r = aw/2, rise = yA - z0 - r, ax = aw/2 + .7;
        for (const sx of [-1, 1]){
          B.begin(1, bi, id); archBand(Pt(sx*ax, rise, .16), s.u, s.n, r, r + .45, 12);
          for (const sy of [-1, 1]) B.box(Pt(sx*ax + sy*(r + .22), .5, .1), s.u, s.n, .45, rise - .5, .2);
          B.end();
          doorArch(Pt(sx*ax, .5, .12), s.u, s.n, r, rise - .5, bi, id); }
        B.begin(1, bi, id); B.box(Pt(0, yA - z0 - .2, .12), s.u, s.n, 1.3, 1.8, .3); B.disc(Pt(0, yA - z0 + 2.1, .3), s.u, s.n, .75, 12); B.end();
        B.begin(2, bi, id); B.box(Pt(0, 0, .9), s.u, s.n, 2*ax + aw + 1.4, .5, 1.8); B.end();
        if (block){   // the floor below the loggia: a block standing forward with deep square openings
          const nO = Math.max(2, Math.round(L/2.8)), ow = (L - .9)/nO;
          B.begin(0, bi, id); B.box(Pt(0, yO - z0, .45), s.u, s.n, L + .5, yL - yO, .9); B.end();
          for (let k=0;k<nO;k++) recess(Pt((k - (nO-1)/2)*ow, yO - z0 + .45, .91), s.u, s.n, ow - .75, yL - yO - 1.0, bi, id); }
        // balustrade, then the column loggia up to the cornice
        B.begin(1, bi, id); B.box(Pt(0, yL - z0, .55), s.u, s.n, L + .8, .3, 1.1); B.end();
        { const e0 = Pt(-(L/2 + .3), 0, 1.0), e1 = Pt(L/2 + .3, 0, 1.0); balRuns.push([e0.x, -e0.z, e1.x, -e1.z, yL + .3, 1.0, bi]); }
        recessWall(Pt(0, yL - z0 + .3, .06), s.u, s.n, L - .2, yT - yL - .3, fl, bi, id);
        const nC = Math.max(3, Math.round(L/2.4) + 1);
        for (let k=0;k<nC;k++){ const sx = (k/(nC - 1) - .5)*(L - .8); inst.column.push([Pt(sx, yL - z0 + .3, .75), yT - yL - 1.0, .3, bi]); }
        B.begin(1, bi, id); B.box(Pt(0, yT - z0 - .75, .5), s.u, s.n, L + .4, .75, 1.0);
        for (const sx of [-1, 1]) B.box(Pt(sx*(L/2 - .1), yL - z0 + .3, .25), s.u, s.n, .6, yT - yL - .3, .5);
        B.end();
        // the turret on the roof, centred over the corner
        const oc = k0 === 'o', W = +w0 || (oc ? Math.min(7, L - .6) : 4.6), SH = oc ? 4.6 : 3.4;
        const c0 = P(s.c.x, s.c.y, eave).addScaledVector(s.n, -(W/2 + .6)), lift = (yy) => c0.clone().add(new THREE.Vector3(0, yy, 0));
        const sides = [[s.n, 1], [s.n, -1], [s.u, 1], [s.u, -1]];
        B.begin(1, bi, id); B.box(c0, s.u, s.n, W + .5, .7, W + .5); B.end();
        B.begin(0, bi, id); B.box(lift(.7), s.u, s.n, W, SH, W); B.end();
        B.begin(5, bi, id); for (const a of [-1, 1]) for (const b2 of [-1, 1]) B.box(lift(.7).addScaledVector(s.u, a*(W/2 - .25)).addScaledVector(s.n, b2*(W/2 - .25)), s.u, s.n, .6, SH, .6); B.end();
        if (oc){ const ro = Math.min(1.1, W*.17);   // a round window in a pale square panel on each side, drawn with the shared builder
          for (const [ax2, sg] of sides){ const side = ax2 === s.n ? s.u : s.n, nn = ax2.clone().multiplyScalar(sg), cc = lift(.7 + SH*.5).addScaledVector(ax2, sg*W/2);
            B.begin(5, bi, id); B.box(cc.clone().add(new THREE.Vector3(0, -ro - .35, 0)), side, nn, 2*ro + .9, 2*ro + .7, .1); B.end();
            B.begin(1, bi, id); B.disc(cc.clone().addScaledVector(nn, .07), side, nn, ro + .25, 16); B.end();
            B.begin(6, bi, id); B.disc(cc.clone().addScaledVector(nn, .09), side, nn, ro, 16); B.end(); } }
        else { B.begin(6, bi, id); for (const [ax2, sg] of sides){ const side = ax2 === s.n ? s.u : s.n;
          B.box(lift(1.3).addScaledVector(ax2, sg*(W/2 + .02)), side, ax2.clone().multiplyScalar(sg), W*.34, SH - 1.4, .04); } B.end(); }
        B.begin(1, bi, id); B.box(lift(.7 + SH), s.u, s.n, W + .6, .4, W + .6);
        if (oc){ B.box(lift(1.1 + SH), s.u, s.n, W - .4, .8, W - .4);
          for (const a of [-1, 1]) for (const b2 of [-1, 1]){ const q = lift(1.1 + SH).addScaledVector(s.u, a*(W/2 - .1)).addScaledVector(s.n, b2*(W/2 - .1));
            B.box(q, s.u, s.n, .5, .6, .5); B.cylinder(q.clone().add(new THREE.Vector3(0, .6, 0)), .22, 1.4, 6, .03); } }
        else for (const [ax2, sg] of sides){ const side = ax2 === s.n ? s.u : s.n;
          B.pediment(lift(1.1 + SH).addScaledVector(ax2, sg*(W/2 - .3)), side, ax2.clone().multiplyScalar(sg), W + .2, 1.1, .3); }
        B.end();
        B.begin(3, bi, id); B.cone(lift((oc ? 1.9 : 1.1) + SH), oc ? W*.42 : W*.5, oc ? 2.8 : 2.2, 4); B.end();
        B.begin(4, bi, id); B.cylinder(lift((oc ? 4.7 : 3.3) + SH), .08, oc ? 2.2 : 2.6, 5, .02); B.end();
      }
      /* from the building review of 17 December 2026 (Jubilee House, No. 26):
         'onion@x/y:R:H' = a round tower of radius R centred on the data point, rising H metres above the eaves, with a cornice,
         a drum, a dark onion dome and a cross on top; a few narrow arched windows run round its upper part.
         'gablebay@x/y:W:D' = a white bay W metres wide standing D metres forward of the nearest wall, from the ground to above
         the eaves, ending in a rounded gable, with an arched window on each upper floor and an arched doorway at its foot. */
      // 'onion@x/y:R:H:d' = the same tower with a plain round dome and a short finial instead of the onion and cross (Savetskaya 19)
      // options in the fourth field: 'w' = a framed window on every floor of the tower all the way round, in place of the narrow slits;
      // a fifth field F+F = a balcony on those floors on the tower's outward face (Savetskaya 19, review of 27 December 2026)
      for (const [pt, r0, h0, k0, b0] of all('onion')){ const [x, y] = xy(pt), R = +r0 || 2.6, Ht = eave + (+h0 || 3), c0 = P(x, y, z0), plain = (k0 || '').includes('d'), wv = (k0 || '').includes('w');
        B.begin(0, bi, id); B.cylinder(c0, R, Ht - z0, 16); B.end();
        B.begin(1, bi, id); B.cylinder(P(x, y, Ht), R + .3, .45, 16); B.cylinder(P(x, y, z0), R + .2, .9, 16); B.end();
        if (wv){ const nw = Math.max(5, Math.round(R*2.6));
          for (let f=0; f<floors; f++){ const fa = f ? flY(f) : z0, fb = f < floors - 1 ? flY(f+1) : eave - .6, fh = fb - fa, yy = fa + fh*(f ? .22 : .3), hh = fh*(f ? .52 : .45);
            for (let k=0;k<nw;k++){ const a = (k + .5)/nw*Math.PI*2, nn = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), uu = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
              B.begin(5, bi, id); B.box(P(x, y, yy - .15).addScaledVector(nn, R + .01), uu, nn, 1.25, hh + .3, .08); B.end();
              B.begin(6, bi, id); B.box(P(x, y, yy).addScaledVector(nn, R + .05), uu, nn, .95, hh, .08); B.end(); } } }
        else { B.begin(6, bi, id);
        for (let k=0;k<6;k++){ const a = k/6*Math.PI*2, nn = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), uu = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
          for (const yy of [eave - 2.6, Math.max(z0 + 2.5, eave - 6.6)]) B.box(P(x, y, yy).addScaledVector(nn, R + .02), uu, nn, .7, 1.7, .08); }
        B.end(); }
        if (b0){ let cx = 0, cy = 0; for (const q of outer){ cx += q.x; cy += q.y; } cx /= outer.length; cy /= outer.length;
          let dx = x - cx, dy = y - cy; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          const n3 = new THREE.Vector3(dx, 0, -dy), u3 = new THREE.Vector3(-dy, 0, -dx);
          for (const fF of b0.split('+').map(Number)) if (fF >= 2 && fF <= floors){ const zb = flY(fF - 1);
            inst.balcony.push([x + dx*R, y + dy*R, zb, u3, n3, Math.min(2.6, R*1.1), bi]); inst.rail.push([x + dx*R, y + dy*R, zb + .12, u3, n3, Math.min(2.6, R*1.1), bi]); } }
        const Rd = plain ? R*.9 : R*.62, d0 = Ht + .45;
        B.begin(0, bi, id); B.cylinder(P(x, y, d0), Rd, plain ? .6 : 1.4, 14); B.end();
        // onion: a lathe of rings bulging out past the drum and drawing to a point
        const prof = plain ? [[1.25, 0], [1.2, .2], [1.05, .4], [.8, .58], [.45, .7], [0, .76]] : [[.9, 0], [1.18, .28], [1.2, .5], [1.0, .72], [.55, .9], [.18, 1.02], [0, 1.12]], hD = Rd*(plain ? 1.6 : 2.4), base = d0 + (plain ? .6 : 1.4);
        B.begin(plain ? 3 : 4, bi, id);
        for (let j=0;j<prof.length-1;j++) for (let k=0;k<16;k++){ const a0 = k/16*Math.PI*2, a1 = (k+1)/16*Math.PI*2;
          const Q = (p, a) => P(x, y, base + p[1]*hD).add(new THREE.Vector3(Math.cos(a)*p[0]*Rd, 0, Math.sin(a)*p[0]*Rd));
          B.quad(Q(prof[j], a0), Q(prof[j+1], a0), Q(prof[j+1], a1), Q(prof[j], a1)); }
        const top = base + prof[prof.length-1][1]*hD, ux = new THREE.Vector3(1, 0, 0), nz = new THREE.Vector3(0, 0, 1);
        if (plain) B.cylinder(P(x, y, top), .12, 1.4, 6, .03);
        else { B.box(P(x, y, top), ux, nz, .14, 2.0, .14); B.box(P(x, y, top + 1.25), ux, nz, 1.0, .14, .14); B.box(P(x, y, top + .55), ux, nz, .6, .12, .14); }
        B.end();
      }
      for (const [pt, w0, d0] of all('gablebay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 5, Dp = +d0 || .8, r = W/2;
        const Pt = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), Hb = eave - z0;
        B.begin(5, bi, id); B.box(Pt(0, 0, Dp/2), s.u, s.n, W, Hb + .3, Dp);
        for (let k=0;k<12;k++){ const a0 = Math.PI*k/12, a1 = Math.PI*(k+1)/12;   // rounded gable over the eaves, front and back faces
          for (const d of [Dp, .02]) B.tri(Pt(0, Hb + .3, d), Pt(Math.cos(a0)*r, Hb + .3 + Math.sin(a0)*r*.8, d), Pt(Math.cos(a1)*r, Hb + .3 + Math.sin(a1)*r*.8, d), s.n.clone().multiplyScalar(d > .1 ? 1 : -1)); }
        B.end();
        B.begin(1, bi, id); archBand(Pt(0, Hb + .3, Dp + .02), s.u, s.n, r - .05, r + .2, 12);
        for (const sx of [-1, 1]) B.box(Pt(sx*(r - .15), 0, Dp + .08), s.u, s.n, .3, Hb + .3, .16);
        B.cylinder(Pt(0, Hb + .3 + r*.8, Dp/2), .14, 1.1, 6, .04); B.end();
        const ww = Math.min(1.5, W*.3), win = (y0, hh, role) => { const rr = ww/2, rise = hh - rr;
          B.begin(role, bi, id); B.quad(Pt(-rr, y0, Dp + .03), Pt(rr, y0, Dp + .03), Pt(rr, y0 + rise, Dp + .03), Pt(-rr, y0 + rise, Dp + .03), s.n.clone());
          for (let k=0;k<10;k++){ const a0 = Math.PI*k/10, a1 = Math.PI*(k+1)/10; B.tri(Pt(0, y0 + rise, Dp + .03), Pt(Math.cos(a0)*rr, y0 + rise + Math.sin(a0)*rr, Dp + .03), Pt(Math.cos(a1)*rr, y0 + rise + Math.sin(a1)*rr, Dp + .03), s.n.clone()); }
          B.end(); };
        { const hh = Math.min(3.2, flY(1) - z0 - 1.3), rr = ww/2; doorArch(Pt(0, .9, Dp + .03), s.u, s.n, rr, hh - rr, bi, id); }
        for (let f=1; f<floors; f++){ const fh = (f < floors - 1 ? flY(f+1) : eave) - flY(f); win(flY(f) - z0 + fh*.2, fh*.6, 6); }
        win(Hb + .5, Math.min(1.6, r*.6), 6);
      }
      // 'archrecess@x/y:W:A-B[:N]' = the nearest wall is set back in shade over a stretch W metres wide on floors A to B (behind a
      // colonnade, say), with N tall round-arched windows in it (default 3), glazed with glazing bars in pale frames, the middle one
      // paired when N is even; it covers the painted windows there (Gorky Theatre, review of 23 December 2026)
      for (const [pt, w0, rng, n0] of all('archrecess')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 10, [fa, fb] = (rng || '2-3').split('-').map(Number), y0 = flY(Math.max(1, fa) - 1) + .1, y1 = Math.min(flY(fb), eave - .8), N = Math.max(1, +n0 || 3);
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(8, bi, id); B.box(Q(0, y0, .02), s.u, s.n, W, y1 - y0, .04); B.end();
        const bw = W/N, ww = Math.min(1.8, bw*.5), r = ww/2, wy = y0 + (y1 - y0)*.18, rise = Math.max(.8, (y1 - y0)*.62 - r);
        for (let k=0;k<N;k++){ const sx = (k - (N-1)/2)*bw;
          B.begin(1, bi, id); archFace(Q(sx, wy - .2, .05), s.u, s.n, r + .22, rise + .2); B.end();
          B.begin(6, bi, id); archFace(Q(sx, wy, .08), s.u, s.n, r, rise); B.end();
          B.begin(1, bi, id); B.box(Q(sx, wy, .1), s.u, s.n, .08, rise + r*.95, .03); B.box(Q(sx, wy + rise, .1), s.u, s.n, ww, .08, .03); B.box(Q(sx, wy + rise*.5, .1), s.u, s.n, ww, .07, .03); B.end(); } }
      // 'backgable@x/y:W:H:D[:R]' = a second gable wall W metres wide standing D metres behind the nearest wall, rising R metres above the
      // eaves (default 1.6) to a pediment H metres high, so the front shows two stepped gables (Gorky Theatre, review of 23 December 2026)
      for (const [pt, w0, h0, d0, r0] of all('backgable')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 10, Hg = +h0 || 3, Dd = +d0 || 4, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), Hw = +r0 || 1.6;
        B.begin(0, bi, id); B.box(Q(0, eave - .3, -Dd - 1), s.u, s.n, W, Hw + .3, 2); B.end();
        B.begin(1, bi, id); B.box(Q(0, eave + Hw, -Dd - .9), s.u, s.n, W + .5, .4, 2.2);
          B.pediment(Q(0, eave + Hw + .4, -Dd - 2), s.u, s.n, W + .5, Hg, 2.2); B.end(); }
      // 'colloggia@x/y:A-B[:N]' = the nearest wall is an open loggia on floors A to B: a dark recess behind N free-standing
      // columns (default 2 between the end piers), a slab and railing at each floor and an entablature on top (No. 27, review of 17 December 2026)
      for (const [pt, rng, n0] of all('colloggia')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const [fa, fb] = (rng || '2-4').split('-').map(Number), y0 = flY(fa - 1), y1 = Math.min(flY(fb), eave - .8), L = s.L, nC = +n0 || 2;
        const mid = (() => { const best = edges.filter(e => e.L >= 1).map(e => { const d = new THREE.Vector2().subVectors(e.q, e.p).divideScalar(e.L), t = THREE.MathUtils.clamp(new THREE.Vector2(x, y).sub(e.p).dot(d), 0, e.L);
          return { e, dist: e.p.clone().addScaledVector(d, t).distanceTo(new THREE.Vector2(x, y)) }; }).sort((a, b2) => a.dist - b2.dist)[0].e; return new THREE.Vector2().lerpVectors(best.p, best.q, .5); })();
        const Pt = (sx, yy, d) => P(mid.x, mid.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        recessWall(Pt(0, y0, .04), s.u, s.n, L - 1.2, y1 - y0, fl, bi, id);
        B.begin(1, bi, id);
        for (const sx of [-1, 1]) B.box(Pt(sx*(L/2 - .3), y0, .3), s.u, s.n, .6, y1 - y0, .6);
        B.box(Pt(0, y1 - .6, .35), s.u, s.n, L, .6, .7);
        for (let f = fa; f < fb; f++) B.box(Pt(0, flY(f) - .1, .3), s.u, s.n, L - 1.2, .25, .6);
        B.end();
        for (let k=0;k<nC;k++){ const sx = ((k + 1)/(nC + 1) - .5)*(L - 1.2); inst.column.push([Pt(sx, y0 + .1, .6), y1 - y0 - .8, .28, bi]); }
        for (let f = fa; f < fb; f++){ const c2 = new THREE.Vector2(mid.x, mid.y).addScaledVector(new THREE.Vector2(s.n.x, -s.n.z), .5);
          inst.rail.push([c2.x, c2.y, flY(f) + .15, s.u, s.n, L - 1.4, bi]); }
      }
      // 'glasscorner@x/y:R[:H]' = a rounded corner (the run of outline points within R metres of the point) is one glass curtain wall from
      // the plinth to the eaves, in grey frames with a band at every floor; H > 0 carries the glass on as a glazed top storey H metres high
      // over the curve, closed behind along the chord (the glazed rotunda of the Minsk factory-kitchen, Sviardlova 2, review of 26 December 2026)
      //   a fourth value A starts the glass at floor A, the floors under it in the wall; with H > 0 a band of the wall caps the glazed top
      for (const [pt, r0, h0, a0] of all('glasscorner')){ const [x, y] = xy(pt), R = +r0 || 8, Hx = Math.max(0, +h0 || 0), X = new THREE.Vector2(x, y), GA = Math.max(1, +a0 || 1);
        const near = outer.map(v => v.distanceTo(X) <= R); let st = -1;
        for (let i=0;i<n;i++) if (near[i] && !near[(i + n - 1) % n]){ st = i; break; }
        if (st < 0) continue;
        const idx = []; for (let i=st; near[i % n] && idx.length < n; i++) idx.push(i % n);
        if (idx.length < 2) continue;
        const top = eave + Hx - (Hx > 0 ? .7 : 0), yb = GA > 1 ? flY(GA - 1) + .1 : z0 + .35;
        for (let j=0;j<idx.length-1;j++){ const ed = edges[idx[j]]; if (ed.L < .2) continue;
          const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), nn = ed.n.clone(); if (insideR(mid.x + nn.x, mid.y - nn.z)) nn.negate();
          const Q = (sx, yy, d) => P(mid.x, mid.y, yy).addScaledVector(ed.u, sx).addScaledVector(nn, d);
          B.begin(6, bi, id); B.box(Q(0, yb, .06), ed.u, nn, ed.L + .04, top - yb, .04); B.end();
          B.begin(2, bi, id); for (const sx of [-ed.L/2, 0]) B.box(Q(sx, yb, .1), ed.u, nn, .1, top - yb, .06);
            for (let f=0; ; f++){ const yy = f ? flY(f) : yb; if (yy > top - .2) break; B.box(Q(0, yy - .06, .1), ed.u, nn, ed.L + .05, .14, .06); }
            B.box(Q(0, top - .1, .1), ed.u, nn, ed.L + .1, .25, .1); B.end();
          if (Hx > 0){ B.begin(0, bi, id); B.box(Q(0, top, .04), ed.u, nn, ed.L + .06, .7, .12); B.end(); } }
        if (Hx > 0){ const a = outer[idx[0]], b = outer[idx[idx.length - 1]], cm = new THREE.Vector2().lerpVectors(a, b, .5);
          B.begin(1, bi, id); for (let j=0;j<idx.length-1;j++){ const p1 = outer[idx[j]], p2 = outer[idx[j+1]]; B.tri(P(cm.x, cm.y, top + .7), P(p1.x, p1.y, top + .7), P(p2.x, p2.y, top + .7), up.clone()); B.tri(P(cm.x, cm.y, top + .7), P(p2.x, p2.y, top + .7), P(p1.x, p1.y, top + .7), up.clone()); } B.end();
          const L = a.distanceTo(b), u2 = new THREE.Vector3(b.x - a.x, 0, -(b.y - a.y)).normalize(), n2 = new THREE.Vector3(u2.z, 0, -u2.x);
          B.begin(6, bi, id); B.box(P(cm.x, cm.y, eave - .2), u2, n2, L, Hx + .2, .3); B.end(); } }
      // 'rooftents@x/y:W[:N]' = a roof terrace along W metres of the nearest wall, set back 2.5 m behind a glass railing, under a row of N dark
      // umbrella canopies on posts (the roof café of the factory-kitchen, Sviardlova 2, review of 26 December 2026)
      for (const [pt, w0, n0] of all('rooftents')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 20, N = Math.max(1, +n0 || Math.round(W/4.6)), cw = W/N;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(6, bi, id); B.box(Q(0, eave, -1.2), s.u, s.n, W, 1.05, .05); B.end();
        B.begin(4, bi, id); B.box(Q(0, eave + 1.05, -1.2), s.u, s.n, W, .06, .08);
          for (let k=0;k<N;k++) B.box(Q((k + .5)*cw - W/2, eave, -3.2), s.u, s.n, .14, 3.0, .14); B.end();
        B.begin(10, bi, id);
        for (let k=0;k<N;k++){ const c = Q((k + .5)*cw - W/2, eave + 3.0, -3.2), h2 = cw*.5, apex = c.clone().add(new THREE.Vector3(0, .9, 0));
          const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(s.u, a*h2).addScaledVector(s.n, b*h2));
          for (let i=0;i<4;i++){ const a = cs[i], b = cs[(i + 1) % 4], nrm = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(apex, a)).normalize();
            B.tri(a, b, apex, nrm); B.tri(b, a, apex, nrm.clone().negate()); } }
        B.end(); }
      // 'flank@x/y:F:G[:k]' = a pair of stucco ornaments on floor F, one each side of the window nearest the point, G metres apart:
      // k = r a round medallion in a moulded ring (default), n = a tall round-headed relief panel (Zakharava 24, review of 26 December 2026)
      for (const [pt, f0, g0, k0] of all('flank')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const F = Math.max(1, Math.min(floors, +f0 || 3)), G = +g0 || 3, kind = k0 || 'r';
        const ya = flY(F - 1), hh = (F < floors ? flY(F) : eave - .75) - ya, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        for (const sx of [-G/2, G/2]){
          if (kind === 'n'){ const w = Math.min(1.1, G*.28), rise = hh*.5; B.begin(1, bi, id); archFace(Q(sx, ya + hh*.15, .04), s.u, s.n, w/2 + .12, rise, 10); B.end();
            B.begin(0, bi, id); archFace(Q(sx, ya + hh*.15 + .1, .07), s.u, s.n, w/2 - .02, rise - .1, 10); B.end();
            B.begin(1, bi, id); B.disc(Q(sx, ya + hh*.15 + rise*.55, .1), s.u, s.n, w*.28, 10); B.end(); }
          else { const rr = Math.min(.7, hh*.2); B.begin(1, bi, id); B.disc(Q(sx, ya + hh*.55, .05), s.u, s.n, rr, 16); B.end();
            B.begin(0, bi, id); B.disc(Q(sx, ya + hh*.55, .08), s.u, s.n, rr*.72, 16); B.end(); B.begin(1, bi, id); B.disc(Q(sx, ya + hh*.55, .1), s.u, s.n, rr*.35, 10); B.end(); } } }
      // 'brickbands' = horizontal bands of red brick along every street front, one under the sills and one over the window heads of every
      // floor, as on the striped yellow-brick blocks of the 1950s and 60s (Zalataya Horka 13, review of 26 December 2026)
      // 'brickbands:W[:z]' = bands W m deep (default .3); z = a chequered frieze of red brick under the eaves (Zalataya Horka 15, review of 26 December 2026)
      const bbF = [...feats].find(f => f === 'brickbands' || f.startsWith('brickbands:'));
      if (bbF){ const bbO = bbF.split(':'), bbW = Math.min(1.2, Math.max(.15, +bbO[1] || .3)), bbZ = bbO[2] === 'z'; B.begin(12, bi, id);
        for (const ed of edges){ if (!ed.facing || ed.L < 3) continue; const c = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5);
          for (let f=0; f<floors; f++){ const ya = flY(f), fh = (f < floors - 1 ? flY(f + 1) : eave - .5) - ya;
            for (const yy of [ya + fh*.1 - (bbW - .3)/2, ya + fh*.86 - (bbW - .3)/2]) B.box(P(c.x, c.y, yy).addScaledVector(ed.n, .03), ed.u, ed.n, ed.L, bbW, .04); }
          if (bbZ){ const sq = .4, n = Math.floor(ed.L / sq), x0 = -n*sq/2;
            for (let r2=0; r2<2; r2++) for (let i=r2; i<n; i+=2){ const t = x0 + (i + .5)*sq;
              B.box(P(c.x, c.y, eave - .45 - (r2 + 1)*sq).addScaledVector(ed.u, t).addScaledVector(ed.n, .05), ed.u, ed.n, sq*.92, sq*.92, .04); } } }
        B.end(); }
      // 'sidestair@x/y:L:H[:r]' = an external metal stair against the nearest wall rising H metres over L metres to a landing at the point,
      // running off to the left of the point as seen from the street (r = to the right), on dark posts with railings (Zalataya Horka 10, review of 26 December 2026)
      for (const [pt, l0, h0, k0] of all('sidestair')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const L = +l0 || 5, Hs = +h0 || 1.2, dir = (k0 || '').includes('r') ? 1 : -1;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), nS = Math.max(3, Math.round(Hs/.18)), Dp = 1.2;
        B.begin(2, bi, id); B.box(Q(0, Hs - .12, Dp/2), s.u, s.n, 1.6, .12, Dp);
          for (let k=0;k<nS;k++){ const t = (k + .5)/nS; B.box(Q(dir*(.8 + t*L), Hs*(1 - (k + 1)/nS), Dp/2), s.u, s.n, L/nS + .02, .1, Dp); } B.end();
        B.begin(4, bi, id); for (const d of [Dp - .05]){ const a = Q(dir*(.8 + L), .95, d), b = Q(dir*.8, Hs + .95, d), m = Q(0, Hs + .95, d);
            const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5); B.box(mid.clone().add(new THREE.Vector3(0, -.03, 0)), b.clone().sub(a).normalize(), s.n, len, .06, .06);
            B.box(Q(dir*.0, Hs + .92, d), s.u, s.n, 1.6, .06, .06); }
          for (let k=0;k<=4;k++){ const sx = dir*(.8 + L*k/4); B.box(Q(sx, 0, Dp - .05), s.u, s.n, .07, Hs*(1 - k/4) + .95, .07); } B.end(); }
      // 'loggiaat@x/y:W:F' = one recessed loggia W metres wide on floor F of the nearest wall: the back wall in shade with a balcony door
      // and a window, piers standing forward at each side and an iron railing across the front (Chyrvonaya 20, review of 26 December 2026)
      for (const [pt, w0, f0] of all('loggiaat')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 3, F = Math.max(2, Math.min(floors, +f0 || floors));
        const ya = flY(F - 1), hh = (F < floors ? flY(F) : eave - .75) - ya, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        recess(Q(0, ya + .1, .04), s.u, s.n, W, hh - .35, bi, id);
        B.begin(0, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + .2), ya, .2), s.u, s.n, .4, hh, .4); B.box(Q(0, ya + hh - .3, .2), s.u, s.n, W + .8, .3, .4); B.end();
        B.begin(1, bi, id); B.box(Q(0, ya, .25), s.u, s.n, W + .8, .14, .5); B.end();
        const rc = new THREE.Vector2(s.c.x, s.c.y).addScaledVector(new THREE.Vector2(s.n.x, -s.n.z), .35); inst.rail.push([rc.x, rc.y, ya + .14, s.u, s.n, W, bi]); }
      // 'roundcol@x/y:R:N:A-B[:opts]' = a rounded corner (the run of outline points within R metres of the point) carries N free-standing
      // giant columns from floor A to the top of floor B, standing on a balcony slab with a stone balustrade that follows the curve, under a
      // curved entablature, the wall behind them a loggia in shade with its windows; opts: a = a raised attic over the curve above the eaves (Kazlova 1, review of 25 December 2026)
      for (const [pt, r0, n0, rng, k0] of all('roundcol')){ const [x, y] = xy(pt), R = +r0 || 8, nC = +n0 || 6, k = k0 || '', X = new THREE.Vector2(x, y);
        const [fa, fb] = (rng || '3-5').split('-').map(Number), y0 = flY(fa - 1), y1 = Math.min(flY(fb), eave - .8), Dc = 1.3;
        const near = outer.map(v => v.distanceTo(X) <= R); let st = -1;
        for (let i=0;i<n;i++) if (near[i] && !near[(i + n - 1) % n]){ st = i; break; }
        if (st < 0) continue;
        const idx = []; for (let i=st; near[i % n] && idx.length < n; i++) idx.push(i % n);
        const segs = []; for (let j=0;j<idx.length-1;j++){ const ed = edges[idx[j]]; if (ed.L < .3) continue;
          const mid = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), nn = ed.n.clone(); if (insideR(mid.x + nn.x, mid.y - nn.z)) nn.negate();
          segs.push({ ...ed, n: nn, mid }); }
        if (!segs.length) continue;
        const Ltot = segs.reduce((a, s2) => a + s2.L, 0), at2 = (sv) => { for (const s2 of segs){ if (sv <= s2.L) return { s2, c: new THREE.Vector2().lerpVectors(s2.p, s2.q, sv/s2.L) }; sv -= s2.L; }
          const s2 = segs[segs.length - 1]; return { s2, c: s2.q.clone() }; };
        B.begin(1, bi, id);
        for (const s2 of segs){ const Q = (yy, d) => P(s2.mid.x, s2.mid.y, yy).addScaledVector(s2.n, d);
          B.box(Q(y0 - .3, (Dc + .5)/2), s2.u, s2.n, s2.L + .35, .3, Dc + .5);                       // balcony slab
          B.box(Q(y1 - .6, (Dc + .5)/2), s2.u, s2.n, s2.L + .35, .6, Dc + .5);                       // entablature
          const e0 = P(s2.p.x, s2.p.y, 0).addScaledVector(s2.n, Dc + .3), e1 = P(s2.q.x, s2.q.y, 0).addScaledVector(s2.n, Dc + .3);
          balRuns.push([e0.x, -e0.z, e1.x, -e1.z, y0, .95, bi]); }
        B.end();
        for (const s2 of segs) recessWall(P(s2.mid.x, s2.mid.y, y0).addScaledVector(s2.n, .05), s2.u, s2.n, s2.L + .1, y1 - .6 - y0, fl, bi, id);   // the loggia wall in shade behind the columns
        for (let j=0;j<nC;j++){ const { s2, c } = at2((j + .5)/nC*Ltot); inst.column.push([P(c.x, c.y, y0).addScaledVector(s2.n, Dc), y1 - y0 - .6, .3, bi]); }
        if (k.includes('a')){
          B.begin(0, bi, id); for (const s2 of segs) B.box(P(s2.mid.x, s2.mid.y, eave - .1).addScaledVector(s2.n, .15), s2.u, s2.n, s2.L + .3, 1.9, .5); B.end();
          B.begin(1, bi, id); for (const s2 of segs) B.box(P(s2.mid.x, s2.mid.y, eave + 1.8).addScaledVector(s2.n, .3), s2.u, s2.n, s2.L + .4, .25, .8); B.end(); }
      }
      // 'cornerbal@x/y:F[:D[:O[:X]]]' = one wide balcony across the nearest wall (a cut corner, say) on floor F, D metres deep (default 1.05),
      // standing O metres forward of the wall (on a 'cornerpil' block, say) and wrapping X metres onto each neighbouring wall,
      // its slab on stone brackets under an iron railing, the painted window of that floor serving as its door (Kamunistychnaya 4, night review of 17 December 2026)
      for (const [pt, f0, d0, o0, x0] of all('cornerbal')){ const [x, y] = xy(pt), s0 = edgeAt(x, y); if (!s0) continue;
        const O = +o0 || 0, s = { ...s0, c: s0.c.clone().addScaledVector(new THREE.Vector2(s0.n.x, -s0.n.z), O) };
        const F = Math.max(2, +f0 || 3), yB = flY(F - 1), D2 = +d0 || 1.05, W = s.L + .6, Pt = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        // X: the balcony wraps round, X metres onto each neighbouring wall
        const X = +x0 || 0; if (X > 0) for (const ed of edges){ if (ed.L < X + 1) continue; const a = s0.c, near = (v) => Math.min(v.distanceTo(new THREE.Vector2(a.x, a.y).addScaledVector(new THREE.Vector2(s0.u.x, -s0.u.z), s0.L/2)), v.distanceTo(new THREE.Vector2(a.x, a.y).addScaledVector(new THREE.Vector2(s0.u.x, -s0.u.z), -s0.L/2)));
          const ep = near(ed.p) < .3 ? ed.p : near(ed.q) < .3 ? ed.q : null; if (!ep || Math.abs(ed.u.dot(s0.u)) > .99) continue;
          const other = ep === ed.p ? ed.q : ed.p, c2 = ep.clone().lerp(other, (X/2 + .1)/ed.L), nn = (() => { const m = new THREE.Vector2(c2.x + ed.n.x, c2.y - ed.n.z); let c = false; for (let i=0, j=n-1; i<n; j=i++){ const a1 = outer[i], b1 = outer[j]; if ((a1.y > m.y) !== (b1.y > m.y) && m.x < (b1.x - a1.x)*(m.y - a1.y)/(b1.y - a1.y) + a1.x) c = !c; } return c ? ed.n.clone().negate() : ed.n.clone(); })();
          inst.balcony.push([c2.x, c2.y, yB, ed.u, nn, X, bi]); inst.rail.push([c2.x, c2.y, yB + .12, ed.u, nn, X, bi]); }
        B.begin(1, bi, id); B.box(Pt(0, yB - .22, D2/2), s.u, s.n, W, .22, D2);
          for (const sx of [-.42, 0, .42]) B.box(Pt(sx*(W - .5), yB - 1.0, .35), s.u, s.n, .32, .78, .7);
          B.box(Pt(0, yB + .02, D2 - .08), s.u, s.n, W, .14, .16); B.end();
        inst.rail.push([s.c.x, s.c.y, yB + .12, s.u, s.n, W, bi]); }   // the railing stands .95 m out: front and both ends
      // 'cornerpil@x/y:A-B[:c]' = a pair of giant pilasters with capitals at the two ends of the nearest wall (a cut corner, say)
      // from floor A to the top of floor B; with c, a small stepped crest stands on the cornice over that wall; with s, the floors
      // under A stand forward as a block with a window on each floor and a cornice ledge with a balustrade on top, so A to B read as set back (Kamunistychnaya 4)
      for (const [pt, rng, k0] of all('cornerpil')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const [fa, fb] = (rng || '4-5').split('-').map(Number), y0 = flY(fa - 1), y1 = Math.min(flY(fb), eave - .75), L = s.L, Pt = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(1, bi, id);
        for (const sx of [-1, 1]){ B.box(Pt(sx*(L/2 - .35), y0, .18), s.u, s.n, .7, y1 - y0 - .5, .36); B.box(Pt(sx*(L/2 - .35), y1 - .5, .22), s.u, s.n, 1.0, .5, .44); B.box(Pt(sx*(L/2 - .35), y0 - .2, .2), s.u, s.n, .9, .2, .4); }
        if ((k0 || '').includes('c')){ B.box(Pt(0, eave, -.6), s.u, s.n, Math.min(L, 4.5), 1.1, 1.2); B.box(Pt(0, eave + 1.1, -.6), s.u, s.n, Math.min(L, 4.5)*.5, .7, .8); }
        B.end();
        if ((k0 || '').includes('s')){   // s: the floors below A stand .8 m forward as a block with a window on each floor, a cornice ledge with a balustrade on top
          const Dk = .8, yL = y0 - .2;
          B.begin(0, bi, id); B.box(Pt(0, z0, Dk/2), s.u, s.n, L, yL - z0, Dk); B.end();
          for (let f=0; f<fa-1; f++){ const yf = flY(f), fh = flY(f+1) - yf;
            if (f === fa - 2) frameWin(Pt(0, yf + .1, Dk + .01), s.u, s.n, Math.min(1.3, L*.3), Math.min(2.5, fh*.7), bi, id);
            else frameWin(Pt(0, yf + fh*.24, Dk + .01), s.u, s.n, Math.min(1.4, L*.32), Math.min(2.0, fh*.52), bi, id); }
          B.begin(1, bi, id); B.box(Pt(0, yL, (Dk + .5)/2), s.u, s.n, L + .4, .45, Dk + .5);
            for (const sx of [-.4, 0, .4]) B.box(Pt(sx*L, yL - .55, Dk + .15), s.u, s.n, .3, .55, .3); B.end();
          { const e0 = Pt(-(L/2 + .1), 0, Dk + .3), e1 = Pt(L/2 + .1, 0, Dk + .3); balRuns.push([e0.x, -e0.z, e1.x, -e1.z, yL + .45, .9, bi]); } }
      }
      // 'colbay@x/y:W:N:A-B[:opts]' = N giant engaged columns spread over a stretch W metres wide of the nearest wall, centred on the point,
      // from floor A to the top of floor B, under their own entablature; opts: f = flat pilasters instead of round columns, p = a triangular
      // pediment with a round glazed oculus over the stretch, standing on a cornice (l = a low one); g = the columns stand on the nearest lines between window bays (Minsk Regional Court, night review of 17 December 2026)
      // w = the pilasters and their entablature in the wall colour rather than the paler trim (Kupala Museum, review of 19 December 2026)
      // e = a deep plain frieze from the capitals up to the cornice over the whole stretch (Palace of Culture of Veterans, review of 19 December 2026)
      // n = with p: the pediment only as wide as the columns, with a plain tympanum and no oculus
      for (const [pt, w0, n0, rng, o0] of all('colbay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 8, N = Math.max(2, +n0 || 4), [fa, fb] = (rng || '2-3').split('-').map(Number), y0 = flY(fa - 1), y1 = Math.min(flY(fb), eave - .75), op = o0 || '';
        const Pt = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        // g: the columns stand on the lines between the painted window bays, the nearest ones to where they were asked for
        const bw = s.L / Math.max(1, Math.round(s.L / (bayWs || 3.3))), span = Math.max(1, Math.round(W/(N - 1)/bw)), g0 = Math.round((s.t - span*bw*(N - 1)/2)/bw)*bw - s.t;
        const colX = (k) => op.includes('g') ? g0 + k*span*bw : (k/(N - 1) - .5)*W, Wd = op.includes('g') ? span*bw*(N - 1) : W, mx = op.includes('g') ? g0 + Wd/2 : 0;
        // c: the columns and their entablature in the base storeys' colour, ochre columns on a cream wall (No. 44, review of 24 December 2026)
        // W: the columns and their entablature in white, crisp against a coloured wall (Karla Marksa 16, review of 25 December 2026)
        B.begin(op.includes('W') ? 5 : op.includes('w') ? 0 : op.includes('c') ? 14 : 1, bi, id);
        // T: thick columns standing well out of the wall, about a third of a bay across, under wide capital blocks (British Embassy, Karla Marksa 37, review of 26 December 2026)
        const cr = op.includes('T') ? Math.min(.75, Math.max(.5, bw*.17)) : .36, cb = op.includes('T') ? cr*3.1 : 1.2, cc = op.includes('T') ? cr*3.3 : 1.1;
        for (let k=0; k<N; k++){ const sx = colX(k);
          B.box(Pt(sx, y0 - .1, cb*.37), s.u, s.n, cb, .5, cb*.74);
          if (op.includes('f')) B.box(Pt(sx, y0 + .4, .16), s.u, s.n, .8, y1 - y0 - 1.2, .32);
          else B.cylinder(Pt(sx, y0 + .4, cr*.95), cr, y1 - y0 - 1.2, 12, op.includes('T') ? cr*.88 : .3);
          B.box(Pt(sx, y1 - .8, cc*.4), s.u, s.n, cc, .45, cc*.8); }
        B.box(Pt(mx, y1 - .35, .2), s.u, s.n, Wd + 1.4, .4, .4);
        // a: a raised attic block over the stretch, above the main cornice, in the wall colour under its own small cornice (Karla Marksa 37)
        if (op.includes('a')){ B.end(); B.begin(0, bi, id); B.box(Pt(mx, eave - .2, -.8), s.u, s.n, Wd + 1.4, 1.9, 1.8); B.end(); B.begin(op.includes('W') ? 5 : op.includes('w') ? 0 : op.includes('c') ? 14 : 1, bi, id);
          B.box(Pt(mx, eave + 1.6, -.75), s.u, s.n, Wd + 1.8, .3, 2.0); }
        if (op.includes('e') && eave - .45 > y1) B.box(Pt(mx, y1 - .35, .16), s.u, s.n, Wd + 1.4, (eave - .45) - (y1 - .35), .32);
        if (op.includes('p')){ const pw = Wd + (op.includes('n') ? 1.0 : 2.4), ph = op.includes('l') ? Math.min(2.2, pw*.11) : Math.min(3.2, pw*.2), pc = Pt(mx, eave + .3, .1);
          B.box(Pt(mx, eave - .2, .55), s.u, s.n, pw + .6, .5, 1.1);   // the cornice the pediment stands on
          B.pediment(pc, s.u, s.n, pw, ph, .7); B.end();
          // n = a narrow pediment, only as wide as the columns, with a plain tympanum (Valadarskaha 8, review of 22 December 2026)
          if (!op.includes('n')){ B.begin(6, bi, id); B.disc(Pt(mx, eave + .3 + ph*.36, .83), s.u, s.n, Math.min(.7, ph*.24), 16); } }   // its oculus, glazed
        B.end(); }
      // 'roundbay@x/y:R:A-B' = a half-round glazed bay of radius R (default 2.6) standing out from the nearest wall from floor A to the
      // top of floor B: framed glass all round with a white band at every floor, a solid corbelled base under it and a cap with a railing
      // on top; when B is the top floor it rises a little over the eaves (Kamsamolskaya 31, review of 27 December 2026)
      for (const [pt, r0, rng] of all('roundbay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const R = +r0 || 2.6, [fa, fb] = (rng || '2-4').split('-').map(Number), y0 = flY(fa - 1), y1 = fb >= floors ? eave + .6 : flY(fb), SEG = 12;
        const Q = (a, yy, rr) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, Math.cos(a)*rr).addScaledVector(s.n, Math.sin(a)*rr + .05);
        const ring = (yA, yB, rr, role) => { B.begin(role, bi, id); for (let k=0;k<SEG;k++){ const a0 = Math.PI*k/SEG, a1 = Math.PI*(k+1)/SEG, am = (a0 + a1)/2;
            const nn = new THREE.Vector3().addScaledVector(s.u, Math.cos(am)).addScaledVector(s.n, Math.sin(am)).normalize();
            B.quad(Q(a1, yA, rr), Q(a0, yA, rr), Q(a0, yB, rr), Q(a1, yB, rr), nn); } B.end(); };
        const disc = (yy, rr, role, up) => { B.begin(role, bi, id); const c0 = Q(0, yy, 0).addScaledVector(s.u, -0); for (let k=0;k<SEG;k++){ const a0 = Math.PI*k/SEG, a1 = Math.PI*(k+1)/SEG;
            const ctr = P(s.c.x, s.c.y, yy).addScaledVector(s.n, .05); if (up) B.tri(ctr, Q(a1, yy, rr), Q(a0, yy, rr), new THREE.Vector3(0, 1, 0)); else B.tri(ctr, Q(a0, yy, rr), Q(a1, yy, rr), new THREE.Vector3(0, -1, 0)); } B.end(); };
        ring(y0, y1, R, 6);                                                                   // the glass
        B.begin(5, bi, id); for (let k=1;k<SEG;k+=2){ const a = Math.PI*k/SEG; B.box(Q(a, y0, R + .03), new THREE.Vector3().addScaledVector(s.u, -Math.sin(a)).addScaledVector(s.n, Math.cos(a)).normalize(), new THREE.Vector3().addScaledVector(s.u, Math.cos(a)).addScaledVector(s.n, Math.sin(a)).normalize(), .1, y1 - y0, .06); } B.end();
        for (let f = fa; f <= Math.min(fb, floors - 1); f++){ const yy = flY(f) - .3; ring(yy, yy + .55, R + .08, 1); disc(yy, R + .08, 1, false); }
        ring(y0 - 1.1, y0, R + .12, 1); disc(y0 - 1.1, R + .12, 1, false); disc(y0, R + .12, 1, true);   // corbelled base
        ring(y1, y1 + .45, R + .25, 1); disc(y1 + .45, R + .25, 1, true); disc(y1, R + .25, 1, false);  // cap
        B.begin(4, bi, id); for (let k=0;k<=SEG;k++){ const a = Math.PI*k/SEG; B.box(Q(a, y1 + .45, R + .1), s.u, s.n, .06, .9, .06); }
          for (let k=0;k<SEG;k++){ const a0 = Math.PI*k/SEG, a1 = Math.PI*(k+1)/SEG; const p0 = Q(a0, y1 + 1.3, R + .1), p1 = Q(a1, y1 + 1.3, R + .1), m = p0.clone().add(p1).multiplyScalar(.5), d = p1.clone().sub(p0), L = d.length(); d.normalize();
            B.box(m, d, new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), L, .06, .06); } B.end(); }
      // 'sawfins@x/y:W:N[:D[:A]]' = a sawtooth front W metres long centred on the point of the nearest wall: N stone fins in the wall colour,
      // each a wedge standing D metres out (default 1.4) with its long face slanted along the wall, and in the slot beside each fin a
      // recessed strip in the base storeys' colour (wc2) with a narrow full-height window; the fins rise from the top of floor A-1 (default
      // the ground) to just over the eaves (House of Writers, Frunze 5, review of 28 December 2026)
      // a fifth value S slopes each fin's top, rising S metres across the fin and S more fin by fin along the wall up to the eaves (a negative
      // S runs the other way), so the skyline steps up like saw teeth
      for (const [pt, w0, n0, d0, a0, s0] of all('sawfins')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 20, N = Math.max(2, +n0 || 5), Dp = +d0 || 1.4, b = W/N, yA = flY(Math.max(1, +a0 || 1) - 1), yB = eave + .4, St = +s0 || 0;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), up3 = new THREE.Vector3(0, 1, 0);
        const hk = (k) => (St >= 0 ? k*St : (N - k)*(-St)) - N*Math.abs(St);   // the top's height at the start of fin k, the highest at the eaves
        for (let k=0;k<N;k++){ const x0 = -W/2 + k*b, x1 = x0 + b*.72, xt = x0 + b*.62, h0 = yB + hk(k), h1 = yB + hk(k + 1), ht = h0 + (h1 - h0)*.62/.72;
          const w0p = (yy) => Q(x0, yy, .02), w1p = (yy) => Q(x1, yy, .02), tp = (yy) => Q(xt, yy, Dp);
          const nA = new THREE.Vector3().subVectors(tp(0), w0p(0)).cross(up3).normalize().negate(), nB = new THREE.Vector3().subVectors(w1p(0), tp(0)).cross(up3).normalize().negate();
          B.begin(0, bi, id); B.quad(w0p(yA), tp(yA), tp(ht), w0p(h0), nA); B.quad(tp(yA), w1p(yA), w1p(h1), tp(ht), nB); B.tri(w0p(h0), tp(ht), w1p(h1), up3); B.end();
          const hs = Math.max(h1, yA + 2);   // the slot stops at the top of the fin beside it
          B.begin(14, bi, id); B.box(Q(x1 + b*.14, yA, .03), s.u, s.n, b*.28, hs - yA, .04); B.end();
          B.begin(6, bi, id); B.box(Q(x1 + b*.14, yA + .5, .06), s.u, s.n, Math.min(.9, b*.14), hs - yA - 1.4, .03); B.end(); } }
      // 'ramp:x1/y1:x2/y2:H[:c]' = a solid wall-coloured parapet along the line from the first point to the second, 1 m thick, rising from the
      // eaves at the first point to H metres over them at the second: a roofline that slopes up along a front; c = it curves over at the top
      // end like a quarter round instead of rising straight (House of Writers, review of 28 December 2026)
      for (const f of feats){ if (!f.startsWith('ramp:')) continue; const [, p1, p2, h0, k0] = f.split(':'); if (!p1 || !p2) continue;
        const [x1, y1] = xy(p1), [x2, y2] = xy(p2), Hr = +h0 || 4, cv = (k0 || '').includes('c'), SEG = 10, L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) continue;
        const u3 = new THREE.Vector3(x2 - x1, 0, -(y2 - y1)).normalize(), n3 = new THREE.Vector3(u3.z, 0, -u3.x), hAt = (t) => cv ? Hr*Math.sin(t*Math.PI/2) : Hr*t;
        const At = (t, yy, d) => P(x1 + (x2 - x1)*t, y1 + (y2 - y1)*t, yy).addScaledVector(n3, d);
        B.begin(0, bi, id); for (let k=0;k<SEG;k++){ const t0 = k/SEG, t1 = (k + 1)/SEG, a0 = eave + hAt(t0), a1 = eave + hAt(t1);
          for (const d of [-.5, .5]) B.quad(At(t0, eave - .2, d), At(t1, eave - .2, d), At(t1, a1, d), At(t0, a0, d), n3.clone().multiplyScalar(Math.sign(d)));
          B.quad(At(t0, a0, -.5), At(t0, a0, .5), At(t1, a1, .5), At(t1, a1, -.5), up); }
        B.quad(At(1, eave - .2, -.5), At(1, eave - .2, .5), At(1, eave + Hr, .5), At(1, eave + Hr, -.5), u3); B.end(); }
      // 'plaque@x/y:Y:W:H' = a plain flat panel of lighter stone (the trim colour) W by H metres on the nearest wall, its middle Y metres up
      for (const [pt, y0p, w0, h0] of all('plaque')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        B.begin(1, bi, id); B.box(P(s.c.x, s.c.y, z0 + (+y0p || 8) - (+h0 || 3)/2).addScaledVector(s.n, .05), s.u, s.n, +w0 || 3, +h0 || 3, .1); B.end(); }
      // 'facadetext@x/y:Y:W:H:TEXT' = architectural lettering in dark metal letters on the nearest wall, centred on the point, its middle Y
      // metres up, filling a box W by H metres; '_' in TEXT is a space; plain letters only, never a shop sign (House of Writers)
      for (const [pt, y0t, w0, h0, tx] of all('facadetext')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s || !tx) continue;
        signs.push({ text:tx.replace(/_/g, ' '), c:P(s.c.x, s.c.y, z0 + (+y0t || 6)).addScaledVector(s.n, .12), n:s.n.clone(), w:+w0 || 8, h:+h0 || 1, ink:'#3a3631' }); }
      // 'stonetower@x/y:R[:H]' = a solid half-round tower of radius R (default 2.5) standing out from the nearest wall, from the ground to H
      // metres over the eaves (default .6; negative = below them), blank stone in the wall colour under a thin capping band (House of Writers)
      for (const [pt, r0, h0] of all('stonetower')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const R = +r0 || 2.5, y1 = eave + (h0 === undefined || h0 === '' ? .6 : +h0), SEG = 14, up3 = new THREE.Vector3(0, 1, 0);
        const Q = (a, yy, rr) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, Math.cos(a)*rr).addScaledVector(s.n, Math.sin(a)*rr + .03);
        const band = (yA, yB, rr, role) => { B.begin(role, bi, id); for (let k=0;k<SEG;k++){ const a0 = Math.PI*k/SEG, a1 = Math.PI*(k+1)/SEG, am = (a0 + a1)/2;
            B.quad(Q(a1, yA, rr), Q(a0, yA, rr), Q(a0, yB, rr), Q(a1, yB, rr), new THREE.Vector3().addScaledVector(s.u, Math.cos(am)).addScaledVector(s.n, Math.sin(am)).normalize()); }
          const ctr = P(s.c.x, s.c.y, yB).addScaledVector(s.n, .03); for (let k=0;k<SEG;k++) B.tri(ctr, Q(Math.PI*(k+1)/SEG, yB, rr), Q(Math.PI*k/SEG, yB, rr), up3); B.end(); };
        band(z0, y1, R, 0); band(y1, y1 + .3, R + .08, 1); }
      // 'oriel@x/y:W:D:A-B[:l|g]' = a canted bay window W metres wide standing D metres out from the nearest wall from floor A to the top
      // of floor B: a front face and two faces at 45 degrees, a window in each face on each floor, a corbelled base and a cornice cap
      // (Valadarskaha 15, night review of 17 December 2026); when B is the top floor the bay rises through the cornice under its own cap
      for (const [pt, w0, d0, rng, o0] of all('oriel')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 4.5, D2 = Math.min(+d0 || 1.2, W/3), [fa, fb] = (rng || '2-4').split('-').map(Number), y0 = flY(fa - 1), y1 = fb >= floors ? eave + .5 : Math.min(flY(fb), eave - .75);   // a bay up to the top floor breaks through the cornice
        // l = the top floor of the bay is an open loggia: a recess in shade behind two free-standing columns at the front corners, under the cap (Kisialiova 11, review of 19 December 2026)
        const openTop = (o0 || '').includes('l') && fb > fa, yL = openTop ? flY(fb - 1) : y1;
        // g = a glazed bay: the faces are glass in white frames with a band at every floor, as on modern glass bows (Kisialiova 17, review of 19 December 2026)
        const glazed = (o0 || '').includes('g');
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        const pts = [[-W/2, 0], [-W/2 + D2, D2], [W/2 - D2, D2], [W/2, 0]];
        // b = on a two-tone house the part of the bay below the base line is in the base storeys' colour (Kruger House, Karla Marksa 21, review of 26 December 2026)
        const yB = (o0 || '').includes('b') && wc2 && bt > y0 ? Math.min(bt, yL) : y0;
        for (const [ya, yb, rl] of [[y0, yB, 14], [yB, yL, glazed ? 6 : 0]]){ if (yb - ya < .05) continue;
          B.begin(rl, bi, id);
          for (let i=0;i<3;i++){ const [a, da] = pts[i], [b2, db] = pts[i+1], nn = s.u.clone().multiplyScalar(db - da).addScaledVector(s.n, -(b2 - a)).normalize().negate();
            B.quad(Q(a, ya, da), Q(b2, ya, db), Q(b2, yb, db), Q(a, yb, da), nn); }
          B.end(); }
        if (glazed){ B.begin(1, bi, id);
          for (let f = fa; f <= fb; f++){ const yf = flY(f - 1); if (yf > yL - .3) break;
            for (let i=0;i<3;i++){ const [a, da] = pts[i], [b2, db] = pts[i+1], nn = s.u.clone().multiplyScalar(db - da).addScaledVector(s.n, -(b2 - a)).normalize().negate(), o = nn.clone().multiplyScalar(.03);
              B.quad(Q(a, yf, da).add(o), Q(b2, yf, db).add(o), Q(b2, yf + .9, db).add(o), Q(a, yf + .9, da).add(o), nn); } }
          B.end(); }
        if (openTop){ recess(Q(0, yL + .15, .04), s.u, s.n, W - .4, y1 - yL - .3, bi, id);
          B.begin(1, bi, id); for (const [a, da] of [pts[1], pts[2]]) B.cylinder(Q(a, yL + .2, da - .1), .2, y1 - yL - .25, 10, .17);
            const e = .25, P4 = [[-W/2 - e, 0], [-W/2 + D2, D2 + e], [W/2 - D2, D2 + e], [W/2 + e, 0]];   // the floor slab of the loggia, its edge in trim
            for (let i=0;i<3;i++){ const [a, da] = P4[i], [b2, db] = P4[i+1], nn = s.u.clone().multiplyScalar(db - da).addScaledVector(s.n, -(b2 - a)).normalize().negate();
              B.quad(Q(a, yL, da), Q(b2, yL, db), Q(b2, yL + .22, db), Q(a, yL + .22, da), nn); }
            B.quad(Q(-W/2 - e, yL + .22, 0), Q(W/2 + e, yL + .22, 0), Q(W/2 - D2, yL + .22, D2 + e), Q(-W/2 + D2, yL + .22, D2 + e), new THREE.Vector3(0, 1, 0)); B.end();
          const bc = new THREE.Vector2(s.c.x, s.c.y).addScaledVector(new THREE.Vector2(s.n.x, -s.n.z), D2); inst.rail.push([bc.x, bc.y, yL + .3, s.u, s.n, W - 2*D2, bi]); }
        B.begin(1, bi, id);
        for (const [yy, hh, ex] of [[y0 - .45, .45, .25], [y1, .4, .3]]){ const e = ex, P4 = [[-W/2 - e, 0], [-W/2 + D2, D2 + e], [W/2 - D2, D2 + e], [W/2 + e, 0]];
          for (let i=0;i<3;i++){ const [a, da] = P4[i], [b2, db] = P4[i+1], nn = s.u.clone().multiplyScalar(db - da).addScaledVector(s.n, -(b2 - a)).normalize().negate();
            B.quad(Q(a, yy, da), Q(b2, yy, db), Q(b2, yy + hh, db), Q(a, yy + hh, da), nn); }
          B.quad(Q(-W/2 - e, yy + hh, 0), Q(W/2 + e, yy + hh, 0), Q(W/2 - D2, yy + hh, D2 + e), Q(-W/2 + D2, yy + hh, D2 + e), new THREE.Vector3(0, 1, 0));
          B.quad(Q(-W/2 - e, yy, 0), Q(-W/2 + D2, yy, D2 + e), Q(W/2 - D2, yy, D2 + e), Q(W/2 + e, yy, 0), new THREE.Vector3(0, -1, 0)); }
        for (const [a, da] of pts) B.box(Q(a, y0, da + .02), s.u, s.n, .3, yL - y0, .12);   // light corner strips, so the bay reads against the wall
        B.end();
        for (let f = fa; f <= (glazed ? fa - 1 : openTop ? fb - 1 : fb); f++){ const yf = flY(f - 1), fh = (f < floors ? flY(f) : eave - .75) - yf, wy = yf + fh*.24, wh = Math.min(2.0, fh*.52);
          frameWin(Q(0, wy, D2 + .02), s.u, s.n, Math.min(1.4, (W - 2*D2)*.55), wh, bi, id);
          for (const sg of [-1, 1]){ const su = s.u.clone().multiplyScalar(-sg).addScaledVector(s.n, 1).normalize(), sn = s.u.clone().multiplyScalar(sg).addScaledVector(s.n, 1).normalize().multiplyScalar(1);
            const fc = Q(sg*(W/2 - D2/2), wy, D2/2).addScaledVector(sn, .02); frameWin(fc, su.clone().multiplyScalar(sg), sn, Math.min(.8, D2*1.41*.55), wh, bi, id); } } }
      // 'door@x/y[:W[:H[:a]]]' = a street door W by H metres (default 1.6 by 2.8) in a stone surround with a glazed fanlight over it; a = arched, s = granite steps (p = grey, w = broad)
      for (const [pt, w0, h0, k0] of all('door')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 1.6, H = +h0 || 2.8;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        if ((k0 || '').includes('s')){ B.begin((k0 || '').includes('p') ? 2 : 12, bi, id); const sw = (k0 || '').includes('w') ? W + 6 : W + 2.6; for (let i=0;i<4;i++) B.box(Q(0, 0, .8 + i*.32), s.u, s.n, sw - i*.2, .6 - i*.15, .34); B.end(); }   // s: a flight of granite steps out to the pavement (p = grey stone, w = a broad flight)
        if ((k0 || '').includes('a')){   // a: an arched portal, the door under a round glazed fanlight in a stone archivolt
          // a portal taller than 3.6 m keeps a door of ordinary height and is glazed above it, and covers the painted windows of the floor it reaches into (review of 19 December 2026)
          const r = W/2 + .35, Hd = H > 3.6 ? 3.1 : H - .1; B.begin(1, bi, id); B.box(Q(0, 0, .08), s.u, s.n, W + 1.2, H + .1, .16); archBand(Q(0, H + .1, .17), s.u, s.n, r, r + .45, 12); B.end();
          if (H > 3.6){ B.begin(0, bi, id); B.box(Q(0, .2, .04), s.u, s.n, W + 3.4, H + r + .9, .06); B.end(); }
          B.begin(8, bi, id); B.box(Q(0, .05, .17), s.u, s.n, W + .7, H, .02); archFace(Q(0, H, .17), s.u, s.n, r, 0, 12); B.end();
          B.begin(10, bi, id); B.box(Q(0, .05, .19), s.u, s.n, W, Hd, .04); B.end();
          B.begin(6, bi, id); archFace(Q(0, H + .05, .2), s.u, s.n, r - .2, 0, 12); for (const sx of [-1, 1]) B.box(Q(sx*W/4, Hd*.45, .22), s.u, s.n, W*.3, Hd*.42, .02);
            if (H > 3.6) B.box(Q(0, Hd + .25, .2), s.u, s.n, W, H - Hd - .2, .02); B.end();
          if (H > 3.6){ B.begin(5, bi, id); B.box(Q(0, Hd + .05, .22), s.u, s.n, W + .1, .18, .03); for (const sx of [-1/3, 1/3]) B.box(Q(sx*W, Hd + .2, .22), s.u, s.n, .1, H - Hd + r*.8, .03); B.end(); }
          B.begin(5, bi, id); for (const a of [-.5, 0, .5]) B.box(Q(Math.sin(a)*(r - .2)*.5, H + .05 + Math.cos(a)*(r - .2)*.5 - .02, .22), s.u, s.n, .07, (r - .2), .02); B.end();
          continue; }
        B.begin(1, bi, id); B.box(Q(0, 0, .08), s.u, s.n, W + .8, H + 1.1, .16); B.box(Q(0, H + 1.0, .12), s.u, s.n, W + 1.2, .25, .26); B.end();
        B.begin(8, bi, id); B.box(Q(0, .05, .17), s.u, s.n, W, H + .75, .02); B.end();
        B.begin(10, bi, id); B.box(Q(0, .05, .19), s.u, s.n, W - .1, H, .04); B.end();
        B.begin(6, bi, id); B.box(Q(0, H + .17, .2), s.u, s.n, W - .2, .5, .02); for (const sx of [-1, 1]) B.box(Q(sx*W/4, H*.45, .22), s.u, s.n, W*.3, H*.42, .02); B.end(); }
      // 'portal@x/y:W:H:L[:F]' = a raised main entrance as one composition (Kupala Museum, review of 19 December 2026): a door W by H
      // metres standing L metres up at the head of a broad flight of grey stone steps between low side walls, framed by a stone
      // surround that stands out from the wall under a flat cornice canopy, and a blank framed panel instead of the window above it
      // on floor F (default 2); the panel is left plain (no lettering, emblem or portrait)
      for (const [pt, w0, h0, l0, f0] of all('portal')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 1.8, H = +h0 || 3, L = +l0 || 1.2, F = Math.max(2, +f0 || 2), Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        const N = Math.max(3, Math.round(L/.17)), rise = L/N, Ws = W + 3.2, Dp = .55, Ds = N*.36;
        B.begin(2, bi, id);
        for (let i=0;i<N;i++) B.box(Q(0, 0, Dp + Ds - (i + .5)*.36), s.u, s.n, Ws, (i + 1)*rise, .36);   // the steps, highest by the door
        B.box(Q(0, 0, Dp/2), s.u, s.n, Ws, L, Dp);                                                         // the landing
        for (const sx of [-1, 1]) B.box(Q(sx*(Ws/2 + .3), 0, (Dp + Ds)/2), s.u, s.n, .6, L + .45, Dp + Ds);   // low side walls
        B.end();
        B.begin(1, bi, id); B.box(Q(0, L, Dp/2), s.u, s.n, W + 1.5, H + .7, Dp);                          // the stone surround
        B.box(Q(0, L + H + .7, Dp/2 + .2), s.u, s.n, W + 2.4, .38, Dp + .4); B.end();                       // its cornice canopy
        B.begin(8, bi, id); B.box(Q(0, L, Dp + .01), s.u, s.n, W + .3, H + .1, .02); B.end();
        B.begin(10, bi, id); B.box(Q(0, L, Dp + .03), s.u, s.n, W, H - .55, .04); B.end();
        B.begin(6, bi, id); B.box(Q(0, L + H - .45, Dp + .04), s.u, s.n, W - .2, .4, .02); for (const sx of [-1, 1]) B.box(Q(sx*W/4, L + (H - .55)*.45, Dp + .06), s.u, s.n, W*.3, (H - .55)*.4, .02); B.end();
        if (F <= floors){ const y0 = flY(F - 1) - z0, y1 = (F < floors ? flY(F) : eave - .75) - z0, bw = s.L/Math.max(1, Math.round(s.L/(bayWs || 3.3)));
          B.begin(0, bi, id); B.box(Q(0, y0 + .25, .03), s.u, s.n, bw*.9, y1 - y0 - .5, .06); B.end();          // wall over the painted window
          const ph = Math.min(2.6, (y1 - y0)*.6), pw = Math.min(bw*.62, 2.0), py = y0 + (y1 - y0 - ph)/2;
          B.begin(1, bi, id); B.box(Q(0, py - .2, .08), s.u, s.n, pw + .4, ph + .4, .1); B.end();
          B.begin(5, bi, id); B.box(Q(0, py, .12), s.u, s.n, pw, ph, .04); B.end(); } }
      // 'endpier@x/y:W[:r]' = a blank pier W metres wide at the end of a front, standing a little forward of the nearest wall from the
      // plinth to the cornice in the wall colour and hiding the painted windows there; r = with horizontal rustication grooves
      // (Palace of Culture of Veterans, review of 19 December 2026)
      for (const [pt, w0, k0] of all('endpier')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 3, y0 = z0 + .9, y1 = eave - .75;
        // on a two-tone house (base storeys in their own colour up to bt) the pier takes both colours, split where the wall's are; with c the
        // upper part is in the paler trim colour (Kamsamolskaya 21, 20 December 2026)
        const ySp = wc2 && bt ? Math.min(y1, Math.max(y0, bt + Math.max(mh,0))) : y0;
        if (ySp > y0){ B.begin(14, bi, id); B.box(P(s.c.x, s.c.y, y0).addScaledVector(s.n, .14), s.u, s.n, W, ySp - y0, .28); B.end(); }
        if (y1 > ySp){ B.begin((k0 || '').includes('c') ? 1 : 0, bi, id); B.box(P(s.c.x, s.c.y, ySp).addScaledVector(s.n, .14), s.u, s.n, W, y1 - ySp, .28); B.end(); }
        if ((k0 || '').includes('r')){ B.begin(2, bi, id); for (let yy = y0 + .62; yy < y1 - .3; yy += .62) B.box(P(s.c.x, s.c.y, yy).addScaledVector(s.n, .29), s.u, s.n, W, .07, .02); B.end(); } }
      // 'blankwall@x/y:W:A[:R[:d]]' = the nearest wall is blank over a stretch W metres wide from floor A up to the cornice, standing a
      // little forward and rising R metres above the eaves under its own cornice; d = a diamond lattice in relief on it
      // (Belteleradio, review of 19 December 2026)
      for (const [pt, w0, a0, r0, k0] of all('blankwall')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 12, A = Math.max(1, +a0 || 2), R = +r0 || 0, y0 = flY(A - 1) + .15, y1 = eave + R, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(0, bi, id); B.box(Q(0, y0, -1.2), s.u, s.n, W, y1 - y0, 2.6); B.end();
        B.begin(1, bi, id); B.box(Q(0, y1, -1.1), s.u, s.n, W + .6, .45, 2.8); B.box(Q(0, y0 - .3, .05), s.u, s.n, W + .3, .4, .3);
          if (R > 0) B.box(Q(0, eave - .75, .05), s.u, s.n, W + .3, .5, .3);
          if ((k0 || '').includes('d')){ const step = 1.6, hgt = y1 - y0 - .6, n0 = s.n.clone().multiplyScalar(.12), Z = (sx, yy) => Q(sx, y0 + .3 + yy, .11);
            for (const dir of [1, -1]) for (let c = -W/2 - hgt; c < W/2; c += step){
              // a thin strip along the line sx = c + dir*yy (clipped to the panel)
              let ya = 0, yb = hgt; const sxAt = yy => dir > 0 ? c + yy : c + hgt - yy;
              ya = Math.max(ya, dir > 0 ? -W/2 - c : c + hgt - W/2); yb = Math.min(yb, dir > 0 ? W/2 - c : c + hgt + W/2);
              if (yb - ya < .3) continue; const a1 = Z(sxAt(ya), ya), b1 = Z(sxAt(yb), yb), off = s.u.clone().multiplyScalar(.07);
              B.quad(a1.clone().sub(off), a1.clone().add(off), b1.clone().add(off), b1.clone().sub(off), s.n.clone()); } }
        B.end(); }
      // 'glassbay@x/y:W[:A]' = a tall glazed bay W metres wide on the nearest wall from floor A (default 2) to just under the eaves,
      // between dark metal fins under a dark band, as on modern office fronts (Yanki Kupaly 25, review of 19 December 2026)
      for (const [pt, w0, a0] of all('glassbay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 4, y0 = flY(Math.max(1, +a0 || 2) - 1) + .3, y1 = eave - 1.3, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(6, bi, id); B.box(Q(0, y0, .14), s.u, s.n, W, y1 - y0, .04); B.end();
        B.begin(5, bi, id); const nv = Math.max(1, Math.round(W/1.5)); for (let k=1;k<nv;k++) B.box(Q(-W/2 + k*W/nv, y0, .17), s.u, s.n, .07, y1 - y0, .03);
          for (let yy = y0 + fl; yy < y1 - .5; yy += fl) B.box(Q(0, yy, .17), s.u, s.n, W, .08, .03); B.end();
        B.begin(4, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + .18), y0 - .2, .25), s.u, s.n, .36, y1 - y0 + .7, .5);
          B.box(Q(0, y1, .25), s.u, s.n, W + .72, .5, .5); B.end(); }
      // 'darkbase:H[:g]' = the bottom H metres of every outer wall clad in dark charcoal panels standing a little proud of the wall, as the
      // podium of a modern glass block; g = a band of dark glass in pale frames along its upper storey (Liberty Residence, review of 27 December 2026)
      { const dbF = [...feats].find(f => f.startsWith('darkbase:'));
        // a third field F = on the street fronts the podium stands F metres forward of the wall (and as far past each end), so the block
        // sits back on a wider podium; s = shop windows with doors along the street fronts' ground floor under a plain fascia band
        if (dbF){ const [, h0, k0, f0] = dbF.split(':'), Hd = Math.min(eave - 1, +h0 || 6), gl = (k0 || '').includes('g'), sh = (k0 || '').includes('s'), Fw = +f0 || 0;
          for (const ed of edges){ if (ed.L < 1) continue; const fw = ed.facing ? Fw : 0, Lb = ed.L + .24 + 2*fw, dB = .24 + fw;
            const m = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), Q = (sx, yy, d) => P(m.x, m.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
            B.begin(16, bi, id); B.box(Q(0, z0, dB/2), ed.u, ed.n, Lb, Hd - z0, dB); B.box(Q(0, Hd, dB/2 + .08), ed.u, ed.n, Lb + .2, .3, dB + .16); B.end();
            if (gl && Hd - z0 > 4){ const ya = z0 + (Hd - z0)*.55, gh = (Hd - z0)*.32, Lg = Lb - .8;
              B.begin(6, bi, id); B.box(Q(0, ya, dB + .01), ed.u, ed.n, Lg, gh, .04); B.end();
              B.begin(5, bi, id); const nm = Math.max(1, Math.round(Lg/1.8)); for (let k=0;k<=nm;k++) B.box(Q(-Lg/2 + k*Lg/nm, ya, dB + .04), ed.u, ed.n, .09, gh, .04); B.end(); }
            if (sh && ed.facing && Hd - z0 > 4){ const gh = (Hd - z0)*.36, Lg = Lb - 1.2, nb = Math.max(2, Math.round(Lg/3.2));
              B.begin(6, bi, id); B.box(Q(0, z0 + .35, dB + .01), ed.u, ed.n, Lg, gh, .04); B.end();
              B.begin(5, bi, id); for (let k=0;k<=nb;k++) B.box(Q(-Lg/2 + k*Lg/nb, z0 + .35, dB + .04), ed.u, ed.n, .12, gh, .05); B.box(Q(0, z0 + .35 + gh, dB + .04), ed.u, ed.n, Lg, .12, .05); B.end();
              B.begin(10, bi, id); for (const k of [Math.floor(nb/4), Math.floor(3*nb/4)]) B.box(Q(-Lg/2 + (k + .5)*Lg/nb, z0 + .35, dB + .06), ed.u, ed.n, 1.5, Math.min(2.4, gh), .04); B.end();
              B.begin(13, bi, id); B.box(Q(0, z0 + .5 + gh, dB + .03), ed.u, ed.n, Lg, .6, .06); B.end(); } } } }
      // 'stonegrid[:W[:N]]' = on every street front a frame of stone piers about W metres apart (default 3.6) and a stone band at every
      // N-th floor slab (default 2), standing out of a glass skin, so the front reads as glass set in a stone grid; the piers in the base
      // storeys' colour (wc2) and a deep stone cornice on top (business centres of the 2000s, Internatsyanalnaya 36, review of 27 December 2026)
      // a third value A = the grid starts on the top of floor A-1, over a glass base storey with no piers, with a stone band at its foot and
      // a band every N floors from there (No. 32A, review of 28 December 2026)
      { const sgF = [...feats].find(f => f === 'stonegrid' || f.startsWith('stonegrid:'));
        if (sgF){ const [, w0, n0, a0] = sgF.split(':'), sW = +w0 || 3.6, nF = Math.max(1, +n0 || 2), fA = Math.max(1, +a0 || 1), yG = fA > 1 ? flY(fA - 1) : z0;
          for (const ed of edges){ if (!ed.facing || ed.L < (fA > 1 ? Math.min(4, sW*.8) : 4)) continue; const m = new THREE.Vector2().lerpVectors(ed.p, ed.q, .5), Q = (sx, yy, d) => P(m.x, m.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
            const np = Math.max(1, Math.round(ed.L/sW)), bw = ed.L/np;
            B.begin(14, bi, id); for (let k=0;k<=np;k++) B.box(Q(-ed.L/2 + k*bw, yG, .22), ed.u, ed.n, k === 0 || k === np ? Math.min(1.1, sW*.3) : .75, eave - yG, .44);
              if (fA > 1) B.box(Q(0, yG - .35, .25), ed.u, ed.n, ed.L, .9, .5);
              for (let f = fA > 1 ? fA - 1 + nF : nF; f < floors; f += nF) B.box(Q(0, flY(f) - .35, .2), ed.u, ed.n, ed.L, .7, .4);
              B.box(Q(0, eave - 1.0, .35), ed.u, ed.n, ed.L + .6, 1.0, .7); B.end(); } } }
      // 'glasscleft@x/y:W[:H]' = a recessed vertical strip W metres wide (default 5) up the nearest wall from the pavement to the cornice:
      // glazing set back between the piers, a tall glazed lobby H metres high (default 6) at its foot (Internatsyanalnaya 36, review of 27 December 2026)
      for (const [pt, w0, h0] of all('glasscleft')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 5, Hp = +h0 || 6, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(8, bi, id); B.box(Q(0, z0, .5), s.u, s.n, W + .2, eave - z0 - 1.0, .1); B.end();
        B.begin(6, bi, id); B.box(Q(0, z0 + Hp + .5, .58), s.u, s.n, W - .4, eave - z0 - Hp - 2, .04); B.end();
        B.begin(5, bi, id); for (let yy = z0 + Hp + .5 + fl; yy < eave - 1.5; yy += fl) B.box(Q(0, yy, .62), s.u, s.n, W - .4, .08, .04); B.box(Q(0, z0 + Hp + .5, .62), s.u, s.n, .08, eave - z0 - Hp - 2, .04); B.end();
        B.begin(6, bi, id); B.box(Q(0, z0 + .3, .6), s.u, s.n, W - .4, Hp - .5, .04); B.end();
        B.begin(5, bi, id); for (let k=1;k<4;k++) B.box(Q(-W/2 + .2 + k*(W - .4)/4, z0 + .3, .63), s.u, s.n, .08, Hp - .5, .04); B.end(); }
      // 'recessentry@x/y:W[:H]' = a recessed double-height entrance W metres wide (default 12) and H high (default 7) on the nearest wall:
      // the glazed front set back in shade behind two free-standing round columns at the wall face, glass doors, broad steps in front
      // (Internatsyanalnaya 36, review of 27 December 2026)
      for (const [pt, w0, h0] of all('recessentry')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 12, Hp = +h0 || 7, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(8, bi, id); B.box(Q(0, z0, .5), s.u, s.n, W, Hp, .1); B.end();
        B.begin(6, bi, id); B.box(Q(0, z0 + .2, .58), s.u, s.n, W - .6, Hp - .5, .04); B.end();
        B.begin(5, bi, id); const nm = Math.max(3, Math.round(W/1.6)); for (let k=1;k<nm;k++) B.box(Q(-W/2 + .3 + k*(W - .6)/nm, z0 + .2, .62), s.u, s.n, .09, Hp - .5, .04);
          B.box(Q(0, z0 + 3.1, .62), s.u, s.n, W - .6, .1, .04); B.end();
        B.begin(10, bi, id); for (const sx of [-1.3, 1.3]) B.box(Q(sx, z0 + .2, .66), s.u, s.n, 2.2, 2.7, .04); B.end();
        B.begin(1, bi, id); for (const sx of [-W*.25, W*.25]) B.cylinder(Q(sx, z0, 1.2), .45, Hp, 12); B.end();
        B.begin(2, bi, id); for (let k=1;k<=3;k++) B.box(Q(0, z0 - .18*k, 1.2 + .9*k), s.u, s.n, W + 2 + k, .18, 1.8); B.end(); }
      // 'glassbox@x/y:W[:A[:D]]' = a glazed box W metres wide standing D metres (default .8) out from the nearest wall, from floor A
      // (default 2) to the eaves: a glass curtain wall with grey mullions and transoms in a solid grey frame with grey side returns, over
      // a deep plain grey fascia band, the ground floor under it glazed and set back (Kisialiova 12, review of 21 December 2026)
      // a fifth value 'g' draws the frame, side returns, fascia and mullions in a neutral mid-grey render (role 13) instead of the
      // darkened wall colour (Kisialiova 12, review of 27 December 2026)
      for (const [pt, w0, a0, d0, k0] of all('glassbox')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 8, Dp = +d0 || .8, y0 = flY(Math.max(1, +a0 || 2) - 1), y1 = eave + .3, fb = 1.1, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        const fr = (k0 || '').includes('g') ? 13 : 2;
        B.begin(fr, bi, id); B.box(Q(0, y0 - fb, Dp/2), s.u, s.n, W + .5, fb, Dp);                                 // fascia band
          for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + .15), y0, Dp/2), s.u, s.n, .3, y1 - y0, Dp + .04);      // side returns
          B.box(Q(0, y1 - .5, Dp/2), s.u, s.n, W + .6, .5, Dp + .04); B.end();                                // top frame
        B.begin(6, bi, id); B.box(Q(0, y0, Dp - .06), s.u, s.n, W, y1 - .5 - y0, .04); B.end();
        B.begin(fr, bi, id); const nv = Math.max(2, Math.round(W/1.6)); for (let k=1;k<nv;k++) B.box(Q(-W/2 + k*W/nv, y0, Dp - .02), s.u, s.n, .1, y1 - .5 - y0, .05);
          for (let yy = y0 + fl; yy < y1 - 1; yy += fl) B.box(Q(0, yy - .1, Dp - .02), s.u, s.n, W, .12, .05); B.end();
        const gh0 = y0 - fb - z0 - .35; if (gh0 > 1.5){ B.begin(6, bi, id); B.box(Q(0, z0 + .35, .05), s.u, s.n, W, gh0, .04); B.end();   // ground floor glazing under the box
          B.begin(4, bi, id); const ng = Math.max(2, Math.round(W/2.2)); for (let k=0;k<=ng;k++) B.box(Q(-W/2 + k*W/ng, z0 + .35, .08), s.u, s.n, .1, gh0, .05);
          B.box(Q(0, z0 + .2, .08), s.u, s.n, W, .15, .08); B.end(); } }
      // 'gableend@x/y:W[:H[:p]]' = a pedimented front W metres wide on the nearest wall: pilaster strips at both ends from the plinth to the
      // eaves and a triangular stone pediment H metres high (default W/5, at most 3.6) over the cornice, with a raking cornice round a plain
      // tympanum; p = pointed stone finials on the two lower corners and the apex (Maksima Bahdanovicha 29, review of 21 December 2026)
      for (const [pt, w0, h0, k0] of all('gableend')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 12, Hp = +h0 || Math.min(3.6, W/5), Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        // c = broad corner pilasters (1.4 m) from the ground with pier caps rising above the cornice; f = a deep frieze of three mouldings
        // under the cornice across the whole front (Karla Marksa 43, review of 26 December 2026)
        const gc = (k0 || '').includes('c'), gf = (k0 || '').includes('f');
        // s = a plain gable in the base storeys' colour over a coloured bay: no pilaster strips, a raised half-round moulding in the
        // tympanum (Zalataya Horka 10, review of 26 December 2026)
        const gs = (k0 || '').includes('s');
        if (gs){ B.begin(1, bi, id); B.box(Q(0, eave - .05, -.3), s.u, s.n, W + .5, .35, 1.0); B.pediment(Q(0, eave + .3, -1.4), s.u, s.n, W + .5, Hp, 1.75); B.end();
          B.begin(14, bi, id); B.pediment(Q(0, eave + .62, .37), s.u, s.n, W - 1.1, Math.max(.3, Hp*(W - 1.1)/(W + .5) - .45), .03); B.end();
          B.begin(1, bi, id); archBand(Q(0, eave + .75, .42), s.u, s.n, Math.min(1.1, Hp*.42), Math.min(1.1, Hp*.42) + .2, 12); B.end(); continue; }
        B.begin(1, bi, id); for (const sx of [-1, 1]){ if (gc){ B.box(Q(sx*(W/2 - .7), z0, .14), s.u, s.n, 1.4, eave + .5 - z0, .3); B.box(Q(sx*(W/2 - .7), eave + .5, .14), s.u, s.n, 1.7, .3, .45); }
            else B.box(Q(sx*(W/2 - .4), z0 + .9, .1), s.u, s.n, .8, eave - .75 - z0 - .9, .2); }
          if (gf) for (const yy of [eave - 2.1, eave - 1.45, eave - .85]) B.box(Q(0, yy, .1), s.u, s.n, W, .22, .2);
          B.box(Q(0, eave - .05, -.3), s.u, s.n, W + .5, .35, 1.0);                                       // the cornice under the pediment
          B.pediment(Q(0, eave + .3, -1.4), s.u, s.n, W + .5, Hp, 1.75); B.end();
        B.begin(0, bi, id); B.pediment(Q(0, eave + .62, .37), s.u, s.n, W - 1.1, Math.max(.3, Hp*(W - 1.1)/(W + .5) - .45), .02); B.end();
        if ((k0 || '').includes('p')){ B.begin(1, bi, id);
          for (const [sx, yy] of [[-(W/2 + .05), eave + .3], [W/2 + .05, eave + .3], [0, eave + .3 + Hp]]){
            B.box(Q(sx, yy, .05), s.u, s.n, .6, .4, .6); B.cylinder(Q(sx, yy + .4, .05), .26, 1.9, 8, .04); }
          B.end(); } }
      // 'gablewin@x/y:N[:w[:h]]' = N small glazed windows (w by h metres, default .8 by 1.1) in a row in the roof gable over the nearest wall, with
      // a moulded cornice across the foot of the gable so that it reads as a pediment (Enhelsa 18, review of 28 December 2026)
      // a fourth value G spaces the windows G metres apart instead (two upper-floor windows in a low-eaved gable, Rumiantsava 4, review of 29 December 2026)
      for (const [pt, n0, w0, h0, g0] of all('gablewin')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s || ri < 0) continue;
        const N = Math.max(1, Math.min(6, +n0 || 3)), ww = +w0 || .8, wh = +h0 || 1.1, gap = +g0 || Math.min(2.2, s.L*.5/N);
        const M = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, s.L/2 - s.t + sx).addScaledVector(s.n, d);   // centred on the wall
        B.begin(1, bi, id); B.box(M(0, eave + .05, .12), s.u, s.n, s.L + .3, .32, .32); B.end();
        for (let k=0;k<N;k++) frameWin(M((k - (N - 1)/2)*gap, eave + .6, .04), s.u, s.n, ww, wh, bi, id); }
      // 'gablebay@x/y:W' = a narrow bay W metres wide (default 2.6) standing a little forward of a gable end, from the plinth up into the
      // apex under its own small gable: a tall glazed balcony door over the eaves with a balcony in front of it, and a round-headed window
      // high in the gable (Rumiantsava 4, review of 29 December 2026)
      for (const [pt, w0] of all('gablebay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s || ri < 0) continue;
        let mz = 0; { const V = D.roofs[ri][0]; for (let i=2;i<V.length;i+=3) mz = Math.max(mz, V[i]); }
        const W = +w0 || 2.6, M = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, s.L/2 - s.t + sx).addScaledVector(s.n, d);   // centred on the wall
        const hE = Math.max(.5, mz*(1 - W/s.L) - .3), hP = Math.max(.4, mz*W/s.L);
        B.begin(0, bi, id); B.box(M(0, z0, .15), s.u, s.n, W, eave + hE - z0, .3); B.end();
        B.begin(1, bi, id); B.pediment(M(0, eave + hE, 0), s.u, s.n, W + .3, hP, .36); B.box(M(0, eave + hE - .15, .17), s.u, s.n, W + .3, .18, .38); B.end();
        frameWin(M(0, eave + .25, .32), s.u, s.n, Math.min(1.2, W*.45), Math.min(2.3, hE*.55), bi, id);
        inst.balcony.push([...[M(0, 0, .3)].map(v => [v.x, -v.z])[0], eave + .2, s.u, s.n, Math.min(2.4, W + .2), bi]);
        inst.rail.push([...[M(0, 0, .3)].map(v => [v.x, -v.z])[0], eave + .32, s.u, s.n, Math.min(2.4, W + .2), bi]);
        const r = Math.min(.5, W*.2), ya = eave + hE*.66; if (ya + 2*r < eave + hE + hP*.6){
          B.begin(1, bi, id); archBand(M(0, ya + .5, .32), s.u, s.n, r, r + .16, 12); B.end();
          B.begin(6, bi, id); archFace(M(0, ya, .33), s.u, s.n, r, .5); B.end(); } }
      // 'crest@x/y:W[:n]' = a half-round attic gable W metres wide (default 4) standing on the cornice of the nearest wall, in the wall colour
      // with a moulded rim, a glazed round window (oculus) in a stone ring and a small pedestal with an urn at each foot; it rises out of
      // the balustrade like the crests of the Stalin-era houses on Lenina Street (Lenina 9, review of 21 December 2026)
      // a second value 'n' leaves the tympanum plain, with no oculus and no urns (a dated attic gable, No. 41, review of 24 December 2026)
      for (const [pt, w0, k0] of all('crest')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 4, r = W/2, y0 = eave + .05, plain = (k0 || '').includes('n');
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), H0 = 1.0;
        B.begin(0, bi, id); B.box(Q(0, y0, .05), s.u, s.n, W, H0, .3); archFace(Q(0, y0 + H0, .2), s.u, s.n, r, 0); archFace(Q(0, y0 + H0, -.1), s.u, s.n.clone().negate(), r, 0); B.end();
        B.begin(1, bi, id); archBand(Q(0, y0 + H0, .22), s.u, s.n, r - .05, r + .22, 14); B.box(Q(0, y0 + H0 - .12, .1), s.u, s.n, W + .3, .16, .4);
          if (!plain){ B.disc(Q(0, y0 + H0 + r*.38, .22), s.u, s.n, Math.min(.85, r*.36), 16);
            if (!(k0 || '').includes('o')) for (const sx of [-1, 1]){ B.box(Q(sx*(r + .35), y0, .2), s.u, s.n, .55, H0 + .2, .55); B.cylinder(Q(sx*(r + .35), y0 + H0 + .2, .2), .2, .55, 8, .08); } } B.end();   // o = the oculus without the urns (Kazlova 5, review of 26 December 2026)
        if (!plain){ B.begin(6, bi, id); B.disc(Q(0, y0 + H0 + r*.38, .24), s.u, s.n, Math.min(.62, r*.26), 16); B.end(); }
        // m = with n, an oval stucco relief medallion in the tympanum instead of the round window (Valadarskaha 17, review of 27 December 2026)
        if (plain && (k0 || '').includes('m')){ const up = new THREE.Vector3(0, 1, 0), oc = Q(0, y0 + H0 + r*.34, 0), oval = (a, b, d) => { const c = oc.clone().addScaledVector(s.n, d);
            for (let q=0;q<20;q++){ const a0 = q/20*Math.PI*2, a1 = (q+1)/20*Math.PI*2;
              B.tri(c, c.clone().addScaledVector(s.u, Math.cos(a0)*a).addScaledVector(up, Math.sin(a0)*b), c.clone().addScaledVector(s.u, Math.cos(a1)*a).addScaledVector(up, Math.sin(a1)*b), s.n.clone()); } };
          const A = Math.min(1.3, r*.5), Bh = Math.min(.7, r*.27);
          B.begin(1, bi, id); oval(A, Bh, .23); B.end(); B.begin(0, bi, id); oval(A - .18, Bh - .14, .25); B.end(); B.begin(1, bi, id); oval(A*.45, Bh*.5, .27); B.end(); } }
      // 'stonebal@x/y:F[:W[:D]]' = a heavy stone balcony on floor F of the nearest wall that reads from across the street: a slab W metres
      // wide (default 2.6) standing D metres out (default 1.0) on two consoles, a balustrade of pale balusters between a plinth and a
      // handrail on the front and both sides, and a glazed balcony door behind it (Lenina 9 and Kamunistychnaya 18 needed one, 21 December 2026)
      for (const [pt, f0, w0, d0] of all('stonebal')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const F = Math.max(2, +f0 || 2), W = +w0 || 2.6, Dp = +d0 || 1.0, yB = flY(F - 1), Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        frameWin(Q(0, yB + .12, .05), s.u, s.n, Math.min(1.1, W*.42), Math.min(2.4, fl - .75), bi, id);
        B.begin(1, bi, id); B.box(Q(0, yB - .1, Dp/2), s.u, s.n, W, .26, Dp);                                       // slab
          for (const sx of [-1, 1]) B.box(Q(sx*(W/2 - .35), yB - .75, .3), s.u, s.n, .3, .65, .6);                 // consoles
          B.box(Q(0, yB + .16, Dp - .1), s.u, s.n, W, .14, .2); B.box(Q(0, yB + .92, Dp - .1), s.u, s.n, W + .1, .14, .24);   // plinth and handrail
          for (const sx of [-1, 1]){ B.box(Q(sx*(W/2 - .1), yB + .16, Dp/2), s.u, s.n, .2, .14, Dp); B.box(Q(sx*(W/2 - .1), yB + .92, Dp/2), s.u, s.n, .24, .14, Dp);
            B.box(Q(sx*(W/2 - .1), yB + .16, Dp - .1), s.u, s.n, .22, .9, .22); }                                    // end piers
          const nb = Math.max(3, Math.round((W - .4)/.28)); for (let k=0;k<nb;k++) B.box(Q(-W/2 + .3 + (k + .5)*(W - .6)/nb, yB + .3, Dp - .1), s.u, s.n, .11, .62, .11);
        B.end();
        // the balcony floor in shade behind the balusters, so the pale balusters read against it from across the street (22 December 2026)
        B.begin(8, bi, id); B.box(Q(0, yB + .3, Dp - .3), s.u, s.n, W - .5, .62, .04); B.end(); }
      // 'aprons:F' = the windows of floor F on every street front sit in raised stone surrounds: a strip each side, a cornice hood over
      // the window and a balustered apron panel under the sill, so that floor reads as the formal one (Karla Marksa 4, review of 21 December 2026)
      const apF = all('aprons')[0];
      if (apF){ const F = Math.max(1, Math.min(floors, +apF[0] || 2)), y = flY(F - 1), hh = (F < floors ? flY(F) : eave - .75) - y;
        B.begin(1, bi, id);
        for (const ed of edges){ if (!ed.facing || ed.L < 2.6) continue; const cnt = bayWs ? Math.max(1, Math.round(ed.L/bayWs)) : Math.round(ed.L/3.3), bw = ed.L/cnt, w = Math.min(bw*.5, 1.7);
          for (let k=0;k<cnt;k++){ const c = new THREE.Vector2().lerpVectors(ed.p, ed.q, (k + .5)/cnt), Q = (sx, yy, d) => P(c.x, c.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
            const y0 = y + hh*.2, y1 = y + hh*.82;
            for (const sx of [-1, 1]) B.box(Q(sx*(w/2 + .2), y0 - .1, .06), ed.u, ed.n, .26, y1 - y0 + .2, .12);
            B.box(Q(0, y1 + .08, .1), ed.u, ed.n, w + .8, .2, .22);                                         // cornice hood
            B.box(Q(0, y0 - .12, .08), ed.u, ed.n, w + .6, .12, .18);                                       // sill
            B.end(); B.begin(8, bi, id); B.box(Q(0, y + .12, .03), ed.u, ed.n, w + .4, y0 - y - .28, .05); B.end(); B.begin(1, bi, id);   // apron panel, in shade behind its balusters
            const nb = Math.max(3, Math.round(w/.26)); for (let j=0;j<nb;j++) B.box(Q(-w/2 + (j + .5)*w/nb, y + .2, .07), ed.u, ed.n, .12, Math.max(.2, y0 - y - .44), .08); } }
        B.end(); }
      // 'archwins:F' = every window of floor F on the street fronts is a tall round-arched window: glazed up into its semicircular head,
      // with glazing bars, in a pale moulded surround with a keystone; it covers the painted window there (Karla Marksa 12, 21 December 2026)
      //   'archwins:F:2' = one wider arched window under every pair of bays, centred between them, the pair's painted windows walled over
      //   (ground floors under paired upper windows, Lenina 14, review of 22 December 2026)
      //   several 'archwins' tokens give arched windows on several floors (Karla Marksa 29, review of 23 December 2026)
      //   'archwins:F:3' = big round-arched shop openings, one per bay, each a tall rectangular window in its lower part under a pale
      //   plaster lunette, in a pale moulded surround (Karla Marksa 24, review of 25 December 2026)
      for (const awF of all('archwins')){ const F0 = Math.max(1, Math.min(floors, +awF[0] || 2)); if (+awF[1] !== 3) continue; const y = flY(F0 - 1), hh = (F0 < floors ? flY(F0) : eave - .75) - y;
        for (const ed of edges){ if (!ed.facing || ed.L < 2.6) continue; const cnt = bayWs ? Math.max(1, Math.round(ed.L/bayWs)) : Math.round(ed.L/3.3), bw = ed.L/cnt;
          const w = Math.min(bw*.72, 3.2), r = w/2, y0 = y + .35, rise = Math.max(.8, hh - .55 - r - .3);
          for (let k=0;k<cnt;k++){ const c = new THREE.Vector2().lerpVectors(ed.p, ed.q, (k + .5)/cnt), Q = (sx, yy, d) => P(c.x, c.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
            B.begin(1, bi, id); archFace(Q(0, y0 - .25, .03), ed.u, ed.n, r + .3, rise + .25); B.box(Q(0, y0 + rise + r + .05, .07), ed.u, ed.n, .34, .4, .1); B.end();
            B.begin(0, bi, id); archFace(Q(0, y0, .05), ed.u, ed.n, r, rise); B.end();
            frameWin(Q(0, y0 + .1, .07), ed.u, ed.n, w - .35, rise - .1, bi, id); } } }
      for (const awF of all('archwins')){ if (+awF[1] === 3) continue; const F = Math.max(1, Math.min(floors, +awF[0] || 2)), y = flY(F - 1), hh = (F < floors ? flY(F) : eave - .75) - y, pair = +awF[1] === 2;
        for (const ed of edges){ if (!ed.facing || ed.L < 2.6) continue; const cnt = bayWs ? Math.max(1, Math.round(ed.L/bayWs)) : Math.round(ed.L/3.3), bw = ed.L/cnt;
          const w = pair ? Math.min(bw*1.15, 3.2) : Math.min(bw*.48, 1.6), r = w/2, y0 = y + hh*(pair ? .08 : .16), rise = Math.max(.6, Math.min(hh*.84 - r - .25, hh*(pair ? .7 : .62)));
          for (let k=0;k<cnt;k++){ if (pair && (k % 2 || k + 1 >= cnt)) continue;
            const c = new THREE.Vector2().lerpVectors(ed.p, ed.q, pair ? (k + 1)/cnt : (k + .5)/cnt), Q = (sx, yy, d) => P(c.x, c.y, yy).addScaledVector(ed.u, sx).addScaledVector(ed.n, d);
            if (pair){ B.begin(bt && y < bt ? 14 : 0, bi, id); B.box(Q(0, y + .05, .015), ed.u, ed.n, 2*bw - .05, hh - .1, .02); B.end(); }
            B.begin(1, bi, id); archFace(Q(0, y0 - .2, .03), ed.u, ed.n, r + .24, rise + .2); B.box(Q(0, y0 + rise + r + .02, .07), ed.u, ed.n, .3, .36, .1); B.end();
            B.begin(6, bi, id); archFace(Q(0, y0, .06), ed.u, ed.n, r, rise); B.end();
            B.begin(1, bi, id); B.box(Q(0, y0, .08), ed.u, ed.n, .08, rise + r*.95, .03); B.box(Q(0, y0 + rise, .08), ed.u, ed.n, w, .08, .03); B.box(Q(0, y0 + rise*.5, .08), ed.u, ed.n, w, .07, .03); B.end(); } } }
      // 'shopglass@x/y:W[:H]' = flush ground-floor shop windows along W metres of the nearest wall: dark glass in dark metal frames
      // between narrow grey piers, under a grey band, H metres high (default 3.2) (Kisialiova 12, review of 21 December 2026)
      //   a third value l or r puts a glazed door in a dark metal frame in the left- or right-hand bay as seen from the street (Kisialiova 12A)
      for (const [pt, w0, h0, d0, k0] of all('shopglass')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 12, Hs = +h0 || 3.2, sgDark = k0 === 'k';
        if (d0 === 'l' || d0 === 'r'){ const np0 = Math.max(2, Math.round(W/4.5)), dx = (d0 === 'r' ? 1 : -1)*(W/2 - W/np0/2), Qd = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, dx + sx).addScaledVector(s.n, d);
          B.begin(4, bi, id); B.box(Qd(0, .35, .12), s.u, s.n, 1.25, 2.35, .06); B.end();
          B.begin(6, bi, id); B.box(Qd(0, .45, .16), s.u, s.n, 1.0, 2.1, .03); B.end();
          B.begin(4, bi, id); B.box(Qd(0, 1.35, .19), s.u, s.n, .8, .06, .04); B.end(); }
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), np = Math.max(d0 === 'l' || d0 === 'r' ? 2 : 1, Math.round(W/4.5));
        // a fifth value k (after the door value, which may be empty) = the piers and bands in dark brown granite and broader, a stone-faced ground floor with big windows (Muliavina 6, review of 24 December 2026)
        B.begin(sgDark ? 12 : 2, bi, id); B.box(Q(0, Hs, .06), s.u, s.n, W, sgDark ? 1.0 : .5, .12); B.box(Q(0, 0, .06), s.u, s.n, W, .35, .12);
          for (let k=0;k<=np;k++) B.box(Q(-W/2 + k*W/np, .35, .08), s.u, s.n, sgDark ? 1.1 : .45, Hs - .35, .16); B.end();
        B.begin(6, bi, id); B.box(Q(0, .35, .03), s.u, s.n, W, Hs - .35, .04); B.end();
        B.begin(4, bi, id); for (let k=0;k<np;k++){ const cx = -W/2 + (k + .5)*W/np; B.box(Q(cx, .35, .07), s.u, s.n, .08, Hs - .35, .04); B.box(Q(cx, Hs - .9, .07), s.u, s.n, W/np - .45, .08, .04); } B.end(); }
      // 'steps@x/y:W[:H[:O]]' = a broad flight of grey stone steps W metres wide rising H metres (default .9) to the nearest wall at the point;
      // O = the top step starts O metres out from the wall, in front of a portico's stylobate (Kamunistychnaya 1, review of 28 December 2026)
      for (const [pt, w0, h0, o0] of all('steps')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 10, H = +h0 || .9, N = Math.max(2, Math.round(H/.16)), O = +o0 || 0;
        B.begin(2, bi, id); if (O > .1) B.box(P(s.c.x, s.c.y, z0).addScaledVector(s.n, (O + .1)/2), s.u, s.n, W, H, O + .1);
          for (let i=0;i<N;i++) B.box(P(s.c.x, s.c.y, z0).addScaledVector(s.n, O + .1 + (N - i - .5)*.36), s.u, s.n, W, (i + 1)*H/N, .36); B.end(); }
      // 'shopfront@x/y:W[:D[:H]]' = a glazed shop front W metres long standing D metres out (default 1.6) from the nearest wall,
      // H metres high (default 4), with glazing bars and a deep fascia band over it in the shop-glass colour (Valadarskaha 16)
      for (const [pt, w0, d0, h0] of all('shopfront')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 12, Dp = +d0 || 1.6, Hs = +h0 || 4;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(7, bi, id); B.box(Q(0, .4, Dp/2), s.u, s.n, W, Hs - 1.6, Dp); B.box(Q(0, Hs - 1.25, Dp/2 + .15), s.u, s.n, W + .3, 1.25, Dp + .3); B.end();
        B.begin(1, bi, id); B.box(Q(0, 0, Dp/2), s.u, s.n, W + .1, .4, Dp + .1);
          const nm = Math.max(2, Math.round(W/2.4)); for (let k=0;k<=nm;k++) B.box(Q((k/nm - .5)*W, .4, Dp + .01), s.u, s.n, .12, Hs - 1.6, .06);
          B.box(Q(0, Hs - 1.75, Dp + .02), s.u, s.n, W, .1, .06); B.end(); }
      // 'undercroft@x/y:H[:P]' = the ground floor of the nearest wall is an undercroft H metres high: a dark granite wall with a few small
      // windows, square dark granite piers about P metres apart (default 3.2) in the line of the front, a pale band over them
      // (Kamsamolskaya 28, night review of 17 December 2026)
      // a third value 'w' = pale square pillars in the trim colour standing under the overhang, and more glazing in the back wall (Bersana 1A, review of 28 December 2026)
      for (const [pt, h0, p0, k0] of all('undercroft')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const Hu = +h0 || 4.5, N = Math.max(1, Math.round(s.L / (+p0 || 3.2))), pale = (k0 || '').includes('w');
        const mid = (() => { const best = edges.filter(e => e.L >= 1).sort((a, b2) => { const da = new THREE.Vector2().lerpVectors(a.p, a.q, .5).distanceTo(new THREE.Vector2(x, y)), db = new THREE.Vector2().lerpVectors(b2.p, b2.q, .5).distanceTo(new THREE.Vector2(x, y)); return da - db; })[0]; return new THREE.Vector2().lerpVectors(best.p, best.q, .5); })();
        const Q = (sx, yy, d) => P(mid.x, mid.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(pale ? 14 : 12, bi, id); B.box(Q(0, 0, .04), s.u, s.n, s.L - .1, Hu, .04); B.end();   // the back wall is the same dark granite, in the shade of the floors above (with 'w', the base storeys' colour wc2)
        for (let k = pale ? 0 : 1; k<N; k += pale ? 1 : 2) frameWin(Q((k/N - .5)*s.L + s.L/(2*N), pale ? Hu*.18 : Hu*.35, .09), s.u, s.n, pale ? Math.min(1.8, s.L/N*.55) : .9, pale ? Hu*.55 : 1.2, bi, id);
        B.begin(pale ? 1 : 12, bi, id); for (let k=0; k<=N; k++){ const sx = Math.min(s.L/2 - .35, Math.max(-s.L/2 + .35, (k/N - .5)*s.L)); B.box(Q(sx, 0, pale ? 1.0 : .1), s.u, s.n, .7, Hu, .7); } B.end();
        if (pale){ B.begin(8, bi, id); B.box(Q(0, Hu - .03, .85), s.u, s.n, s.L, .04, 1.6); B.end(); }   // the soffit of the overhang, in shade
        B.begin(pale ? 0 : 1, bi, id); B.box(pale ? Q(0, Hu, .85) : Q(0, Hu, .2), s.u, s.n, s.L, pale ? .6 : .45, pale ? 1.7 : .9); B.end(); }
      // 'porchrecess@x/y:W[:H]' = an entrance porch recessed under the floors above, W metres wide and H high (default 4) on the nearest
      // wall: the back wall in shade with glazed double doors, a broad flight of granite steps along its whole width (Kamsamolskaya 28)
      for (const [pt, w0, h0] of all('porchrecess')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 8, Hp = +h0 || 4;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(8, bi, id); B.box(Q(0, .6, .09), s.u, s.n, W, Hp - .6, .02); B.end();
        const nd = Math.max(1, Math.round(W/3.4));
        for (let k=0;k<nd;k++){ const sx = (k + .5 - nd/2)*W/nd; B.begin(10, bi, id); B.box(Q(sx, .6, .11), s.u, s.n, 1.7, 2.6, .03); B.end();
          B.begin(6, bi, id); B.box(Q(sx, 3.3, .12), s.u, s.n, 1.7, .5, .02); for (const dx of [-.42, .42]) B.box(Q(sx + dx, 1.4, .13), s.u, s.n, .6, 1.2, .02); B.end(); }
        B.begin(12, bi, id); for (let i=0;i<3;i++) B.box(Q(0, 0, .45 + i*.45), s.u, s.n, W + .6, .6 - i*.2, .45); B.end(); }
      // 'segwins' = a curved wall drawn as many short segments (a rotunda or a rounded corner bay) gets one framed window per floor on each
      // segment between 1.2 and 4 m long, which the painted windows of the walls skip (the Philharmonic's rounded bay, review of 24 December 2026)
      if (feats.has('segwins')) for (const ed of edges){ if (!ed.facing || ed.L < 1.2 || ed.L > 4) continue;
        const c2 = new THREE.Vector2((ed.p.x + ed.q.x)/2, (ed.p.y + ed.q.y)/2), mid = new THREE.Vector2((ed.p.x + ed.q.x)/2, (ed.p.y + ed.q.y)/2), nn = ed.n.clone();
        if (insideR(mid.x + nn.x*.5, mid.y - nn.z*.5)) nn.negate();
        for (let f=0; f<floors; f++){ const y0 = flY(f), fh = (f < floors - 1 ? flY(f + 1) : eave - .75) - y0; if (fh < 2) continue;
          frameWin(P(c2.x, c2.y, y0 + fh*.22).addScaledVector(nn, .04), ed.u, nn, Math.min(ed.L*.62, 1.6), fh*.58, bi, id); } }
      // 'risalit@x/y:W[:D[:H[:opts]]]' = a bay W metres wide standing D metres forward of the nearest wall (default .5) from the ground to
      // H metres above the eaves (default 1.2), finished flat with a cornice and edged with pale strips; it draws its own framed window on
      // each floor; opts: a = a large round-headed window on the top floor, d = a door on the ground floor, A = one round-headed frame
      // running over every floor with the entrance door at its foot (Tram House, Masherava 3, review of 25 December 2026)
      for (const [pt, w0, d0, h0, k0] of all('risalit')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const W = +w0 || 4.4, Dp = +d0 || .5, Hx = h0 === undefined || h0 === '' ? 1.2 : +h0, k = k0 || '', top = eave + Hx;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        // c = the bay in the base storeys' colour (wc2), a coloured centre bay on a pale house; a digit 2 to 6 = that many framed windows
        // side by side on each floor instead of one (Zalataya Horka 10, review of 26 December 2026)
        const nWr = Math.max(1, +(k.match(/[2-6]/) || ['1'])[0]);
        B.begin(k.includes('c') ? 14 : 0, bi, id); B.box(Q(0, z0, Dp/2), s.u, s.n, W, top - z0, Dp); B.end();
        // b = on a two-tone house the bay's base storeys keep the base colour (wc2) up to the colour line (Internatsyanalnaya 29, review of 28 December 2026)
        if (k.includes('b') && !k.includes('c') && wc2 && bt > z0 + .5 && bt < top){ B.begin(14, bi, id); B.box(Q(0, z0, Dp/2 + .01), s.u, s.n, W + .02, bt - z0, Dp + .02); B.end(); }
        // h = a heavy cornice standing well out over the bay's flat top, with a deep frieze under it (Valadarskaha 17, review of 27 December 2026)
        if (k.includes('h')){ B.begin(1, bi, id); B.box(Q(0, top - .25, Dp/2 + .35), s.u, s.n, W + 1.0, .55, Dp + 1.1); B.box(Q(0, top - .75, Dp/2 + .12), s.u, s.n, W + .5, .5, Dp + .4); B.end();
          B.begin(8, bi, id); B.box(Q(0, top - .3, Dp/2 + .35), s.u, s.n, W + .9, .06, Dp + 1.0); B.end(); }
        B.begin(1, bi, id); B.box(Q(0, top - .05, Dp/2 + .1), s.u, s.n, W + .4, .35, Dp + .4);
          for (const sx of [-1, 1]) B.box(Q(sx*(W/2 - .2), z0 + .3, Dp + .03), s.u, s.n, .4, top - z0 - .7, .06);
          B.box(Q(0, eave - .8, Dp + .03), s.u, s.n, W, .45, .06); B.end();
        // P = giant pale pilasters, one between and either side of the window columns, from the top of the ground floor to the cornice,
        // with a small raised panel under each window of the floors above the first upper floor (Internatsyanalnaya 29, review of 28 December 2026)
        if (k.includes('P') && floors >= 2){ B.begin(1, bi, id);
          for (let j=0; j<=nWr; j++){ const sx = Math.max(-W/2 + .32, Math.min(W/2 - .32, (j/nWr - .5)*W)); B.box(Q(sx, flY(1), Dp + .07), s.u, s.n, .6, eave - .8 - flY(1), .16); }
          for (let f=2; f<floors; f++) for (let j=0; j<nWr; j++) B.box(Q((j - (nWr - 1)/2)*W/nWr, flY(f) - .05, Dp + .05), s.u, s.n, Math.min(1.3, W/nWr*.45), .5, .06);
          B.end(); }
        const fTop = floors - 1, yTop = flY(fTop), fhT = eave - .8 - yTop;
        if (k.includes('A')){ const r = Math.min(W*.3, 1.5); doorArch(Q(0, z0 + .05, Dp + .02), s.u, s.n, r, Math.max(1, yTop + fhT*.82 - r - z0), bi, id);
          B.begin(1, bi, id); archBand(Q(0, Math.max(z0 + 1, yTop + fhT*.82 - r), Dp + .05), s.u, s.n, r, r + .35, 12);
            for (const sx of [-1, 1]) B.box(Q(sx*(r + .17), z0 + .05, Dp + .05), s.u, s.n, .34, yTop + fhT*.82 - r - z0, .06); B.end(); continue; }
        for (let f=0; f<floors; f++){ const y0 = flY(f), fh = (f < floors - 1 ? flY(f + 1) : eave - .8) - y0;
          if (f === 0 && k.includes('d')){ const dw = Math.min(1.8, W*.4), dh = Math.min(2.5, fh - .5);
            B.begin(10, bi, id); B.box(Q(0, y0 + .05, Dp + .03), s.u, s.n, dw + .2, dh + .1, .04); B.end();
            B.begin(6, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*dw/4, y0 + .35, Dp + .06), s.u, s.n, dw*.38, dh - .55, .02); B.end(); continue; }
          // e = an arched portal with a wooden door under a glazed fanlight in a dark stone surround on the ground floor; g = a round-headed
          // window on floor 2 (Karla Marksa 3, review of 27 December 2026)
          if (f === 0 && k.includes('e')){ const r = Math.min(W*.3, 1.3), rise = Math.max(1, fh*.86 - r);
            B.begin(12, bi, id); B.box(Q(0, y0, Dp + .03), s.u, s.n, 2*r + .9, rise + r + .45, .06); B.end();
            doorArch(Q(0, y0 + .05, Dp + .07), s.u, s.n, r, rise, bi, id); continue; }
          // with a digit, one round-headed window in each window column (Internatsyanalnaya 29, review of 28 December 2026)
          if ((f === fTop && k.includes('a')) || (f === 1 && k.includes('g'))){ const r = Math.min(W/nWr*.24, 1.1), ya = y0 + fh*.12, rise = Math.max(.6, fh*.82 - r);
            for (let j=0; j<nWr; j++){ const ox = (j - (nWr - 1)/2)*W/nWr;
              B.begin(1, bi, id); archBand(Q(ox, ya + rise, Dp + .04), s.u, s.n, r, r + .3, 12); for (const sx of [-1, 1]) B.box(Q(ox + sx*(r + .15), ya, Dp + .04), s.u, s.n, .3, rise, .06); B.end();
              B.begin(6, bi, id); archFace(Q(ox, ya, Dp + .03), s.u, s.n, r, rise); B.end();
              B.begin(5, bi, id); B.box(Q(ox, ya, Dp + .05), s.u, s.n, .09, rise + r*.95, .02); B.box(Q(ox, ya + rise, Dp + .05), s.u, s.n, 2*r, .09, .02); B.end(); }
            continue; }
          for (let j=0; j<nWr; j++) frameWin(Q((j - (nWr - 1)/2)*W/nWr, y0 + fh*.24, Dp + .03), s.u, s.n, Math.min(1.4, W/nWr*.5), Math.min(2.2, fh*.52), bi, id); } }
      // 'pierbands[:N]' = N thin pale stripes per floor across the wall piers between the window bays of the facing walls, so the piers read
      // as banded (red brick with white bands, say) while the windows stay clear (Tram House, Masherava 3, review of 25 December 2026)
      { const pbF = [...feats].find(f => f === 'pierbands' || f.startsWith('pierbands:'));
        if (pbF && win){ const nS = Math.max(1, +pbF.split(':')[1] || 4); B.begin(5, bi, id);
          for (const ed of edges){ if (!ed.facing || ed.L < 6) continue; const cnt = Math.max(1, Math.round(ed.L/(bayWs || 3.3))), bw = ed.L/cnt, pw = bw*.42;
            for (let kk=0; kk<=cnt; kk++){ const sx = kk*bw, w2 = (kk === 0 || kk === cnt) ? pw/2 : pw, cx = kk === 0 ? w2/2 : kk === cnt ? ed.L - w2/2 : sx, c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, cx/ed.L);
              for (let f=0; f<floors; f++){ const y0 = flY(f) + (f === 0 ? .9 : .2), y1 = (f < floors - 1 ? flY(f + 1) : eave - .9) - .1;
                for (let j=0; j<nS; j++){ const yy = y0 + (j + .5)*(y1 - y0)/nS; B.box(P(c2.x, c2.y, yy).addScaledVector(ed.n, .03), ed.u, ed.n, w2, .16, .05); } } } }
          B.end(); } }
      // 'bayset@x/y:W:spec' = one bay W metres wide on the nearest wall redrawn floor by floor as a composition (an entrance bay under a
      // gable, say): a panel standing a little forward hides the painted windows from floor 2 up, framed by broad strips, and each letter
      // of spec gives the window of floor 2, 3, … : n = a plain window, w = one wide window, a = a large round-arched window with glazing
      // bars, 3 = three narrow windows side by side, - = blank wall (No. 41, review of 24 December 2026)
      for (const [pt, w0, sp] of all('bayset')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s || !sp) continue;
        const W = +w0 || 5, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), yA = flY(1) + .1, yE = eave - .8;
        B.begin(0, bi, id); B.box(Q(0, yA, .08), s.u, s.n, W, yE - yA, .16); B.end();
        B.begin(1, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(W/2 + .3), yA, .14), s.u, s.n, .7, yE - yA, .28); B.end();
        [...sp].forEach((k, i) => { const f = i + 1; if (f >= floors) return; const y0 = flY(f), fh = (f < floors - 1 ? flY(f + 1) : eave - .75) - y0, wy = y0 + fh*.22, wh = fh*.56;
          if (k === 'n') frameWin(Q(0, wy, .17), s.u, s.n, Math.min(1.3, W*.3), wh, bi, id);
          else if (k === 'w') frameWin(Q(0, wy, .17), s.u, s.n, Math.min(W*.62, 3.2), wh, bi, id);
          else if (k === '3'){ const ww = Math.min(.9, W*.17); for (const sx of [-1, 0, 1]) frameWin(Q(sx*(ww + .45), wy, .17), s.u, s.n, ww, wh, bi, id); }
          else if (k === 'a'){ const r = Math.min(W*.3, 1.4), ya = y0 + fh*.12, rise = Math.max(.5, fh*.8 - r);
            B.begin(1, bi, id); archBand(Q(0, ya + rise, .18), s.u, s.n, r, r + .3, 14); for (const sx of [-1, 1]) B.box(Q(sx*(r + .15), ya, .18), s.u, s.n, .3, rise, .06);
              B.box(Q(0, ya - .2, .2), s.u, s.n, 2*r + .7, .2, .2); B.end();
            B.begin(6, bi, id); archFace(Q(0, ya, .19), s.u, s.n, r, rise); B.end();
            B.begin(5, bi, id); B.box(Q(0, ya, .21), s.u, s.n, .1, rise + r*.95, .03); for (const fy of [.4, 1]) B.box(Q(0, ya + rise*fy, .21), s.u, s.n, 2*r, .1, .03); B.end(); } }); }
      // 'balat@x/y:F[:W[:k]]' = one balcony W metres wide (default 2.4) on floor F of the nearest wall, at the point; k = b, s, B (a heavy stone balcony), P (a deep slab with a light solid parapet), D (a deep slab with a dark railing; Dc with a canopy) or G (an enclosed glazed balcony)
      //   a fourth value picks the front: none = wrought iron, 'b' = white stone balusters, 's' = a solid painted panel (Asmolovka, 17 December 2026)
      //   a fifth value 'd' puts a glazed balcony door in the wall behind it, from the slab to the window head (Chycherina 14, review of 20 December 2026)
      for (const [pt, f0, w0, k0, d0] of all('balat')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const F = Math.max(2, +f0 || 2), W = +w0 || 2.4, yB = flY(F - 1);
        inst.balcony.push([s.c.x, s.c.y, yB, s.u, s.n, W, bi]);
        if (d0 === 'd') frameWin(P(s.c.x, s.c.y, yB + .12).addScaledVector(s.n, .05), s.u, s.n, Math.min(1.1, W*.45), Math.min(2.4, fl - .75), bi, id);
        if (k0 === 'b'){ const e0 = P(s.c.x, s.c.y, 0).addScaledVector(s.u, -W/2).addScaledVector(s.n, .95), e1 = P(s.c.x, s.c.y, 0).addScaledVector(s.u, W/2).addScaledVector(s.n, .95);
          balRuns.push([e0.x, -e0.z, e1.x, -e1.z, yB + .12, .85, bi]);
          B.begin(1, bi, id); B.box(P(s.c.x, s.c.y, yB + .95).addScaledVector(s.n, .55), s.u, s.n, W + .1, .1, .95);
            for (const sx of [-W/2, W/2]) B.box(P(s.c.x, s.c.y, yB + .1).addScaledVector(s.u, sx).addScaledVector(s.n, .55), s.u, s.n, .14, .9, .85); B.end(); }
        else if (k0 && k0[0] === 'D'){   // D: a deep slab balcony with a dark metal railing that reads from the street; Dc = with a flat canopy over it (Yanki Kupaly 23, review of 19 December 2026)
          const Dp = 1.3, Q = (sx, yy, d) => P(s.c.x, s.c.y, yB + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
          B.begin(2, bi, id); B.box(Q(0, -.22, Dp/2), s.u, s.n, W + .2, .24, Dp);
            if (k0.includes('c')) B.box(Q(0, fl - .25, Dp/2), s.u, s.n, W + .4, .14, Dp + .15); B.end();
          B.begin(4, bi, id); B.box(Q(0, .95, Dp - .05), s.u, s.n, W + .1, .06, .06);
            for (const sx of [-W/2, W/2]) B.box(Q(sx, .95, Dp/2), s.u, s.n, .06, .06, Dp);
            const nB = Math.max(4, Math.round(W/.22)); for (let k=0; k<=nB; k++) B.box(Q(-W/2 + k*W/nB, .02, Dp - .05), s.u, s.n, .035, .93, .035);
            for (let k=0; k<=4; k++) for (const sx of [-W/2, W/2]) B.box(Q(sx, .02, k*(Dp - .05)/4), s.u, s.n, .035, .93, .035);
            // Dp: a dense iron railing, its front closed by a dark metal panel so the stack reads as dark bands from across the street (No. 47, review of 24 December 2026)
            if (k0.includes('p')){ B.box(Q(0, .1, Dp - .06), s.u, s.n, W, .8, .02); for (const sx of [-W/2, W/2]) B.box(Q(sx, .1, Dp/2), s.u, s.n, .02, .8, Dp - .1); }
            B.end(); }
        else if (k0 === 'P'){   // P: an open balcony of a post-war block: a deep slab and a light solid parapet panel on its front and ends, so a stack of them throws deep shade and reads from across the street (Karla Marksa 42, review of 30 December 2026)
          const Dp = 1.4, Q = (sx, yy, d) => P(s.c.x, s.c.y, yB + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
          B.begin(2, bi, id); B.box(Q(0, -.2, Dp/2), s.u, s.n, W + .2, .22, Dp); B.end();
          B.begin(1, bi, id); B.box(Q(0, .02, Dp - .06), s.u, s.n, W + .2, 1.0, .1);
            for (const sx of [-W/2, W/2]) B.box(Q(sx, .02, Dp/2), s.u, s.n, .1, 1.0, Dp - .1); B.end(); }
        else if (k0 === 'B'){   // B: a heavy stone balcony, a thick slab on the wall with a row of white balusters and a top rail (Kamunistychnaya 18, review of 19 December 2026)
          const Dp = 1.15, Q = (sx, yy, d) => P(s.c.x, s.c.y, yB + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
          B.begin(1, bi, id); B.box(Q(0, -.3, Dp/2), s.u, s.n, W + .3, .32, Dp); B.box(Q(0, .92, Dp - .1), s.u, s.n, W + .2, .16, .26);
            for (const sx of [-W/2, W/2]) B.box(Q(sx, .02, Dp/2), s.u, s.n, .2, .92, Dp - .1);
            const nB = Math.max(3, Math.round(W/.3)); for (let k=1; k<nB; k++) B.box(Q(-W/2 + k*W/nB, .02, Dp - .1), s.u, s.n, .11, .9, .11);
            B.box(Q(0, .02, Dp - .1), s.u, s.n, W, .12, .2); B.end(); }
        else if (k0 === 'G'){   // G: an enclosed glazed balcony of a post-war block: a slab, a light panelled lower front with ribs, a band of glazing in pale frames and a roof slab, so a stack of them reads as one glazed bay (Muliavina 3, review of 24 December 2026)
          const Dp = 1.2, hh = fl - .1, Q = (sx, yy, d) => P(s.c.x, s.c.y, yB + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
          B.begin(1, bi, id); B.box(Q(0, -.15, Dp/2), s.u, s.n, W + .1, .17, Dp); B.box(Q(0, 0, Dp - .05), s.u, s.n, W, .95, .1);
            for (const sx of [-1, 1]) B.box(Q(sx*(W/2 - .05), 0, Dp/2), s.u, s.n, .1, .95, Dp - .1);
            B.box(Q(0, hh - .16, Dp/2), s.u, s.n, W + .1, .16, Dp); B.end();
          B.begin(2, bi, id); for (let k=1; k<6; k++) B.box(Q(-W/2 + k*W/6, .05, Dp + .01), s.u, s.n, .05, .85, .02); B.end();
          B.begin(6, bi, id); B.box(Q(0, .95, Dp - .06), s.u, s.n, W - .1, hh - 1.15, .03);
            for (const sx of [-1, 1]) B.box(Q(sx*(W/2 - .06), .95, Dp/2), s.u, s.n, .03, hh - 1.15, Dp - .15); B.end();
          B.begin(5, bi, id); for (let k=1; k<4; k++) B.box(Q(-W/2 + k*W/4, .95, Dp - .03), s.u, s.n, .07, hh - 1.15, .03); B.end(); }
        else if (k0 === 's'){ B.begin(10, bi, id); B.box(P(s.c.x, s.c.y, yB + .1).addScaledVector(s.n, .97), s.u, s.n, W, .9, .06);
            for (const sx of [-W/2, W/2]) B.box(P(s.c.x, s.c.y, yB + .1).addScaledVector(s.u, sx).addScaledVector(s.n, .5), s.u, s.n, .06, .9, .9); B.end(); }
        else inst.rail.push([s.c.x, s.c.y, yB + .12, s.u, s.n, W, bi]); }
      // 'fronton@x/y[:W[:w]]' = a cross gable W metres wide (default 9) rising from the eaves over the middle of the wall at the point, its
      // own little gabled roof running back into the main one; a half-round moulding with a half-moon window in it, or with 'w' a big
      // half-round glazed window over a balcony with white balusters (Kisialiova 25, Chycheryna 10: Asmolovka, 17 December 2026), or with 'p' nothing
      // with 'pf' a plain pediment that may stand on a flat-roofed part: the entablature over a portico (the Philharmonic, review of 24 December 2026)
      // with 'f' the half-moon moulding over a pediment that stands on a flat-roofed part, the gable rising from the parapet (Chyrvonaya 19, review of 30 December 2026)
      // an optional 4th field gives the pitch in degrees (default 30): a classical portico pediment is lower, about 18 (the Philharmonic, review of 30 December 2026)
      for (const [pt, w0, k0, a0] of all('fronton')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s || (ri < 0 && !(k0 || '').includes('f'))) continue;
        const W = +w0 || 9, hF = W/2*Math.tan((+a0 || 30)*Math.PI/180), Dp = 5.5, U = new THREE.Vector3(0, 1, 0);
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, eave + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(3, bi, id); B.pediment(Q(0, -.02, -Dp), s.u, s.n, W + .7, hF + .25, Dp - .45); B.end();   // its roof, behind the gable wall
        B.begin(0, bi, id); B.pediment(Q(0, -.05, -.45), s.u, s.n, W, hF, .5); B.end();
        B.begin(1, bi, id); B.box(Q(0, -.25, .03), s.u, s.n, W + .3, .28, .2); B.end();   // the cornice runs across the foot of the gable
        if (k0 === 'pf'){ // a raking cornice along both slopes, standing forward of the tympanum, so the pediment reads as a framed triangle
          const sl = Math.hypot(W/2, hF) + .5;
          B.begin(1, bi, id);
          for (const sx of [-1, 1]){ const d = new THREE.Vector3().copy(s.u).multiplyScalar(W/2).addScaledVector(U, -sx*hF).normalize();
            B.box(Q(sx*W/4, hF/2 - .1, .12), d, s.n, sl, .32, .5); }
          B.end(); }
        if (k0 === 'p' || k0 === 'pf') continue;                                          // 'p' = a plain pediment, nothing in it (Kuibysheva 27)
        const win = k0 === 'w', R = win ? Math.min(1.7, hF*.78) : hF*.55, K = 16;
        const at = (r, a, t) => Q(0, .05, 0).addScaledVector(s.u, r*Math.cos(a)).addScaledVector(U, r*Math.sin(a)).addScaledVector(s.n, t);
        const Rg = win ? R : R*.55;
        B.begin(6, bi, id); for (let k=0;k<K;k++) B.quad(at(0, 0, .08), at(Rg, Math.PI*k/K, .08), at(Rg, Math.PI*(k+1)/K, .08), at(0, 0, .08)); B.end();
        B.begin(1, bi, id);
        for (let k=0;k<K;k++){ const a0 = Math.PI*k/K, a1 = Math.PI*(k+1)/K, Ro = R + .12, Ri = R - .06;   // the arch moulding, or the window's frame
          B.quad(at(Ri, a0, .12), at(Ro, a0, .12), at(Ro, a1, .12), at(Ri, a1, .12), s.n); }
        for (const a of win ? [Math.PI/4, Math.PI/2, 3*Math.PI/4] : [Math.PI/2]) B.box(at(Rg/2, a, .1).addScaledVector(U, -.04), new THREE.Vector3().subVectors(at(Rg, a, 0), at(0, a, 0)).normalize(), s.n, Rg, .08, .04);
        B.end();
        if (win){ const Wb = 2*R + .8, yB = eave - .2;
          inst.balcony.push([s.c.x, s.c.y, yB, s.u, s.n, Wb, bi]);
          const e0 = P(s.c.x, s.c.y, 0).addScaledVector(s.u, -Wb/2).addScaledVector(s.n, .95), e1 = P(s.c.x, s.c.y, 0).addScaledVector(s.u, Wb/2).addScaledVector(s.n, .95);
          balRuns.push([e0.x, -e0.z, e1.x, -e1.z, yB + .12, .85, bi]);
          B.begin(1, bi, id); B.box(P(s.c.x, s.c.y, yB + .95).addScaledVector(s.n, .55), s.u, s.n, Wb + .1, .1, .95); B.end(); } }
      // 'walldormer@x/y[:W]' = a small gabled dormer standing on the wall at the point, its front flush with the facade, clad in painted
      // sheet metal (role 10), a window in it (Asmolovka's hipped houses, 17 December 2026)
      for (const [pt, w0] of all('walldormer')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 2.6, Hd = 1.7, Dd = 2.2;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, eave + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(10, bi, id); B.box(Q(0, -.3, .1 - Dd/2), s.u, s.n, W, Hd + .3, Dd); B.pediment(Q(0, Hd, -Dd + .15), s.u, s.n, W + .35, 1.0, Dd + .05); B.end();
        B.begin(6, bi, id); B.box(Q(0, .2, .11), s.u, s.n, .95, 1.0, .02); B.end();
        B.begin(1, bi, id); B.box(Q(0, .12, .13), s.u, s.n, 1.15, .1, .05); B.box(Q(0, .7, .13), s.u, s.n, .06, 1.0, .04); B.end(); }
      // 'boxdormers[:W[:S[:N]]]' = wide box dormers W metres wide (default 3.4), about S metres apart (default 8), on the roof slope over every
      // street front 8 m or longer: flat-topped boxes clad in the roof colour (sheet metal), set a little back from the eave, each with a strip
      // of N small framed windows (default 3). Add 'nodormers' as well to drop the small automatic dormers (Internatsyanalnaya 5, review of 31 December 2026)
      for (const [w0, s0, n0] of all('boxdormers').concat(feats.has('boxdormers') ? [[]] : [])){ const W = +w0 || 3.4, S = +s0 || 8, NW = Math.max(1, Math.round(+n0 || 3)), Hd = 1.6, Dd = 2.6, back = .3;
        for (const ed of edges){ if (!ed.facing || ed.L < 8) continue; const nn = ed.n.clone(); const mid = ed.p.clone().lerp(ed.q, .5);
          if (insideR(mid.x + nn.x*.5, mid.y - nn.z*.5)) nn.negate();
          const k = Math.max(1, Math.round((ed.L - 2)/S)), step = ed.L/k;
          for (let j=0; j<k; j++){ const c = ed.p.clone().lerp(ed.q, (j + .5)/k), Q = (sx, yy, d) => P(c.x, c.y, eave + yy).addScaledVector(ed.u, sx).addScaledVector(nn, d - back);
            const w = Math.min(W, step - 1.2); if (w < 1.4) continue;
            B.begin(3, bi, id); B.box(Q(0, 0, -Dd/2), ed.u, nn, w, Hd, Dd); B.box(Q(0, Hd, -Dd/2 + .12), ed.u, nn, w + .3, .14, Dd + .24); B.end();
            const ww = Math.min(.9, (w - .5)/NW - .25), wh = Hd*.52;
            for (let m=0; m<NW; m++) frameWin(Q((m - (NW - 1)/2)*(w - .5)/NW, (Hd - wh)*.5, .01), ed.u, nn, ww, wh, bi, id); } } }
      // 'awnrow@x/y[:N[:H[:W]]]' = a row of N shop awnings (default one per bay) over the ground floor of the nearest wall only, their tops H metres up
      // (default just under the first floor), over a stretch W metres long centred on the point (default the whole wall); colour from 'awn:rrggbb'.
      // For a short front, part of a front, or one front of a corner house (Internatsyanalnaya 6 and 8, review of 31 December 2026)
      for (const [pt, n0, h0, w0] of all('awnrow')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const awTok = [...feats].find(f => f.startsWith('awn:')), awC = awTok ? parseInt(awTok.slice(4), 16) : 0x1f5a3c;
        const span = Math.min(s.L, +w0 || s.L), N = Math.max(1, Math.round(+n0 || span/Math.max(2.4, bayWs || 3.2))), bw = span/N, hA = +h0 || Math.min((gh || fl) - .2, 3.4);
        const p0 = s.c.clone().addScaledVector(new THREE.Vector2(s.u.x, -s.u.z), +w0 ? -span/2 : -s.t);
        for (let k=0; k<N; k++){ const c2 = p0.clone().addScaledVector(new THREE.Vector2(s.u.x, -s.u.z), (k + .5)*bw); inst.awning.push([c2.x, c2.y, hA, s.u, s.n, bw*.82, awC, bi]); } }
      // 'atticbay@x/y[:W[:H[:N]]]' = a square attic storey W metres wide (default 6) and H high (default 3) standing on the cornice of the nearest
      // wall, flush with it, above the roofline only: N round-arched windows in a row (default 3), a cornice, and a low half-round crest with a
      // moulded rim on top (the centre of the Garni hotel, Internatsyanalnaya 11, review of 31 December 2026)
      for (const [pt, w0, h0, n0] of all('atticbay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 6, Ha = +h0 || 3, N = Math.max(1, Math.round(+n0 || 3)), Da = 2.6;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, eave + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), back = s.n.clone().negate();
        B.begin(0, bi, id); B.box(Q(0, -.4, -Da/2 + .04), s.u, s.n, W, Ha + .4, Da); archFace(Q(0, Ha + .25, .03), s.u, s.n, W*.34, 0); archFace(Q(0, Ha + .25, -.3), s.u, back, W*.34, 0); B.end();
        B.begin(1, bi, id); B.box(Q(0, Ha, -Da/2 + .12), s.u, s.n, W + .3, .25, Da + .25); archBand(Q(0, Ha + .25, .06), s.u, s.n, W*.34 - .18, W*.34, 12); B.end();
        const ww = Math.min(1.1, W/N*.45), wh = Math.min(1.5, Ha*.5), y0 = Math.max(.3, (Ha - wh - ww/2)*.5);
        for (let m=0; m<N; m++){ const sx = (m - (N - 1)/2)*W/N; frameWin(Q(sx, y0, .04), s.u, s.n, ww, wh, bi, id);
          B.begin(6, bi, id); archFace(Q(sx, y0 + wh, .06), s.u, s.n, ww/2, 0, 8); B.end(); B.begin(5, bi, id); archBand(Q(sx, y0 + wh, .07), s.u, s.n, ww/2, ww/2 + .12, 8); B.end(); } }
      // 'stepgable@x/y[:W[:H[:N]]]' = a crow-stepped gable W metres wide (default 5) rising H metres (default 3.6) over the eaves of the nearest wall,
      // flush with it, in the wall colour with white coping on every step, N pointed-arch windows in its lower part (default 2) and a small one
      // above them (Kirava 11, review of 31 December 2026)
      for (const [pt, w0, h0, n0] of all('stepgable')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 5, Hg = +h0 || 3.6, N = Math.max(0, Math.round(n0 === undefined ? 2 : +n0)), S = 3, th = Hg/S, Dg = .45;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, eave + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        for (let k=0; k<S; k++){ const wk = W*(1 - k/(S + .6));
          B.begin(0, bi, id); B.box(Q(0, k*th - (k ? 0 : .3), -Dg/2 + .02), s.u, s.n, wk, th + (k ? 0 : .3), Dg); B.end();
          B.begin(5, bi, id); for (const sx of [-1, 1]) B.box(Q(sx*(wk/2 - .18), (k + 1)*th - .12, -Dg/2 + .05), s.u, s.n, .44, .18, Dg + .1); if (k === S - 1) B.box(Q(0, (k + 1)*th - .12, -Dg/2 + .05), s.u, s.n, wk, .18, Dg + .1); B.end(); }
        const ww = Math.min(.8, W/(N + 1)*.6), wh = th*1.1;
        for (let m=0; m<N; m++){ const sx = (m - (N - 1)/2)*ww*1.7; frameWin(Q(sx, .35, .04), s.u, s.n, ww, wh, bi, id); B.begin(6, bi, id); archFace(Q(sx, .35 + wh, .06), s.u, s.n, ww/2, 0, 6); B.end(); }
        if (N) frameWin(Q(0, th*2 + .1, .04), s.u, s.n, ww*.7, th*.55, bi, id); }
      // 'whitebay@x/y:W:A-B' = a plain white rendered panel W metres wide on floors A to B of the nearest wall (a rendered corner bay on a brick house),
      // standing a little proud, with a small cornice on top and a pair of framed windows on each of its floors (Kirava 11, review of 31 December 2026)
      for (const [pt, w0, fr] of all('whitebay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 3, [fa, fb] = (fr || '2-3').split('-').map(Number), A = Math.max(1, fa || 2), Bf = Math.min(floors, fb || A);
        const ya = flY(A - 1), yb = Bf < floors ? flY(Bf) : eave - .4, Q = (sx, yy, d) => P(s.c.x, s.c.y, yy).addScaledVector(s.u, sx).addScaledVector(s.n, d);
        B.begin(5, bi, id); B.box(Q(0, ya, .08), s.u, s.n, W, yb - ya, .16); B.box(Q(0, yb, .18), s.u, s.n, W + .3, .22, .36); B.end();
        for (let f = A - 1; f < Bf; f++){ const f0 = flY(f), f1 = f < floors - 1 ? flY(f + 1) : eave - .4, fh = f1 - f0, ww = Math.min(.9, W*.3);
          for (const sx of [-1, 1]) frameWin(Q(sx*W*.22, f0 + fh*.24, .17), s.u, s.n, ww, fh*.52, bi, id); } }
      // 'podium@x/y:W:D:H' = a raised granite forecourt W metres wide and D deep in front of the nearest wall, H metres high, with a
      // wide flight of steps in the middle of its front and a stone balustrade along the rest (No. 27, review of 17 December 2026)
      for (const [pt, w0, d0, h0] of all('podium')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 20, Dp = +d0 || 10, Hp = +h0 || 1.6;
        const Pt = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), sw = Math.min(W*.4, 9), ns = Math.max(3, Math.round(Hp/.3));
        B.begin(2, bi, id); B.box(Pt(0, 0, Dp/2), s.u, s.n, W, Hp, Dp);
        for (let k=0;k<ns;k++) B.box(Pt(0, 0, Dp + (ns - k)*.35 - .175), s.u, s.n, sw, Hp*(k + 1)/ns, .35);
        B.end();
        for (const sg of [-1, 1]){ const e0 = Pt(sg*sw/2, Hp, Dp - .2), e1 = Pt(sg*W/2, Hp, Dp - .2); balRuns.push([e0.x, -e0.z, e1.x, -e1.z, z0 + Hp, .9, bi]); }
      }
      // 'pedbay@x/y:W:D' = a bay W metres wide standing D metres forward of the nearest wall, rising one storey above the eaves to a
      // triangular pediment, with a two-storey arched passage at its foot and a balcony across it on the floor under the top one
      // (Lenina St 5, review of 17 December 2026)
      // options (4th field): 'n' = no passage, the bay stands from the ground with a doorway at its foot; 'aF' = the middle window of floor F
      // (default 2) is a tall arched window with a balcony under it; 'l' = low: the bay stops at the eaves under a small gable
      // (Savetskaya 17 and 19, review of 17 December 2026)
      // 'p' = a tall pediment (about a third of the bay's width high) with a finial on its apex; 'bF' = a heavy stone balcony on brackets
      // across the bay front on floor F, with balusters, in place of the light balcony under the top floor (Lenina 3, review of 23 December 2026)
      for (const [pt, w0, d0, o0] of all('pedbay')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 11, Dp = +d0 || .7, opt = o0 || '', low = opt.includes('l'), Hx = low ? 0 : fl + .4;
        const noPass = opt.includes('n'), am = /a(\d)?/.exec(opt), archMid = !!am, archF = am ? Math.max(1, (+am[1] || 2) - 1) : -1;
        const Pt = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), Hb = eave - z0, g1 = opt.includes('g'), yp = noPass ? 0 : flY(g1 ? 1 : 2) - z0;   // 'g' = the passage is the height of a tall ground floor only
        B.begin(0, bi, id); B.box(Pt(0, yp, Dp/2), s.u, s.n, W, Hb + Hx - yp, Dp); if (!low) B.box(Pt(0, Hb - .2, -1.2), s.u, s.n, W, Hx + .2, 2.4); B.end();
        B.begin(1, bi, id);
        for (const sx of [-1, 1]) B.box(Pt(sx*(W/2 - .3), 0, Dp/2 + .08), s.u, s.n, .6, Hb + Hx, Dp + .16);
        B.box(Pt(0, Hb + Hx, Dp/2 - .4), s.u, s.n, W + .6, .45, Dp + 1.6); const tallP = /p/.test(opt), pH = tallP ? Math.min(4.6, W*.34) : Math.min(low ? 1.6 : 3.2, W*.26);
        // 'h' = the storey above the eaves is capped by a low hipped roof in the roof colour instead of a pediment (Savetskaya 17, review of 27 December 2026)
        const hipC = opt.includes('h') && !low;
        if (!hipC){ B.pediment(Pt(0, Hb + Hx + .45, low ? Dp - .5 : -.6), s.u, s.n, W + .6, pH, low ? .5 : Dp + 1.0);
          if (!low) for (const sx of [-1, 1]) B.cylinder(Pt(sx*(W/2 + .1), Hb + Hx + .45, Dp/2), .25, .9, 8, .1); }
        if (tallP && !hipC) B.cylinder(Pt(0, Hb + Hx + .45 + pH - .1, Dp/2), .28, 1.1, 8, .1);
        B.end();
        if (hipC){ const yH = Hb + Hx + .45, hh = Math.min(1.8, W*.13), f0 = Dp + 1.2, b0 = -2.8, hw = W/2 + .3, dm = (f0 + b0)/2, rr = Math.min(hw - .3, (f0 - b0)/2);
          const FL = Pt(-hw, yH, f0), FR = Pt(hw, yH, f0), BL = Pt(-hw, yH, b0), BR = Pt(hw, yH, b0), RL = Pt(-hw + rr, yH + hh, dm), RR = Pt(hw - rr, yH + hh, dm), mid = Pt(0, yH, dm);
          const face = (pts) => { const a = new THREE.Vector3().subVectors(pts[1], pts[0]), b = new THREE.Vector3().subVectors(pts[2], pts[0]), nn = new THREE.Vector3().crossVectors(a, b).normalize();
            const cc = pts.reduce((m, q) => m.add(q), new THREE.Vector3()).divideScalar(pts.length); if (nn.dot(cc.sub(mid)) < 0){ nn.negate(); pts = pts.slice().reverse(); }
            if (pts.length === 3) B.tri(pts[0], pts[1], pts[2], nn); else B.quad(pts[0], pts[1], pts[2], pts[3], nn); };
          B.begin(3, bi, id); face([FL, FR, RR, RL]); face([BR, BL, RL, RR]); face([BL, FL, RL]); face([FR, BR, RR]); B.end(); }
        let nW = Math.max(2, Math.round(W/3.4)); if (archMid && nW % 2 === 0) nW = nW === 2 ? 1 : nW + 1;   // an odd count, so the arched window has a middle place
        // 'w' = with 'n', windows on the ground floor of the bay either side of the door; 'T' = the arched window is tall and wide, nearly the
        // full height of its floor (Savetskaya 17, review of 27 December 2026)
        const gw = noPass && opt.includes('w'), tallA = opt.includes('T');
        // 'S' = the middle window of every floor between the ground floor and the top one is a tall three-light stair window with
        // mullions, nearly the height of its floor (Savetskaya 19, review of 27 December 2026)
        const stairS = opt.includes('S');
        for (let f=(gw ? 0 : noPass || g1 ? 1 : 2); f<=(low ? floors - 1 : floors); f++){ const y0 = f < floors ? flY(f) - z0 : Hb, fh = f < floors - 1 ? flY(f+1) - flY(f) : f < floors ? eave - .75 - flY(f) : Hx, hh = Math.min(2.0, fh*.5);
          for (let k=0;k<nW;k++){ const sx = (k - (nW-1)/2)*(W/nW);   // framed windows on every floor of the bay, its own storey above the eaves included
            if (f === 0){ if (Math.abs(sx) < 1.7) continue; const gh = (flY(1) - z0)*.42;   // ground-floor windows beside the door
              B.begin(5, bi, id); B.box(Pt(sx, (flY(1) - z0)*.3 - .18, Dp + .01), s.u, s.n, 1.66, gh + .36, .03); B.end();
              B.begin(6, bi, id); B.box(Pt(sx, (flY(1) - z0)*.3, Dp + .03), s.u, s.n, 1.3, gh, .03); B.end(); continue; }
            if (stairS && f >= 1 && f < floors - 1 && k === (nW-1)/2 && f !== archF){ const sw = Math.min(2.7, W*.55), sy = y0 + fh*.08, sh = fh*.82;
              B.begin(5, bi, id); B.box(Pt(sx, sy - .18, Dp + .01), s.u, s.n, sw + .36, sh + .36, .03); B.end();
              B.begin(6, bi, id); B.box(Pt(sx, sy, Dp + .03), s.u, s.n, sw, sh, .03); B.end();
              B.begin(5, bi, id); for (const q of [-1, 1]) B.box(Pt(sx + q*sw/6, sy, Dp + .05), s.u, s.n, .1, sh, .03); B.box(Pt(sx, sy + sh*.72, Dp + .05), s.u, s.n, sw, .09, .03); B.end(); continue; }
            if (archMid && f === archF && k === (nW-1)/2){ const ww = tallA ? 2.1 : 1.6, ah = tallA ? fh + .9 : fh*.72, rr = ww/2, yA0 = tallA ? y0 - .9 : y0 + fh*.12;   // the tall arched window
              B.begin(5, bi, id); B.box(Pt(sx, yA0 - .18, Dp + .01), s.u, s.n, ww + .36, ah - rr + .18, .03); archBand(Pt(sx, yA0 + ah - rr, Dp + .02), s.u, s.n, rr, rr + .18, 10); B.end();
              B.begin(6, bi, id); B.box(Pt(sx, yA0, Dp + .03), s.u, s.n, ww, ah - rr, .03);
              for (let q=0;q<10;q++){ const a0 = Math.PI*q/10, a1 = Math.PI*(q+1)/10; B.tri(Pt(sx, yA0 + ah - rr, Dp + .035), Pt(sx + Math.cos(a0)*rr, yA0 + ah - rr + Math.sin(a0)*rr, Dp + .035), Pt(sx + Math.cos(a1)*rr, yA0 + ah - rr + Math.sin(a1)*rr, Dp + .035), s.n.clone()); }
              B.end(); continue; }
            B.begin(5, bi, id); B.box(Pt(sx, y0 + fh*.24 - .18, Dp + .01), s.u, s.n, 1.66, hh + .36, .03); B.end();
            B.begin(6, bi, id); B.box(Pt(sx, y0 + fh*.24, Dp + .03), s.u, s.n, 1.3, hh, .03); B.end(); } }
        if (noPass){ B.begin(1, bi, id); B.box(Pt(0, 0, Dp + .02), s.u, s.n, 2.3, 3.0, .08); B.end(); B.begin(10, bi, id); B.box(Pt(0, .1, Dp + .07), s.u, s.n, 1.6, 2.7, .04); B.end();
          if (archMid && !low){ const bc1 = new THREE.Vector2(s.c.x, s.c.y).addScaledVector(new THREE.Vector2(s.n.x, -s.n.z), Dp); const yb1 = flY(archF) - (tallA ? .9 : 0); inst.balcony.push([bc1.x, bc1.y, yb1, s.u, s.n, 2.4, bi]); inst.rail.push([bc1.x, bc1.y, yb1 + .12, s.u, s.n, 2.4, bi]); } }
        // passage arch through the two lowest floors
        if (!noPass){ const r = Math.min(2.4, W*.22), rise = yp - .4 - r;
        B.begin(1, bi, id); B.box(Pt(0, 0, .12), s.u, s.n, 2*r + 1.4, yp - .1, .2); B.end();
        passage(Pt(0, 0, .24), s.u, s.n, r, rise, bi, id); }
        const bc = new THREE.Vector2(s.c.x, s.c.y).addScaledVector(new THREE.Vector2(s.n.x, -s.n.z), Dp), yb = flY(floors - 2);
        const hb = /b(\d)/.exec(opt);
        if (hb){ const yB = flY(Math.max(1, +hb[1] - 1)) - z0, Wb = W - .8, Db = 1.2;   // the heavy stone balcony across the bay
          B.begin(1, bi, id); B.box(Pt(0, yB - .3, Dp + Db/2), s.u, s.n, Wb + .3, .34, Db);
            for (let k=0;k<5;k++) B.box(Pt((k/4 - .5)*(Wb - .6), yB - 1.0, Dp + .35), s.u, s.n, .35, .7, .7);
            B.box(Pt(0, yB + .92, Dp + Db - .12), s.u, s.n, Wb + .2, .16, .26);
            for (const sx of [-1, 1]) B.box(Pt(sx*(Wb/2 - .1), yB + .04, Dp + Db/2), s.u, s.n, .22, 1.0, Db);
            const nbl = Math.round(Wb/.3); for (let k=0;k<nbl;k++) B.box(Pt(-Wb/2 + .25 + (k + .5)*(Wb - .5)/nbl, yB + .04, Dp + Db - .12), s.u, s.n, .11, .88, .11);
          B.end();
          B.begin(8, bi, id); B.box(Pt(0, yB + .1, Dp + Db - .32), s.u, s.n, Wb - .5, .7, .04); B.end(); }
        else if (!low){ inst.balcony.push([bc.x, bc.y, yb, s.u, s.n, W - 1.2, bi]); inst.rail.push([bc.x, bc.y, yb + .12, s.u, s.n, W - 1.2, bi]); }
      }
      // 'metro@x/y' = a wide dark station entrance with the red metro M above it (Metro headquarters)
      for (const [pt] of all('metro')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        const c0 = P(s.c.x, s.c.y, z0).addScaledVector(s.n, .12);
        B.begin(6, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, .3, 0)), s.u, s.n, 8, 3.6, .12); B.end();
        B.begin(1, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, 3.9, 0)).addScaledVector(s.n, .9), s.u, s.n, 9.4, .35, 2); B.end();
        signs.push({ text:'М', c:c0.clone().add(new THREE.Vector3(0, 6.6, 0)).addScaledVector(s.n, .2), n:s.n.clone(), w:22, h:2.8, ink:'#c8102e' });
      }
      // 'winstrip@x/y' = one narrow vertical strip of small windows up an otherwise blank wall (the Metro tower)
      // 'winstrip@x/y:W:C:R[:A]' = a grid of narrow slit windows over W metres: C columns, R slits a storey, from floor A (default 2) to under the
      // eaves, standing a little proud so it shows on a blank stair tower face ('blankwall'), as on late-Soviet office stair towers (Bersana 14, review of 30 December 2026)
      for (const [pt, w0, c0, r0, a0] of all('winstrip')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue;
        if (!w0){ B.begin(6, bi, id); for (let yy = z0 + 1.6; yy < eave - 2.2; yy += fl) B.box(P(s.c.x, s.c.y, yy).addScaledVector(s.n, .04), s.u, s.n, 1.0, 1.5, .05); B.end(); continue; }
        const W = +w0, C = Math.max(1, +c0 || 4), R = Math.max(1, +r0 || 2), pw = Math.min(.5, W/C*.45), ph = fl/R*.62, y0 = flY(Math.max(1, +a0 || 2) - 1) + .3;
        B.begin(6, bi, id);
        for (let yy = y0; yy + ph < eave - .9; yy += fl/R) for (let k=0; k<C; k++) B.box(P(s.c.x, s.c.y, yy).addScaledVector(s.u, (k + .5)*W/C - W/2).addScaledVector(s.n, .14), s.u, s.n, pw, ph, .04);
        B.end();
      }
      // 'stairgrid@x/y[:W[:C]]' = the stairwell shaft of a late-Soviet block of flats: a strip W metres wide (default 2) standing a little forward
      // of the nearest wall from the ground to under the eaves, with a grid of small square landing windows, C columns (default 3) and one row
      // every half storey, and at its foot the entrance: a panelled door with a glazed top under a flat slab canopy (Karla Marksa 42, review of 30 December 2026)
      for (const [pt, w0, c0] of all('stairgrid')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 2, C = Math.max(1, +c0 || 3), Dp = .35;
        const Q = (sx, yy, d) => P(s.c.x, s.c.y, z0 + yy).addScaledVector(s.u, sx).addScaledVector(s.n, d), Ht = eave - z0 - .25;
        B.begin(0, bi, id); B.box(Q(0, 0, Dp/2), s.u, s.n, W, Ht, Dp); B.end();
        B.begin(1, bi, id); B.box(Q(0, Ht, Dp/2), s.u, s.n, W + .2, .25, Dp + .1); B.end();
        const pw = Math.min(.6, W/C - .25), ph = Math.min(.6, fl*.25), y0 = 3.2;
        B.begin(6, bi, id);
        for (let yy = y0; yy + ph < Ht - .4; yy += fl/2) for (let k=0; k<C; k++) B.box(Q(-W/2 + (k + .5)*W/C - pw/2 + pw/2, yy, Dp + .02), s.u, s.n, pw, ph, .03);
        B.box(Q(0, 2.05, Dp + .02), s.u, s.n, Math.min(1.3, W - .3), .45, .03);   // the glazed top over the door
        B.end();
        B.begin(10, bi, id); B.box(Q(0, 0, Dp + .02), s.u, s.n, Math.min(1.3, W - .3), 2.0, .04); B.end();
        B.begin(2, bi, id); B.box(Q(0, 2.6, Dp + .7), s.u, s.n, W + .6, .16, 1.4); B.end();   // the slab canopy
      }
      // 'glasscentre@x/y:W' = a glazed centre section W metres wide, the full height of the facade, with the main entrance at its foot
      for (const [pt, w0] of all('glasscentre')){ const [x, y] = xy(pt), s = edgeAt(x, y); if (!s) continue; const W = +w0 || 14, y0 = z0 + .6, hh = eave - .9 - y0;
        const c0 = P(s.c.x, s.c.y, y0).addScaledVector(s.n, .55);
        B.begin(0, bi, id); B.box(P(s.c.x, s.c.y, z0).addScaledVector(s.n, .25), s.u, s.n, W + 1.6, eave - z0 + 1.6, .5); B.end();
        B.begin(6, bi, id); B.box(c0, s.u, s.n, W, hh, .06); B.end();
        B.begin(1, bi, id); const nv = Math.max(2, Math.round(W/1.8)); for (let k=0;k<=nv;k++) B.box(c0.clone().addScaledVector(s.u, (k/nv - .5)*W).addScaledVector(s.n, .05), s.u, s.n, .16, hh, .1);
        for (let yy = (gh || fl); yy < hh; yy += fl) B.box(c0.clone().add(new THREE.Vector3(0, yy - .6, 0)).addScaledVector(s.n, .05), s.u, s.n, W, .22, .08);
        B.box(c0.clone().add(new THREE.Vector3(0, 3.1, 0)).addScaledVector(s.n, 1.3), s.u, s.n, W*.6, .3, 2.6);
        B.end();
        B.begin(10, bi, id); B.box(c0.clone().addScaledVector(s.n, .08), s.u, s.n, W*.42, 2.9, .06); B.end();
      }
      // 'glasspav' = blue glass shop pavilions standing out from the ground floor along the main front (Metro headquarters)
      if (feats.has('glasspav') && mh < 1) for (const ed of edges){ if (!ed.facing || ed.L < 30) continue;
        const s = edgeAt((ed.p.x + ed.q.x)/2, (ed.p.y + ed.q.y)/2), np = Math.max(1, Math.floor(ed.L/16)), slot = ed.L/np, len = slot - 3.2, dP = 3.4, hP = 3.7;
        for (let i=0;i<np;i++){ const c2 = new THREE.Vector2().lerpVectors(ed.p, ed.q, (i + .5)/np), c0 = P(c2.x, c2.y, 0).addScaledVector(s.n, dP/2);
          B.begin(7, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, .35, 0)), s.u, s.n, len, hP - .35, dP); B.end();
          B.begin(1, bi, id); B.box(c0.clone().add(new THREE.Vector3(0, hP, 0)), s.u, s.n, len + .5, .3, dP + .5); B.box(c0, s.u, s.n, len + .2, .35, dP + .2);
          const nm = Math.round(len/2.6); for (let k=0;k<=nm;k++) B.box(c0.clone().addScaledVector(s.u, (k/nm - .5)*len).add(new THREE.Vector3(0, .35, 0)).addScaledVector(s.n, dP/2), s.u, s.n, .12, hP - .35, .1);
          B.end(); }
      }
      // 'lift:H' = the house stands H metres up on a bank held by a stone retaining wall (former Consistory); index.html raises the walls
      const liftF = all('lift')[0];
      if (liftF){ const Hl = +liftF[0], o = offsetRing(outer, 3.2);
        B.begin(2, bi, id);
        for (let i=0;i<n;i++){ const a = outer[i], b2 = outer[(i+1)%n], oa = o[i], ob = o[(i+1)%n];
          B.quad(P(oa.x, oa.y, -Hl - .6), P(ob.x, ob.y, -Hl - .6), P(ob.x, ob.y, 0), P(oa.x, oa.y, 0), edges[i].n);
          B.quad(P(a.x, a.y, 0), P(oa.x, oa.y, 0), P(ob.x, ob.y, 0), P(b2.x, b2.y, 0), up); }
        B.end();
      }
    }

    /* --- towers, turrets, clock towers, spires --- */
    // 'spire[:H]' = this part of the building is a turret that ends in a spire: a short round lantern on its roof, a slim cone H metres
    // tall (default 9) in the roof colour and a metal needle (the tower house on Kamunistychnaya, panorama of 2026)
    const spF = [...feats].find(f => f === 'spire' || f.startsWith('spire:'));
    if (spF){ let cx2 = 0, cy2 = 0, r2 = 1e9; for (const p of outer){ cx2 += p.x/outer.length; cy2 += p.y/outer.length; }
      for (const e of edges){ const m2 = new THREE.Vector2().lerpVectors(e.p, e.q, .5); r2 = Math.min(r2, Math.hypot(m2.x - cx2, m2.y - cy2)); }
      r2 = Math.max(r2, 2.1); const Hs = +spF.split(':')[1] || 9, top2 = P(cx2, cy2, eave);
      B.begin(1, bi, id); B.cylinder(top2, r2*.8, 2.6, 10); B.cylinder(top2.clone().add(new THREE.Vector3(0, 2.6, 0)), r2*.9, .35, 10); B.end();
      B.begin(3, bi, id); B.cone(top2.clone().add(new THREE.Vector3(0, 2.95, 0)), r2*.78, Hs, 10); B.end();
      B.begin(4, bi, id); B.cylinder(top2.clone().add(new THREE.Vector3(0, 2.95 + Hs, 0)), .09, 2.6, 6, .02); B.end(); }
    /* 'drum@x/y:R:H[:cap]' = a round corner tower of radius R standing on the ground at data point x/y, rising H metres above the
       eaves: rows of windows round it on every floor, a cornice at the eaves and at the top, and a cap: 'dome' (a low dark dome),
       'cupola' (a dome with a small lantern and a needle), 'cone' (a pointed slate cap) or 'flat'. From the street-level pass of
       18 December 2026 (the Europe hotel, Haradski Val 10). */
    for (const dF of [...feats].filter(f => f.startsWith('drum@'))){
      const [xy, R0, H0, cap0] = dF.slice(5).split(':'), [dx, dy] = xy.split('/').map(Number);
      const R = +R0 || 3, top = eave + (+H0 || 3), cap = cap0 || 'dome', z0 = Math.max(mh, 0), up = new THREE.Vector3(0, 1, 0);
      const seg = Math.max(16, Math.round(R*6)), at = (h) => P(dx, dy, h);
      B.begin(0, bi, id); B.cylinder(at(z0), R, top - z0, seg); B.end();
      B.begin(1, bi, id); B.cylinder(at(eave - .45), R + .25, .5, seg); B.cylinder(at(top - .1), R + .35, .45, seg);
        if (gh > 0) B.cylinder(at(z0 + gh - .2), R + .12, .3, seg); B.end();
      // windows: one ring per floor, the panes set into the curved wall
      const nW = Math.max(5, Math.round(2*Math.PI*R/2.7)), rows = [];
      if (gh > 0){ rows.push([z0 + .9, gh - 1.6]); for (let y = z0 + gh; y + fl*.6 < top - .6; y += fl) rows.push([y + fl*.25, fl*.52]); }
      else for (let y = z0; y + fl*.6 < top - .6; y += fl) rows.push([y + fl*.25, fl*.52]);
      B.begin(6, bi, id);
      for (const [y0, hW] of rows) for (let k=0;k<nW;k++){ const a = (k + .5)/nW*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a);
        const c = P(dx + ca*(R + .02), dy + sa*(R + .02), y0), n = new THREE.Vector3(ca, 0, -sa), u = new THREE.Vector3(-sa, 0, -ca);
        B.box(c, u, n, Math.min(1.25, 2*Math.PI*R/nW*.45), hW, .05); }
      B.end();
      const t = at(top + .35);
      if (cap === 'cupola' || cap === 'dome'){
        B.begin(3, bi, id); B.dome(t, R*.97, R*(cap === 'cupola' ? .85 : .6), seg, 5); B.end();
        if (cap === 'cupola'){ const t2 = t.clone().addScaledVector(up, R*.85 - .1);
          B.begin(0, bi, id); B.cylinder(t2, R*.28, 1.5, 12); B.end();
          B.begin(3, bi, id); B.dome(t2.clone().addScaledVector(up, 1.5), R*.32, R*.3, 12, 3); B.end();
          B.begin(4, bi, id); B.cylinder(t2.clone().addScaledVector(up, 1.5 + R*.3), .07, 2.4, 6, .02); B.end(); }
      } else if (cap === 'cone'){ B.begin(3, bi, id); B.cone(t, R + .25, R*1.4, seg); B.end();
        B.begin(4, bi, id); B.cylinder(t.clone().addScaledVector(up, R*1.4), .06, 1.6, 6, .02); B.end(); }
    }
    // 'bellcap[:H]' = this part is a square tower ending in a cornice, a low dark bell-shaped cap and a thin needle H metres tall (default 5)
    // with a clock face on each side under the cornice (the Town Hall tower)
    const bcF = [...feats].find(f => f === 'bellcap' || f.startsWith('bellcap:'));
    if (bcF){ let cx3 = 0, cy3 = 0, r3 = 1e9; for (const p of outer){ cx3 += p.x/outer.length; cy3 += p.y/outer.length; }
      for (const e of edges){ const m3 = new THREE.Vector2().lerpVectors(e.p, e.q, .5); r3 = Math.min(r3, Math.hypot(m3.x - cx3, m3.y - cy3)); }
      const Hn = +bcF.split(':')[1] || 5, t3 = P(cx3, cy3, eave), up = (h) => t3.clone().add(new THREE.Vector3(0, h, 0));
      B.begin(1, bi, id); for (const e of edges) B.box(P((e.p.x + e.q.x)/2, (e.p.y + e.q.y)/2, eave - .35), e.u, e.n, e.L + .5, .35, .5); B.end();
      B.begin(4, bi, id); B.cylinder(up(0), r3*1.05, .5, 14, r3*.98); B.cylinder(up(.5), r3*.98, 1.1, 14, r3*.72); B.cylinder(up(1.6), r3*.72, .8, 14, r3*.3);
      B.cylinder(up(2.4), r3*.3, .5, 10, .12); B.cylinder(up(2.9), .1, Hn, 6, .03); B.end();
            B.begin(1, bi, id); for (const e of edges){ const c = P((e.p.x + e.q.x)/2, (e.p.y + e.q.y)/2, eave - 3.0).addScaledVector(e.n, .05); B.box(c, e.u, e.n, 1.5, 1.5, .08); } B.end();
      B.begin(4, bi, id); for (const e of edges){ const c = P((e.p.x + e.q.x)/2, (e.p.y + e.q.y)/2, eave - 2.3).addScaledVector(e.n, .1); B.box(c, e.u, e.n, .08, .55, .04); B.box(c, e.u, e.n, .4, .08, .04); } B.end();
    }
    const towerKind = ['spiretower','clocktower','lantern','belvedere','turret','tower','round_tower'].find(f => feats.has(f));
    if (once && towerKind && main){
      // corner where two facing edges meet, else the middle of the main edge
      let site = null;
      if (tv >= 0 && tv < src.length/2){ const tp = new THREE.Vector2(src[2*tv], src[2*tv+1]); site = outer.reduce((b2, p) => p.distanceTo(tp) < b2.distanceTo(tp) ? p : b2, outer[0]); }
      if (!site) for (let i=0;i<n;i++){ const e1 = edges[i], e0 = edges[(i-1+n)%n]; if (e1.facing && e0.facing && e1.L > 6 && e0.L > 6){ site = e1.p; break; } }
      const centred = !site || (towerKind === 'clocktower' && !feats.has('corner') && tv < 0);
      if (centred) site = new THREE.Vector2().lerpVectors(main.p, main.q, .5);
      // pull the tower inside the footprint a little
      const inward = new THREE.Vector2(-main.n.x, main.n.z);
      const s2 = site.clone().addScaledVector(inward, centred ? 4 : 3.5);
      if (!centred){ const e0 = edges.find(e => e.q.equals(site)); if (e0) s2.addScaledVector(new THREE.Vector2(-e0.n.x, e0.n.z), 3.5); }
      if (towerKind === 'lantern') s2.addScaledVector(inward, 1);
      if ((towerKind === 'clocktower' || towerKind === 'belvedere') && feats.has('corner') && !centred){
        /* corner towers of the 1950s avenue houses (checked on panoramas): one square stage standing on the corner bay,
           pale with white corner piers, a cornice and a balustrade on top; No. 16 carries clock dials on all four
           sides and faces along the streets, No. 18 turns its face to the crossing and has a round window on each side */
        const clock = towerKind === 'clocktower';
        let fu = main.u.clone(), fn = main.n.clone(), at = s2.clone();
        const e0 = edges.find(e => e.q.equals(site)), e1 = edges.find(e => e.p.equals(site));
        const W = clock ? 6.6 : 6.2, SH = clock ? 5.2 : 4.9;
        if (!clock && e0 && e1){
          fn = e0.n.clone().add(e1.n).normalize(); fu = new THREE.Vector3(-fn.z, 0, fn.x);
          at = site.clone().add(new THREE.Vector2(-fn.x, fn.z).multiplyScalar(W*.5 + 1.2));
        } else if (e0 && e1){
          at = site.clone().add(new THREE.Vector2(-e0.n.x, e0.n.z).multiplyScalar(W*.5 + .9)).add(new THREE.Vector2(-e1.n.x, e1.n.z).multiplyScalar(W*.5 + .9));
        }
        const b0 = P(at.x, at.y, eave), upv = new THREE.Vector3(0, 1, 0), lift = (y) => b0.clone().addScaledVector(upv, y);
        B.begin(1, bi, id); B.box(b0, fu, fn, W + .4, .9, W + .4); B.end();                       // plinth on the roof
        B.begin(5, bi, id); B.box(lift(.9), fu, fn, W + .7, .22, W + .7); B.end();                // white band
        B.begin(1, bi, id); B.box(lift(1.12), fu, fn, W, SH, W); B.end();                         // the stage
        B.begin(5, bi, id);
        for (const sx of [-1, 1]) for (const sz of [-1, 1])                                          // white corner piers
          B.box(lift(1.12).addScaledVector(fu, sx*(W/2 - .32)).addScaledVector(fn, sz*(W/2 - .32)), fu, fn, .78, SH, .78);
        const ct = 1.12 + SH;
        B.box(lift(ct), fu, fn, W + .9, .5, W + .9);                                                  // cornice
        B.box(lift(ct + .5), fu, fn, W + .5, .22, W + .5);
        for (const [ax, sg] of [[fn, 1], [fn, -1], [fu, 1], [fu, -1]]){ const side = ax === fn ? fu : fn;   // balustrade
          for (let k=-5;k<=5;k++) B.box(lift(ct + .72).addScaledVector(ax, sg*(W/2 + .05)).addScaledVector(side, k*W/11.5), fu, fn, .2, .72, .2);
          for (const sk of [-1, 1]) B.box(lift(ct + .72).addScaledVector(ax, sg*(W/2 + .05)).addScaledVector(side, sk*(W/2 + .05)), fu, fn, .45, .8, .45); }
        B.box(lift(ct + 1.44), fu, fn, W + .6, .18, W + .6);
        B.end();
        for (const [ax, sg] of [[fn, 1], [fn, -1], [fu, 1], [fu, -1]])
          decor.push({ kind: clock ? 'clock' : 'oculus', c: lift(1.12 + SH*.52).addScaledVector(ax, sg*(W/2 + .03)), n: ax.clone().multiplyScalar(sg), s: clock ? 3.6 : 3.3 });
        B.end();
      } else {
      const w = towerKind === 'turret' ? 4.5 : towerKind === 'lantern' ? 9 : 7, base = P(s2.x, s2.y, eave);
      B.begin(0, bi, id);
      const th = towerKind === 'turret' ? 4 : towerKind === 'lantern' ? 5 : towerKind === 'belvedere' ? 3.2 : towerKind === 'clocktower' ? 4.5 : 7;
      if (towerKind === 'round_tower') B.cylinder(base, w/2, th, 14); else B.box(base, main.u, main.n, w, th, w);
      B.end();
      B.begin(1, bi, id);
      B.box(base.clone().add(new THREE.Vector3(0, th, 0)), main.u, main.n, w + .6, .6, w + .6);
      B.end();
      const top = base.clone().add(new THREE.Vector3(0, th + .6, 0));
      if (towerKind === 'belvedere'){
        // open square belvedere with a balustrade on top (corner houses on the avenue)
        const w2 = w*.8;
        B.begin(0, bi, id); B.box(top, main.u, main.n, w2, 3.6, w2); B.end();
        B.begin(6, bi, id);
        for (const [ax, sg] of [[main.n, 1], [main.n, -1], [main.u, 1], [main.u, -1]]){ const side = ax === main.n ? main.u : main.n;
          const c = top.clone().add(new THREE.Vector3(0, .5, 0)).addScaledVector(ax, sg*(w2/2 + .02));
          B.box(c, ax === main.n ? main.u : main.n, ax === main.n ? main.n : main.u, w2*.5, 2.4, .06); }
        B.end();
        B.begin(1, bi, id); B.box(top.clone().add(new THREE.Vector3(0, 3.6, 0)), main.u, main.n, w2 + .6, .45, w2 + .6);
        for (const [ax, sg] of [[main.n, 1], [main.n, -1], [main.u, 1], [main.u, -1]]){ const side = ax === main.n ? main.u : main.n;
          for (let k=-3;k<=3;k++){ const c = top.clone().add(new THREE.Vector3(0, 4.05, 0)).addScaledVector(ax, sg*(w2/2 + .1)).addScaledVector(side, k*w2/7.2);
            B.box(c, main.u, main.n, .22, .8, .22); } }
        B.box(top.clone().add(new THREE.Vector3(0, 4.85, 0)), main.u, main.n, w2 + .5, .18, w2 + .5);
        B.end();
      } else if (towerKind === 'lantern'){

        // square belvedere: arcaded stage with corner pilasters, cornice, small cupola and finial (KGB, Kiselyova corner houses)
        const w2 = w*.72, h2 = 5.2;
        B.begin(0, bi, id); B.box(top, main.u, main.n, w2, h2, w2); B.end();
        B.begin(6, bi, id);
        for (const [ax, sg] of [[main.n, 1], [main.n, -1], [main.u, 1], [main.u, -1]]){
          const side = ax === main.n ? main.u : main.n;
          for (const off of [-.22, .22]){
            const c = top.clone().add(new THREE.Vector3(0, .9, 0)).addScaledVector(ax, sg*(w2/2 + .02)).addScaledVector(side, off*w2);
            B.box(c, ax === main.n ? main.u : main.n, ax === main.n ? main.n : main.u, w2*.26, 3.2, .06);
          }
        }
        B.end();
        B.begin(1, bi, id); B.box(top.clone().add(new THREE.Vector3(0, h2, 0)), main.u, main.n, w2 + .7, .55, w2 + .7); B.end();
        const t2 = top.clone().add(new THREE.Vector3(0, h2 + .55, 0));
        B.begin(0, bi, id); B.cylinder(t2, w2*.32, 1.4, 12); B.end();
        B.begin(3, bi, id); B.dome(t2.clone().add(new THREE.Vector3(0, 1.4, 0)), w2*.36, 2.2, 12, 4); B.end();
        B.begin(4, bi, id); B.cylinder(t2.clone().add(new THREE.Vector3(0, 3.5, 0)), .1, 3.2, 6, .02); B.end();
      } else if (towerKind === 'clocktower'){
        B.begin(0, bi, id); B.box(top, main.u, main.n, w*.7, 4, w*.7); B.end();
        B.begin(5, bi, id);   // clock faces
        for (const sgn of [1, -1]){ const f = top.clone().add(new THREE.Vector3(0, 2, 0)).addScaledVector(main.n, sgn*(w*.35 + .02));
          B.cylinder(f.clone().addScaledVector(up, -.0), 1.2, .05, 16); }
        B.end();
        if (feats.has('flat_top')){
          B.begin(1, bi, id); const tt = top.clone().add(new THREE.Vector3(0, 4, 0));
          B.box(tt, main.u, main.n, w*.78, .35, w*.78);
          for (const [ax, sg] of [[main.n, 1], [main.n, -1], [main.u, 1], [main.u, -1]]){ const side = ax === main.n ? main.u : main.n;
            for (let k=-3;k<=3;k++) B.box(tt.clone().add(new THREE.Vector3(0, .35, 0)).addScaledVector(ax, sg*w*.36).addScaledVector(side, k*w*.1), main.u, main.n, .2, .75, .2); }
          B.box(tt.clone().add(new THREE.Vector3(0, 1.1, 0)), main.u, main.n, w*.76, .16, w*.76); B.end();
        } else {
        B.begin(3, bi, id); B.dome(top.clone().add(new THREE.Vector3(0, 4, 0)), w*.42, 3.2, 10, 4); B.end();
        B.begin(4, bi, id); B.cylinder(top.clone().add(new THREE.Vector3(0, 7.1, 0)), .12, 4, 6, .02); B.end(); }
      } else if (towerKind === 'spiretower'){
        B.begin(0, bi, id); B.cylinder(top, w*.36, 4.5, 8); B.end();
        B.begin(1, bi, id); B.cylinder(top.clone().add(new THREE.Vector3(0, 4.5, 0)), w*.4, .5, 8); B.end();
        B.begin(3, bi, id); B.cone(top.clone().add(new THREE.Vector3(0, 5, 0)), w*.36, 11, 8); B.end();
        B.begin(4, bi, id); B.cylinder(top.clone().add(new THREE.Vector3(0, 16, 0)), .1, 3, 6, .02); B.end();
      } else if (towerKind === 'round_tower'){
        B.begin(3, bi, id); B.dome(top, w*.55, 2.2, 14, 3); B.end();
      } else {
        B.begin(3, bi, id); B.cone(top, w*.62, towerKind === 'turret' ? 4.5 : 3.5, 4); B.end();
        if (towerKind === 'turret'){ B.begin(4, bi, id); B.cylinder(top.clone().add(new THREE.Vector3(0, 4.5, 0)), .08, 2.2, 5, .02); B.end(); }
      }
      }
    }

    /* --- balustrade parapets and roof sculptures --- */
    const flat = ri < 0;
    if ((feats.has('balustrade') || (!surv && cls === 'S' && flat && focus && hash(pi+11) < .45)) && H > 6){
      for (const ed of edges){ if (ed.L < 3) continue;
        const od = new THREE.Vector2(ed.n.x, -ed.n.z), o0 = ed.p.clone().addScaledVector(od, cls === 'S' ? .3 : .1), o1 = ed.q.clone().addScaledVector(od, cls === 'S' ? .3 : .1);
        balRuns.push([o0.x, o0.y, o1.x, o1.y, eave, 1.0, bi]); }
    }
    if (once && feats.has('statues') && main){
      for (let k=0;k<4;k++){ const c2 = new THREE.Vector2().lerpVectors(main.p, main.q, .2 + k*.2);
        inst.statue.push([c2.x, c2.y, eave + (feats.has('attic') ? 1.4 : 0), 2.4, bi]); }
    }
    const rlF = [...feats].find(f => f.startsWith('roofletters'));
    if (once && rlF && ctx.victory){
      // the curved front facing the obelisk carries the letters; spread them along that run of edges
      const V = new THREE.Vector2(ctx.victory[1], ctx.victory[2]);
      const run = edges.filter(e => { const m2 = new THREE.Vector2().lerpVectors(e.p, e.q, .5); const to = V.clone().sub(m2).normalize(); return to.dot(new THREE.Vector2(e.n.x, -e.n.z)) > .55 && e.L > 2; });
      const fe = rlF.endsWith(':front') ? edges.filter(e => e.facing).sort((a, b2) => b2.L - a.L)[0] : null;   // 'roofletters:WORD:front' = on the longest street front, reading left to right from the street (Hotel Minsk)
      if (fe){ run.length = 0; const rt = new THREE.Vector3().crossVectors(up, fe.n); run.push(fe.u.dot(rt) >= 0 ? { p: fe.p, q: fe.q, L: fe.L, n: fe.n } : { p: fe.q, q: fe.p, L: fe.L, n: fe.n }); }
      if (run.length){ if (run.length > 1) run.sort((a, b2) => Math.atan2(b2.p.y - V.y, b2.p.x - V.x) - Math.atan2(a.p.y - V.y, a.p.x - V.x)); letters.push({ text: rlF.includes(':') ? rlF.split(':')[1] : 'ПОДВИГ НАРОДА БЕССМЕРТЕН', run, z:eave, bi }); }
    }

    /* --- dormers and chimneys on pitched roofs --- */
    if (ri >= 0 && !feats.has('nochim') && ringArea(outer) > 120 && (cls === 'S' || cls === 'H' || cls === 'V' || cls === 'K')){
      const [V, RT] = D.roofs[ri];
      const vv = (i) => new THREE.Vector3(V[3*i], V[3*i+1], V[3*i+2]);
      let maxZ = 0; for (let i=2;i<V.length;i+=3) maxZ = Math.max(maxZ, V[i]);
      const dormerOK = (cls === 'S' || cls === 'H' || cls === 'V') && maxZ > 2.2 && !feats.has('nodormers');   // 'nodormers': chimneys but no dormers (No. 33)
      const ridge = [];
      for (let t=0;t<RT.length;t+=3){
        const A = vv(RT[t]), Bq = vv(RT[t+1]), C = vv(RT[t+2]);
        const nrm = new THREE.Vector3().subVectors(Bq, A).cross(new THREE.Vector3().subVectors(C, A));
        const area = nrm.length()/2; if (area < 1) continue; nrm.normalize();
        const slopeZ = nrm.z;   // data-space z is up
        for (const p of [A, Bq, C]) if (p.z > maxZ - .3) ridge.push(p);
        if (!dormerOK || slopeZ < .3 || slopeZ > .9 || area < 18) continue;
        // eave edge: both endpoints at z≈0
        const pts = [A, Bq, C], low = pts.filter(p => p.z < .2);
        if (low.length !== 2) continue;
        const L = low[0].distanceTo(low[1]); if (L < 5) continue;
        const hz = new THREE.Vector2(nrm.x, nrm.y).normalize();        // horizontal outward (data coords)
        const rise = Math.hypot(nrm.x, nrm.y) / Math.max(.2, slopeZ);
        const nD = Math.max(1, Math.floor((L - 3) / 6));
        for (let j=0;j<nD;j++){
          const s = (j + .5) / nD;
          const px = low[0].x + (low[1].x - low[0].x)*s, py = low[0].y + (low[1].y - low[0].y)*s;
          const inset = Math.min(1.8, maxZ*.45 / Math.max(.3, rise));
          const x = px - hz.x*inset, y = py - hz.y*inset;
          inst.dormer.push([x, y, eave + inset*rise - .2, Math.atan2(hz.x, -hz.y), bi]);
        }
      }
      // chimneys near the ridge
      if (ridge.length && (cls !== 'K')){
        const nC = Math.min(4, 1 + Math.floor(Math.sqrt(info.ranges[0][1]) / 25));
        for (let c=0;c<nC;c++){ const p = ridge[Math.floor(hash(pi*17+c)*ridge.length)];
          inst.chimney.push([p.x + (hash(pi+c)-.5)*2, p.y + (hash(pi*3+c)-.5)*2, eave + p.z - .4, bi]); }
      }
    } else if (ri < 0 && !feats.has('nochim') && ringArea(outer) > 250 && (cls === 'S' || cls === 'H') && H > 8){
      // flat-roofed classical blocks still carry chimneys and vents
      const cx = outer.reduce((s, p) => s + p.x, 0)/n, cy = outer.reduce((s, p) => s + p.y, 0)/n;
      for (let c=0;c<2;c++) inst.chimney.push([cx + (hash(pi+c)-.5)*8, cy + (hash(pi*5+c)-.5)*8, eave, bi]);
    }
  };
  // terrain: each building stands at its own ground level; lift everything this building added by its base height
  const baseOf = ctx.baseOf || (() => 0);
  D.b.forEach((e, bi) => {
    const p0 = B.pos.length, il = {}; for (const k in inst) il[k] = inst[k].length; const br0 = balRuns.length, l0 = letters.length, d0 = decor.length; const xw0 = xmas.win.length, xb0 = xmas.bulbs.length, sg0 = signs.length;
    one(e, bi);
    const h = baseOf(bi); if (!h) return;
    for (let k = p0 + 1; k < B.pos.length; k += 3) B.pos[k] += h;
    for (const k in inst) for (let j = il[k]; j < inst[k].length; j++){ const it = inst[k][j]; if (k === 'column') it[0] = it[0].clone().setY(it[0].y + h); else it[2] += h; }
    for (let j = br0; j < balRuns.length; j++) balRuns[j][4] += h;
    for (let j = l0; j < letters.length; j++) letters[j].z += h;
    for (let j = d0; j < decor.length; j++) decor[j].c.y += h;
    for (let j = sg0; j < signs.length; j++) signs[j].c.y += h;
    for (let j = xw0; j < xmas.win.length; j++) xmas.win[j][2] += h;
    for (let j = xb0; j < xmas.bulbs.length; j++) xmas.bulbs[j][2] += h;
  });

  /* ---------- assemble meshes ---------- */
  const out = { group:new THREE.Group(), ranges:B.ranges, inst:{}, letters:[] };
  out.balconies = inst.balcony;
  const dGeo = B.geometry();
  const dMatStd = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85 });
  const dMatToon = new THREE.MeshToonMaterial({ vertexColors:true, gradientMap:ctx.toonRamp() });
  const dMesh = new THREE.Mesh(dGeo, dMatStd); dMesh.castShadow = dMesh.receiveShadow = true;
  dMesh.userData.mats = { std:dMatStd, toon:dMatToon };
  out.group.add(dMesh); out.mesh = dMesh;

  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), basis = new THREE.Matrix4();
  const placeAlong = (x, y, z, u, n, sx, sy, sz) => {
    basis.makeBasis(u, up, n); q.setFromRotationMatrix(basis);
    M.compose(P(x, y, z), q, s.set(sx, sy, sz)); return M;
  };
  const mkInst = (geo, mat, list, setter, key) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => { setter(it); im.setMatrixAt(i, M); });
    im.castShadow = true; im.receiveShadow = true; im.userData.list = list; im.userData.key = key;
    out.group.add(im); out.inst[key] = im; return im;
  };
  // balcony slabs
  const slab = new THREE.BoxGeometry(1, .12, 1); slab.translate(0, .06, .5);
  mkInst(slab, new THREE.MeshStandardMaterial({ roughness:.9 }), inst.balcony, ([x,y,z,u,n,w]) => placeAlong(x,y,z,u,n,w,1,.95), 'balcony');
  // railings: front + two sides, alpha-tested wrought iron
  const railG = (() => { const f = new THREE.PlaneGeometry(1, 1); f.translate(0, .5, .95);
    const l = new THREE.PlaneGeometry(.95, 1); l.rotateY(Math.PI/2); l.translate(-.5, .5, .475);
    const r = l.clone(); r.translate(1, 0, 0);
    const g = mergeList([f.toNonIndexed(), l.toNonIndexed(), r.toNonIndexed()]);
    const uv = []; for (let k=0;k<3;k++) uv.push(0,0, 3,0, 0,1, 3,0, 3,1, 0,1);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.slice(0, g.attributes.position.count*2), 2)); return g; })();
  // Stalinist houses on the avenue have stone balustrades on their balconies, light like the facades;
  // a dark wrought-iron texture turned into black stripes and bands when seen from afar
  // 'ironrail' = thin black wrought-iron railings, about a third solid, instead of the light stone balusters (the Europe hotel, review of 19 December 2026)
  const ironB = bi => (D.b[bi]?.[11] || '').split(',').includes('ironrail');
  const railM = new THREE.MeshLambertMaterial({ color:0xe6dfd1, map:balusterTex(), alphaTest:.45, side:THREE.DoubleSide });
  mkInst(railG, railM, inst.rail.filter(it => !ironB(it[6])), ([x,y,z,u,n,w]) => placeAlong(x,y,z,u,n,w,1,1), 'rail');
  const ironM = new THREE.MeshLambertMaterial({ color:0x2b2c2f, map:ironTex(), alphaTest:.45, side:THREE.DoubleSide });
  mkInst(railG, ironM, inst.rail.filter(it => ironB(it[6])), ([x,y,z,u,n,w]) => placeAlong(x,y,z,u,n,w,1,1), 'railIron');
  // dormers
  mkInst(dormerGeometry(), ctx.snowy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.8 }), .9), inst.dormer, ([x,y,z,rot]) => {
    q.setFromAxisAngle(up, rot); M.compose(P(x,y,z), q, s.set(.72,.72,.72)); return M; }, 'dormer');
  // chimneys
  const chG = new THREE.BoxGeometry(.8, 1.8, .8); chG.translate(0, .9, 0);
  mkInst(chG, ctx.snowy(new THREE.MeshStandardMaterial({ roughness:.9 }), .9), inst.chimney, ([x,y,z]) => { M.compose(P(x,y,z), q.identity(), s.set(1,1,1)); return M; }, 'chimney');
  // columns with base and capital
  const colG = (() => { const sh = new THREE.CylinderGeometry(.85, 1, 1, 12, 1, true); sh.translate(0, .5, 0);
    const base = new THREE.BoxGeometry(2.4, .06, 2.4); base.translate(0, .03, 0);
    const cap = new THREE.BoxGeometry(2.4, .06, 2.4); cap.translate(0, .97, 0);
    return mergeList([sh.toNonIndexed(), base.toNonIndexed(), cap.toNonIndexed()]); })();
  mkInst(colG, new THREE.MeshStandardMaterial({ roughness:.7 }), inst.column, ([base, h, r]) => { M.compose(base, q.identity(), s.set(r, h, r)); return M; }, 'column');
  // awnings: sloped striped canvas
  const awG = (() => { const g = new THREE.PlaneGeometry(1, 1.1); g.rotateX(-Math.PI/2 + .55); g.translate(0, -.25, .5); return g; })();
  const awI = mkInst(awG, new THREE.MeshLambertMaterial({ map:awningTex(), side:THREE.DoubleSide }), inst.awning, ([x,y,z,u,n,w]) => placeAlong(x,y,z,u,n,w,1,1), 'awning');
  if (awI){ const ac = new THREE.Color(); inst.awning.forEach((it, i) => awI.setColorAt(i, ac.setHex(it.length > 7 ? it[6] : 0x1f5a3c))); awI.instanceColor.needsUpdate = true; }
  // roof statues
  mkInst(statueGeometry(), new THREE.MeshStandardMaterial({ color:0xd9d4c8, roughness:.8 }), inst.statue, ([x,y,z,h]) => { M.compose(P(x,y,z), q.identity(), s.set(h/1.82*1.2, h/1.82, h/1.82*1.2)); return M; }, 'statue');

  // New Year windows and fairy lights (shown in winter)
  if (xmas.win.length){
    const g = new THREE.Group(); g.visible = false; out.group.add(g); out.newyear = g;
    const panel = new THREE.PlaneGeometry(1, 1); panel.translate(0, .5, .06);
    for (let v=0; v<4; v++){
      const list = xmas.win.filter(w => w[7] === v); if (!list.length) continue;
      const im = new THREE.InstancedMesh(panel, new THREE.MeshBasicMaterial({ map:newYearTex(v), toneMapped:false }), list.length);
      list.forEach(([x,y,z,u,n,w,h], i) => { placeAlong(x,y,z,u,n,w,h,1); im.setMatrixAt(i, M); });
      g.add(im);
    }
    const bulb = new THREE.SphereGeometry(.075, 6, 4);
    const pal = [0xffd27a, 0xff5a4e, 0xfff1c9, 0x7fd6ff, 0xffb347].map(c => new THREE.Color(c));
    const im = new THREE.InstancedMesh(bulb, new THREE.MeshBasicMaterial({ toneMapped:false }), xmas.bulbs.length);
    xmas.bulbs.forEach(([x,y,z,n,c], i) => { M.compose(P(x,y,z).addScaledVector(n, .22), q.identity(), s.set(1,1,1)); im.setMatrixAt(i, M); im.setColorAt(i, pal[c]); });
    g.add(im);
  }

  // balustrade parapets: one merged strip mesh with an alpha-tested baluster texture
  if (balRuns.length){
    const pos = [], uv = [], nor = [];
    for (const [x0,y0,x1,y1,z,h] of balRuns){
      const A = P(x0,y0,z), Bq = P(x1,y1,z), C = P(x1,y1,z+h), E = P(x0,y0,z+h), L = Math.hypot(x1-x0, y1-y0)/.8;
      const nn = new THREE.Vector3((y1-y0), 0, (x1-x0)).normalize();
      for (const [p, t] of [[A,[0,0]],[Bq,[L,0]],[C,[L,1]],[A,[0,0]],[C,[L,1]],[E,[0,1]]]){ pos.push(p.x,p.y,p.z); uv.push(...t); nor.push(nn.x,0,nn.z); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3));
    const bt = balusterTex();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color:0xf1ece2, map:bt, alphaTest:.5, side:THREE.DoubleSide }));
    m.castShadow = true; out.group.add(m); out.balustrade = m;
  }
  // roof lettering ("Подвиг народа бессмертен" on Victory Square): one glyph plane per character along the curved front
  for (const L of letters){
    // a single word stays together as one word in the middle of the front; slogans are spread along it
    const chars = [...L.text], total = L.run.reduce((a, e) => a + e.L, 0), word = !L.text.includes(' ');
    const big = /ПОДВИГ|БЕССМЕРТЕН/.test(L.text), cap = big ? 5.2 : 3.4, lift = big ? 2.7 : .5;   // Victory Square: tall red letters standing over the parapet (review of 20 December 2026)
    const h = word ? Math.min(cap, total/(chars.length + 1)*1.3) : Math.min(cap, total/(chars.length + 1)*1.3);
    const step = word ? Math.min(total/(chars.length + 1), h*.82) : total/(chars.length + 1);
    const ink = L.text === 'ВИТЯЗЬ' ? 0x1d4fb0 : big ? 0xe0291c : 0xc0392b;           // the Vitiaz sign is blue
    let acc = word ? total/2 - step*(chars.length - 1)/2 : step, ei = 0, base = 0;
    chars.forEach(ch => {
      while (ei < L.run.length - 1 && acc > base + L.run[ei].L){ base += L.run[ei].L; ei++; }
      const e = L.run[ei], t = Math.min(1, (acc - base) / e.L), p = new THREE.Vector2().lerpVectors(e.p, e.q, t);
      acc += step;
      if (ch === ' ') return;
      const tex = canvasTex(128, 128, (x, w, hh) => { x.clearRect(0,0,w,hh); x.fillStyle = '#fff'; x.font = 'bold 112px "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, w/2, hh/2 + 6); }, false);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(h*.8, h), new THREE.MeshBasicMaterial({ map:tex, transparent:true, color:ink, side:THREE.DoubleSide, toneMapped:false, alphaTest:.3 }));
      m.position.copy(P(p.x, p.y, L.z + h/2 + lift)).addScaledVector(e.n, -1.2);
      m.lookAt(m.position.clone().add(e.n));
      out.group.add(m); out.letters.push(m);
      if (big){ const post = new THREE.Mesh(new THREE.BoxGeometry(.14, lift + .2, .14), new THREE.MeshStandardMaterial({ color:0x3b3936, roughness:.7 }));   // the thin steel post each letter stands on
        post.position.copy(P(p.x, p.y, L.z + (lift + .2)/2)).addScaledVector(e.n, -1.3); out.group.add(post); }
    });
  }
  // one-line facade lettering (cinema sign over the arcade of No. 13)
  for (const sg of signs){
    const tex = canvasTex(1024, 128, (x, w, hh) => { x.clearRect(0, 0, w, hh); x.fillStyle = sg.ink; x.font = 'bold 96px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(sg.text, w/2, hh/2 + 4, w - 24); }, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sg.w, sg.h), new THREE.MeshBasicMaterial({ map:tex, transparent:true, alphaTest:.3, toneMapped:false }));
    m.position.copy(sg.c); m.lookAt(sg.c.clone().add(sg.n)); out.group.add(m);
  }
  // clock dials (dark face, gilded ring, numerals and hands in a pale square frame) and round windows in recessed panels
  if (decor.length){
    const dial = canvasTex(256, 256, (x, w) => { const c = w/2;
      x.fillStyle = '#efe9da'; x.fillRect(0, 0, w, w); x.strokeStyle = '#cfc6b0'; x.lineWidth = 6; x.strokeRect(10, 10, w-20, w-20);
      x.fillStyle = '#2a2420'; x.beginPath(); x.arc(c, c, 112, 0, 7); x.fill();
      x.strokeStyle = '#d6aa4a'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, 106, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(c, c, 76, 0, 7); x.stroke();
      x.fillStyle = '#e0b85a'; x.font = 'bold 22px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i=1;i<=12;i++){ const a = i/12*Math.PI*2 - Math.PI/2; x.fillText(String(i), c + Math.cos(a)*90, c + Math.sin(a)*90); }
      x.strokeStyle = '#e0b85a'; x.lineCap = 'round';
      x.lineWidth = 8; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(-2.62)*48, c + Math.sin(-2.62)*48); x.stroke();     // hour hand, about ten past ten
      x.lineWidth = 5; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(-.52)*74, c + Math.sin(-.52)*74); x.stroke();
      x.fillStyle = '#e0b85a'; x.beginPath(); x.arc(c, c, 8, 0, 7); x.fill(); }, false);
    const ocu = canvasTex(256, 256, (x, w) => { const c = w/2;
      x.fillStyle = '#f3efe4'; x.fillRect(0, 0, w, w); x.fillStyle = '#e2dccd'; x.fillRect(26, 26, w-52, w-52);
      x.strokeStyle = '#c9c1ae'; x.lineWidth = 5; x.strokeRect(26, 26, w-52, w-52);
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(c, c, 62, 0, 7); x.fill();
      x.fillStyle = '#26303c'; x.beginPath(); x.arc(c, c, 46, 0, 7); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.beginPath(); x.moveTo(c - 46, c); x.lineTo(c + 46, c); x.moveTo(c, c - 46); x.lineTo(c, c + 46); x.stroke(); }, false);
    for (const t of [dial, ocu]) t.colorSpace = THREE.SRGBColorSpace;
    const mats = { clock: new THREE.MeshLambertMaterial({ map:dial }), oculus: new THREE.MeshLambertMaterial({ map:ocu }) };
    for (const d of decor){
      const m = new THREE.Mesh(new THREE.PlaneGeometry(d.s, d.s), mats[d.kind]);
      m.position.copy(d.c); m.lookAt(d.c.clone().add(d.n)); m.receiveShadow = true;
      out.group.add(m); }
    out.decor = decor;
  }
  return out;
}

/* recolour details from the building colours of the current style */
export function colourDetails(det, bInfo, colourOf, S){
  const col = det.mesh.geometry.attributes.color, c = new THREE.Color(), white = new THREE.Color(1,1,1);
  const cache = new Map();
  const get = (bi) => { if (!cache.has(bi)) cache.set(bi, colourOf(bInfo[bi])); return cache.get(bi); };
  for (const [s, n, role, bi] of det.ranges){
    const [w, r] = get(bi);
    if (role === 0) c.copy(w);
    else if (role === 1) c.copy(w).lerp(white, S.paint ? .65 : .45);
    else if (role === 2) c.copy(w).multiplyScalar(.62).lerp(new THREE.Color(.42,.4,.38), .5);
    else if (role === 3) c.copy(r);
    else if (role === 4) c.set(0x4a4643);
    else if (role === 6){   // window glass, the same as the painted windows of the walls in each style (it was near black: review of 16 December 2026)
      const h = ((s*2654435761)>>>0) / 4294967296;
      if (S.night) c.set(0x8a6a3a);
      else if (S.cartoon) c.setRGB(.04 + .13*h, .08 + .21*h, .2 + .27*h);   // dark blue-grey, as the wall panes (18 December 2026)
      else if (S.paint) c.setRGB(.17 + .066*h, .23 + .078*h, .34 + .084*h);
      else c.setRGB(.11 + .07*h, .13 + .07*h, .16 + .07*h); }
    else if (role === 7) c.set(S.night ? 0x8a6a3a : 0x3f86ad);   // blue shop glass
    else if (role === 8) c.copy(w).multiplyScalar(.52).lerp(new THREE.Color(.12,.13,.16), .2);   // recess wall in shade
    else if (role === 9) c.copy(w).lerp(new THREE.Color(.8,.8,.74), .55);                         // daylight beyond a passage
    else if (role === 10) c.set(0x6e4a30);                                                          // wooden door
    else if (role === 11) c.set(S.night ? 0x9a7a30 : 0xc9a43a);                                     // gilt ornament on gates and doors
    else if (role === 12) c.set(0x5c423d);                                                          // dark red granite plinth
    else if (role === 16) c.set(S.paint ? 0x4c5056 : 0x3f434a);                                     // dark charcoal cladding
    else if (role === 15) c.set(S.paint ? 0x985c46 : 0x864634);                                     // terracotta panels
    else if (role === 13) c.set(S.paint ? 0x9a9996 : 0x8e8d8a);                                     // neutral mid-grey render (frames, fascias)
    else if (role === 14){ const inf = bInfo[bi]; c.copy(inf && inf.wc2 ? colourOf({ ...inf, wc: inf.wc2 })[0] : w); }   // the base storeys' own colour on a two-tone house (wall colour when there is none)
    else c.set(S.paint ? 0xfbf8f0 : 0xeeeae2);
    if (S.night && role !== 5) c.multiplyScalar(.45);
    for (let k=s;k<s+n;k++) col.setXYZ(k, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
  const tint = (key, f) => { const im = det.inst[key]; if (!im) return;
    im.userData.list.forEach((it, i) => { const bi = it[it.length-1]; im.setColorAt(i, f(get(bi), i)); }); if (im.instanceColor) im.instanceColor.needsUpdate = true; };
  tint('balcony', ([w]) => c.copy(w).lerp(new THREE.Color(.55,.53,.5), .35).multiplyScalar(S.night ? .45 : 1));
  tint('dormer', ([w, r]) => c.copy(w).lerp(white, .55).multiplyScalar(S.night ? .45 : 1));
  tint('chimney', ([w, r], i) => c.set(i % 3 === 0 ? 0x8a4a3a : 0x5f5a56).multiplyScalar(S.night ? .45 : 1));
  tint('column', ([w]) => c.copy(w).lerp(white, .75).multiplyScalar(S.night ? .5 : 1));
  tint('statue', () => c.set(S.night ? 0x5a5852 : 0xd9d4c8));
  if (det.balustrade) det.balustrade.material.color.set(S.night ? 0x6a665e : 0xf1ece2);
}
