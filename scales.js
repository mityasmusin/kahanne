/* The Town Scales on Freedom Square (2014), after photographs: a grey stone pedestal with a bronze plaque, and on it a small
   bronze market pavilion (four posts with braces, a steep shingled roof with a spire) under which three people weigh goods
   on a big hanging balance: the weigher bent over a loaded pan, the buyer with his purse, the seller with his hands on his
   hips. Frame: z towards the front (the plaque), y up; metres. Drawn a little over life size, like the other characters. */
import * as THREE from 'three';
import { person, limb } from './people.js';

export function buildScales(){
  const g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color:c });
  const STONE = m(0xa29d96), DARK = m(0x7d7973), BRONZE = m(0x5d7168), DEEP = m(0x46584f), ROOF = [m(0x55645f), m(0x485650)], SACK = m(0x9a7a4c);
  const put = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (w, h, d, mat, x, y, z) => put(new THREE.BoxGeometry(w, h, d), mat, x, y + h/2, z);
  const rod = (a, b, r, mat = BRONZE) => { const o = put(new THREE.CylinderGeometry(1, 1, 1, 8), mat, 0, 0, 0); limb(o, new THREE.Vector3(...a), new THREE.Vector3(...b), r); return o; };
  const cyl = (r0, r1, h, mat, x, y, z, n = 18) => put(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y, z);

  /* the pedestal, its plaque with a shield, and the round paving with low stones about it */
  cyl(3.1, 3.1, .7, DARK, 0, -.25, 0, 40); cyl(2.95, 2.95, .72, STONE, 0, -.24, 0, 40);
  box(2.5, .28, 2.5, DARK, 0, .08, 0); box(2.1, 1.25, 2.1, STONE, 0, .34, 0); box(2.6, .2, 2.6, STONE, 0, 1.58, 0); box(2.35, .1, 2.35, DEEP, 0, 1.78, 0);
  { const s = new THREE.Shape(); s.moveTo(-.36, .42); s.lineTo(.36, .42); s.lineTo(.36, -.05); s.quadraticCurveTo(.34, -.34, 0, -.48); s.quadraticCurveTo(-.34, -.34, -.36, -.05); s.closePath();
    box(1.3, 1.02, .05, DEEP, 0, .46, 1.06); put(new THREE.ExtrudeGeometry(s, { depth:.05, bevelEnabled:false }), BRONZE, 0, 1.0, 1.08); }
  for (let i=0;i<8;i++){ const a = (i + .5)*Math.PI/4, b = box(.62, .34, .4, DARK, Math.sin(a)*2.75, .1, Math.cos(a)*2.75); b.rotation.y = a; }

  /* the pavilion */
  const F = 1.88, R = 1.02, E = F + 2.1;
  for (const x of [-1, 1]) for (const z of [-1, 1]){ rod([x*R, F, z*R], [x*R, E, z*R], .085); cyl(.13, .13, .14, DEEP, x*R, F + .07, z*R); cyl(.12, .12, .08, DEEP, x*R, F + .75, z*R);
    rod([x*R, E - .62, z*R], [x*(R - .5), E, z*R], .05); rod([x*R, E - .62, z*R], [x*R, E, z*(R - .5)], .05); }
  for (const s of [-1, 1]){ box(2.5, .14, .14, BRONZE, 0, E, s*R); box(.14, .14, 2.5, BRONZE, s*R, E, 0); }
  box(.14, .14, 2.2, BRONZE, 0, E - .02, 0);                                                                    // the beam the balance hangs from
  { const rows = 9, H = 1.75, r = t => 1.98*Math.pow(1 - t, 1.28) + .06;                                          // courses of shingles, the roof sweeping out at the eaves
    for (let i=0;i<rows;i++){ const t0 = i/rows, t1 = (i + 1)/rows, c = cyl(r(t1), r(t0) + .035, H/rows + .03, ROOF[i % 2], 0, E + .14 + H*(t0 + t1)/2, 0, 4); c.rotation.y = Math.PI/4; }
    rod([0, E + 1.8, 0], [0, E + 2.45, 0], .03, DEEP); const k = put(new THREE.SphereGeometry(.09, 10, 8), DEEP, 0, E + 2.02, 0); k.castShadow = true; }

  /* the balance: a tilted arm, chains, two square pans; sacks in the heavy one, weights in the other */
  const yb = E - .34, tilt = .16, L = .62, zc = .1; rod([0, E, zc], [0, yb, zc], .025); rod([-L, yb + tilt, zc], [L, yb - tilt, zc], .035); rod([0, yb - .06, zc], [.03, yb + .22, zc], .018, DEEP);
  for (const s of [-1, 1]){ const x = s*L, y0 = yb - s*tilt, py = y0 - (s > 0 ? .98 : .95); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) rod([x, y0, zc], [x + a, py, zc + b], .011, DEEP);
    box(.48, .045, .48, BRONZE, x, py - .02, zc); box(.52, .03, .05, DEEP, x, py + .01, zc + .24); box(.52, .03, .05, DEEP, x, py + .01, zc - .24);
    if (s > 0){ for (const [a, b, q] of [[-.08, .04, .15], [.1, -.05, .13]]){ const o = put(new THREE.SphereGeometry(q, 12, 9), SACK, x + a, py + q*.85, zc + b); o.scale.y = 1.15; cyl(.045, .03, .07, SACK, x + a, py + q*1.95, zc + b, 8); } }
    else for (const [a, h] of [[-.1, .2], [.09, .13]]){ cyl(.055, .065, h, DEEP, x + a, py + h/2 + .02, zc, 10); put(new THREE.SphereGeometry(.03, 8, 6), DEEP, x + a, py + h + .04, zc); } }

  /* the three people, all in bronze */
  const cast = (o, x, z, ry, k = .84) => { const p = person(o); p.g.traverse(q => { if (q.isMesh){ q.material = q.material.isMeshBasicMaterial ? DEEP : BRONZE; q.receiveShadow = true; } }); p.g.position.set(x, F, z); p.g.rotation.y = ry; p.g.scale.setScalar(k); g.add(p.g); return p; };
  const gown = (y0 = .16) => ({ c:0, r0:.19, r1:.3, y0, y1:.84 });
  cast({ hat:'beret', beard:1, skirt:gown(), pose:{ lE:[-.42, .3, -.06], lH:[-.2, .1, .1], rE:[.42, .3, -.06], rH:[.2, .1, .1] } }, -.98, .52, 1.2);        // the seller, hands on his hips
  cast({ hat:'beret', beard:1, skirt:gown(), pose:{ lE:[-.3, .26, .12], lH:[-.12, .26, .32], rE:[.32, .3, .16], rH:[.26, .56, .36] } }, -.02, -.62, .1);      // the buyer behind, purse in hand, pointing at the arm
  { const pu = put(new THREE.SphereGeometry(.085, 10, 8), SACK, -.13, F + .84*1.02, -.35); pu.scale.y = 1.2; }
  cast({ hairStyle:'curly', skirt:gown(.4), pose:{ lean:[.62, 0, 0], nod:[-.1, 0, 0], lE:[-.27, .24, .2], lH:[-.16, .1, .42], rE:[.27, .24, .2], rH:[.16, .1, .42] } }, 1.12, -.42, -.75);      // the weigher, bent over the pan
  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.4, 6.6, 3.4), new THREE.MeshBasicMaterial({ visible:false })); hit.position.y = 3.2; g.add(hit);
  return { group:g, hit };
}
