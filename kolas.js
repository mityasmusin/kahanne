/* Bronze groups built from the people rig (people.js), in the frame used by the landmarks: +Z towards the viewer the group
   faces, +X to that viewer's right, Y up, metres.
     buildKolas()  the Yakub Kolas monument (1972) on his square: the poet seated on a low boulder, chin on his hand, eight
                   metres of bronze, with two groups from his books on either side of him on one low granite terrace
                   (Symon the musician with his violin and Hanna on the left, old Talash with his rifle and young Panas
                   on the right).
     buildLady()   the lady with a parasol and a little dog at a railing, and the photographer who holds out his hat
                   beside his camera (Kamarouka).
     buildHorse()  the saddled horse that lowers its head to the paving ("The Horse and the Sparrow", Kamarouka; where the
                   sparrow sits was not seen in any picture, so it is not drawn).
   Positions come from OpenStreetMap, sizes and poses from the panoramas and from photographs; every number is listed with
   its source in tools/districts/kamarouka_facts.json, and an inspector agent graded the result against the pictures.
   Nothing here copies the sculptors' modelling. The lady, the photographer and the horse are the map's own toy people in
   their poses. The Kolas groups are eight metres tall, where a jointed toy reads as a crash-test dummy, so they are cast
   by sculpt() below instead: the same poses as solid, simplified masses (a trunk, a lap under a long coat, thick tapered
   limbs, a plain head) on rough boulders, with no likeness and none of the real drapery (29 December 2026). */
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

// ---- cast figures: solid masses in the people rig's own measures and pose points (people.js), so that a pose means the same in both ----
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), AX = V3([1, 0, 0]), AY = V3([0, 1, 0]), AZ = V3([0, 0, 1]);
const RIG = { hipY:.78, shY:1.31, hip:.1, P0:{ lE:[-.255, .28, .02], lH:[-.235, .03, .07], rE:[.255, .28, .02], rH:[.235, .03, .07], lK:[-.09, .42, .02], lF:[-.09, .07, .03], rK:[.09, .42, .02], rF:[.09, .07, .03] } };
// one ring of a skin: centre c, the direction t the skin runs in, the side x its half-width rx is measured along (rz is the other half-size)
const ring = (c, t, x, rx, rz) => { const X = x.clone().addScaledVector(t, -x.dot(t)).normalize(); return [c, X, new THREE.Vector3().crossVectors(t, X).normalize(), rx, rz]; };
// a closed skin through rings; e squares the rings off (1 = round, .7 = a rounded box); n points a ring
function loft(rings, mat, e, n){
  const pos = [], idx = [], m = rings.length;
  for (const [c, X, W, rx, rz] of rings) for (let i=0;i<n;i++){ const a = i/n*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a), u = Math.sign(ca)*Math.pow(Math.abs(ca), e)*rx, w = Math.sign(sa)*Math.pow(Math.abs(sa), e)*rz;
    pos.push(c.x + X.x*u + W.x*w, c.y + X.y*u + W.y*w, c.z + X.z*u + W.z*w); }
  for (let j=0;j<m-1;j++) for (let i=0;i<n;i++){ const a = j*n + i, b = j*n + (i + 1)%n; idx.push(a, b, b + n, a, b + n, a + n); }
  for (const [j, flip] of [[0, 1], [m - 1, 0]]){ const c = rings[j][0], k = pos.length/3; pos.push(c.x, c.y, c.z); for (let i=0;i<n;i++){ const a = j*n + i, b = j*n + (i + 1)%n; if (flip) idx.push(k, b, a); else idx.push(k, a, b); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; return o;
}
// a tapered limb from a to b, a little fuller in the middle; flat squeezes it front to back
const tube = (a, b, ra, rb, mat, flat) => { const t = b.clone().sub(a).normalize(), x = Math.abs(t.x) > .9 ? AZ : AX, f = flat || 1;
  return loft([ring(a, t, x, ra, ra*f), ring(a.clone().lerp(b, .45), t, x, (ra + rb)*.54, (ra + rb)*.54*f), ring(b, t, x, rb, rb*f)], mat, 1, 10); };
const lump = (mat, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat); o.position.set(x, y, z); o.scale.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; return o; };
/* a cast figure at life size. o.pose as for person(); o.coat: a long open coat (one mass over the lap, tails at the sides, a skirt
   hanging between the knees); o.bulk thickens the limbs; o.wide is the sideways stretch the caller will give the whole figure;
   o.head scales the head and o.sink lowers it into the shoulders; o.violin 'l' or 'r' puts a violin in that hand;
   o.hairStyle 'short' or 'long'; o.hat 'cap'; o.beard; o.slim */
