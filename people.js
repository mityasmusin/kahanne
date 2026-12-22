/* People with joints: the map's characters and the jazz band are built from one small rig, in the same rounded toy
   style as the pedestrians (traffic.js), but with arms and legs that are always joined up: every limb runs from one joint
   to the next, with a ball at each joint, so a pose is just a few points and the parts can never drift apart.
   Sizes are metres at life size (a person about 1.75 m tall); the caller scales the group.

   person(o) builds one and returns { g, upper, head, set(pose), hand(side) }:
     o.skin, o.top (shirt, coat or bodice colour), o.sleeve (defaults to top), o.legs, o.shoes, o.hair, o.hairStyle
     ('short', 'bun', 'long', 'curly', 'bald'), o.hat ('cap', 'bowler', 'fedora', 'beret', 'peaked'), o.hatColor,
     o.skirt ({ c, r0, r1, y0, y1 } a cone from the waist down), o.slim (a narrower body), o.beard, o.moustache
   A pose holds elbows and hands in the upper body's own frame (lE, lH, rE, rH), knees and feet in the person's frame
   (lK, lF, rK, rF), the upper body's tilt about the hips (lean: [forward, turn, sideways], radians) and the head's (nod). */
import * as THREE from 'three';

const mats = new Map();
export function mat(c, glow){ const k = c + (glow ? 'g' : ''); if (!mats.has(k)) mats.set(k, glow ? new THREE.MeshBasicMaterial({ color:c, toneMapped:false }) : new THREE.MeshLambertMaterial({ color:c })); return mats.get(k); }
const Y = new THREE.Vector3(0, 1, 0), CYL = new THREE.CylinderGeometry(1, 1, 1, 10), BALL = new THREE.SphereGeometry(1, 12, 9);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/* a cylinder of radius r from a to b (both Vector3, in the parent's frame) */
export function limb(m, a, b, r){ const d = b.clone().sub(a), L = d.length() || 1e-4; m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.multiplyScalar(1/L)); m.scale.set(r, L, r); }
export function mesh(geo, c, parent, glow){ const m = new THREE.Mesh(geo, mat(c, glow)); m.castShadow = true; parent.add(m); return m; }
export function ball(r, c, parent, x = 0, y = 0, z = 0, glow){ const m = mesh(BALL, c, parent, glow); m.scale.setScalar(r); m.position.set(x, y, z); return m; }
export function rod(c, parent, a, b, r){ const m = mesh(CYL, c, parent); limb(m, V(a), V(b), r); return m; }

export const SKINS = [0xf2cdb0, 0xe8b892, 0xd9a77e, 0xf5d6c0, 0xc98f6a];
export const HAIRS = [0x2a1d14, 0x5a3a22, 0x8a5a2e, 0x1d1a18, 0xb98a52, 0x8a8a86, 0xc9c4bc];

