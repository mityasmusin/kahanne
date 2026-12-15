/* Small life, for anyone who walks up close: cats on window sills, pigeons that take off when you come near, birds on
   the eaves and in the sky, and dogs out for a walk. Decoration only: nothing here can be clicked.
   Everything is drawn with a handful of instanced meshes (two for the cats, two for all the birds, two for the dogs, one
   for their owners, one for the leads). */
import * as THREE from 'three';
import { W, paint, rod, along, hash, CYCLE } from './life.js';

const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const ball = (r, sx, sy, sz, x, y, z, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz).translate(x, y, z);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };

export function buildCritters({ P, P0, G, D, BASE, CLS, personGeometry, tint, camera, blocked }){
  const group = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(1, 0, 0);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
  const lamb = side => tint(new THREE.MeshLambertMaterial({ vertexColors:true, side:side || THREE.FrontSide }));
  const inst = (geo, n, side) => { const im = new THREE.InstancedMesh(geo, lamb(side), Math.max(1, n)); im.count = n; im.frustumCulled = false; im.userData.anim = true; return im; };
  const yawTo = (dx, dy) => Math.atan2(dx, -dy);       // the turn about the vertical that points a model's +z along the data direction (dx, dy)
  const open = (x, y) => !blocked || !blocked(x, y);

  /* --- cats in windows: indoors, on the sill behind the glass ---
     The walls' windows are painted by the facade shader, one to a bay and a floor, so the same arithmetic finds a pane:
     bay k of n along a wall, floor f above the ground floor, the glass starting a fixed share of the floor height up, and
     (for most styles) a bar down the middle and another across. A cat sits at the foot of one lower pane, sized to fit
     inside it and pressed almost flat against the glass, so the frame and the bars stay in front of it. */
  const cats = new THREE.Group(); group.add(cats);
  const LOY = [.28, .22, .3, .26, .3, .05, .3, .12], LOX = [.28, .3, .08, .32, .17, .04, .3, .37], spots = [], perches = [];
  D.b.forEach((r, bi) => {
    const [rings, eave, mh, , , , , , fl, win, cls, , facing, , focus, , , gh, bayW] = r;
    if (r.out || !win || !focus || !facing || !facing.length || (mh || 0) > .5 || !fl) return;
    const c = CLS[cls] || 0, ring = rings[0], m = ring.length/2, gH = gh || fl, floors = Math.floor((eave - gH - .6)/fl);
    let area = 0; for (let i=0;i<m;i++){ const j = (i+1) % m; area += ring[2*i]*ring[2*j+1] - ring[2*j]*ring[2*i+1]; }
    const sgn = area > 0 ? 1 : -1;          // a counter-clockwise ring has its outside to the right of every edge
    for (const i of facing){ const j = (i+1) % m, ax = ring[2*i], ay = ring[2*i+1], dx = ring[2*j] - ax, dy = ring[2*j+1] - ay, L = Math.hypot(dx, dy); if (L < 7) continue;
      const nx = sgn*dy/L, ny = -sgn*dx/L, base = BASE[bi] || 0;
      if (eave > 9 && eave < 34 && L > 14 && hash(bi*3.91 + i*1.37) < .05) perches.push({ ax, ay, dx, dy, L, nx, ny, z:base + eave, key:bi + i*.37 });
      const cnt = bayW ? Math.max(1, Math.round(L/bayW)) : Math.round(L/3.3); if (cnt < 2 || floors < 1 || c === 5 || c === 7) continue;
      const lox = LOX[c], barred = c < 3.5 || c === 6, bay = L/cnt, paneW = barred ? (.47 - lox)*bay : (1 - 2*lox)*bay*.45; if (paneW < .42) continue;
      for (let k=0;k<cnt;k++) for (let f=1; f<=Math.min(3, floors); f++){ const key = bi*7.13 + i*3.7 + k*1.9 + f*.61; if (hash(key) > .035) continue;
        const rt = hash(key + 1.7) < .5, u = (k + (barred ? (rt ? (1.53 - lox)/2 : (lox + .47)/2) : lox + (1 - 2*lox)*(rt ? .73 : .27)))/cnt;
        spots.push({ x:ax + dx*u, y:ay + dy*u, z:base + gH + (f - 1 + LOY[c])*fl, nx, ny, key, bi, paneW }); } }
  });
  // not too many, and never two in neighbouring windows
  const kept = []; for (const c of spots.sort((a, b) => hash(a.key + .5) - hash(b.key + .5))){ if (kept.length >= 110) break;
    if (kept.some(k => Math.hypot(k.x - c.x, k.y - c.y) < 11) || kept.filter(k => k.bi === c.bi).length >= 2) continue; kept.push(c); }
  const ear = (x, y, z) => new THREE.ConeGeometry(.05, .11, 5).translate(x, y, z);
  // pressed flat against the glass: a quarter as deep as a real cat, with the shading of the round one
  const flat = g => { const K = .22, p = g.attributes.position, n = g.attributes.normal, nv = new THREE.Vector3(); let z0 = 1e9; for (let i=0;i<p.count;i++) z0 = Math.min(z0, p.getZ(i));
    for (let i=0;i<p.count;i++){ p.setZ(i, (p.getZ(i) - z0)*K); nv.set(n.getX(i), n.getY(i), n.getZ(i)/K).normalize(); n.setXYZ(i, nv.x, nv.y, nv.z); } return g; };
  const sitGeo = flat(paint([[ball(1, .16, .2, .17, 0, .2, .12), W], [ball(1, .11, .15, .09, 0, .14, .23), W], [ball(.115, 1, .95, 1, 0, .45, .2), W],
    [ear(.07, .57, .19), W], [ear(-.07, .57, .19), W], [rod([.12, .04, .1], [.2, .07, .1], .032), W], [rod([.2, .07, .1], [.21, .2, .1], .03, .022), W]]));      // the tail curls up beside it, so the whole cat stays narrow enough for one pane
  const loafGeo = flat(paint([[ball(1, .27, .13, .15, 0, .13, .15), W], [ball(.11, 1, .95, 1, .25, .2, .17), W], [ear(.31, .31, .17), W], [ear(.2, .31, .17), W]]));
  const FUR = [0xd9812b, 0x1f1d1c, 0x8a8d91, 0xf1eee6, 0x7a5a3a, 0xe2c79a, 0x5f6670, 0xc96f2a];
  // [geometry, how wide it is, how far its middle is from its own origin]: a loafing cat needs a wider pane than a sitting one
  const POSE = { sit:[sitGeo, .4, .035], loaf:[loafGeo, .64, .045] };
  for (const c of kept) c.pose = (hash(c.key + 2.2) > .68 && .82*c.paneW/.64 >= .78) ? 'loaf' : 'sit';
  for (const name of ['sit', 'loaf']){ const [geo, span, mid] = POSE[name], list = kept.filter(c => c.pose === name), im = inst(geo, list.length); im.userData.anim = false;
    list.forEach((c, i) => { const yaw = yawTo(c.nx, c.ny), k = Math.min(name === 'sit' ? 1.4 : 1.15, .84*c.paneW/span), sx = -mid*k;      // sx: slid along the wall so that cat and tail sit in the middle of the pane
      q.setFromAxisAngle(up, yaw); M.compose(P0(c.x + Math.cos(yaw)*sx + c.nx*.012, c.y + Math.sin(yaw)*sx + c.ny*.012, c.z + .01), q, s.setScalar(k)); im.setMatrixAt(i, M);
      im.setColorAt(i, col.set(FUR[Math.floor(hash(c.key + 7)*FUR.length)])); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; cats.add(im); }

  /* --- birds: pigeons round the benches, a few on the eaves, two flocks in the sky ---
     One body and one pair of wings each. The wings are a shallow V; turning it upside down and back is the wing-beat,
     and a folded wing is simply a wing of no size. */
  const birds = new THREE.Group(); group.add(birds);
  const birdGeo = paint([[ball(1, .075, .07, .13, 0, .115, 0), W], [ball(.047, 1, 1, 1, 0, .2, .1), W], [new THREE.ConeGeometry(.015, .05, 4).rotateX(Math.PI/2).translate(0, .195, .16), hex(0x4a4035)],
    [new THREE.BoxGeometry(.075, .014, .13).translate(0, .1, -.17), W]]);
  const wingGeo = (() => { const g = new THREE.BufferGeometry(), S = .44, U = .15;
    g.setAttribute('position', new THREE.Float32BufferAttribute([.03,0,.08, S,U,.02, .03,0,-.09,  S,U,.02, S*.8,U*.8,-.1, .03,0,-.09,  -.03,0,.08, -.03,0,-.09, -S,U,.02,  -S,U,.02, -.03,0,-.09, -S*.8,U*.8,-.1], 3));
    g.computeVertexNormals(); return paint([[g, W]]); })();
  const FEATHER = [0x7f8a99, 0x59616d, 0x9aa3ad, 0xcfd3d8, 0x6f6a72, 0x8a7566], CROW = [0x2a2c31, 0x34363c, 0x26272b];
  const all = [];                                   // every bird: { size, colour } and whatever its kind needs
  // pigeons: a flock by a bench here and there
  const benches = (D.objects || []).filter(o => o[0] === 'bench').map((o, i) => ({ x:o[1], y:o[2], k:hash(i*5.3 + 1) })).sort((a, b) => a.k - b.k);
  const flocks = [];
  for (const b of benches){ if (flocks.length >= 10) break; if (flocks.some(f => Math.hypot(f.bx - b.x, f.by - b.y) < 130)) continue;
    let spot = null; for (let a=0;a<8 && !spot;a++){ const ang = (a + b.k*8)*Math.PI/4, x = b.x + Math.cos(ang)*3.2, y = b.y + Math.sin(ang)*3.2;
      if ([0, 1, 2, 3].every(c => open(x + Math.cos(c*Math.PI/2)*2.6, y + Math.sin(c*Math.PI/2)*2.6)) && open(x, y)) spot = [x, y]; }
    if (spot) flocks.push({ bx:b.x, by:b.y, x:spot[0], y:spot[1], state:0, t0:0, armed:true, next:25 + 90*hash(b.k*9.1), n:6 + Math.floor(hash(b.k*3.3)*5), dir:hash(b.k*2.2) < .5 ? 1 : -1 }); }
  flocks.forEach((f, fi) => { for (let i=0;i<f.n;i++){ const k = fi*31 + i, a = hash(k + .1)*6.283, r = .5 + 2.1*Math.sqrt(hash(k + .2)), hx = f.x + Math.cos(a)*r, hy = f.y + Math.sin(a)*r;
    all.push({ kind:0, f, hx, hy, hz:G(hx, hy), ph:hash(k + .3)*6.283, R:6.5 + 5*hash(k + .4), H:6 + 5*hash(k + .5), lag:.9*hash(k + .6), a0:hash(k + .7)*6.283, size:1.45 + .3*hash(k + .8), c:FEATHER[k % FEATHER.length] }); } });
  // on the eaves: two to four together, looking down at the street; a wall here and there, never two close by
  const roosts = []; for (const w of perches.sort((a, b) => hash(a.key) - hash(b.key))){ if (roosts.length >= 18) break; if (!roosts.some(r => Math.hypot(r.ax - w.ax, r.ay - w.ay) < 90)) roosts.push(w); }
  roosts.forEach((w, wi) => { const n = 2 + Math.floor(hash(w.key + .3)*3), u0 = .15 + .7*hash(w.key + .6);
    for (let i=0;i<n;i++){ const u = u0 + (i - (n - 1)/2)*(.55 + .5*hash(w.key + i))/w.L, k = wi*17 + i; if (u < .03 || u > .97) continue;
      all.push({ kind:1, x:w.ax + w.dx*u - w.nx*.12, y:w.ay + w.dy*u - w.ny*.12, z:w.z + .02, yaw:yawTo(w.nx, w.ny) + (hash(k + .2) - .5)*1.4, size:1.7 + .3*hash(k + .4), c:(hash(w.key) < .55 ? CROW : FEATHER)[k % 3] }); } });
  // in the sky: a loose wedge going round and round over the park and the river, another over the square
  const SKY = [{ cx:-300, cy:10, rx:270, ry:170, T:92, h:78, dir:1 }, { cx:-1150, cy:-950, rx:240, ry:150, T:84, h:86, dir:-1 }];
  SKY.forEach((F, fi) => { for (let i=0;i<11;i++){ const k = fi*13 + i, row = Math.ceil(i/2), side = i % 2 ? 1 : -1;
    all.push({ kind:2, F, back:row*2.6 + hash(k + .1), out:side*row*2.1 + (hash(k + .2) - .5), ph:hash(k + .3)*6.283, dh:(hash(k + .4) - .5)*3, size:3, c:CROW[k % 3] }); } });
  const bodyIm = inst(birdGeo, all.length), wingIm = inst(wingGeo, all.length, THREE.DoubleSide);
  all.forEach((b, i) => { bodyIm.setColorAt(i, col.set(b.c)); wingIm.setColorAt(i, col.set(b.c).multiplyScalar(.82)); });
  birds.add(bodyIm, wingIm);
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), pos = new THREE.Vector3(), pos2 = new THREE.Vector3();
  const setBird = (i, p, yaw, pitch, size, flap) => { q.setFromAxisAngle(up, yaw); if (pitch){ q2.setFromAxisAngle(right, pitch); q.multiply(q2); }
    M.compose(p, q, s.setScalar(size)); bodyIm.setMatrixAt(i, M);
    if (flap === null) wingIm.setMatrixAt(i, ZERO); else { v.copy(p); v.y += .16*size; M.compose(v, q, s.set(size, size*flap, size)); wingIm.setMatrixAt(i, M); } };
  all.forEach((b, i) => { if (b.kind === 1) setBird(i, P0(b.x, b.y, b.z), b.yaw, 0, b.size, null); });
  const FLIGHT = 11.5;
  // where a pigeon of a flock that is in the air is, tau seconds after the flock took off (k: 0 on the ground, 1 circling)
  const airborne = (b, tau, out) => { const f = b.f, k = smooth(0, 1.9, tau - b.lag)*(1 - smooth(FLIGHT - 3, FLIGHT - .2, tau + b.lag*.5)), a = b.a0 + f.dir*.72*tau;
    const ox = f.x + Math.cos(a)*b.R, oy = f.y + Math.sin(a)*b.R, x = b.hx + (ox - b.hx)*k, y = b.hy + (oy - b.hy)*k;
    out.set(x, b.hz + k*(b.H + .8*Math.sin(tau*1.3 + b.ph)), -y); return k; };
  const birdTick = (t, near) => {
    const cx = camera.position.x, cy = -camera.position.z;
    for (const f of flocks){ const d = Math.hypot(cx - f.x, cy - f.y), low = camera.position.y - G(f.x, f.y) < 9;
      if (f.state === 0){ if (!f.armed && (d > 22 || t - f.t0 > FLIGHT + 14)) f.armed = true;
        if ((f.armed && d < 9.5 && low) || t > f.next){ f.state = 1; f.t0 = t; f.armed = false; } }
      else if (t - f.t0 > FLIGHT){ f.state = 0; f.next = t + 45 + 80*hash(f.x + t); } }
    for (let i=0;i<all.length;i++){ const b = all[i];
      if (b.kind === 0){ if (!near) continue; const f = b.f;
        if (f.state === 1){ const tau = t - f.t0, k = airborne(b, tau, pos); airborne(b, tau + .06, pos2);
          if (k > .02){ setBird(i, pos, Math.atan2(pos2.x - pos.x, pos2.z - pos.z), -.12, b.size, Math.sin(tau*23 + b.ph)); continue; } }
        // on the ground: pottering about a home spot, pecking in short bursts
        const wx = .45*Math.sin(t*.23 + b.ph) + .25*Math.sin(t*.61 + b.ph*2), wy = .45*Math.cos(t*.19 + b.ph*1.7) + .25*Math.sin(t*.53 + b.ph);
        const vx = .1035*Math.cos(t*.23 + b.ph) + .1525*Math.cos(t*.61 + b.ph*2), vy = -.0855*Math.sin(t*.19 + b.ph*1.7) + .1325*Math.cos(t*.53 + b.ph);
        pos.set(b.hx + wx, b.hz, -(b.hy + wy)); setBird(i, pos, yawTo(vx, vy), .95*Math.pow(Math.max(0, Math.sin(t*3.3 + b.ph*3)), 6), b.size, null); }
      else if (b.kind === 2){ const F = b.F, a = F.dir*t*6.283/F.T + b.ph*.02, tx = -Math.sin(a)*F.rx*F.dir, ty = Math.cos(a)*F.ry*F.dir, tl = Math.hypot(tx, ty) || 1, ux = tx/tl, uy = ty/tl;
        const x = F.cx + Math.cos(a)*F.rx - ux*b.back + uy*b.out, y = F.cy + Math.sin(a)*F.ry - uy*b.back - ux*b.out, beat = Math.sin(t*8.5 + b.ph);
        pos.set(x, F.h + b.dh + 6*Math.sin(t*.11 + F.T) + .5*Math.sin(t*.9 + b.ph), -y);
        setBird(i, pos, yawTo(ux, uy), 0, b.size, Math.sin(t*.31 + b.ph) > .55 ? .35 : beat); } }      // now and then a glide on set wings
    bodyIm.instanceMatrix.needsUpdate = true; wingIm.instanceMatrix.needsUpdate = true;
  };

  /* --- dogs out for a walk: along the park paths with their owners, and a few waiting by a bench --- */
  const dogs = new THREE.Group(); group.add(dogs);
  const NOSE = hex(0x1b1817);
  const dogGeo = paint([[ball(1, .125, .13, .3, 0, .37, 0), W], [ball(1, .12, .14, .14, 0, .4, .19), W], [ball(.105, 1, 1, 1.05, 0, .56, .35), W], [ball(1, .055, .05, .09, 0, .53, .47), W],
    [ball(.024, 1, 1, 1, 0, .54, .56), NOSE], [ball(1, .035, .075, .05, .088, .6, .31), W], [ball(1, .035, .075, .05, -.088, .6, .31), W], [rod([0, .43, -.27], [0, .62, -.41], .03, .018), W]]);
  const legGeo = paint([[new THREE.CylinderGeometry(.037, .03, .31, 6).translate(0, -.155, 0), W]]);
  const COAT = [0xd9a441, 0x26221f, 0xf2efe8, 0x7a4a2a, 0x9a9a9a, 0xb5651d, 0xe8d3a8], JACKET = [0xd62839, 0x2a6fdb, 0x2a9d8f, 0x7b2cbf, 0xe76f51, 0x3c5a3a, 0x5a3f2e, 0xf2c14e];
  const pairs = [];
  // they keep off the cycle lane: a few steps to the side of it, on the footpath or the grass, and closer in wherever a wall or the water is in the way
  const beside = line => { const n = line.length, tan = i => { const a = line[Math.max(0, i-1)], b = line[Math.min(n-1, i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [(b[0]-a[0])/l, (b[1]-a[1])/l]; };
    const TIERS = [3.4, 2.6, 1.8, 1.1, .5];
    const onBridge = p => (D.bridges || []).some(b => { const l = b[2]; for (let k=0;k+3<l.length;k+=2){ const ax = l[k], ay = l[k+1], dx = l[k+2] - ax, dy = l[k+3] - ay, L2 = dx*dx + dy*dy || 1,
      t = Math.max(0, Math.min(1, ((p[0]-ax)*dx + (p[1]-ay)*dy)/L2)); if (Math.hypot(p[0] - ax - dx*t, p[1] - ay - dy*t) < 7) return true; } return false; });
    const side = sg => { const tier = line.map((p, i) => { if (onBridge(p)) return 3; const [tx, ty] = tan(i), k = TIERS.findIndex(d => open(p[0] + sg*ty*d, p[1] - sg*tx*d) && open(p[0] + sg*ty*(d + .7), p[1] - sg*tx*(d + .7))); return k < 0 ? 4 : k; });
      const at = i => { const [tx, ty] = tan(i), d = TIERS[Math.max(tier[Math.max(0, i-1)], tier[i], tier[Math.min(n-1, i+1)])]; return [line[i][0] + sg*ty*d, line[i][1] - sg*tx*d]; };
      // a stretch between two good points can still clip a corner or a bank: pull such stretches in until every step of the way is clear
      for (let pass=0; pass<4; pass++){ let bad = false; for (let i=0;i<n-1;i++){ const a = at(i), b = at(i+1);
          if ([.25, .5, .75].some(f => !open(a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f))){ tier[i] = tier[i+1] = Math.min(4, Math.max(tier[i], tier[i+1]) + 1); bad = true; } } if (!bad) break; }
      return line.map((p, i) => at(i)); };
    const [t1x, t1y] = tan(n-1), [t0x, t0y] = tan(0), pts = [...side(1), [line[n-1][0] + t1x*2, line[n-1][1] + t1y*2], ...side(-1).reverse(), [line[0][0] - t0x*2, line[0][1] - t0y*2]];
    const cum = [0]; for (let i=0;i<pts.length;i++){ const a = pts[i], b = pts[(i+1) % pts.length]; cum.push(cum[i] + Math.hypot(b[0]-a[0], b[1]-a[1])); }
    return { pts, cum, len:cum[cum.length-1] }; };
  CYCLE.forEach((line, ri) => { const C = beside(line), n = ri ? 3 : 4;
    for (let i=0;i<n;i++){ const k = ri*19 + i; pairs.push({ C, d0:(i + .6*hash(k + .1))/n*C.len, v:1.1 + .3*hash(k + .2), Tw:18 + 16*hash(k + .3), Tp:3.5 + 2*hash(k + .4), ph:hash(k + .5)*6.283, size:.85 + .5*hash(k + .6), k }); } });
  // waiting by a bench: the owner stands, the dog looks up at them
  let waits = 0; for (const b of benches.slice().reverse()){ if (waits >= 5) break; if (flocks.some(f => Math.hypot(f.bx - b.x, f.by - b.y) < 60) || pairs.some(p => p.still && Math.hypot(p.x - b.x, p.y - b.y) < 160)) continue;
    const a = b.k*6.283, x = b.x + Math.cos(a)*1.9, y = b.y + Math.sin(a)*1.9, dx = x + Math.cos(a + 1.2)*1.25, dy = y + Math.sin(a + 1.2)*1.25;
    if (!open(x, y) || !open(dx, dy) || !open(x + Math.cos(a)*1.5, y + Math.sin(a)*1.5)) continue;
    pairs.push({ still:true, x, y, dx, dy, yaw:yawTo(b.x - x, b.y - y) + 2.6, ph:b.k*9, size:.85 + .5*hash(b.k*4.4), k:100 + waits }); waits++; }
  const dogIm = inst(dogGeo, pairs.length), legIm = inst(legGeo, pairs.length*4), manIm = inst(personGeometry(), pairs.length);
  pairs.forEach((p, i) => { dogIm.setColorAt(i, col.set(COAT[p.k % COAT.length])); for (let l=0;l<4;l++) legIm.setColorAt(i*4 + l, col); manIm.setColorAt(i, col.set(JACKET[(p.k*3 + 1) % JACKET.length])); });
  for (const im of [dogIm, legIm, manIm]) im.castShadow = true;
  const lead = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pairs.length*6), 3)), new THREE.LineBasicMaterial({ color:0x2b2622 }));
  lead.frustumCulled = false; dogs.add(dogIm, legIm, manIm, lead);
  const pa = [0, 0], pb = [0, 0], HIPS = [[.085, .19], [-.085, .19], [.085, -.19], [-.085, -.19]], hand = new THREE.Vector3(), neck = new THREE.Vector3(), dq = new THREE.Quaternion(), lq = new THREE.Quaternion();
  const setDog = (i, p, x, y, hx, hy, pitch, stride, t) => { const sz = p.size*1.12, yaw = yawTo(hx, hy);
    pos.copy(P(x, y, 0)); dq.setFromAxisAngle(up, yaw); q.copy(dq); if (pitch){ q2.setFromAxisAngle(right, pitch); q.multiply(q2); }
    M.compose(pos, q, s.setScalar(sz)); dogIm.setMatrixAt(i, M);
    HIPS.forEach(([lx, lz], l) => { const sw = stride*Math.sin(t*9.5/Math.sqrt(sz) + p.ph + ((l === 0 || l === 3) ? 0 : Math.PI));
      v.set(lx*sz, .31*sz, lz*sz).applyQuaternion(dq).add(pos); lq.copy(dq); q2.setFromAxisAngle(right, sw); lq.multiply(q2); M.compose(v, lq, s.setScalar(sz)); legIm.setMatrixAt(i*4 + l, M); });
    neck.set(0, .5*sz, .2*sz).applyQuaternion(dq).add(pos); };
  const setLead = (i) => { const a = lead.geometry.attributes.position.array; a[i*6] = hand.x; a[i*6+1] = hand.y; a[i*6+2] = hand.z; a[i*6+3] = neck.x; a[i*6+4] = neck.y; a[i*6+5] = neck.z; };
  const dogTick = t => { pairs.forEach((p, i) => {
      if (p.still){ pos.copy(P(p.x, p.y, 0)); q.setFromAxisAngle(up, p.yaw); M.compose(pos, q, s.setScalar(1.05)); manIm.setMatrixAt(i, M); hand.set(.3, .95, .1).applyQuaternion(q).add(pos);
        setDog(i, p, p.dx, p.dy, p.x - p.dx + .25*Math.sin(t*7 + p.ph), p.y - p.dy + .25*Math.cos(t*7 + p.ph), -.18, 0, t); setLead(i); return; }
      const T = p.Tw + p.Tp, n = Math.floor(t/T), tau = t - n*T, paused = tau > p.Tw, d = p.d0 + p.v*(n*p.Tw + Math.min(tau, p.Tw));
      along(p.C, d - .6, pa); along(p.C, d + .6, pb); const tx = pb[0] - pa[0], ty = pb[1] - pa[1], tl = Math.hypot(tx, ty) || 1, ux = tx/tl, uy = ty/tl, x = (pa[0] + pb[0])/2, y = (pa[1] + pb[1])/2;
      pos.copy(P(x, y, 0)); q.setFromAxisAngle(up, yawTo(ux, uy)); M.compose(pos, q, s.setScalar(1.05)); manIm.setMatrixAt(i, M); hand.set(.3, .95, .12).applyQuaternion(q).add(pos);
      // the dog trots a little ahead, weaving from side to side, and stops to sniff when its owner stops
      const ahead = 1.55 + (paused ? .2 : .3*Math.sin(t*.8 + p.ph)), side = .5*Math.sin((paused ? n*T + p.Tw : t)*.55 + p.ph*2);
      along(p.C, d + ahead - .4, pa); along(p.C, d + ahead + .4, pb); const dx = pb[0] - pa[0], dy = pb[1] - pa[1], dl = Math.hypot(dx, dy) || 1;
      setDog(i, p, (pa[0] + pb[0])/2 + dy/dl*side, (pa[1] + pb[1])/2 - dx/dl*side, dx/dl, dy/dl, paused ? .42 + .06*Math.sin(t*5 + p.ph) : 0, paused ? 0 : .55, t); setLead(i); });
    dogIm.instanceMatrix.needsUpdate = true; legIm.instanceMatrix.needsUpdate = true; manIm.instanceMatrix.needsUpdate = true; lead.geometry.attributes.position.needsUpdate = true; };

  for (const im of [bodyIm, wingIm, dogIm, legIm, manIm]) if (im.instanceColor) im.instanceColor.needsUpdate = true;
  birdTick(0, true); dogTick(0);
  // t in seconds; camD is how far the camera is from what it looks at: the small things are only worth moving when it is close
  const tick = (t, season, camD) => { const near = camD < 900; cats.visible = camD < 520; dogs.visible = near; birdTick(t, near); if (near) dogTick(t); };
  return { group, tick, cats:kept, catGroup:cats, flocks, pairs, birds:all };
}