function figure(o, BR, DK){
  const g = new THREE.Group(), up = new THREE.Group(), head = new THREE.Group(), p = { ...RIG.P0, ...(o.pose || {}) }, s = o.slim ? .82 : 1, sh = RIG.shY - RIG.hipY, b = o.bulk || 1, w = o.wide || 1;
  g.add(up); up.position.y = RIG.hipY; if (p.lean) up.rotation.set(p.lean[0] || 0, p.lean[1] || 0, p.lean[2] || 0, 'YXZ');
  // the trunk: hips, waist, chest, shoulders, the root of the neck
  up.add(loft((o.coat ? [[-.15, .275, .21], [-.02, .25, .19], [.14, .235, .18], [.34, .25, .19], [.46, .265, .16], [.545, .11, .1]] : [[-.06, .21, .16], [.14, .215, .165], [.34, .24, .18], [.46, .255, .15], [.545, .1, .095]]).map(([y, rx, rz]) => ring(V3([0, y, rz > .17 ? .012 : 0]), AY, AX, rx*s, rz*s)), BR, .82, 14));
  up.add(tube(V3([0, sh - .03, 0]), V3([0, sh + .12, .01]), .068, .06, BR));
  const hs = o.head || 1; up.add(head); head.position.set(0, sh + .26 - (o.sink || 0), o.sink ? .03 : 0); head.scale.set(hs*Math.pow(w, -.7), hs, hs*Math.pow(1 + (w - 1)*.6, -.7));   // a monument's head is small and sunk between the shoulders
  if (p.nod) head.rotation.set(p.nod[0] || 0, p.nod[1] || 0, p.nod[2] || 0);
  head.add(lump(BR, 0, 0, 0, .15, .182, .166)); head.add(lump(BR, 0, -.012, .15, .024, .04, .03));                                  // the skull, a plain wedge of a nose
  if (o.hat === 'cap'){ head.add(lump(DK, 0, .125, -.01, .172, .075, .18)); head.add(lump(DK, 0, .1, .15, .11, .018, .08)); }
  else head.add(lump(DK, 0, .05, -.03, .158, .15, .168));                                                                             // hair as one cap, clear of the brow
  if (o.hairStyle === 'long') head.add(lump(DK, 0, -.13, -.09, .135, .2, .09));
  if (o.beard) head.add(lump(DK, 0, -.13, .07, .1, .095, .085));
  for (const sd of ['l', 'r']){ const k = sd === 'l' ? -1 : 1, S = V3([k*(.225*s), sh - .05, 0]), E = V3(p[sd + 'E']), H = V3(p[sd + 'H']);
    up.add(lump(BR, S.x, S.y - (o.coat ? .02 : 0), S.z, (o.coat ? .075 : .09)*b, o.coat ? .07 : .088, .09*b)); up.add(tube(S, E, .08*b, .07*b, BR)); up.add(lump(BR, E.x, E.y, E.z, .07*b, .07*b, .07*b)); up.add(tube(E, H, .068*b, .054*b, BR)); up.add(lump(BR, H.x, H.y, H.z, .06*b, .052*b, .066*b));
    if (o.violin === sd){ up.add(lump(DK, H.x + k*.02, H.y + .04, H.z + .05, .07, .13, .035)); up.add(tube(V3([H.x, H.y + .12, H.z + .05]), V3([H.x - k*.04, H.y + .36, H.z + .05]), .016, .014, DK)); }
    const h = V3([k*RIG.hip, RIG.hipY, 0]), K = V3(p[sd + 'K']), F = V3(p[sd + 'F']);
    g.add(tube(h, K, .112*b, .094*b, BR)); g.add(lump(BR, K.x, K.y, K.z, .095*b, .095*b, .095*b)); g.add(tube(K, V3([F.x, F.y + .03, F.z]), .09*b, .076*b, BR));
    g.add(loft([ring(V3([F.x, F.y - .005, F.z - .085]), AZ, AX, .06*b, .055), ring(V3([F.x, F.y - .012, F.z + .07]), AZ, AX, .07*b, .05), ring(V3([F.x, F.y - .03, F.z + .21]), AZ, AX, .06*b, .032)], DK, .85, 10)); }
  g.add(lump(BR, 0, RIG.hipY - .02, -.01, .2*s, .13, .15));                                                                           // the seat
  if (o.coat){ const Hc = V3([0, RIG.hipY + .02, -.03]), Kc = V3(p.lK).add(V3(p.rK)).multiplyScalar(.5), t = Kc.clone().sub(Hc).normalize(), spread = Math.abs(p.rK[0] - p.lK[0])/2;
    g.add(loft([ring(Hc, t, AX, .27, .16), ring(Hc.clone().lerp(Kc, .5), t, AX, (.27 + spread + .12)/2, .14), ring(Kc.clone().addScaledVector(t, .02), t, AX, spread + .12, .112), ring(Kc.clone().addScaledVector(t, .1), t, AX, spread + .07, .05)], BR, .78, 14));
    for (const k of [-1, 1]) g.add(loft([ring(V3([k*.25, RIG.hipY + .1, -.04]), AY.clone().negate(), AZ, .18, .07), ring(V3([k*.29, RIG.hipY - .16, .03]), AY.clone().negate(), AZ, .25, .065), ring(V3([k*.31, RIG.hipY - .44, .08]), AY.clone().negate(), AZ, .28, .04)], BR, .8, 10));
    g.add(loft([ring(V3([0, Kc.y + .03, Kc.z - .04]), AY.clone().negate(), AX, spread*.95, .06), ring(V3([0, Kc.y - .34, Kc.z - .01]), AY.clone().negate(), AX, spread*.8, .035)], BR, .8, 10)); }
  return g;
}
// a rough boulder w wide, d deep, its flattish top h above the ground it is set on; q varies the faces (a whole number)
function boulder(w, h, d, mat, x, y, z, ry, q){
  const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position, rnd = (a, b, c) => { const v = Math.sin(a*127.1 + b*311.7 + c*74.7 + q*19.19)*43758.5453; return v - Math.floor(v); };
  for (let i=0;i<p.count;i++){ let px = p.getX(i), py = p.getY(i), pz = p.getZ(i); const r = rnd(Math.round(px*50), Math.round(py*50), Math.round(pz*50))*.3 + .84;
    py = py < 0 ? py*.2 : py > .6 ? .6 + (py - .6)*.3 : py; p.setXYZ(i, px*r*w/2, py*(.9 + .2*rnd(Math.round(pz*50), Math.round(px*50), 7))*h/.72, pz*r*d/2); }
  geo.computeVertexNormals(); const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry || 0; o.castShadow = o.receiveShadow = true; return o;
}