export function person(o = {}){
  const g = new THREE.Group(), upper = new THREE.Group(), head = new THREE.Group();
  const SK = o.skin ?? SKINS[0], TOP = o.top ?? 0x3a4a6a, SL = o.sleeve ?? TOP, LEG = o.legs ?? 0x26262c, SH = o.shoes ?? 0x15110e, HAIR = o.hair ?? HAIRS[0];
  const bw = o.slim ? .155 : .19, hipY = .78, shY = 1.31, sx = bw + .035;
  g.add(upper); upper.position.y = hipY;                       // the upper body turns about the hips
  // body: a rounded trunk, a little flattened front to back
  const trunk = mesh(new THREE.CapsuleGeometry(bw, shY - hipY - bw*.7, 4, 12), TOP, upper); trunk.position.y = (shY - hipY)/2 + .02; trunk.scale.z = .78;
  if (o.shirt != null){ const sf = mesh(new THREE.CylinderGeometry(bw*.42, bw*.3, .3, 10, 1, false, -Math.PI*.3, Math.PI*.6), o.shirt, upper); sf.position.set(0, shY - hipY - .14, bw*.6); sf.rotation.y = 0; }
  if (o.tie != null){ const t = mesh(new THREE.BoxGeometry(.11, .045, .03), o.tie, upper); t.position.set(0, shY - hipY - .01, bw*.78); }
  // neck and head
  rod(SK, upper, [0, shY - hipY - .02, 0], [0, shY - hipY + .1, 0], .055);
  upper.add(head); head.position.set(0, shY - hipY + .26, 0);
  ball(.17, SK, head).scale.set(.165, .178, .165);
  for (const s of [-1, 1]){ ball(.021, 0x1c140e, head, s*.058, .02, .148, true); ball(.026, 0xeaa294, head, s*.092, -.035, .128).scale.set(.03, .02, .012); }
  ball(.022, 0xe2a88c, head, 0, -.008, .162);
  { const sm = mesh(new THREE.TorusGeometry(.04, .009, 5, 12, Math.PI), 0x7a2c2c, head, true); sm.position.set(0, -.058, .148); sm.rotation.set(-.3, 0, Math.PI); }
  if (o.moustache){ for (const s of [-1, 1]){ const m = ball(1, o.moustache, head, s*.03, -.035, .158); m.scale.set(.034, .014, .016); m.rotation.z = s*.35; } }
  if (o.beard){ const b = ball(1, o.beard, head, 0, -.1, .06); b.scale.set(.13, .1, .11); }
  const style = o.hairStyle ?? 'short';
  if (style !== 'bald'){
    const cap = mesh(new THREE.SphereGeometry(.178, 14, 8, 0, Math.PI*2, 0, Math.PI*.42), HAIR, head); cap.position.set(0, .012, -.012); cap.rotation.x = -.18;      // the crown, clear of the eyes
    const back = mesh(new THREE.SphereGeometry(.176, 14, 8, Math.PI*.12, Math.PI*.76, 0, Math.PI*(style === 'long' ? .78 : .6)), HAIR, head); back.rotation.y = Math.PI; back.position.z = -.008;
    if (style === 'bun'){ ball(.075, HAIR, head, 0, .13, -.11); }
    if (style === 'long'){ const l = mesh(new THREE.CapsuleGeometry(.12, .2, 3, 10), HAIR, head); l.position.set(0, -.15, -.09); l.scale.z = .55; }
    if (style === 'curly') for (let i = 0; i < 9; i++){ const a = i/9*Math.PI*2; ball(.06, HAIR, head, Math.cos(a)*.13, .08 + Math.sin(i*1.7)*.03, Math.sin(a)*.12 - .02); }
  }
  const HC = o.hatColor ?? 0x2b2522;
  if (o.hat === 'bowler' || o.hat === 'fedora'){ const br = mesh(new THREE.CylinderGeometry(o.hat === 'fedora' ? .26 : .22, o.hat === 'fedora' ? .26 : .22, .02, 18), HC, head); br.position.y = .12;
    const cr = mesh(new THREE.SphereGeometry(.16, 14, 8, 0, Math.PI*2, 0, Math.PI*.55), HC, head); cr.position.y = .1; cr.scale.y = o.hat === 'fedora' ? 1.05 : 1.15;
    if (o.hat === 'fedora'){ const band = mesh(new THREE.CylinderGeometry(.162, .162, .035, 16), o.band ?? 0x111111, head); band.position.y = .14; } }
  if (o.hat === 'beret'){ const b = ball(1, HC, head, .03, .14, -.01); b.scale.set(.19, .06, .19); }
  if (o.hat === 'peaked' || o.hat === 'cap'){ const c = mesh(new THREE.CylinderGeometry(.18, .17, .1, 16), HC, head); c.position.y = .13;
    if (o.hat === 'peaked'){ const t = mesh(new THREE.CylinderGeometry(.2, .2, .03, 16), HC, head); t.position.y = .19; }
    const p = mesh(new THREE.CylinderGeometry(.13, .13, .015, 14, 1, false, -Math.PI/2, Math.PI), o.peak ?? 0x15110e, head); p.position.set(0, .09, .1); p.rotation.x = .2; }
  // a skirt, a long coat or a gown: a cone hanging from the waist
  if (o.skirt){ const s = o.skirt, sk = mesh(new THREE.CylinderGeometry(s.r0 ?? bw, s.r1, s.y1 - s.y0, 18, 1, s.open ?? false), s.c, g); sk.position.y = (s.y0 + s.y1)/2; }
  // arms: shoulder ball, upper arm, elbow ball, forearm, hand
  const arm = {}; for (const s of ['l', 'r']){ const k = s === 'l' ? -1 : 1, a = { s:V([k*sx, shY - hipY - .05, 0]) };
    ball(.07, SL, upper, a.s.x, a.s.y, 0); a.up = mesh(CYL, SL, upper); a.el = ball(.064, SL, upper); a.lo = mesh(CYL, o.forearm ?? SL, upper); a.hand = ball(.066, o.gloves ?? SK, upper); arm[s] = a; }
  // legs: hip ball, thigh, knee, shin, shoe
  const leg = {}; for (const s of ['l', 'r']){ const k = s === 'l' ? -1 : 1, l = { h:V([k*.085, hipY, 0]) };
    l.up = mesh(CYL, LEG, g); l.kn = ball(.072, LEG, g); l.lo = mesh(CYL, o.shins ?? LEG, g); l.shoe = mesh(new THREE.CapsuleGeometry(.07, .1, 3, 8), SH, g); l.shoe.rotation.x = Math.PI/2; leg[s] = l; }
  const P0 = { lE:[-sx - .03, .28, .02], lH:[-sx - .01, .03, .07], rE:[sx + .03, .28, .02], rH:[sx + .01, .03, .07], lK:[-.09, .42, .02], lF:[-.09, .07, .03], rK:[.09, .42, .02], rF:[.09, .07, .03] };
  function set(p = {}){
    const q = { ...P0, ...p };
    if (q.lean) upper.rotation.set(q.lean[0] || 0, q.lean[1] || 0, q.lean[2] || 0, 'YXZ');
    if (q.nod) head.rotation.set(q.nod[0] || 0, q.nod[1] || 0, q.nod[2] || 0);
    for (const s of ['l', 'r']){ const a = arm[s], E = V(q[s + 'E']), H = V(q[s + 'H']);
      limb(a.up, a.s, E, .058); a.el.position.copy(E); limb(a.lo, E, H, .054); a.hand.position.copy(H); a.handAt = H;
      const l = leg[s], K = V(q[s + 'K']), F = V(q[s + 'F']);
      limb(l.up, l.h, K, .072); l.kn.position.copy(K); limb(l.lo, K, F, .066);
      if (q.pointe){ l.shoe.position.copy(F).add(new THREE.Vector3(0, -.05, .01)); l.shoe.rotation.set(0, 0, 0); l.shoe.scale.set(.75, .9, .75); }
      else { l.shoe.position.set(F.x, Math.max(.05, F.y - .02), F.z + .07); l.shoe.rotation.set(Math.PI/2, 0, 0); l.shoe.scale.set(1, 1, 1); } }
  }
  set(o.pose);
  return { g, upper, head, set, arm, leg, P0, bw };
}
