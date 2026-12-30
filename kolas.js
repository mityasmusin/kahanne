/* Bronze groups built from the people rig (people.js), in the frame used by the landmarks: +Z towards the viewer the group
   faces, +X to that viewer's right, Y up, metres.
     buildKolas()  the Yakub Kolas monument (1972) on his square: the poet seated on a boulder, chin on his hand, with two
                   groups from his books on low mounds either side of him (Symon the musician with his violin and
                   Hanna on the left, old Talash with his gun and young Panas on the right).
     buildLady()   the lady with a parasol and a little dog at a railing, and the photographer who holds out his hat
                   beside his camera (Kamarouka).
     buildHorse()  the saddled horse that lowers its head to the paving ("The Horse and the Sparrow", Kamarouka; where the
                   sparrow sits was not seen in any picture, so it is not drawn).
   Positions come from OpenStreetMap, sizes and poses from the panoramas and from photographs; every number is listed with
   its source in tools/districts/kamarouka_facts.json, and an inspector agent graded the result against the pictures.
   Nothing here copies the sculptors' modelling. The lady, the photographer and the horse are the map's own toy people in
   their poses. The Kolas groups are several metres tall, where a jointed toy reads as a crash-test dummy, so they are
   modelled like clay instead (see "clay" below): the poses, sizes and places of the real groups, in plain rounded forms,
   with no likeness of any face and none of the real drapery (30 December 2026). */
import * as THREE from 'three';
import { person, limb } from './people.js';

const lam = c => new THREE.MeshLambertMaterial({ color:c });
function kit(g){
  const put = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (w, h, d, mat, x, y, z, ry = 0) => { const o = put(new THREE.BoxGeometry(w, h, d), mat, x, y + h/2, z); o.rotation.y = ry; return o; };
  const rod = (a, b, r, mat) => { const o = put(new THREE.CylinderGeometry(1, 1, 1, 8), mat, 0, 0, 0); limb(o, new THREE.Vector3(...a), new THREE.Vector3(...b), r); return o; };
  const blob = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = put(new THREE.SphereGeometry(r, 12, 9), mat, x, y, z); o.scale.set(sx, sy, sz); return o; };
  // a figure cast in one metal: the rig's own colours are replaced
  const cast = (o, mat, dark, x, y, z, ry, k, wide = 1) => { const p = person(o); p.g.traverse(q => { if (q.isMesh){ q.material = q.material.isMeshBasicMaterial ? dark : mat; q.castShadow = q.receiveShadow = true; } }); p.g.position.set(x, y, z); p.g.rotation.y = ry; p.g.scale.set(k*wide, k, k*(1 + (wide - 1)*.6)); g.add(p.g); return p; };
  // a rough boulder: a block with slanted, uneven faces
  const rock = (w, h, d, mat, x, y, z, ry = 0, lean = 0) => { const geo = new THREE.BoxGeometry(w, h, d, 2, 1, 2), p = geo.attributes.position;
    for (let i=0;i<p.count;i++){ const top = p.getY(i) > 0, q = Math.sin(p.getX(i)*12.9 + p.getZ(i)*78.2)*43758.5, r = q - Math.floor(q); p.setXYZ(i, p.getX(i)*(top ? .78 + .1*r : 1), p.getY(i) + (top ? (r - .5)*h*.18 + lean*p.getZ(i) : 0), p.getZ(i)*(top ? .8 + .08*r : 1)); }
    geo.computeVertexNormals(); const o = put(geo.toNonIndexed(), mat, x, y + h/2, z); o.geometry.computeVertexNormals(); o.rotation.y = ry; return o; };
  return { put, box, rod, blob, cast, rock };
}
const hitBox = (g, w, h, d, y) => { const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible:false })); hit.position.y = y; g.add(hit); return hit; };

// ---- clay: the Kolas groups are modelled, not assembled ----
/* A block of space is filled with distances to the nearest surface. Simple solids (tapered rods for limbs, eggs for
   skulls and chests, rounded slabs for cloth) are melted into it one after another, each join rounded over a set width,
   and hollows are carved out the same way. The skin is then drawn where the distance is zero, by surface nets: one
   corner in every cell the surface crosses, two triangles across every grid edge it cuts. Hollows are shaded darker,
   as on old bronze: a sample of the block a little way out along the normal tells how open a spot is.
   The measures are the people rig's (people.js): a standing man is 1.75 tall, his hips at RIG.hipY. */