// sitting on the ground or on a low stone: hips down, knees up, feet out in front (the rig's own units)
const SIT = { lK:[-.14, .98, .3], lF:[-.17, .66, .64], rK:[.14, .98, .3], rF:[.17, .66, .64] }, SEAT = .64;      // SEAT: how far above the rig's foot the stone under the hips lies

export function buildKolas(){
  const g = new THREE.Group(), BR = lam(0x4f554f), DK = lam(0x3d433f), ROCK = lam(0x5c5c5e), GRAN = lam(0x8c8a88);
  const { rod } = kit(g);
  const sculpt = (o, x, y, z, ry, k, wide) => { const w = wide || 1, f = figure({ bulk:1.12, ...o, wide:w }, BR, DK); f.position.set(x, y, z); f.rotation.y = ry; f.scale.set(k*w, k, k*(1 + (w - 1)*.6)); g.add(f); return f; };
  const stone = (w, h, d, mat, x, y, z, ry, q) => g.add(boulder(w, h, d, mat, x, y, z, ry, q));
  // rough flat stones lie edge to edge in one band along the front of all three groups, where the paving of the square ends (panorama of 2023)
  for (let i=0;i<34;i++){ const a = Math.sin(i*12.9898)*43758.5453, r = a - Math.floor(a), c = Math.sin(i*78.233)*43758.5453, r2 = c - Math.floor(c);
    stone(2.7 + .8*r, (r2 + 1.4)*.14, 2.0 + .9*r2, GRAN, i*1.9 - 31.4 + (r - .5)*.5, 0, r2*.9 + 7.6, r*3, i); }
  // the poet: eight metres of bronze from his lower foot to the top of his head, on a faceted boulder with a step for each foot
  const K = 5.5, ledge = 1.0, y0 = ledge - .3*K, zf = -1.0;
  stone(8.4, .5, 7.4, ROCK, 0, 0, zf + 1.2, .2, 1); stone(7.0, y0 + SEAT*K + .1, 5.6, ROCK, 0, 0, zf - 1.0, -.1, 2);
  stone(3.6, ledge, 3.4, ROCK, 1.9, 0, zf + 2.9, .1, 3); stone(3.4, ledge + .2*K, 3.4, ROCK, -1.8, 0, zf + 2.6, -.2, 4);
  // flat slabs heaped in front of the boulder, stepping down to the band
  for (let i=0;i<8;i++) stone(3.0 + (i%3)*.3, (2.2 - ((i*53)%4)*.4)/4, 2.4 + (i%2)*.4, GRAN, i*1.32 - 4.6, 0, ((i*37)%5)*.5 + 4.7, i*.7, 40 + i);
  // he leans forward, the elbow of one arm on his raised knee and his chin on that fist, the other hand on the lower knee; a long coat open over both knees
  sculpt({ coat:1, bulk:1.35, head:.68, sink:.1, hairStyle:'short', pose:{ lean:[.34, 0, 0], nod:[.3, 0, 0], lE:[-.3, .35, .28], lH:[-.08, .56, .2], rE:[.36, .3, .1], rH:[.3, .19, .31], lK:[-.3, .92, .4], lF:[-.32, .5, .5], rK:[.3, .74, .42], rF:[.32, .3, .52] } }, 0, y0, zf, 0, K, 1);
  // Symon the musician leaning back with his violin raised and his legs stretched out, Hanna close beside him (to the viewer's left)
  const k = 2.85, sx = -21.2, sz = 4.1, top = 1.0;
  stone(7.2, top, 5.0, ROCK, sx, 0, sz, .25, 6); stone(4.4, .5, 3.6, ROCK, sx - 3.4, 0, sz + 1.4, .9, 7);
  sculpt({ hairStyle:'short', violin:'l', pose:{ lean:[-.2, .2, 0], nod:[.1, 0, 0], lE:[-.36, .42, .12], lH:[-.5, .66, .2], rE:[.3, .24, .14], rH:[.12, .3, .3], lK:[.0, .9, .34], lF:[.3, .66, .62], rK:[.24, .86, .36], rF:[.5, .66, .6] } }, sx + 1.0, top - SEAT*k, sz - .5, -.2, k);
  sculpt({ hairStyle:'long', slim:1, pose:{ ...SIT, lean:[.05, -.45, .1], nod:[-.2, .3, 0], lE:[-.28, .2, .1], lH:[-.2, .04, .3], rE:[.28, .2, .1], rH:[.2, .04, .3] } }, sx - 1.6, top - .2 - SEAT*k*.9, sz + .2, .45, k*.9);
  // old Talash, his rifle slanting from his shoulder across his lap, and young Panas with one arm thrown out (to the viewer's right)
  const tx = 22.0, tz = .4;
  stone(7.2, top, 5.0, ROCK, tx, 0, tz, -.2, 8); stone(4.2, .5, 3.4, ROCK, tx + 3.5, 0, tz + 1.4, .6, 9);
  sculpt({ beard:1, hat:'cap', pose:{ ...SIT, lean:[.2, .2, 0], nod:[-.05, 0, 0], lE:[-.3, .24, .16], lH:[-.2, .12, .38], rE:[.32, .26, .14], rH:[.24, .3, .34] } }, tx - 1.4, top - SEAT*k, tz - .3, .2, k);
  { const hy = top + (.78 - SEAT)*k; rod([tx - .9, hy + .62*k, tz - .1], [tx - 3.3, hy + .1*k, tz + 1.4], .07, DK); }
  sculpt({ hat:'cap', pose:{ ...SIT, lK:[-.14, .98, .3], rK:[.16, .8, .5], rF:[.2, .66, .78], lean:[.25, -.2, 0], nod:[-.2, 0, 0], rE:[.27, .56, .42], rH:[.25, .64, .88], lE:[-.3, .2, .1], lH:[-.24, .04, .3] } }, tx + 1.5, top - SEAT*k, tz + .1, -.2, k);
  return { group:g, hit:hitBox(g, 12, 9.5, 9, 4.7) };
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
