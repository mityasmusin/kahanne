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
   Nothing here copies the sculptors' modelling: the figures are the map's own toy people in their poses. */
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

// sitting on the ground or on a low stone: hips down, knees up, feet out in front (the rig's own units)
const SIT = { lK:[-.14, .98, .3], lF:[-.17, .66, .64], rK:[.14, .98, .3], rF:[.17, .66, .64] }, SEAT = .64;      // SEAT: how far above the rig's foot the stone under the hips lies

export function buildKolas(){
  const g = new THREE.Group(), BR = lam(0x4f554f), DK = lam(0x3d433f), ROCK = lam(0x5c5c5e), GRAN = lam(0x8c8a88);
  const { box, rod, blob, cast, rock } = kit(g);
  box(62, .4, 12, GRAN, .5, 0, 1.2);                                                            // one low terrace of granite under all three groups
  // the poet: eight metres of bronze from his feet to the top of his head, on a low boulder
  const K = 5.5, ledge = 1.0, y0 = ledge - .3*K, zf = -1.0;
  rock(8.5, ledge - .4, 7.0, ROCK, 0, .4, .4, .15); rock(5.6, y0 + SEAT*K - .4, 3.6, ROCK, 0, .4, zf - .6, -.1);
  cast({ moustache:1, hairStyle:'short', pose:{ lean:[.2, 0, 0], nod:[.16, 0, 0], rE:[.2, .3, .22], rH:[.06, .66, .16], lE:[-.3, .22, .14], lH:[-.16, .02, .36], lK:[-.13, .74, .42], lF:[-.13, .3, .5], rK:[.13, .74, .42], rF:[.13, .3, .5] } }, BR, DK, 0, y0, zf, 0, K, 1.3);
  // Symon the musician, sitting with his violin held to his chest, and Hanna lower beside him (to the viewer's left)
  const k = 1.9, sx = -21.2, sz = 4.1, top = 1.5;
  rock(7, top - .4, 4.6, ROCK, sx, .4, sz, .25);
  cast({ hairStyle:'short', pose:{ ...SIT, lean:[.12, .2, 0], nod:[.1, 0, 0], lE:[-.3, .26, .12], lH:[-.08, .34, .27], rE:[.3, .24, .14], rH:[.1, .26, .28] } }, BR, DK, sx + 1.0, top - SEAT*k, sz - .5, -.2, k);
  { const vx = sx + .95, vy = top + (.78 - SEAT + .34)*k, vz = sz - .5 + .27*k; blob(.3, DK, vx, vy, vz, .75, 1.3, .4).rotation.z = .6; rod([vx + .12, vy + .2, vz], [vx + .5, vy + .78, vz], .045, DK); }
  cast({ hairStyle:'long', slim:1, pose:{ ...SIT, lean:[.05, -.45, .1], nod:[-.2, .3, 0], lE:[-.28, .2, .1], lH:[-.2, .04, .3], rE:[.28, .2, .1], rH:[.2, .04, .3] } }, BR, DK, sx - 1.6, top - .25 - SEAT*1.7, sz + .2, .45, 1.7);
  // old Talash, his rifle slanting from his shoulder across his lap, and young Panas with one arm thrown out (to the viewer's right)
  const tx = 22.0, tz = .4;
  rock(7, top - .4, 4.6, ROCK, tx, .4, tz, -.2);
  cast({ beard:1, hat:'cap', pose:{ ...SIT, lean:[.2, .2, 0], nod:[-.05, 0, 0], lE:[-.3, .24, .16], lH:[-.2, .12, .38], rE:[.32, .26, .14], rH:[.24, .3, .34] } }, BR, DK, tx - 1.4, top - SEAT*k, tz - .3, .2, k);
  { const hy = top + (.78 - SEAT)*k; rod([tx - .8, hy + .62*k, tz - .1], [tx - 2.4, hy + .1*k, tz + 1.0], .05, DK); }
  cast({ hat:'cap', pose:{ ...SIT, lK:[-.14, .98, .3], rK:[.16, .8, .5], rF:[.2, .66, .78], lean:[.25, -.2, 0], nod:[-.2, 0, 0], rE:[.27, .56, .42], rH:[.25, .64, .88], lE:[-.3, .2, .1], lH:[-.24, .04, .3] } }, BR, DK, tx + 1.5, top - SEAT*k, tz + .1, -.2, k);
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