const RIG = { hipY:.78 };
const M4 = e => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e[0] || 0, e[1] || 0, e[2] || 0, 'YXZ'));
const turn = (m, v) => { const e = m.elements; return [v[0]*e[0] + v[1]*e[4] + v[2]*e[8], v[0]*e[1] + v[1]*e[5] + v[2]*e[9], v[0]*e[2] + v[1]*e[6] + v[2]*e[10]]; };
const local = (e, x, y, z) => e ? [x*e[0] + y*e[1] + z*e[2], x*e[4] + y*e[5] + z*e[6], x*e[8] + y*e[9] + z*e[10]] : [x, y, z];
const around = (c, R) => [c[0] - R, c[1] - R, c[2] - R, c[0] + R, c[1] + R, c[2] + R];
// a round rod from a to b, ra thick at a and rb thick at b
const rodS = (a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx*bx + by*by + bz*bz || 1e-9, R = Math.max(ra, rb);
  return [(x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px*bx + py*by + pz*bz)/l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - bx*t, py - by*t, pz - bz*t) - ra - (rb - ra)*t; },
    [Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.min(a[2], b[2]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, Math.max(a[2], b[2]) + R]]; };
// an egg: its centre, its three radii, and the turn of its axes (a matrix) when it does not stand upright
const egg = (c, r, m) => { const e = m ? m.elements : null, rm = Math.min(r[0], r[1], r[2]);
  return [(x, y, z) => { const p = local(e, x - c[0], y - c[1], z - c[2]), ax = p[0]/r[0], ay = p[1]/r[1], az = p[2]/r[2], k0 = Math.hypot(ax, ay, az), k1 = Math.hypot(ax/r[0], ay/r[1], az/r[2]); return k1 < 1e-9 ? -rm : k0*(k0 - 1)/k1; }, around(c, Math.max(r[0], r[1], r[2]))]; };
// a slab with rounded edges: its centre, half its sizes, the radius of the rounding, its turn
const slab = (c, h, rd, m) => { const e = m ? m.elements : null;
  return [(x, y, z) => { const p = local(e, x - c[0], y - c[1], z - c[2]), qx = Math.abs(p[0]) - h[0], qy = Math.abs(p[1]) - h[1], qz = Math.abs(p[2]) - h[2]; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rd; }, around(c, Math.hypot(h[0], h[1], h[2]) + rd)]; };
// all that lies beyond a plane: n is the plane's normal (length one), h how far out along n the plane lies
const beyond = (n, h) => [(x, y, z) => h - x*n[0] - y*n[1] - z*n[2], [-999, -999, -999, 999, 999, 999]];

