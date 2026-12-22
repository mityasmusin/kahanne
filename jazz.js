/* Jazz evenings in the Upper Town: a stage in front of the gable of the Holy Spirit church on Freedom Square, an invented
   band of six playing (a singer, saxophone, trumpet, double bass, piano and drums) and a crowd across the square that
   bobs to the beat. The band is built on the jointed rig in people.js and moves every frame; the crowd are the map's own
   pedestrians (traffic.js), one instanced mesh for the men and one for the women. Nothing here is a copy of a real band,
   poster or logo. Stage frame: x across the stage, y up, z out towards the audience; metres. */
import * as THREE from 'three';
import { person, mesh, ball, rod, mat, limb, SKINS, HAIRS } from './people.js';
import { personGeometry, ladyGeometry, tintWhiteOnly } from './traffic.js';

export const JAZZ = { at:[-863.6, -229.17], f:[-.82838, -.56017] };      // the stage's centre, and the way it faces (away from the church)
// where the listeners stand, in the stage frame (x, z): drawn once with a fixed seed, kept clear of the houses, the statues and the newlyweds
const CROWD = [
  5.2,6.0,2.3,7.7,-0.3,10.5,-1.7,7.1,-4.2,14.1,-3.3,18.6,2.0,19.3,4.6,19.9,-0.1,6.5,8.9,23.0,-0.3,20.0,-11.3,23.5,-1.0,14.8,5.3,7.7,0.8,10.5,
  -7.9,12.8,7.1,12.4,-8.1,17.7,0.8,7.8,-6.1,9.9,-6.1,27.6,-3.9,9.4,6.0,13.1,0.1,13.5,9.7,16.7,3.9,16.3,-7.1,22.9,-6.5,33.2,9.0,27.6,-7.2,8.6,
  5.4,14.3,-4.0,25.1,7.2,8.9,-1.1,12.1,9.0,28.4,-3.1,12.5,10.7,23.4,8.6,32.7,-8.5,19.3,9.4,15.7,3.0,19.4,-12.2,29.4,-6.3,15.1,8.8,12.0,-2.9,
  23.6,-8.1,16.5,-0.8,7.6,-5.2,33.1,-8.0,15.0,-1.2,17.0,4.2,7.1,6.0,28.6,0.6,32.5,5.3,9.6,-5.5,6.2,-2.8,33.1,10.5,22.4,-6.7,31.0,1.6,32.3,8.1,
  26.5,-1.7,31.4,5.3,17.6,4.9,23.4,-10.2,20.6,-5.0,23.6,-8.3,11.0,-6.9,26.4,-2.5,6.8,1.0,6.3,-1.9,11.6,1.2,19.7,13.5,29.6,-1.8,7.9,11.0,19.4,
  3.9,9.9,9.6,14.9,-0.9,32.8,-10.5,23.2,-9.2,20.0,5.7,12.1,8.9,18.4,3.4,9.2,2.2,6.5,-2.8,11.1,3.1,7.1,-10.8,28.0,-4.0,6.4,-1.3,30.6,-2.4,16.1,
  1.0,15.4,4.0,13.9,12.5,21.4,-10.9,33.7,3.8,17.5,4.6,17.0,3.4,18.2,0.6,31.0,-0.0,11.4,-9.0,29.2,14.8,28.2,3.9,24.9,-3.9,11.7,-8.6,12.3,5.1,
  30.8,4.6,8.5,7.8,13.4,-2.4,20.1,-11.0,30.4,5.0,6.8,3.0,33.5,-0.2,26.6,-9.8,29.6,-4.6,10.2,6.2,17.4,6.0,8.9,3.7,14.8,-0.2,24.3,1.0,25.6,-2.9,
  25.6,7.2,26.8,6.0,19.9,6.9,15.2,5.7,10.8,10.4,24.1,-2.9,17.0,-5.6,8.0,-5.5,12.3,9.5,31.5,-5.3,11.4,12.5,32.2,1.7,9.3,6.3,18.8,8.4,12.7,-5.5,
  25.7,-1.3,10.8,-9.4,27.6,-1.4,8.7,7.8,20.9,14.8,26.9,-12.5,33.9,-0.9,14.0,3.0,26.9,-8.9,16.6,-4.3,18.7,0.8,17.2,6.9,29.1,0.8,29.5,1.6,13.2,
  -4.6,13.3,3.7,31.8,-4.2,7.3,9.5,23.9,0.6,9.3,7.5,14.2,-5.6,22.3,-9.0,26.8,-3.5,8.3,-7.8,24.0,-10.0,22.3,7.7,11.3,4.5,27.2,10.2,16.1,2.2,
  20.2,-3.5,10.6,12.8,22.5,-4.2,22.0,-7.3,20.6,-11.1,31.8,2.1,33.9,3.8,32.8
];

