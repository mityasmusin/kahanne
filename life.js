/* Life along the river and by the circus: children skating on the frozen Svislač in winter, pedal catamarans on it in
   summer, cyclists on the riverside cycle path whenever there is no snow, and a live elephant taking its walk in front of
   the circus all year round. Decoration only: nothing here can be tapped. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LEVEL = -3.1;       // the water's surface below street level (the same as in river.js)
// the middle of the river from the Kupala Street bridge round the park loop and on to the south-east, every 16 m: [x, y, half-width]
// then the cycle path's centreline inside the detailed part of the map, cut where it meets the avenue (in life it dips under
// the bridge) so that nobody rides through the traffic: through Kupala Park, and from the avenue over the cycle bridge and on down the bank
export const MID = [[-385.0,82.0,20.4],[-375.8,95.2,20.4],[-365.7,107.7,19.6],[-356.8,121.2,20.2],[-347.5,134.3,20.8],[-337.9,147.0,20.6],[-327.8,159.6,22.2],[-315.6,170.0,21.8],[-303.8,180.9,22.4],[-291.9,191.7,22.2],[-279.7,202.1,22.4],[-267.6,212.5,22.4],[-255.7,223.3,22.4],[-243.6,233.8,22.4],[-231.8,244.6,22.4],[-219.6,255.0,22.8],[-207.8,265.8,22.4],[-195.3,275.8,23.8],[-181.6,284.3,26.0],[-167.1,291.5,28.6],[-151.9,296.9,33.0],[-136.4,300.7,37.2],[-120.5,302.7,41.7],[-104.4,302.6,47.5],[-88.6,299.6,52.7],[-72.6,297.0,59.4],[-58.9,287.9,63.8],[-45.1,279.9,63.8],[-34.1,267.8,61.6],[-23.6,255.7,61.4],[-13.1,243.6,61.6],[-2.2,231.8,62.4],[8.7,219.9,63.5],[17.6,206.6,64.5],[20.5,190.1,60.2],[24.9,174.5,53.8],[28.7,159.0,46.2],[33.0,143.6,39.6],[37.8,128.3,33.0],[43.6,113.3,27.4],[50.7,98.9,23.8],[58.7,85.0,20.8],[69.2,72.8,19.8],[79.6,60.6,20.4],[90.7,49.1,21.0],[100.8,36.6,21.2],[108.9,22.5,21.2],[113.8,7.3,21.2],[114.8,-8.8,21.0],[115.8,-24.8,21.0],[111.9,-40.6,20.6],[108.5,-56.3,20.2],[104.6,-72.2,19.8],[100.7,-87.8,19.6],[96.8,-103.3,19.6],[92.9,-118.8,19.4],[90.0,-134.7,19.6],[84.6,-149.8,18.6],[78.4,-164.5,18.6],[69.9,-178.2,15.2],[60.5,-191.4,15.2],[50.0,-203.6,15.2],[38.8,-215.1,14.8],[26.6,-225.5,14.8],[15.8,-237.4,15.4],[3.5,-247.8,15.4],[-8.4,-258.6,15.4],[-19.9,-269.7,15.4],[-31.9,-280.6,16.2],[-43.4,-291.8,14.8],[-53.4,-304.8,15.4],[-60.2,-319.9,15.4],[-62.0,-336.1,15.4],[-59.4,-352.0,15.4],[-51.2,-366.2,15.2],[-43.2,-380.0,15.4],[-35.1,-393.8,15.2],[-26.7,-407.4,15.4],[-18.2,-421.0,16.0],[-10.2,-434.9,16.0],[-1.7,-448.4,16.0],[6.8,-462.0,16.4],[14.8,-475.9,16.6],[23.3,-489.5,16.8],[31.8,-503.1,16.8],[40.7,-516.4,16.4],[49.6,-529.8,16.0],[58.1,-543.4,16.0],[66.6,-557.0,15.4],[75.9,-570.1,15.4],[84.8,-583.4,15.0],[93.7,-596.8,15.2],[102.2,-610.5,15.0],[111.5,-623.5,15.4],[121.6,-635.9,15.4],[131.7,-648.4,15.4],[142.6,-660.2,15.4],[153.8,-671.6,15.4],[164.8,-683.5,15.4],[174.6,-696.3,14.8],[185.6,-708.3,14.8],[197.3,-719.4,15.4],[208.1,-731.2,15.4],[219.8,-742.4,15.0],[233.4,-751.3,15.8],[246.5,-760.5,15.4],[262.3,-764.4,7.0]];
export const CYCLE = [[[-369.3,16.7],[-355.5,29.5],[-343.5,38.0],[-336.5,45.5],[-332.5,57.5],[-330.0,86.0],[-325.5,103.5],[-317.0,119.0],[-304.0,130.5],[-287.5,139.5],[-276.0,143.5],[-263.5,146.0],[-245.5,146.0],[-238.0,148.0],[-227.5,155.5],[-218.5,165.0],[-212.5,175.0],[-206.0,182.5],[-198.0,188.0],[-188.0,190.5],[-182.0,190.5],[-152.0,181.5],[-141.0,173.0],[-131.5,156.5],[-104.0,129.5],[-85.0,126.5],[-73.5,122.0],[-68.0,117.0],[-65.0,109.0],[-59.5,104.5],[-23.0,85.5],[-11.0,86.0],[-3.0,83.0],[7.5,71.0],[16.0,65.0],[23.5,62.5],[45.5,63.5],[50.7,57.0]], [[75.6,25.7],[78.5,22.0],[84.5,12.5],[91.0,-7.0],[91.0,-21.0],[86.5,-46.0],[68.0,-126.5],[60.0,-148.0],[45.5,-173.0],[45.0,-179.5],[46.5,-182.5],[50.8,-186.1],[69.8,-197.5],[76.0,-201.5],[78.0,-208.5],[72.0,-217.0],[57.0,-227.0],[44.5,-238.5],[39.5,-248.5],[23.5,-262.0],[8.0,-281.5],[-10.5,-299.0],[-19.0,-309.0],[-36.0,-315.0]]];

// patches of ice swept clear for skating [x, y, radius]: on the wide water by the park, further up the loop, and below the avenue's bridge
export const RINKS = [[17.6, 206.6, 25], [-120.5, 302.7, 19], [115, -9, 13]];
const ELEPHANT = [-143, -183, 4.4];      // the middle of the elephant's round in front of the circus portico, and its radius

export const W = [1, 1, 1];      // white parts take each instance's own colour (see tintWhiteOnly)
export function paint(parts){
  return mergeGeometries(parts.map(([g, c]) => { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n*3);
    for (let i=0;i<n;i++){ a[i*3] = c[0]; a[i*3+1] = c[1]; a[i*3+2] = c[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }));
}
// a rod from a to b
export function rod(a, b, r, r2 = r){ const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), g = new THREE.CylinderGeometry(r2, r, d.length(), 7);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2); return g; }
/* a closed circuit made from a line: out along its right-hand side, round the end, and back along the other side */
function circuit(line, off){
  const n = line.length, A = [], B = [], tan = i => { const a = line[Math.max(0, i-1)], b = line[Math.min(n-1, i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [(b[0]-a[0])/l, (b[1]-a[1])/l]; };
  for (let i=0;i<n;i++){ const p = line[i], [tx, ty] = tan(i), o = off(p); A.push([p[0] + ty*o, p[1] - tx*o]); B.push([p[0] - ty*o, p[1] + tx*o]); }
  const [t1x, t1y] = tan(n-1), [t0x, t0y] = tan(0), o1 = off(line[n-1]), o0 = off(line[0]);
  const pts = [...A, [line[n-1][0] + t1x*o1, line[n-1][1] + t1y*o1], ...B.reverse(), [line[0][0] - t0x*o0, line[0][1] - t0y*o0]];
  const cum = [0]; for (let i=0;i<pts.length;i++){ const a = pts[i], b = pts[(i+1) % pts.length]; cum.push(cum[i] + Math.hypot(b[0]-a[0], b[1]-a[1])); }
  return { pts, cum, len:cum[cum.length-1] };
}
export function along(C, d, out){
  d = ((d % C.len) + C.len) % C.len; let lo = 0, hi = C.pts.length;
  while (hi - lo > 1){ const m = (lo + hi) >> 1; if (C.cum[m] <= d) lo = m; else hi = m; }
  const a = C.pts[lo], b = C.pts[(lo+1) % C.pts.length], f = (d - C.cum[lo])/Math.max(1e-6, C.cum[lo+1] - C.cum[lo]);
  out[0] = a[0] + (b[0]-a[0])*f; out[1] = a[1] + (b[1]-a[1])*f; return out;
}
export const hash = i => { const s = Math.sin(i*127.1 + 311.7)*43758.5453; return s - Math.floor(s); };
/* The river's surface is not level: each bank point lies the same drop below its own embankment, and the water is stretched
   between them. This reads the height of the water under a point from the water's own triangles (sorted into a coarse grid). */
function surface(mesh){
  const a = mesh.geometry.attributes.position.array, cell = 48, grid = new Map(), key = (i, j) => (i + 2048)*4096 + j + 2048;
  for (let t=0;t<a.length;t+=9){ const x0 = Math.min(a[t], a[t+3], a[t+6]), x1 = Math.max(a[t], a[t+3], a[t+6]), z0 = Math.min(a[t+2], a[t+5], a[t+8]), z1 = Math.max(a[t+2], a[t+5], a[t+8]);
    for (let i=Math.floor(x0/cell); i<=Math.floor(x1/cell); i++) for (let j=Math.floor(z0/cell); j<=Math.floor(z1/cell); j++){ const k = key(i, j); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(t); } }
  return (x, z, other) => { const l = grid.get(key(Math.floor(x/cell), Math.floor(z/cell))); if (l) for (const t of l){
      const ax = a[t], az = a[t+2], bx = a[t+3] - ax, bz = a[t+5] - az, cx = a[t+6] - ax, cz = a[t+8] - az, den = bx*cz - cx*bz; if (Math.abs(den) < 1e-9) continue;
      const u = ((x - ax)*cz - cx*(z - az))/den, v = (bx*(z - az) - (x - ax)*bz)/den; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      return a[t+1] + u*(a[t+4] - a[t+1]) + v*(a[t+7] - a[t+1]); }
    return other; };
}

export function buildLife({ P, personGeometry, tint, camera, water }){
  const group = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
  const fwdAxis = new THREE.Vector3(0, 0, 1), pa = [0, 0], pb = [0, 0];
  const waterAt = water ? surface(water) : null;
  const afloat = (x, y, h) => { const p = P(x, y, LEVEL + h); if (waterAt) p.y = waterAt(p.x, p.z, p.y - h) + h; return p; };
  const lamb = () => tint(new THREE.MeshLambertMaterial({ vertexColors:true }));
  const inst = (geo, n) => { const im = new THREE.InstancedMesh(geo, lamb(), n); im.userData.anim = true; im.frustumCulled = false; return im; };
  // where something on a circuit is, and which way it is heading (from a little behind to a little ahead: no jerks at the corners)
  const place = (C, d, h, lean, size, im, i, wet) => { along(C, d - 1.2, pa); along(C, d + 1.2, pb); const tx = pb[0] - pa[0], ty = pb[1] - pa[1], x = (pa[0] + pb[0])/2, y = (pa[1] + pb[1])/2;
    const p = wet ? afloat(x, y, h) : P(x, y, h); q.setFromAxisAngle(up, Math.atan2(tx, -ty)); if (lean){ q2.setFromAxisAngle(fwdAxis, lean); q.multiply(q2); }
    M.compose(p, q, s.setScalar(size)); im.setMatrixAt(i, M); };
  const COATS = [0xd62839, 0x2a6fdb, 0xf2c14e, 0x2a9d8f, 0xe76f51, 0x7b2cbf, 0xff8fb1, 0x3fa7d6, 0xf4f1e8, 0x6abf4b];

  /* --- winter: children on skates, on the patches of the river's ice that have been swept clear --- */
  const skate = new THREE.Group(); group.add(skate);
  const kids = []; RINKS.forEach(([cx, cy, r], ri) => { const n = Math.round(r*.46), R = r - 2.2; for (let i=0;i<n;i++){ const k = ri*40 + i, eight = i % 5 === 3;
    // everybody goes round the same way on a lane of their own, as on any rink; one or two practise figures of eight in the middle
    const lane = eight ? .2 : .36 + .6*(i/(n - 1)), v = 1.5 + 1.7*hash(k + .6), sp = v/(Math.PI*2*R*lane*(eight ? 1.25 : .9));
    kids.push({ cx, cy, r:R, rot:hash(ri + 5)*3, ph:hash(k), lane, sp, eight, size:.66 + .24*hash(k + .9) }); } });
  const kidIm = inst(personGeometry(), kids.length); kids.forEach((k, i) => kidIm.setColorAt(i, col.set(COATS[(i*3 + 1) % COATS.length]))); skate.add(kidIm);
  const blobG = new THREE.CircleGeometry(.42, 12); blobG.rotateX(-Math.PI/2);
  const blobM = new THREE.MeshBasicMaterial({ color:0x1a2540, transparent:true, opacity:.2, depthWrite:false });
  const kidSh = new THREE.InstancedMesh(blobG, blobM, kids.length); kidSh.userData.anim = true; kidSh.frustumCulled = false; kidSh.renderOrder = 1; skate.add(kidSh);
  const kidAt = (k, t, out) => { const a = (k.ph + t*k.sp)*Math.PI*2, R = k.r*k.lane; let ex, ey;
    if (k.eight){ ex = Math.sin(a)*R; ey = Math.sin(2*a)*R*.5; } else { ex = Math.cos(a)*R; ey = Math.sin(a)*R*.8; }
    const c = Math.cos(k.rot), n = Math.sin(k.rot); out[0] = k.cx + ex*c - ey*n; out[1] = k.cy + ex*n + ey*c; return out; };
  const skateTick = t => { kids.forEach((k, i) => { kidAt(k, t - .12, pa); kidAt(k, t + .12, pb); const tx = pb[0] - pa[0], ty = pb[1] - pa[1], x = (pa[0] + pb[0])/2, y = (pa[1] + pb[1])/2;
      const stride = Math.sin(t*3.1 + k.ph*40), p = afloat(x, y, .04);
      q.setFromAxisAngle(up, Math.atan2(tx, -ty) + stride*.22); q2.setFromAxisAngle(fwdAxis, stride*.13); q.multiply(q2);      // pushing off from one skate, then the other
      M.compose(p, q, s.setScalar(k.size)); kidIm.setMatrixAt(i, M);
      p.y -= .015; M.compose(p, q.identity(), s.setScalar(k.size*1.25)); kidSh.setMatrixAt(i, M); });
    kidIm.instanceMatrix.needsUpdate = kidSh.instanceMatrix.needsUpdate = true; };

  /* --- summer: the pedal boats hired out at the pier on the Kupala Park embankment, as they were in the summer of 2026:
     pink flamingos and little car-shaped boats under white parasols, and white swans. Low, wide moulded hulls, cream
     seats, a number plate on the side, and everybody in an orange life jacket. They keep to the right going up the river and back. --- */
  const boats = new THREE.Group(); group.add(boats);
  const OFFW = [.97, .97, .95], CREAM = [.93, .88, .76], SKIN = [.96, .8, .68], VEST = [.93, .36, .1], DARK = [.13, .13, .15], POLE = [.8, .81, .83];
  const capZ = (r, len, x, y, z) => new THREE.CapsuleGeometry(r, len, 3, 8).rotateX(Math.PI/2).translate(x, y, z), capX = (r, len, x, y, z) => new THREE.CapsuleGeometry(r, len, 3, 8).rotateZ(Math.PI/2).translate(x, y, z);
  const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), orb = (r, sx, sy, sz, x, y, z) => new THREE.SphereGeometry(r, 12, 8).scale(sx, sy, sz).translate(x, y, z);
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 18, r, 8, false);
  // what every boat has: the hull (it takes the boat's own colour), two seats, two people pedalling, the number plates
  const hull = () => [[boxAt(1.36, .24, 2.5, 0, .3, 0), W], [capZ(.3, 2.0, .68, .2, 0), W], [capZ(.3, 2.0, -.68, .2, 0), W], [capX(.27, 1.0, 0, .24, 1.25), W], [capX(.27, 1.0, 0, .24, -1.25), W],
    ...[.36, -.36].flatMap(x => [[boxAt(.6, .12, .5, x, .5, -.28), CREAM], [orb(.34, 1, 1.05, .38, x, .8, -.56), CREAM],
      [new THREE.CapsuleGeometry(.16, .3, 3, 8).translate(x, .92, -.32), VEST], [orb(.145, 1, 1, 1, x, 1.3, -.3), SKIN],
      [new THREE.SphereGeometry(.155, 10, 5, 0, Math.PI*2, 0, Math.PI*.48).translate(x, 1.31, -.32), x > 0 ? [.3, .2, .12] : [.78, .62, .3]],
      [rod([x, .6, -.18], [x, .5, .3], .06), DARK]]),
    ...[.985, -.985].flatMap(x => [[boxAt(.02, .15, .46, x, .25, .15), OFFW], [boxAt(.026, .05, .32, x, .25, .15), DARK]])];
  // the white parasol over the seats, on four thin poles
  const parasol = () => [[new THREE.SphereGeometry(1, 16, 4, 0, Math.PI*2, 0, Math.PI/2).scale(1, .3, 1).translate(0, 1.8, -.3), OFFW], [new THREE.TorusGeometry(1, .04, 6, 22).rotateX(Math.PI/2).translate(0, 1.8, -.3), OFFW],
    ...[[.62, .3], [-.62, .3], [.62, -.9], [-.62, -.9]].map(([x, z]) => [rod([x, .4, z], [x, 1.82, z], .018), POLE])];
  const flamingoGeo = paint([...hull(), ...parasol(),
    [tube([[0, .3, 1.2], [0, .85, 1.42], [0, 1.45, 1.2], [0, 1.95, 1.22], [0, 2.12, 1.42]], .13), W], [orb(.19, 1, 1, 1.1, 0, 2.12, 1.48), W],
    [rod([0, 2.08, 1.6], [0, 1.94, 1.8], .1, .085), OFFW], [rod([0, 1.94, 1.8], [0, 1.76, 1.83], .085, .03), DARK],             // the heavy bent bill, white with a black tip
    ...[.15, -.15].map(x => [orb(.035, 1, 1, 1, x, 2.17, 1.56), DARK]), [orb(.26, 1.2, .7, 1, 0, .5, -1.32), W]]);
  const swanGeo = paint([...hull(),
    [tube([[0, .3, 1.18], [0, .95, 1.46], [0, 1.6, 1.22], [0, 2.05, 1.2], [0, 2.2, 1.4]], .12), W], [orb(.17, 1, 1, 1.15, 0, 2.2, 1.46), W],
    [rod([0, 2.17, 1.6], [0, 2.06, 1.9], .075, .03), [.95, .47, .08]], [orb(.06, 1, 1, 1, 0, 2.25, 1.6), DARK], ...[.13, -.13].map(x => [orb(.03, 1, 1, 1, x, 2.25, 1.54), DARK]),
    ...[.86, -.86].map(x => [orb(.62, .16, .62, 1.3, x, .72, -.3).rotateZ(x > 0 ? -.12 : .12), W]),                                    // the raised wings on either side
    [new THREE.ConeGeometry(.34, .7, 8).rotateX(-1.0).translate(0, .62, -1.45), W]]);
  const carGeo = paint([...hull(), ...parasol(),
    ...[[.7, .88], [-.7, .88], [.7, -.88], [-.7, -.88]].flatMap(([x, z]) => [[orb(.44, .5, .78, 1, x, .34, z), W],                     // four moulded wings, a wheel in each
      [new THREE.CylinderGeometry(.3, .3, .05, 16).rotateZ(Math.PI/2).translate(x + Math.sign(x)*.215, .3, z), DARK], [new THREE.CylinderGeometry(.13, .13, .06, 10).rotateZ(Math.PI/2).translate(x + Math.sign(x)*.22, .3, z), OFFW]]),
    [orb(.62, 1, .42, .9, 0, .38, 1.02), W], ...[.36, -.36].map(x => [orb(.1, 1, 1, .6, x, .46, 1.5), [1, .93, .7]]),                // the bonnet and its two lamps
    ...[.56, -.56].map(x => [rod([x, .5, .48], [x, .98, .36], .022), POLE]), [rod([-.56, .98, .36], [.56, .98, .36], .022), POLE],      // the frame of a windscreen
    [new THREE.TorusGeometry(.13, .022, 6, 12).rotateX(.5).translate(.36, .82, .12), DARK]]);
  const KINDS = { f:{ geo:flamingoGeo, cols:[0xe0218a, 0xec4a9c, 0xd92b7c, 0xf2609f] }, c:{ geo:carGeo, cols:[0xb79cc8, 0x1f4d3e, 0x1d2f63, 0x17a2a4] }, s:{ geo:swanGeo, cols:[0xffffff, 0xffffff] } };
  const ORDER = 'fcsfcfcscf';       // going round: four flamingos, four cars and two swans
  const routes = [[1, 41, 7], [46, 58, 3]].map(([a, b, n]) => ({ C:circuit(MID.slice(a, b + 1), p => Math.max(3.5, Math.min(7, p[2] - 8))), n }));
  const fleet = []; routes.forEach((r, ri) => { for (let i=0;i<r.n;i++) fleet.push({ C:r.C, d0:(i + hash(ri*9 + i)*.6)/r.n*r.C.len, v:.8 + .45*hash(ri*17 + i + .4), ph:hash(i + ri*3.3)*6.28, kind:ORDER[fleet.length] }); });
  for (const k in KINDS){ const K = KINDS[k], mine = fleet.filter(b => b.kind === k); K.im = inst(K.geo, mine.length); mine.forEach((b, i) => { b.im = K.im; b.i = i; K.im.setColorAt(i, col.set(K.cols[i % K.cols.length])); }); boats.add(K.im); }
  const boatTick = t => { fleet.forEach(b => place(b.C, b.d0 + t*b.v, -.02 + Math.sin(t*1.3 + b.ph)*.03, Math.sin(t*.9 + b.ph)*.03, 1, b.im, b.i, true)); for (const k in KINDS) KINDS[k].im.instanceMatrix.needsUpdate = true; };

  /* --- whenever there is no snow: cyclists on the path along the river --- */
  const bikes = new THREE.Group(); group.add(bikes);
  const bikeGeo = (() => { const TYRE = [.1, .1, .11], FRAME = [.72, .16, .14], SKIN = [.96, .8, .68], LEGS = [.16, .18, .26], HELM = [.9, .9, .88], DARK = [.14, .14, .15];
    const parts = [];
    for (const z of [.52, -.52]){ const w = new THREE.TorusGeometry(.33, .035, 6, 18); w.rotateY(Math.PI/2); w.translate(0, .365, z); parts.push([w, TYRE]); }
    for (const [a, b] of [[[0, .38, -.12], [0, .84, -.22]], [[0, .38, -.12], [0, .82, .36]], [[0, .82, -.2], [0, .86, .36]], [[0, .86, .38], [0, .365, .52]], [[0, .38, -.12], [0, .365, -.52]], [[0, .8, -.22], [0, .365, -.52]]]) parts.push([rod(a, b, .024), FRAME]);
    parts.push([rod([0, .86, .38], [0, .96, .36], .02), DARK], [rod([-.23, .96, .36], [.23, .96, .36], .02), DARK]);
    { const g = new THREE.BoxGeometry(.11, .04, .24); g.translate(0, .88, -.24); parts.push([g, DARK]); }
    { const g = new THREE.CapsuleGeometry(.15, .34, 3, 8); g.rotateX(.62); g.translate(0, 1.22, -.04); parts.push([g, W]); }      // the rider, leaning to the bars
    for (const x of [.18, -.18]) parts.push([rod([x, 1.4, .1], [x*1.15, .98, .36], .05), W]);
    { const g = new THREE.SphereGeometry(.15, 10, 8); g.translate(0, 1.62, .2); parts.push([g, SKIN]); const h = new THREE.SphereGeometry(.17, 10, 5, 0, Math.PI*2, 0, Math.PI*.5); h.translate(0, 1.64, .19); parts.push([h, HELM]); }
    parts.push([rod([.09, .93, -.2], [.1, .74, .16], .07), LEGS], [rod([.1, .74, .16], [.1, .36, .06], .055), LEGS]);       // one knee up,
    parts.push([rod([-.09, .93, -.2], [-.1, .6, .0], .07), LEGS], [rod([-.1, .6, .0], [-.1, .22, -.14], .055), LEGS]);     // the other leg down on its pedal
    return paint(parts); })();
  const paths = CYCLE.map((line, i) => ({ C:circuit(line, () => .75), n:i ? 4 : 5 }));
  const riders = []; paths.forEach((r, ri) => { for (let i=0;i<r.n;i++) riders.push({ C:r.C, d0:(i + hash(ri*5 + i + .2)*.7)/r.n*r.C.len, v:3.4 + 1.8*hash(ri*11 + i + .7) }); });
  const bikeIm = inst(bikeGeo, riders.length); riders.forEach((b, i) => bikeIm.setColorAt(i, col.set(COATS[(i*3 + 2) % COATS.length]))); bikes.add(bikeIm);
  const bikeTick = t => { riders.forEach((b, i) => place(b.C, b.d0 + t*b.v, .09, 0, 1.2, bikeIm, i)); bikeIm.instanceMatrix.needsUpdate = true; };

  /* --- all year: the circus elephant out for a walk, round and round in front of the portico ---
     Built from simple rounded pieces on hinges: four legs that step in diagonal pairs, ears that fan, a tail that swishes
     and a trunk of seven joints that sways as it walks and, every so often, curls up in a salute. */
  const el = new THREE.Group(); group.add(el);
  const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const GREY = hex(0x9b9a9e), SHADE = hex(0x86858b), PINK = hex(0xc9a3a0), IVORY = hex(0xf3ead6), RED = hex(0xb3202c), GOLD = hex(0xe2b33c), EYE = hex(0x151515);
  const elMat = new THREE.MeshLambertMaterial({ vertexColors:true });
  // each stiff part is one mesh: its pieces are shaped, moved into place and merged, with the colours kept per vertex
  const part = (parent, pieces, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(paint(pieces), elMat); m.position.set(x, y, z); parent.add(m); return m; };
  const ball = (r, w, h, sx, sy, sz, x, y, z, th0 = 0, th = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI*2, th0, th).scale(sx, sy, sz).translate(x, y, z);
  const body = new THREE.Group(); el.add(body);
  part(body, [[ball(1, 22, 16, 1.14, 1.06, 1.6, 0, 2.08, 0), GREY],
    [ball(1.025, 22, 8, 1.14, 1.06, 1.3, 0, 2.08, 0, 0, Math.PI*.4), RED],                          // the circus blanket
    [ball(1.035, 22, 3, 1.14, 1.06, 1.3, 0, 2.08, 0, Math.PI*.38, Math.PI*.04), GOLD]]);           // and its gold hem
  const head = new THREE.Group(); head.position.set(0, 2.62, 1.62); body.add(head);
  part(head, [[ball(.88, 18, 14, .96, 1.06, .94, 0, 0, 0), GREY], [ball(.5, 14, 10, 1, 1, 1, 0, -.3, .55), GREY],       // the brow running down into the trunk
    [new THREE.SphereGeometry(.42, 12, 6, 0, Math.PI*2, 0, Math.PI*.5).rotateX(.35).translate(0, .66, .12), RED], [ball(.08, 8, 6, 1, 1, 1, 0, 1.08, .26), GOLD],      // a little cap between the ears
    ...[.5, -.5].map(x => [ball(.085, 8, 6, 1, 1, 1, x, .16, .62), EYE]),
    ...[.36, -.36].map(x => [new THREE.ConeGeometry(.1, .9, 8).rotateX(2.0).translate(x, -.62, .92), IVORY])]);
  const ears = [.7, -.7].map(x => { const hinge = new THREE.Group(), sg = Math.sign(x); hinge.position.set(x, .2, -.1); head.add(hinge);
    part(hinge, [[ball(.8, 14, 10, 1, 1.12, .12, sg*.66, -.16, 0), SHADE], [ball(.56, 12, 8, 1, 1.1, .08, sg*.62, -.2, .06), PINK]]); return hinge; });
  const trunk = [], CURL = [-.2, 0, .05, .1, .15, .22, .3]; { const len = .3, base = new THREE.Group(); base.position.set(0, -.42, .86); head.add(base); let parent = base;
    for (let k=0;k<7;k++){ const r0 = .33 - k*.033, r1 = .33 - (k + 1)*.033, j = new THREE.Group(); if (k) j.position.y = -len; parent.add(j);
      part(j, [[new THREE.CylinderGeometry(r0, r1, len, 10).translate(0, -len/2, 0), GREY], [ball(r1, 10, 6, 1, 1, 1, 0, -len, 0), GREY]]); trunk.push(j); parent = j; } }
  const legs = [[.6, .92], [-.6, .92], [.6, -.92], [-.6, -.92]].map(([x, z]) => { const hip = new THREE.Group(); hip.position.set(x, 1.5, z); body.add(hip);
    part(hip, [[new THREE.CylinderGeometry(.38, .33, 1.4, 12).translate(0, -.7, 0), GREY], [new THREE.CylinderGeometry(.35, .37, .14, 12).translate(0, -1.43, 0), SHADE]]); return hip; });
  const tail = new THREE.Group(); tail.position.set(0, 2.4, -1.55); body.add(tail);
  part(tail, [[new THREE.CylinderGeometry(.075, .05, .95, 6).rotateX(-.2).translate(0, -.45, -.1), GREY], [ball(.1, 6, 5, 1, 1, 1, 0, -.93, -.2), SHADE]]);
  const elSh = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color:0x1a2030, transparent:true, opacity:.22, depthWrite:false }));
  elSh.rotation.x = -Math.PI/2; elSh.scale.set(1.5, 2.5, 1); elSh.renderOrder = 1; el.add(elSh); elSh.position.y = .06;
  const ES = 1.15; body.scale.setScalar(ES); elSh.scale.multiplyScalar(ES);
  const elTick = t => { const [cx, cy, r] = ELEPHANT, v = .62, a = t*v/r, x = cx + Math.cos(a)*r, y = cy + Math.sin(a)*r, ph = t*v/1.05;
    el.position.copy(P(x, y, 0)); el.rotation.y = Math.atan2(-Math.sin(a), -Math.cos(a));      // heading along the circle
    const st = Math.sin(ph); legs[0].rotation.x = legs[3].rotation.x = st*.27; legs[1].rotation.x = legs[2].rotation.x = -st*.27;
    body.position.y = Math.abs(Math.cos(ph))*.035*ES; body.rotation.z = Math.sin(ph)*.018;
    const salute = Math.max(0, Math.sin(t*.27)) ** 14;      // now and then the trunk goes up
    trunk.forEach((j, k) => { j.rotation.x = CURL[k] + .07*Math.sin(t*1.15 - k*.55) - salute*(k === 0 ? 1.1 : .3); j.rotation.z = .06*Math.sin(t*.8 - k*.5); });
    ears.forEach((e, k) => { e.rotation.y = (k ? -1 : 1)*(.95 - .5*(.5 + .5*Math.sin(t*1.7 + k*.4))); });      // lying back along the neck, then fanned out
    tail.rotation.z = Math.sin(t*2.4)*.4; head.rotation.y = Math.sin(t*.5)*.12; head.rotation.x = -salute*.25; };

  const tick = (t, season) => {
    skate.visible = season === 'winter'; boats.visible = season === 'summer'; bikes.visible = season !== 'winter';
    if (skate.visible) skateTick(t); if (boats.visible) boatTick(t); if (bikes.visible) bikeTick(t);
    el.visible = camera.position.distanceToSquared(el.position) < 1300*1300; if (el.visible) elTick(t); };
  elTick(0); tick(0, 'summer'); skateTick(0);
  return { group, tick, rinks:RINKS, elephant:el, meshes:{ kids:kidIm, boats:KINDS.f.im, cars:KINDS.c.im, swans:KINDS.s.im, bikes:bikeIm } };
}