function clay(box, cell){
  const x0 = box[0], y0 = box[1], z0 = box[2], nx = Math.ceil((box[3] - x0)/cell) + 1, ny = Math.ceil((box[4] - y0)/cell) + 1, nz = Math.ceil((box[5] - z0)/cell) + 1, nxy = nx*ny, f = new Float32Array(nxy*nz).fill(9);
  const lo = (v, o) => Math.max(0, Math.floor((v - o)/cell)), hi = (v, o, n) => Math.min(n - 1, Math.ceil((v - o)/cell));
  // melt a solid into the block, the join rounded over the width k; with cut, carve it out of the block instead
  const melt = (solid, k, cut) => { const dist = solid[0], bb = solid[1], m = Math.max(k, cell*3), i1 = hi(bb[3] + m, x0, nx), j1 = hi(bb[4] + m, y0, ny), l1 = hi(bb[5] + m, z0, nz), sg = cut ? -1 : 1;
    for (let iz=lo(bb[2] - m, z0); iz<=l1; iz++) for (let iy=lo(bb[1] - m, y0); iy<=j1; iy++) for (let ix=lo(bb[0] - m, x0); ix<=i1; ix++){
      const q = ix + nx*iy + nxy*iz, a = f[q], d = sg*dist(x0 + ix*cell, y0 + iy*cell, z0 + iz*cell), h = Math.max(k - Math.abs(a - d), 0)/k;
      f[q] = cut ? Math.max(a, d) + h*h*k*.25 : Math.min(a, d) - h*h*k*.25; } };
  // the block's value at any point inside it, between the eight corners around the point
  const at = (x, y, z) => { const u = Math.min(Math.max((x - x0)/cell, 0), nx - 1.001), v = Math.min(Math.max((y - y0)/cell, 0), ny - 1.001), w = Math.min(Math.max((z - z0)/cell, 0), nz - 1.001), i = u | 0, j = v | 0, l = w | 0, a = u - i, b = v - j, c = w - l, q = i + nx*j + nxy*l;
    return ((f[q]*(1 - a) + f[q + 1]*a)*(1 - b) + (f[q + nx]*(1 - a) + f[q + nx + 1]*a)*b)*(1 - c) + ((f[q + nxy]*(1 - a) + f[q + nxy + 1]*a)*(1 - b) + (f[q + nxy + nx]*(1 - a) + f[q + nxy + nx + 1]*a)*b)*c; };
  // the skin as a mesh; deep says how much darker the deepest hollow is drawn (0: no shading)
  const skin = (mat, deep) => { const of = new Int32Array(nxy*nz).fill(-1), P = [], N = [], C = [], I = [], c = new Float32Array(8), reach = cell*6;
    for (let iz=0; iz<nz-1; iz++) for (let iy=0; iy<ny-1; iy++) for (let ix=0; ix<nx-1; ix++){ const q = ix + nx*iy + nxy*iz; let neg=0, sx=0, sy=0, sz=0, n=0;
      for (let i=0;i<8;i++){ c[i] = f[q + (i & 1) + nx*(i >> 1 & 1) + nxy*(i >> 2)]; if (c[i] < 0) neg++; }
      if (!neg || neg > 7) continue;
      for (let i=0;i<8;i++) for (let b=1;b<8;b*=2) if (!(i & b) && (c[i] < 0) !== (c[i | b] < 0)){ const t = c[i]/(c[i] - c[i | b]); sx += (i & 1) + (b < 2 ? t : 0); sy += (i >> 1 & 1) + (b === 2 ? t : 0); sz += (i >> 2) + (b > 2 ? t : 0); n++; }
      const gx = c[1] + c[3] + c[5] + c[7] - c[0] - c[2] - c[4] - c[6], gy = c[2] + c[3] + c[6] + c[7] - c[0] - c[1] - c[4] - c[5], gz = c[4] + c[5] + c[6] + c[7] - c[0] - c[1] - c[2] - c[3], gl = Math.hypot(gx, gy, gz) || 1;
      const x = x0 + (ix + sx/n)*cell, y = y0 + (iy + sy/n)*cell, z = z0 + (iz + sz/n)*cell, s = deep ? 1 - deep*(1 - Math.min(Math.max(at(x + gx/gl*reach, y + gy/gl*reach, z + gz/gl*reach)/reach, 0), 1)) : 1;
      of[q] = P.length/3; P.push(x, y, z); N.push(gx/gl, gy/gl, gz/gl); C.push(s, s, s); }
    const quad = (a, b, d, e, out) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (out) I.push(a, b, d, a, d, e); else I.push(a, d, b, a, e, d); };
    for (let iz=1; iz<nz-1; iz++) for (let iy=1; iy<ny-1; iy++) for (let ix=1; ix<nx-1; ix++){ const q = ix + nx*iy + nxy*iz, a = f[q] < 0;
      if (a !== f[q + 1] < 0) quad(of[q - nx - nxy], of[q - nxy], of[q], of[q - nx], a);
      if (a !== f[q + nx] < 0) quad(of[q - 1 - nxy], of[q - 1], of[q], of[q - nxy], a);
      if (a !== f[q + nxy] < 0) quad(of[q - 1 - nx], of[q - nx], of[q], of[q - 1], a); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
    const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; return o; };
  return { melt, skin };
}

/* One bronze figure. The pose gives where the joints are (elbows lE rE, hands lH rH, knees lK rK, soles lF rF, toes
   pointing along lT rT; 'l' is the side on the viewer's left when the figure faces the viewer), how the trunk leans
   and how the head nods; flesh and cloth are laid over them. Options: bulk (thick clothes), sink (the head sunk
   between the shoulders), hat 'cap' or 'fur', beard, hair 'long', dress, coat, cape (a coat thrown over the shoulders,
   falling to this height behind), violin [where its body is, how it is turned]. No face is modelled beyond a brow, a
   nose and two hollows for the eyes: these are not portraits. */