const BEAT = 2.1;      // beats a second: an easy medium swing
const swing = t => { const b = t*BEAT, f = b % 1; return [Math.floor(b), f]; };

export function buildJazz({ P }){
  const g = new THREE.Group(), [cx, cy] = JAZZ.at, f = JAZZ.f;
  g.position.copy(P(cx, cy, 0)); g.rotation.y = Math.atan2(f[0], -f[1]);
  const toMap = (x, z) => [cx - f[1]*x + f[0]*z, cy + f[0]*x + f[1]*z];
  const ground = (x, z) => { const [mx, my] = toMap(x, z); return P(mx, my, 0).y - g.position.y; };
  const box = (w, h, d, c, x, y, z, parent = g, ry = 0) => { const m = mesh(new THREE.BoxGeometry(w, h, d), c, parent); m.position.set(x, y + h/2, z); m.rotation.y = ry; return m; };
  const cyl = (r0, r1, h, c, x, y, z, parent = g, n = 16) => { const m = mesh(new THREE.CylinderGeometry(r0, r1, h, n), c, parent); m.position.set(x, y, z); return m; };

  /* ---- the stage: a dark deck on a skirt, truss towers at the corners, a curved shell over it, a black backcloth ---- */
  const W = 11, Dp = 6.4, H = 1.2, low = Math.min(ground(-W/2, -Dp/2), ground(W/2, -Dp/2), ground(-W/2, Dp/2), ground(W/2, Dp/2));
  box(W, H - low, Dp, 0x1d1d22, 0, low, 0);                                                 // the deck and its skirt, down to the lowest ground under it
  box(W - .1, .06, Dp - .1, 0x4a3a2c, 0, H - .03, 0);                                       // boards
  box(W, .08, .1, 0x777a80, 0, H - .05, Dp/2);                                              // a metal nosing along the front edge
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(1.4, .3, .32, 0x2a2a30, s*(W/2 + .7), ground(s*(W/2 + .7), Dp/2 - 1.6 + k*.32) + k*.3, Dp/2 - 1.6 + k*.32);   // side steps
  const TR = 0xb8bcc2, TH = 7.4;
  for (const [x, z] of [[-W/2 + .25, -Dp/2 + .25], [W/2 - .25, -Dp/2 + .25], [-W/2 + .25, Dp/2 - .25], [W/2 - .25, Dp/2 - .25]]){
    for (const [ox, oz] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) rod(TR, g, [x + ox, H, z + oz], [x + ox, TH, z + oz], .025);
    for (let y = H + .4; y < TH; y += .55) for (const [a, b] of [[[-.17, -.17], [.17, .17]], [[.17, -.17], [-.17, .17]]]) rod(TR, g, [x + a[0], y, z + a[1]], [x + b[0], y + .5, z + b[1]], .012); }
  for (const z of [-Dp/2 + .25, Dp/2 - .25]){ box(W, .34, .34, TR, 0, TH - .34, z); }     // truss beams across the front and the back
  { const R = 5.2, a = .62, shell = new THREE.CylinderGeometry(R, R, W + .8, 32, 1, true, -a, 2*a); shell.rotateZ(Math.PI/2); shell.rotateX(-Math.PI/2);      // the curved roof: a low vault over the deck
    const m = new THREE.Mesh(shell, new THREE.MeshLambertMaterial({ color:0x24262c, side:THREE.DoubleSide })); m.castShadow = true;
    m.rotation.set(0, 0, 0); m.position.set(0, TH + .15 - R*Math.cos(a), 0); m.scale.set(1, 1, (Dp + .6)/(2*R*Math.sin(a))); g.add(m); }
  box(W - .6, TH - H - .4, .08, 0x101014, 0, H, -Dp/2 + .45);                               // the backcloth
  box(W - .6, .5, .1, 0x7a1f2b, 0, TH - 1.1, -Dp/2 + .5);                                   // a wine-red border at its top, plain
  // speaker stacks on the ground at the sides, and two wedges on the deck
  for (const s of [-1, 1]){ const x = s*(W/2 + 1.1), y0 = ground(x, Dp/2 - .7);
    for (let k = 0; k < 3; k++){ box(1.0, .8, .9, 0x161618, x, y0 + k*.82, Dp/2 - .7); for (const yy of [.25, .58]) { const c = cyl(.2, .2, .05, 0x3a3a40, x, y0 + k*.82 + yy, Dp/2 - .24); c.rotation.x = Math.PI/2; } } }
  // lamps on the front truss: warm and blue heads, and at night soft beams down onto the band
  const heads = [], beams = [], beamMat = new THREE.MeshBasicMaterial({ color:0xffe2a8, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, toneMapped:false });
  [-4, -2.4, -.8, .8, 2.4, 4].forEach((x, i) => { const z = Dp/2 - .25, y = TH - .5, c = i % 3 === 1 ? 0x9ec8ff : 0xffd38a;
    cyl(.16, .2, .38, 0x1b1b1e, x, y - .1, z - .1).rotation.x = .7; const h = ball(.13, c, g, x, y - .25, z - .25, true); h.scale.set(.13, .13, .05); heads.push(h);
    const bg = new THREE.ConeGeometry(1.05, TH - H - .6, 20, 1, true); bg.translate(0, -(TH - H - .6)/2, 0);
    const b = new THREE.Mesh(bg, beamMat); b.position.set(x, y - .3, z - .3); b.rotation.x = .42; b.renderOrder = 3; g.add(b); beams.push(b); });

  /* ---- the band ---- */
  const MS = 1.15, band = [];
  const spot = (x, z, ry) => { const m = new THREE.Group(); m.position.set(x, H, z); m.rotation.y = ry; m.scale.setScalar(MS); g.add(m); return m; };
  const GOLD = 0xd8ad45, WOOD = 0x8a4a1f, BLACK = 0x15151a;

  { // drums, at the back in the middle: a seated drummer behind his kit
    const m = spot(0, -1.7, 0), p = person({ top:0x2f3d4f, legs:0x1c1c22, skin:SKINS[2], hair:HAIRS[3], hairStyle:'curly',
      pose:{ lK:[-.13, .8, .36], lF:[-.15, .26, .44], rK:[.13, .8, .36], rF:[.15, .26, .44] } });
    p.g.position.y = -.2; m.add(p.g);
    cyl(.2, .2, .5, 0x222226, 0, .29, -.06, m);                                                      // stool
    { const d = cyl(.3, .3, .36, 0x7a1f2b, 0, .31, .72, m, 24); d.rotation.x = Math.PI/2; const h = cyl(.28, .28, .01, 0xf2efe8, 0, .31, .91, m, 24); h.rotation.x = Math.PI/2; }   // bass drum
    cyl(.16, .16, .14, 0xd8d6d0, -.3, .66, .4, m, 18); rod(0x9a9aa0, m, [-.3, 0, .4], [-.3, .58, .4], .012);          // snare
    cyl(.12, .12, .15, 0x7a1f2b, .02, .78, .62, m, 16);                                                // small tom on the bass drum
    cyl(.19, .19, .34, 0x7a1f2b, .48, .42, .22, m, 18);                                                // floor tom
    const plate = (r, x, y, z, rx, rz) => { const c = cyl(r, r*.98, .012, GOLD, x, y, z, m, 24); c.rotation.set(rx, 0, rz); rod(0x9a9aa0, m, [x, 0, z], [x, y - .02, z], .012); return c; };
    plate(.17, -.58, .92, .3, 0, 0); plate(.17, -.58, .9, .3, 0, 0);                                  // hi-hat
    const ride = plate(.27, .52, 1.02, .48, -.25, -.2), crash = plate(.22, -.42, 1.25, .62, -.35, .25);
    const sticks = [rod(0xe9d8b0, m, [0, 0, 0], [0, .3, 0], .012), rod(0xe9d8b0, m, [0, 0, 0], [0, .3, 0], .012)];
    band.push(t => { const b = t*BEAT, ph = b % 1, swingHit = Math.pow(1 - Math.min(1, ph*3), 2), off = (b + .66) % 1, comp = Math.floor(b) % 4 === 3 ? Math.pow(1 - Math.min(1, ((b % 1) - .66 + 1) % 1*4), 2) : 0;
      const rH = [.46, .44 + .12*(1 - swingHit) - .02, .42], lH = [-.3, .14 + .14*(1 - comp), .36];
      p.set({ lK:[-.13, .8, .36], lF:[-.15, .26, .44], rK:[.13, .8, .36], rF:[.15, .26, .44], rE:[.36, .22, .14], rH, lE:[-.36, .18, .12], lH, nod:[.06*Math.sin(b*Math.PI), 0, 0], lean:[.05, 0, 0] });
      for (const [k, H2] of [[0, rH], [1, lH]]){ const a = new THREE.Vector3(H2[0], H2[1] + .58, H2[2]), tip = a.clone().add(new THREE.Vector3(k ? .08 : -.02, -.12, .3)); limb(sticks[k], a, tip, .012); }
      ride.rotation.x = -.25 + .05*swingHit; crash.rotation.z = .25 + .02*Math.sin(t*9); }); }

  { // double bass, back left: the player stands behind it, left hand high on the neck, right hand plucking
    const m = spot(-3.3, -1.0, .35), p = person({ top:0x5a2f2a, legs:0x23232a, hair:HAIRS[1], hairStyle:'short', hat:'fedora', hatColor:0x2b2522, beard:0x5a3a22 }); m.add(p.g);
    const bg = new THREE.Group(); bg.position.set(-.12, 0, .36); bg.rotation.set(-.08, -.35, .14); m.add(bg);
    { const lo = ball(1, WOOD, bg, 0, .58, 0); lo.scale.set(.34, .36, .13); const up = ball(1, WOOD, bg, 0, .98, 0); up.scale.set(.26, .28, .12);
      box(.2, .14, .26, WOOD, 0, .72, 0, bg).scale.set(1, 1, .5);                                       // the waist between the bouts
      rod(0x1a120c, bg, [0, 1.12, .1], [0, 1.78, .06], .028); ball(.045, 0x1a120c, bg, 0, 1.82, .05);    // neck and scroll
      box(.06, .14, .05, 0x1a120c, 0, .38, .12, bg); rod(0x666666, bg, [0, .25, 0], [0, -.02, 0], .012);  // tailpiece and endpin
      for (const s of [-1.5, -.5, .5, 1.5]) rod(0xd8d0c0, bg, [s*.012, .4, .13], [s*.008, 1.76, .1], .002); }
    band.push(t => { const b = t*BEAT, ph = b % 1, pl = Math.pow(1 - Math.min(1, ph*2.5), 2), walk = Math.floor(b) % 4;
      p.set({ lE:[-.42, .5, .2], lH:[-.3 + .01*walk, .72 - .03*walk, .37], rE:[.26, .22, .16], rH:[-.02 + .06*pl, .16, .44],
        lean:[.1, -.2, .04*Math.sin(b*Math.PI/2)], nod:[.05 + .06*Math.sin(b*Math.PI), .15, 0] }); }); }

  { // piano, right: a black grand with its lid up, the pianist side-on to the audience
    const m = spot(2.4, -.9, 1.05), p = person({ top:0x2a2a30, legs:0x1c1c22, hair:HAIRS[5], hairStyle:'short', shirt:0xffffff, slim:true }); p.g.position.y = -.23; m.add(p.g);
    box(.8, .06, .36, BLACK, 0, .46, -.04, m); for (const s of [-1, 1]) box(.05, .46, .3, BLACK, s*.36, 0, -.04, m);      // the bench
    const sh = new THREE.Shape(); sh.moveTo(-.72, 0); sh.lineTo(.72, 0); sh.lineTo(.72, .55); sh.bezierCurveTo(.6, 1.0, .05, 1.0, .15, 1.55); sh.bezierCurveTo(.2, 1.95, -.4, 2.1, -.72, 1.85); sh.lineTo(-.72, 0);
    const case_ = new THREE.ExtrudeGeometry(sh, { depth:.3, bevelEnabled:false }); case_.rotateX(Math.PI/2); case_.translate(0, 1.0, .42);
    mesh(case_, BLACK, m);
    const lidG = new THREE.ExtrudeGeometry(sh, { depth:.02, bevelEnabled:false }); lidG.rotateX(Math.PI/2); lidG.translate(.72, 0, 0);
    const lid = mesh(lidG, BLACK, new THREE.Group()); lid.parent.position.set(-.72, 1.02, .42); lid.parent.rotation.z = .55; m.add(lid.parent);
    rod(0x2a2a2a, m, [.45, 1.0, 1.25], [.42, 1.68, 1.25], .012);                                          // the prop stick
    box(1.4, .05, .17, 0xf4f1e8, 0, .74, .3, m); for (let i = 0; i < 10; i++) if (i % 7 !== 2 && i % 7 !== 6) box(.06, .03, .1, 0x111111, -.62 + i*.14, .79, .34, m);   // keys
    for (const [x, z] of [[-.62, .5], [.62, .55], [-.55, 2.0]]) rod(BLACK, m, [x, 0, z], [x, .72, z], .05);      // legs
    band.push(t => { const b = t*BEAT, l = Math.sin(b*Math.PI*.5), r = Math.sin(b*Math.PI*1.5 + 1), tapL = Math.max(0, Math.sin(b*Math.PI*2))*.03, tapR = Math.max(0, Math.sin(b*Math.PI*4 + 1))*.025;
      p.set({ lK:[-.12, .76, .38], lF:[-.14, .27, .44], rK:[.12, .76, .38], rF:[.14, .27, .44],
        lE:[-.3, .1, .15], lH:[-.25 + .08*l, .23 + tapL, .3], rE:[.3, .1, .15], rH:[.22 + .1*r, .23 + tapR, .3],
        lean:[.12, 0, .03*l], nod:[.08 + .04*Math.sin(b*Math.PI), 0, .05*Math.sin(b*Math.PI*.5)] }); }); }

  { // tenor saxophone, front left
    const m = spot(-1.6, 1.1, .3), p = person({ top:0x3c5a3e, legs:0x22222a, skin:SKINS[1], hair:HAIRS[0], hat:'beret', hatColor:0x1d1d22, shirt:0xe8e2d0 }); m.add(p.g);
    const sx = new THREE.Group(); p.upper.add(sx);
    rod(GOLD, sx, [0, .73, .16], [.03, .66, .23], .014); rod(GOLD, sx, [.03, .66, .23], [.06, .58, .25], .02);       // mouthpiece and crook
    rod(GOLD, sx, [.06, .58, .25], [.1, .08, .27], .04); rod(GOLD, sx, [.1, .08, .27], [.2, .02, .25], .045);         // body and the bow at its foot
    rod(GOLD, sx, [.2, .02, .25], [.26, .22, .24], .05); { const bell = mesh(new THREE.CylinderGeometry(.11, .055, .12, 16, 1, true), GOLD, sx); bell.position.set(.27, .27, .24); bell.material = new THREE.MeshLambertMaterial({ color:GOLD, side:THREE.DoubleSide }); }
    for (let i = 0; i < 5; i++) ball(.018, 0xf2e2b0, sx, .08 + i*.004, .48 - i*.08, .3);                              // key pads
    band.push(t => { const b = t*BEAT, ph = Math.sin(b*Math.PI/4), blow = Math.max(0, ph);
      p.set({ lE:[-.26, .3, .14], lH:[.06, .45, .3], rE:[.32, .14, .14], rH:[.1, .2, .31],
        lean:[-.04 - .12*blow, .08*Math.sin(b*Math.PI/8), .05*Math.sin(b*Math.PI/2)], nod:[-.06*blow, 0, 0] });
      p.g.position.y = .02*Math.abs(Math.sin(b*Math.PI)); }); }

  { // trumpet, front right
    const m = spot(1.5, 1.2, -.25), p = person({ top:0x7a2a35, legs:0x1f1f26, hair:HAIRS[4], hairStyle:'short', shirt:0xffffff, tie:0x1a1a1a }); m.add(p.g);
    const tr = new THREE.Group(); p.upper.add(tr);
    rod(GOLD, tr, [0, .735, .16], [0, .72, .56], .016); rod(GOLD, tr, [0, .68, .26], [0, .68, .44], .022);              // lead pipe, and the second loop below it
    for (const z of [.31, .35, .39]) rod(0xe8d9a0, tr, [0, .66, z], [0, .76, z], .014);                                   // valves
    { const bell = mesh(new THREE.CylinderGeometry(.075, .02, .16, 16, 1, true), GOLD, tr); bell.rotation.x = Math.PI/2; bell.position.set(0, .72, .64); bell.material = new THREE.MeshLambertMaterial({ color:GOLD, side:THREE.DoubleSide }); }
    band.push(t => { const b = t*BEAT, ph = Math.sin(b*Math.PI/4 + 2), up = Math.max(0, ph);
      p.set({ lE:[-.27, .46, .14], lH:[-.035, .69, .34], rE:[.26, .44, .12], rH:[.035, .72, .36],
        lean:[-.03 - .14*up, -.05, -.03*Math.sin(b*Math.PI/2)], nod:[-.08*up, 0, 0] }); }); }

  { // the singer, front and centre, at a microphone on a stand
    const m = spot(0, 2.1, 0), p = person({ top:0xa8223a, slim:true, skin:SKINS[3], hair:HAIRS[2], hairStyle:'long', legs:SKINS[3], shoes:0x1a1a1a,
      skirt:{ c:0xa8223a, r0:.17, r1:.36, y0:.12, y1:.86 } }); m.add(p.g);
    rod(0x2a2a2e, m, [0, 0, .42], [0, 1.4, .36], .014); { const c = cyl(.14, .16, .03, 0x2a2a2e, 0, .015, .42, m); } ball(.04, 0x333338, m, 0, 1.46, .32);   // stand, base and the microphone
    band.push(t => { const b = t*BEAT, s = Math.sin(b*Math.PI/2), g2 = Math.sin(b*Math.PI/8);
      p.set({ rE:[.27, .35, .2], rH:[.02, .64, .3], lE:[-.33 - .08*g2, .32, .16], lH:[-.46 - .12*g2, .44 + .15*Math.max(0, g2), .3],
        lean:[.02, .1*s, .05*s], nod:[.03, .08*s, 0] }); p.g.rotation.y = .06*s; }); }

  /* ---- the crowd: the map's own pedestrians, facing the stage, bobbing to the beat ---- */
  const coats = [0xd9534f, 0x3d6fb6, 0xe0a83a, 0x5a8f4a, 0x8a5aa8, 0x2f2f36, 0xc96f8a, 0x4a9aa8, 0xb07a4a, 0xf0e6d2, 0x6a6a72, 0x9a3a2a];
  const hash = i => { const s = Math.sin(i*127.1 + 311.7)*43758.5453; return s - Math.floor(s); };
  const men = [], ladies = [];
  for (let i = 0; i < CROWD.length; i += 2){ const x = CROWD[i], z = CROWD[i + 1], k = i/2, who = hash(k) < .5 ? ladies : men;
    who.push({ x, z, y:ground(x, z) + .05, yaw:Math.atan2(-x, -z) + (hash(k + 7) - .5)*.5, ph:hash(k + 3), amp:hash(k + 5) < .25 ? 0 : .02 + .05*hash(k + 9), sway:(hash(k + 11) - .5)*.12, s:.94 + .12*hash(k + 13), c:coats[Math.floor(hash(k + 17)*coats.length)] }); }
  const crowd = [];
  for (const [geo, list] of [[personGeometry(), men], [ladyGeometry(), ladies]]){ if (!list.length) continue;
    const im = new THREE.InstancedMesh(geo, tintWhiteOnly(new THREE.MeshLambertMaterial({ vertexColors:true })), list.length); im.castShadow = true; im.userData.anim = true;      // moved every frame: the map must not cut it into static tiles
    const c = new THREE.Color(); list.forEach((o, i) => im.setColorAt(i, c.set(o.c))); g.add(im); crowd.push([im, list]); }
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  const pose = t => { for (const [im, list] of crowd){ list.forEach((o, i) => { const b = t*BEAT + o.ph, bob = o.amp*Math.abs(Math.sin(b*Math.PI));
      e.set(0, o.yaw + .05*Math.sin(b*Math.PI*.5), o.sway*Math.sin(b*Math.PI)); q.setFromEuler(e); pv.set(o.x, o.y + bob, o.z); M4.compose(pv, q, sv.setScalar(o.s)); im.setMatrixAt(i, M4); });
    im.instanceMatrix.needsUpdate = true; } };
  pose(0);

  // an invisible box over the stage, to open the card
  const hit = new THREE.Mesh(new THREE.BoxGeometry(W + 3, TH, Dp + 1), new THREE.MeshBasicMaterial({ visible:false })); hit.position.set(0, TH/2, 0); g.add(hit);

  let last = -1;
  const tick = (t, night, camPos) => {
    const n = THREE.MathUtils.clamp(night || 0, 0, 1);
    beamMat.opacity = .065*n; for (const b of beams) b.visible = n > .02;
    heads.forEach((h, i) => h.scale.set(.13, .13, .05).multiplyScalar(1 + .25*n + .1*n*Math.sin(t*2 + i)));
    if (camPos && camPos.distanceTo(g.position) > 900) return;      // far off: no need to move anyone
    if (t - last < 1/40) return; last = t;
    for (const f2 of band) f2(t); pose(t);
  };
  tick(0, 0);
  return { group:g, hit, tick };
}
