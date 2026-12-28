/* The whole city beyond the detailed centre (TEST COPY, branch citywide-test).

   The centre of the map is modelled house by house. This file adds everything else inside Minsk's boundary, about 55,000
   buildings, straight from OpenStreetMap, a square kilometre at a time: the tiles near the view are fetched, built and
   shown, the far ones are let go again. tools/city/extract.py and tools/city/build.py make the tiles (city/t_X_Y.json).

   Every building is drawn as plain grey massing, as the map already draws whatever lies outside its detailed area, with
   one exception, which is what this copy is here to try: the 9-storey slab block. That is one building type made once and
   properly (the panel grid, a window to every bay, stacks of loggias, stairwells with their half-storey windows, entrance
   doors under concrete canopies, lift housings on the roof) and then applied to every block of that kind in the city,
   about 2,000 of them. Their entrances stand where OpenStreetMap has them, which also tells the courtyard side from the
   street side. What the type looks like was taken from 2026 street panoramas of Serabranka, Uruchcha and Malinauka;
   the colour scheme of those three districts is the one seen there, every other district gets plain grey for now. */
import * as THREE from 'three';

const BAY = 3.2;                 // one panel: the width of a room
const PLINTH = .9, ATTIC = .9;   // below the ground-floor windows; above the top ones
const CLS_SLAB = 9;              // the facade shader's class for the slab block (index.html, patchFacade)
const GREYS = ['#c3c1bc', '#bdbbb6', '#c8c6c1', '#b8b6b2'];