function bronze(o, mat, cell){
  const p = o.pose, b = o.bulk || 1.1, hs = o.head || 1, w = o.shoulders || 1, he = (x, y, z) => [x*hs, y*hs, z*hs], hy = RIG.hipY, L = M4(p.lean || []), Hm = L.clone().multiply(M4(p.nod || []));
  const U = (x, y, z) => { const v = turn(L, [x, y, z]); return [v[0], v[1] + hy, v[2]]; }, nk = U(0, .63 - (o.sink || 0), .02), Hp = (x, y, z) => { const v = turn(Hm, he(x, y, z)); return [nk[0] + v[0], nk[1] + v[1], nk[2] + v[2]]; };
  const pts = [p.lE, p.lH, p.rE, p.rH, p.lK, p.lF, p.rK, p.rF, Hp(0, .15, 0), [0, hy, 0]], C = clay([0, 1, 2].map(i => Math.min(...pts.map(q => q[i])) - (o.cape && i === 2 ? .8 : .42)).concat([0, 1, 2].map(i => Math.max(...pts.map(q => q[i])) + .42)), cell);
  // the trunk: hips, belly, chest, the yoke of the shoulders, the neck
  C.melt(egg([0, hy - .02, -.01], [.2*b, .14, .16*b]), .06); C.melt(egg(U(0, .16, 0), [.175*b, .15, .135*b], L), .06); C.melt(egg(U(0, .36, .01), [.205*b, .165, .145*b], L), .06);
  C.melt(rodS(U(-.18*w, .47, 0), U(.18*w, .47, 0), .082*b, .082*b), .06); C.melt(rodS(U(0, .5, 0), nk, .056, .05), .04);
  // the head: skull and jaw, a brow, a nose, hollows where the eyes are, ears; then hair or a hat
  C.melt(egg(Hp(0, .1, .01), he(.08, .105, .098), Hm), .03); C.melt(egg(Hp(0, .035, .035), he(.064, .07, .07), Hm), .03);
  C.melt(rodS(Hp(-.045, .115, .086), Hp(.045, .115, .086), .017*hs, .017*hs), .02); C.melt(rodS(Hp(0, .105, .098), Hp(0, .058, .118), .012*hs, .019*hs), .015);
  for (const s of [-1, 1]){ C.melt(egg(Hp(s*.034, .093, .1), he(.02, .014, .02), Hm), .015, 1); C.melt(egg(Hp(s*.083, .085, 0), he(.012, .03, .02), Hm), .01); }
  if (o.hat === 'cap'){ C.melt(egg(Hp(0, .185, 0), he(.1, .045, .108), Hm), .02); C.melt(slab(Hp(0, .162, .115), he(.06, .006, .04), .01, Hm), .015); }
  else if (o.hat === 'fur') C.melt(egg(Hp(0, .19, -.005), he(.108, .09, .112), Hm), .02);
  else C.melt(egg(Hp(0, .125, -.014), he(.087, .098, .102), Hm), .02);
  if (o.hair === 'long'){ C.melt(egg(Hp(0, .11, -.01), he(.095, .105, .108), Hm), .02); C.melt(rodS(Hp(-.06, .05, -.05), Hp(-.09, -.2, .04), .035*hs, .025*hs), .02); }   // a headscarf, a braid over one shoulder
  if (o.beard) C.melt(egg(Hp(0, -.02, .055), he(.08, .085, .055), Hm), .025);
  // arms and legs: upper arm, forearm, fist; thigh, shin, boot
  for (const sd of ['l', 'r']){ const s = sd === 'l' ? -1 : 1, S = U(s*.215*w, .46, 0), E = p[sd + 'E'], H = p[sd + 'H'], K = p[sd + 'K'], F = p[sd + 'F'], T = p[sd + 'T'] || [0, 0, .2];
    C.melt(rodS(S, E, .072*b, .062*b), .04); C.melt(rodS(E, H, .06*b, .046), .04); C.melt(egg(H, [.052, .056, .052]), .03);
    C.melt(rodS([s*.1, hy - .02, 0], K, .112*b, .088*b), .05); C.melt(rodS(K, [F[0], F[1] + .1, F[2] - .02], .082*b*(o.shin || 1), .062*(o.shin || 1)), .05);
    C.melt(rodS([F[0] - T[0]*.3, F[1] + .045, F[2] - T[2]*.3], [F[0] + T[0], F[1] + .045, F[2] + T[2]], .058, .046), .03); }
  if (o.coat) C.melt(egg([0, hy - .03, .02], [.25, .15, .21]), .07);                                   // the skirts of a heavy coat round the hips
  if (o.dress){ const mid = (a, c) => [(a[0] + c[0])/2, (a[1] + c[1])/2, (a[2] + c[2])/2], Kc = mid(p.lK, p.rK), Fc = mid(p.lF, p.rF); C.melt(rodS([0, hy, 0], Kc, .2, .17), .06); C.melt(rodS(Kc, [Fc[0], Fc[1] + .08, Fc[2]], .16, .15), .06); }
  if (o.violin){ const v = o.violin[0], m = M4(o.violin[1]), t = turn(m, [0, .38, 0]); C.melt(egg(v, [.085, .14, .035], m), .02); C.melt(rodS(v, [v[0] + t[0], v[1] + t[1], v[2] + t[2]], .02, .018), .02); }
  if (o.cape){ const low = o.cape;
    C.melt(egg(U(0, .44, -.03), [.27, .11, .19], L), .07);                                              // the coat lies broad on the shoulders
    for (const s of [-1, 0, 1]) C.melt(rodS(U(s*.15, .42, -.1), [s*.3, low, s ? -.36 : -.42], .15, s ? .19 : .22), .09);   // and falls down his back to the stone
    for (const s of [-1, 1]){ C.melt(rodS(U(s*.22, .38, 0), [s*.34, low + .04, .06], .105, .125), .08);  // its fronts hang at his sides
      C.melt(rodS(U(s*.1, .5, .09), U(s*.035, .2, .17), .03, .03), .02); C.melt(rodS(U(s*.12, .52, .05), U(0, .56, -.08), .036, .036), .03);   // lapels, collar
      for (const t of [.3, .75]) C.melt(rodS(U(s*.18*t, .36, -.25), [s*.3*t, low + .05, -.62], .018, .034), .05, 1); }   // two broad plain folds on each side of the back
    C.melt(egg([0, hy + .04, .2], [.27, .075, .2]), .06);  
    C.melt(egg([0, hy - .08, .05], [.3, .2, .24]), .08); C.melt(rodS([0, hy - .05, .3], [0, low + .12, .36], .15, .12), .07);
    for (const sd of ['l', 'r']){ const s = sd === 'l' ? -1 : 1, K = p[sd + 'K']; C.melt(rodS([s*.22, hy + .01, .04], [K[0] + s*.03, K[1] - .05, K[2] - .1], .17, .13), .07); } }   // and heavy over each thigh   // the coat round the hips and hanging between the knees                                            // the lap
  return C.skin(mat, .6);
}

// a hewn boulder: eggs [centre, radii] and slabs [centre, half sizes, 1] melted into one mass, then flat faces struck off it all round (q picks the faces: a whole number)
function hewn(parts, mat, cell, q, cuts){
  const lo = [0, 1, 2].map(i => Math.min(...parts.map(e => e[0][i] - e[1][i])) - cell*4), hi = [0, 1, 2].map(i => Math.max(...parts.map(e => e[0][i] + e[1][i])) + cell*4), C = clay([lo[0], -cell*2, lo[2], hi[0], hi[1], hi[2]], cell);
  for (const e of parts) C.melt(e[2] ? slab(e[0], e[1], .2) : egg(e[0], e[1]), .35);
  for (let i=0;i<cuts;i++){ const r = j => { const v = Math.sin(i*127.1 + j*311.7 + q*74.7)*43758.5453; return v - Math.floor(v); }, a = r(1)*6.2832, up = r(2)*.6, w = Math.sqrt(1 - up*up), n = [Math.cos(a)*w, up, Math.sin(a)*w];
    C.melt(beyond(n, Math.max(...parts.map(e => e[0][0]*n[0] + e[0][1]*n[1] + e[0][2]*n[2] + (e[2] ? Math.abs(e[1][0]*n[0]) + Math.abs(e[1][1]*n[1]) + Math.abs(e[1][2]*n[2]) : Math.hypot(e[1][0]*n[0], e[1][1]*n[1], e[1][2]*n[2])))) - .15 - r(3)*.45), .03, 1); }
  return C.skin(mat, .4);
}
// a rough boulder w wide, d deep, its flattish top h above the ground it is set on; q varies the faces (a whole number)
function boulder(w, h, d, mat, x, y, z, ry, q){
  const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position, rnd = (a, b, c) => { const v = Math.sin(a*127.1 + b*311.7 + c*74.7 + q*19.19)*43758.5453; return v - Math.floor(v); };
  for (let i=0;i<p.count;i++){ let px = p.getX(i), py = p.getY(i), pz = p.getZ(i); const r = rnd(Math.round(px*50), Math.round(py*50), Math.round(pz*50))*.3 + .84;
    py = py < 0 ? py*.2 : py > .6 ? .6 + (py - .6)*.3 : py; p.setXYZ(i, px*r*w/2, py*(.9 + .2*rnd(Math.round(pz*50), Math.round(px*50), 7))*h/.72, pz*r*d/2); }
  geo.computeVertexNormals(); const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry || 0; o.castShadow = o.receiveShadow = true; return o;
}