export function buildCity({ scene, G, terrain, groundMaterial, flatMaterial, facadeMaterial, colours, onChange }){
  const group = new THREE.Group(); group.name = 'city'; scene.add(group);
  const C = { group, index:null, tiles:new Map(), reach:2400, stat:{ tiles:0, buildings:0, slabs:0, verts:0 }, ready:false };
  let H0 = 0, loading = 0; const queue = [];

  /* the ground: the map's own terrain as far as it goes, then easing to one level, which the rest of the city stands on */
  const T = terrain, tx1 = T ? T.x0 + T.dx*(T.nx - 1) : 0, ty1 = T ? T.y0 + T.dy*(T.ny - 1) : 0;
  const outside = (x, y) => T ? Math.hypot(Math.max(T.x0 - x, 0, x - tx1), Math.max(T.y0 - y, 0, y - ty1)) : 1e9;
  const Gc = C.G = (x, y) => { const d = outside(x, y) - 1500; if (!T) return H0; const g = G(x, y); if (d <= 0) return g;
    const k = Math.min(1, d/1300), s = k*k*(3 - 2*k); return g + (H0 - g)*s; };

  function ground(){
    const far = new THREE.Mesh(new THREE.PlaneGeometry(120000, 120000).rotateX(-Math.PI/2), groundMaterial);
    far.position.y = H0 - .06; far.renderOrder = -12; far.receiveShadow = true; far.raycast = () => {}; group.add(far);
    if (!T) return;
    // a skirt round the map's own terrain, from its rim out to where the ground has levelled
    const S = 60, x0 = T.x0 - 2900, y0 = T.y0 - 2900, nx = Math.ceil((tx1 - T.x0 + 5800)/S), ny = Math.ceil((ty1 - T.y0 + 5800)/S), pos = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ const xa = x0 + i*S, ya = y0 + j*S, xb = xa + S, yb = ya + S;
      if (Math.max(outside(xa, ya), outside(xb, ya), outside(xa, yb), outside(xb, yb)) < 1380) continue;      // the terrain mesh itself covers this
      const q = [[xa, ya], [xb, ya], [xb, yb], [xa, yb]].map(([x, y]) => [x, Gc(x, y) - .04, -y]);
      for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, groundMaterial); m.renderOrder = -11; m.receiveShadow = true; m.raycast = () => {}; group.add(m);
  }

  /* ---------- one tile's buildings: a single mesh, drawn by the same facade shader as the centre ---------- */
  function buildingMesh(t){
    const pos = [], nor = [], fac = [], aux = [], sty = [], ext = [], main = [], extra = [], parts = []; let idx = main;      // parts: [first vertex, count, role 0 wall 1 roof 2 extras, building]
    let cls = 0, flags = 0, ex = [0, 0, 0, 0], bid = 0;
    const vert = (x, h, y, nx, ny, nz, u, hRel, eave, fl, kind) => { pos.push(x, h, -y); nor.push(nx, ny, nz); fac.push(u, hRel, eave, fl); aux.push(kind, bid % 997); sty.push(cls, flags); ext.push(ex[0], ex[1], ex[2], ex[3]); return pos.length/3 - 1; };
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    // a stretch of wall from p to q (outline anticlockwise: the outside is on the right), bays u0..u1 along it
    const wall = (px, py, qx, qy, base, lo, eave, fl, kind, u0, u1) => { const dx = qx - px, dy = qy - py, L = Math.hypot(dx, dy) || 1, nx = dy/L, nz = dx/L;
      quad(vert(px, base + lo, py, nx, 0, nz, u0, lo, eave, fl, kind), vert(qx, base + lo, qy, nx, 0, nz, u1, lo, eave, fl, kind),
           vert(qx, base + eave, qy, nx, 0, nz, u1, eave, eave, fl, kind), vert(px, base + eave, py, nx, 0, nz, u0, eave, eave, fl, kind)); };
    const roof = (rings, base, eave, fl) => { const outer = ringV2(rings[0], true), holes = rings.slice(1).map(r => ringV2(r, false)), all = outer.concat(...holes), v0 = pos.length/3;
      for (const p of all) vert(p.x, base + eave, p.y, 0, 1, 0, 0, eave, eave, fl, 0);
      for (const tr of THREE.ShapeUtils.triangulateShape(outer, holes)){ const A = all[tr[0]], B = all[tr[1]], Cc = all[tr[2]];
        const up = (B.x - A.x)*(Cc.y - A.y) - (B.y - A.y)*(Cc.x - A.x) > 0;      // anticlockwise seen from above
        up ? idx.push(v0 + tr[0], v0 + tr[1], v0 + tr[2]) : idx.push(v0 + tr[0], v0 + tr[2], v0 + tr[1]); } };
    // a box standing on (cx, cy), w along the unit vector (ax, ay), d across it, from y0 to y1 above the base
    const box = (cx, cy, ax, ay, w, d, base, y0, y1) => { const bx = -ay, by = ax, c = [[-w/2, -d/2], [w/2, -d/2], [w/2, d/2], [-w/2, d/2]].map(([s, r]) => [cx + ax*s + bx*r, cy + ay*s + by*r]);
      for (let i = 0; i < 4; i++){ const p = c[i], q = c[(i + 1) % 4]; wall(p[0], p[1], q[0], q[1], base, y0, y1, 3, 0, 0, 0); }
      const v0 = pos.length/3; for (const p of c) vert(p[0], base + y1, p[1], 0, 1, 0, 0, y1, y1, 3, 0); idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); };
    const begin = (role, b) => parts.push([pos.length/3, 0, role, b]), end = () => { const p = parts[parts.length - 1]; p[1] = pos.length/3 - p[0]; };

    // plain buildings: grey massing, no windows (class M, as the map greys whatever is outside its detailed area)
    t.b.forEach(([rings, h], i) => { const info = { wc:GREYS[i % 4], rc:'#a9a7a3', cls:'M', eave:h, p:{ t:'yes' }, pi:i + 7 };
      const c = centre(rings[0]), base = Gc(c[0], c[1]); bid = i + 11; cls = 4; flags = 0; ex = [0, 0, 0, 0];
      begin(0, info); for (const [ri, r] of rings.entries()){ const v = ringV2(r, ri === 0); for (let k = 0; k < v.length; k++){ const p = v[k], q = v[(k + 1) % v.length]; wall(p.x, p.y, q.x, q.y, base, -1, h, 3, 2, 0, 0); } } end();
      begin(1, info); roof(rings, base, h, 3); end(); });

    // the 9-storey slab block
    for (const [i, b] of t.p.entries()){
      const pal = C.index.palettes[b.pal] || C.index.palettes[0], floors = 9, eave = b.h, fl = Math.min(3.3, Math.max(2.6, (eave - PLINTH - ATTIC)/floors));
      const info = { wc:pal.wall, rc:'#8d8c88', cls:'M', eave, surv:!!pal.checked, p:{ t:'apartments', l:'9', a:b.a, id:b.id }, pi:i + 3, accent:pal.accent };
      const c = centre(b.r[0]), base = Gc(c[0], c[1]), outer = ringV2(b.r[0], true), n = outer.length; bid = 500 + i*13 + (c[0] | 0);
      // how deep the slab is, from its area and outline: walls not much longer than that are end walls and steps, the rest are the long fronts
      let area = 0, per = 0; for (let k = 0; k < n; k++){ const p = outer[k], q = outer[(k + 1) % n]; area += p.x*q.y - q.x*p.y; per += Math.hypot(q.x - p.x, q.y - p.y); } area = Math.abs(area)/2;
      const disc = per*per - 16*area, depth = disc > 0 ? (per - Math.sqrt(disc))/4 : Math.sqrt(area);
      // each entrance belongs to the wall it stands on
      const onWall = Array.from({ length:n }, () => []), ents = [];
      for (let e = 0; e + 1 < b.e.length; e += 2){ let best = -1, bd = 2.5, bt = 0; const ex0 = b.e[e], ey0 = b.e[e + 1];
        for (let k = 0; k < n; k++){ const p = outer[k], q = outer[(k + 1) % n], dx = q.x - p.x, dy = q.y - p.y, L2 = dx*dx + dy*dy || 1, tt = Math.min(1, Math.max(0, ((ex0 - p.x)*dx + (ey0 - p.y)*dy)/L2)), d = Math.hypot(p.x + dx*tt - ex0, p.y + dy*tt - ey0);
          if (d < bd){ bd = d; best = k; bt = tt; } }
        if (best >= 0) onWall[best].push(bt); }
      cls = CLS_SLAB; flags = 512;      // 512: smooth, no painted block joints
      begin(0, info);
      for (let k = 0; k < n; k++){ const p = outer[k], q = outer[(k + 1) % n], dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy); if (L < .05) continue;
        const nb = Math.max(1, Math.round(L/BAY)), long = L >= Math.max(1.35*depth, 18) || (onWall[k].length && L >= 9), type = new Array(nb).fill(long ? 0 : 3);
        if (long){
          const st = [...new Set(onWall[k].map(tt => Math.min(nb - 1, Math.floor(tt*nb))))].sort((a, z) => a - z);
          for (const s of st){ type[s] = 2; const tt = (s + .5)/nb; ents.push([p.x + dx*tt, p.y + dy*tt, dx/L, dy/L]); }
          if (st.length){      // the courtyard side: a pair of loggias half-way between one stairwell and the next (or the end of the wall), where there is room
            const marks = [-1, ...st, nb]; for (let m = 0; m + 1 < marks.length; m++){ const gap = marks[m + 1] - marks[m] - 1; if (gap >= 6){ const a = marks[m] + 1 + Math.floor((gap - 2)/2); type[a] = type[a + 1] = 1; } } }
          else if (nb >= 6) for (let a = 3 + Math.floor(((nb - 2) % 8)/2); a + 1 < nb - 1; a += 8) type[a] = type[a + 1] = 1;      // the other side: a stack of loggias two bays wide to every section
        }
        for (let a = 0; a < nb;){ let z = a; while (z < nb && type[z] === type[a]) z++;      // one quad for each run of bays of a kind
          ex = [0, type[a], (pal.band ? 1 : 0) + (pal.ends ? 2 : 0), floors];
          wall(p.x + dx*a/nb, p.y + dy*a/nb, p.x + dx*z/nb, p.y + dy*z/nb, base, -1, eave, fl, type[a] === 3 ? 2 : 1, a, z); a = z; } }
      for (const r of b.r.slice(1)){ const v = ringV2(r, false); ex = [0, 3, 0, floors]; for (let k = 0; k < v.length; k++){ const p = v[k], q = v[(k + 1) % v.length]; wall(p.x, p.y, q.x, q.y, base, -1, eave, fl, 2, 0, Math.hypot(q.x - p.x, q.y - p.y)/BAY); } }
      end();
      cls = 0; flags = 0; ex = [0, 0, 0, 0];
      begin(1, info); roof(b.r, base, eave, fl); end();
      // at every entrance: a concrete canopy over the door, and the lift's machine room on the roof above the stairwell
      begin(2, info); idx = extra;
      for (const [x, y, ax, ay] of ents){ const ox = ay, oy = -ax;      // out of the wall
        box(x + ox*.85, y + oy*.85, ax, ay, 3.3, 1.7, base, 2.5, 2.7); box(x + ox*1.6 + ax*1.5, y + oy*1.6 + ay*1.5, ax, ay, .16, .16, base, 0, 2.5); box(x + ox*1.6 - ax*1.5, y + oy*1.6 - ay*1.5, ax, ay, .16, .16, base, 0, 2.5);
        box(x - ox*Math.min(4.2, depth*.33), y - oy*Math.min(4.2, depth*.33), ax, ay, 3.4, Math.min(5, depth*.4), base, eave, eave + 2.5); }
      end(); idx = main;
    }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry(), nv = pos.length/3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(nor, v => Math.round(v*127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(nv*3).fill(200), 3, true));
    g.setAttribute('fac', new THREE.Float32BufferAttribute(fac, 4));
    g.setAttribute('aux', new THREE.BufferAttribute(Int16Array.from(aux), 2));
    g.setAttribute('sty', new THREE.BufferAttribute(Int16Array.from(sty), 2));
    g.setAttribute('ext', new THREE.BufferAttribute(Int8Array.from(ext), 4));
    g.setAttribute('ext2', new THREE.BufferAttribute(new Uint8Array(nv*4), 4, true));
    g.setAttribute('born', new THREE.BufferAttribute(new Int16Array(nv), 1));
    const ix = a => nv > 65535 ? new THREE.BufferAttribute(Uint32Array.from(a), 1) : new THREE.BufferAttribute(Uint16Array.from(a), 1);
    g.setIndex(ix(main)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, facadeMaterial()); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; m.userData.parts = parts; m.matrixAutoUpdate = false;
    C.stat.verts += nv; m.userData.nv = nv;
    if (extra.length){      // canopies and lift housings: the same vertices, their own triangles, and no shadows cast (in the painted look a wall turned from the sun is still
      // lit a little, so the shadow of a lift housing showed as a dark streak down the shaded front of its own block)
      const g2 = new THREE.BufferGeometry(); for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]); g2.setIndex(ix(extra)); g2.boundingSphere = g.boundingSphere.clone();
      const m2 = new THREE.Mesh(g2, facadeMaterial()); m2.receiveShadow = true; m2.raycast = () => {}; m2.matrixAutoUpdate = false; m2.userData.extraOf = m; m2.userData.small = true; m.userData.extra = m2; }
    return m;
  }
  function paint(m){ const col = m.geometry.attributes.color, e2 = m.geometry.attributes.ext2, ca = col.array, ea = e2.array;
    for (const [s, n, role, info] of m.userData.parts){ const k = colours(info), c = role === 1 ? k.roof : role === 2 ? k.wall.clone().multiplyScalar(.9) : k.wall, a = k.accent;
      const r = Math.round(Math.min(1, c.r)*255), gg = Math.round(Math.min(1, c.g)*255), bb = Math.round(Math.min(1, c.b)*255), ar = a ? Math.round(a.r*255) : r, ag = a ? Math.round(a.g*255) : gg, ab = a ? Math.round(a.b*255) : bb;
      for (let v = s; v < s + n; v++){ ca[v*3] = r; ca[v*3 + 1] = gg; ca[v*3 + 2] = bb; ea[v*4] = ar; ea[v*4 + 1] = ag; ea[v*4 + 2] = ab; } }
    col.needsUpdate = e2.needsUpdate = true; }

  /* ---------- one tile's streets, water and greenery: flat layers under the buildings, in the map's own ground materials ---------- */
  const ORDER = { g:-9, f:-8, w:-7.5, 3:-6, 2:-3, 1:-2, 0:-1 }, FLAT = { g:'green', f:'wood', w:'water', 3:'plaza', 2:'road_service', 1:'road_minor', 0:'road_major' };
  function flatMeshes(t){
    const out = [];
    const mesh = (pos, k) => { if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, flatMaterial(FLAT[k])); m.renderOrder = ORDER[k]; m.receiveShadow = true; m.raycast = () => {}; m.matrixAutoUpdate = false; m.userData.flat = FLAT[k]; m.userData.small = k === 2 || k === 3; out.push(m); };
    for (const k of ['g', 'f', 'w']){ const pos = [];
      for (const rings of t[k]){ if (rings[0].length < 6) continue; const outer = ringV2(rings[0], true), holes = rings.slice(1).map(r => ringV2(r, false)), all = outer.concat(...holes);
        for (const tr of THREE.ShapeUtils.triangulateShape(outer, holes)){ const A = all[tr[0]], B = all[tr[1]], Cc = all[tr[2]], up = (B.x - A.x)*(Cc.y - A.y) - (B.y - A.y)*(Cc.x - A.x) > 0;
          for (const v of up ? [A, B, Cc] : [A, Cc, B]) pos.push(v.x, Gc(v.x, v.y) + (k === 'w' ? -.02 : 0), -v.y); } }
      mesh(pos, k); }
    const roads = [[], [], [], []];
    for (const r of t.r){ const pos = roads[r[0]], w = r[1]/2, n = (r.length - 2)/2; if (n < 2) continue;
      // a ribbon with mitred corners: at every point of the line, its two edges
      const L = [], R = [];
      for (let i = 0; i < n; i++){ const x = r[2 + 2*i], y = r[3 + 2*i], a = i ? i - 1 : 0, z = i < n - 1 ? i + 1 : n - 1;
        let d0x = x - r[2 + 2*a], d0y = y - r[3 + 2*a], d1x = r[2 + 2*z] - x, d1y = r[3 + 2*z] - y; const l0 = Math.hypot(d0x, d0y), l1 = Math.hypot(d1x, d1y);
        if (l0 < 1e-6){ d0x = d1x; d0y = d1y; } else { d0x /= l0; d0y /= l0; } if (l1 < 1e-6){ d1x = d0x; d1y = d0y; } else { d1x /= l1; d1y /= l1; }
        let mx = -(d0y + d1y), my = d0x + d1x; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
        const k = Math.min(2.2, 1/Math.max(.35, mx*(-d0y) + my*d0x)), h = Gc(x, y);
        L.push([x + mx*w*k, h, -(y + my*w*k)]); R.push([x - mx*w*k, h, -(y - my*w*k)]); }
      for (let i = 0; i + 1 < n; i++) for (const v of [R[i], R[i + 1], L[i + 1], R[i], L[i + 1], L[i]]) pos.push(v[0], v[1], v[2]); }
    roads.forEach((pos, k) => mesh(pos, k));
    return out;
  }

  /* ---------- which tiles are needed, fetching and letting go ---------- */
  function want(tx, ty, R){ const S = C.index.tile, out = [];
    for (let ix = Math.floor((tx - R)/S); ix <= Math.floor((tx + R)/S); ix++) for (let iy = Math.floor((ty - R)/S); iy <= Math.floor((ty + R)/S); iy++){
      const k = ix + ',' + iy; if (!C.index.tiles[k]) continue; const d = Math.hypot((ix + .5)*S - tx, (iy + .5)*S - ty); if (d < R + S*.71) out.push([d, k, ix, iy]); }
    return out.sort((a, z) => a[0] - z[0]); }
  async function fetchTile(k, ix, iy){ const rec = { k, ix, iy, state:'loading', meshes:[] }; C.tiles.set(k, rec); loading++;
    try { rec.data = await (await fetch(`city/t_${ix}_${iy}.json`)).json(); rec.state = 'fetched'; queue.push(rec); } catch (e){ rec.state = 'failed'; } loading--; }
  function buildTile(rec){ const t = rec.data; rec.data = null; if (rec.state !== 'fetched') return;
    const bm = buildingMesh(t); if (bm){ paint(bm); rec.meshes.push(bm); if (bm.userData.extra) rec.meshes.push(bm.userData.extra); }
    rec.n = [t.b.length + t.p.length, t.p.length];
    rec.meshes.push(...flatMeshes(t)); for (const m of rec.meshes){ m.updateMatrix(); group.add(m); }
    rec.state = 'on'; C.stat.tiles++; C.stat.buildings += rec.n[0]; C.stat.slabs += rec.n[1]; onChange?.(); }
  function drop(rec){ for (const m of rec.meshes){ group.remove(m); m.geometry.dispose(); if (m.userData.nv) C.stat.verts -= m.userData.nv; }
    if (rec.state === 'on'){ C.stat.tiles--; C.stat.buildings -= rec.n[0]; C.stat.slabs -= rec.n[1]; } rec.state = 'gone'; C.tiles.delete(rec.k); onChange?.(); }

  let lastT = 0;
  C.tick = (camera, target, t) => {
    if (!C.ready) return;
    const d = camera.position.distanceTo(target); C.reach = Math.min(6500, Math.max(2400, 1900 + d*1.05));
    if (queue.length){ const rec = queue.shift(); if (C.tiles.get(rec.k) === rec) buildTile(rec); }      // one tile a frame, so the picture keeps moving
    if (t - lastT < 200) return; lastT = t;
    const tx = target.x, ty = -target.z, list = want(tx, ty, C.reach), keep = new Set(list.map(e => e[1]));
    for (const [, k, ix, iy] of list){ if (loading >= 4) break; if (!C.tiles.has(k)) fetchTile(k, ix, iy); }
    const S = C.index.tile, cx = camera.position.x, cy = -camera.position.z;
    for (const rec of [...C.tiles.values()]){ const dt = Math.hypot((rec.ix + .5)*S - tx, (rec.iy + .5)*S - ty);
      if (!keep.has(rec.k) && rec.state !== 'loading' && dt > C.reach*1.3 + S){ drop(rec); continue; }
      // from far off, drives, footways, door canopies and lift housings are a pixel or two: they are not drawn (the map does the same with its own small things)
      const near = Math.hypot((rec.ix + .5)*S - cx, (rec.iy + .5)*S - cy) < 3200 + S*.71; if (rec.state === 'on' && rec.near !== near){ rec.near = near; for (const m of rec.meshes) if (m.userData.small) m.visible = near; } }
  };
  // the look changed (style, season, colour mode): the same materials and colour rules as the centre
  C.restyle = () => { for (const rec of C.tiles.values()) for (const m of rec.meshes){ if (m.userData.parts){ m.material = facadeMaterial(); paint(m); } else if (m.userData.extraOf) m.material = facadeMaterial(); else m.material = flatMaterial(m.userData.flat); } };
  C.idle = () => C.ready && !loading && !queue.length;

  fetch('city/index.json').then(r => r.json()).then(ix => { C.index = ix; H0 = ix.ground; ground(); C.ready = true; }).catch(e => console.error('city: no index', e));
  return C;
}

function ringV2(r, ccw){ const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i], r[i + 1]));
  let a = 0; for (let i = 0, n = v.length; i < n; i++){ const j = (i + 1) % n; a += v[i].x*v[j].y - v[j].x*v[i].y; }
  if ((a > 0) !== ccw) v.reverse(); return v; }
function centre(r){ let x = 0, y = 0; for (let i = 0; i < r.length; i += 2){ x += r[i]; y += r[i + 1]; } return [x/(r.length/2), y/(r.length/2)]; }