const SEAT = .64;                                                                                      // a measure of the rig, not of the monument: how far above the rig's ground the underside of a sitting figure lies

export function buildKolas(){
  const g = new THREE.Group(), BR = new THREE.MeshLambertMaterial({ color:0x4f554f, vertexColors:true }), DK = lam(0x3d433f), ROCK = new THREE.MeshLambertMaterial({ color:0x5c5c5e, vertexColors:true, flatShading:true }), GRAN = lam(0x8c8a88);
  const { rod } = kit(g);
  const set = (o, x, y, z, k) => { o.position.set(x, y, z); o.scale.setScalar(k); g.add(o); return o; };
  const stone = (w, h, d, mat, x, y, z, ry, q) => g.add(boulder(w, h, d, mat, x, y, z, ry, q));
  // rough flat stones lie edge to edge in one band along the front of all three groups, where the paving of the square ends (panorama of 2023)
  for (let i=0;i<34;i++){ const a = Math.sin(i*12.9898)*43758.5453, r = a - Math.floor(a), c = Math.sin(i*78.233)*43758.5453, r2 = c - Math.floor(c);
    stone(2.7 + .8*r, (r2 + 1.4)*.14, 2.0 + .9*r2, GRAN, i*1.9 - 31.4 + (r - .5)*.5, 0, r2*.9 + 7.6, r*3, i); }
  /* The poet leans forward on a high seat of stone, a coat over his shoulders falling to the slab behind him. The elbow
     of one arm stands on the knee of the leg he has drawn up, his chin on that fist; the other forearm lies along the
     other thigh (panoramas of 2023 and 2026, from the front and from his right). */
  const P = { lean:[.36, 0, .03], nod:[.3, .06, 0], lE:[-.24, 1.08, .46], lH:[-.05, 1.22, .38], rE:[.3, .95, .18], rH:[.24, .84, .42], lK:[-.2, .97, .54], lF:[-.22, .45, .6], rK:[.22, .72, .46], rF:[.25, .2, .52] };
  const poet = bronze({ cape:P.rF[1] + .02, bulk:1.25, shin:1.45, sink:.04, pose:P }, BR, .0145); poet.geometry.computeBoundingBox();
  // TALL: the bronze from the sole of his lower foot to the top of his head, measured on two panoramas taken at right angles to each other
  const TALL = 6.0, ledge = 1.2, zf = -1.0, K = TALL/(poet.geometry.boundingBox.max.y - P.rF[1]), y0 = ledge - P.rF[1]*K, st = y0 + (SEAT + .01)*K, sp = y0 + P.lF[1]*K + .05;
  set(poet, 0, y0, zf, K);
  // his boulder: one broad slab that shows behind the coat and before his feet, a hump for the seat inside the coat, a step under the raised foot
  set(hewn([[[0, ledge/2, zf + .2], [2.9, ledge/2, 3.9], 1], [[0, 0, zf - .1], [1.3, st, 1.3]], [[P.lF[0]*K - .1, 0, zf + P.lF[2]*K - .1], [1.1, sp + .05, 1.2]]], ROCK, .16, 1, 36), 0, 0, 0, 1);
  // flat slabs heaped in front of the boulder, stepping down to the band
  for (let i=0;i<8;i++) stone(3.0 + (i%3)*.3, (2.2 - ((i*53)%4)*.4)/4, 2.4 + (i%2)*.4, GRAN, i*1.32 - 4.6, 0, ((i*37)%5)*.5 + 4.7, i*.7, 40 + i);
  /* Symon the musician, in a cap, sits on the crown of a low mound, head up, one arm flung out level, his violin held
     upright against his chest, one knee drawn up and the other leg stretched down the slope towards the poet; Hanna, in
     a headscarf, sits lower on the far side, leaning back on her hands and looking up at him (panorama of 2023, enlarged). */
  const k = 2.25, sx = -21.2, sz = 4.1, top = 1.0;
  set(hewn([[[.5, 0, -.4], [2.0, top + .03, 1.6]], [[-1.5, 0, .4], [1.7, top - .47, 1.6]], [[2.3, 0, .8], [1.4, top - .45, 1.2]], [[0, 0, 1.0], [2.8, .4, 1.2]]], ROCK, .15, 6, 30), sx, 0, sz, 1);
  set(bronze({ hat:'cap', head:1.2, violin:[[.14, 1.02, .26], [0, 0, .25]], pose:{ lean:[-.12, -.3, 0], nod:[-.3, -.2, 0], lE:[-.42, 1.2, .1], lH:[-.66, 1.24, .2], rE:[.3, .98, .1], rH:[.16, 1.0, .26], lK:[.3, 1.05, .3], lF:[.4, .68, .46], rK:[.46, .74, .3], rF:[.82, .42, .5], lT:[.14, 0, .14], rT:[.18, 0, .08] } }, BR, .019), sx + .6, top - SEAT*k, sz - .3, k);
  set(bronze({ hair:'long', dress:1, head:1.3, shoulders:.85, pose:{ lean:[-.3, .5, 0], nod:[-.25, .35, 0], lE:[-.24, .98, -.02], lH:[-.14, .86, .16], rE:[.24, .96, 0], rH:[.14, .86, .18], lK:[-.16, .84, .24], lF:[-.1, .64, .36], rK:[.1, .82, .26], rF:[.16, .64, .38] } }, BR, .019), sx - 1.4, top - .5 - SEAT*k*.7, sz + .3, k*.7);
  /* Old Talash sits hunched in his coat and fur hat, his long gun slanting from the stone beyond his knee up to his
     chest; young Panas, in a peaked cap, crouches close beside him on one knee, one hand planted on the stone, and
     reaches past him with a straight arm (panorama of 2023, enlarged). Their mound is a little lower than Symon's. */
  const tx = 22.0, tz = .4, tt = top*.85, fx = tx - 1.0, fy = tt - SEAT*k, fz = tz - .3;
  set(hewn([[[-.9, 0, -.3], [2.0, tt + .03, 1.6]], [[1.0, 0, -.2], [1.6, tt - .02, 1.5]], [[-1.4, 0, 1.0], [1.6, tt - .05, 1.3]], [[2.2, 0, -.3], [1.1, tt - .2, 1.0]], [[.2, 0, 1.1], [2.7, tt - .35, 1.2]]], ROCK, .15, 8, 30), tx, 0, tz, 1);
  set(bronze({ hat:'fur', beard:1, coat:1, bulk:1.32, sink:.07, pose:{ lean:[.3, .2, 0], nod:[-.1, .25, 0], lE:[-.36, 1.0, .3], lH:[-.24, .79, .52], rE:[.3, 1.0, .3], rH:[.04, 1.13, .38], lK:[-.13, .98, .36], lF:[-.18, .66, .64], rK:[.13, .92, .4], rF:[.2, .6, .68] } }, BR, .019), fx, fy, fz, k);
  rod([fx - .4*k, fy + .6*k, fz + .6*k], [fx + .12*k, fy + 1.22*k, fz + .34*k], .028*k, DK);
  set(bronze({ hat:'cap', pose:{ lean:[.5, -.7, .35], nod:[-.1, -.3, 0], lE:[-.55, 1.1, .2], lH:[-.85, 1.1, .26], rE:[.3, .9, .3], rH:[.34, .66, .36], lK:[-.3, .72, .4], lF:[-.5, .4, .62], lT:[-.1, -.06, .16], rK:[.3, .6, .2], rF:[.66, .62, -.08], rT:[.17, -.06, -.08] } }, BR, .019), tx + .85, tt - .05 - SEAT*k, tz - .1, k);
  return { group:g, hit:hitBox(g, 9, 7.4, 8, 3.7) };
}

export function buildLady(){
  const g = new THREE.Group(), BR = lam(0x6a6d5e), DK = lam(0x4a4d42), IRON = lam(0x2e302f);
  const { rod, blob, cast } = kit(g);
  // the lady, life size: a crinoline to the ground, a poke bonnet, a closed parasol in one hand, the other on the railing
  cast({ hairStyle:'bun', skirt:{ c:0, r0:.2, r1:.6, y0:0, y1:.86 }, pose:{ rE:[.32, .3, 0], rH:[.44, .22, .04], lE:[-.3, .26, .1], lH:[-.3, .12, .2], nod:[0, -.15, 0] } }, BR, DK, 0, 0, 0, 0, 1);
  blob(.2, BR, 0, 1.6, .02, 1.05, 1.08, 1.3); blob(.19, DK, 0, 1.58, .2, .78, .85, .3);              // the bonnet round her face
  rod([-.3, .92, .2], [-.36, .02, .3], .022, DK); rod([-.31, .8, .21], [-.35, .22, .28], .05, BR);    // the parasol, tip to the ground
  // a short run of iron railing of rings, from her hand to a low post with a ball on top
  for (const y of [.3, .98]) rod([.5, y, 0], [2.5, y, 0], .025, IRON);
  for (let i=0;i<5;i++){ const o = new THREE.Mesh(new THREE.TorusGeometry(.19, .02, 6, 16), IRON); o.position.set(.7 + i*.4, .64, 0); o.castShadow = true; g.add(o); }
  rod([.5, 0, 0], [.5, 1.02, 0], .025, IRON); rod([2.5, 0, 0], [2.5, 1.24, 0], .05, IRON); blob(.09, IRON, 2.5, 1.32, 0);
  // the little shaggy dog in front of the railing
  blob(.16, BR, 1.35, .24, .45, 1.5, .9, .9); blob(.115, BR, 1.6, .36, .45); for (const [x, z] of [[1.2, .38], [1.2, .52], [1.48, .38], [1.48, .52]]) rod([x, 0, z], [x, .2, z], .03, BR); rod([1.12, .28, .45], [1.02, .42, .45], .025, BR);
  // the photographer, 4.1 m from her, behind her right shoulder as she faces the square: bare-headed, one hand on his camera on its tripod, his hat held out in the other
  const ph = new THREE.Group(), px = -4.0, pz = -1.2, pry = 1.81; ph.position.set(px, 0, pz); ph.rotation.set(0, pry, 0); g.add(ph);
  const P2 = kit(ph);
  P2.cast({ hairStyle:'short', pose:{ lE:[-.34, .34, .02], lH:[-.44, .36, .24], rE:[.44, .44, .02], rH:[.74, .46, .14] } }, BR, DK, 0, 0, 0, 0, 1);
  P2.blob(.13, DK, .78, 1.22, .14, 1.25, .28, 1.25); P2.blob(.085, DK, .78, 1.27, .14, 1, .9, 1);        // the hat in his outstretched hand
  P2.put(new THREE.BoxGeometry(.3, .26, .36), DK, -.46, 1.02, .3); P2.rod([-.46, 1.02, .48], [-.46, 1.02, .66], .08, DK);
  for (const a of [0, 2.1, 4.2]) P2.rod([-.46, .9, .3], [-.46 + Math.sin(a)*.42, 0, .3 + Math.cos(a)*.42], .02, IRON);
  return { group:g, hit:hitBox(g, 4.6, 2.4, 5.8, 1.2) };
}

export function buildHorse(){
  const g = new THREE.Group(), BR = lam(0x3f4a4a), DK = lam(0x2c3434), WORN = lam(0x7d8a80);
  const { rod, blob } = kit(g);
  blob(.4, BR, 0, 1.0, 0, 1, .95, 1.95);                                                                   // the barrel of the body, nose towards +Z; the back at about 1.3 m
  // the neck stretched forward and down, and the head on the end of it, along the same line, the muzzle near the paving
  const A = [0, 1.12, .62], Bn = [0, .62, 1.22], d = [0, -.64, .768], up = [0, .768, .64];
  rod(A, Bn, .17, BR); blob(.17, BR, 0, .53, 1.33, .85, .85, 1.6).rotation.x = .695;
  for (const s of [-1, 1]){ rod([s*.07, .76, 1.26], [s*.09, .87, 1.35], .03, BR);                              // ears
    rod([s*.2, .85, .56], [s*.2, .05, .58], .07, BR); rod([s*.2, .9, -.6], [s*.21, .05, -.66], .075, BR); }
  for (let i=0;i<5;i++){ const t = (i + .5)/5; blob(.075, DK, 0, A[1] + (Bn[1] - A[1])*t + up[1]*.2, A[2] + (Bn[2] - A[2])*t + up[2]*.2, .5, 1, 1); }      // the mane along the crest of the neck
  blob(.085, DK, 0, 1.16, -.76); rod([0, 1.16, -.76], [0, .45, -.9], .055, DK);                              // the hanging tail
  // the saddle, worn bright by the children who are lifted onto it: seat, two flaps, stirrup leathers
  blob(.3, WORN, 0, 1.36, -.05, .8, .32, 1.0); for (const s of [-1, 1]){ blob(.2, WORN, s*.38, 1.05, -.05, .25, 1, .8); rod([s*.43, 1.0, -.05], [s*.45, .6, -.03], .02, DK); }
  return { group:g, hit:hitBox(g, 1.4, 1.9, 3.6, .95) };
}
