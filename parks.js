/* Park furniture the map data does not carry: stone edging along park paths, clipped shrubs and round flower beds
   on the lawns beside them. Positions are generated (evenly along the paths, always on grass), not surveyed. */
import * as THREE from 'three';

const polys = list => (list || []).map(p => Array.isArray(p[0]) ? p : [p]).filter(p => p[0].length >= 6);
const bbox = v => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i=0;i<v.length;i+=2){ a = Math.min(a, v[i]); c = Math.max(c, v[i]); b = Math.min(b, v[i+1]); d = Math.max(d, v[i+1]); } return [a, b, c, d]; };
const inRing = (v, x, y) => { let c = false; for (let i=0, j=v.length-2; i<v.length; j=i, i+=2) if ((v[i+1] > y) !== (v[j+1] > y) && x < (v[j]-v[i])*(y-v[i+1])/(v[j+1]-v[i+1]) + v[i]) c = !c; return c; };
const hash = i => ((Math.imul(i, 2654435761))>>>0)/4294967296;

function merged(list){
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [g0, color] of list){ const g = g0.index ? g0.toNonIndexed() : g0; c.set(color);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i=0;i<g.attributes.position.count;i++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function bedGeometry(){           // unit radius: stone rim, soil, a low green mound and rings of blossoms
  const L = [], cyl = (r0, r1, h, y, c, seg=20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(0, y + h/2, 0); L.push([g, c]); };
  cyl(1.08, 1.08, .16, 0, 0xd9d3c4); cyl(1, .97, .2, 0, 0x5b4633);
  const m = new THREE.SphereGeometry(.9, 14, 5, 0, Math.PI*2, 0, Math.PI/2); m.scale(1, .28, 1); m.translate(0, .18, 0); L.push([m, 0x4f8f3c]);
  const cols = [[.84, 0xd9473b, 16], [.6, 0xf2c53d, 12], [.36, 0xf4f1ea, 8], [.12, 0x9a56b4, 3]];
  for (const [r, c, n] of cols) for (let i=0;i<n;i++){ const a = i/n*Math.PI*2 + r*5, b = new THREE.SphereGeometry(.1, 6, 4); b.scale(1, .7, 1);
    b.translate(Math.cos(a)*r, .2 + .25*Math.sqrt(Math.max(0, 1 - r*r)) + .03, Math.sin(a)*r); L.push([b, c]); }
  return merged(L);
}
function shrubGeometry(){          // unit bush: three overlapping clipped mounds
  const L = [];
  for (const [x, z, r, h] of [[0, 0, .62, .9], [.5, .18, .46, .7], [-.42, .26, .42, .62], [.1, -.44, .44, .66]]){ const g = new THREE.SphereGeometry(r, 9, 6); g.scale(1, h/r*.62, 1); g.translate(x, h*.5, z); L.push([g, 0xffffff]); }
  return merged(L);
}

export function buildParks(ctx){
  const { D, P, snowy, inFocus } = ctx, group = new THREE.Group();
  const pathP = polys(D.flat.road_path), paths = pathP.flat();
  const greens = polys(D.flat.green).concat(polys(D.flat.wood)), gb = greens.map(p => bbox(p[0]));
  const hard = pathP.concat(polys(D.flat.plaza), polys(D.flat.sidewalk)), hb = hard.map(p => bbox(p[0]));
  const within = (list, boxes, x, y) => { for (let i=0;i<list.length;i++){ const b = boxes[i]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; const p = list[i]; if (inRing(p[0], x, y) && !p.slice(1).some(h => inRing(h, x, y))) return true; } return false; };
  // --- light stone edging along every park path
  const pos = [], W = .13;
  const beds = [], shrubs = []; let k = 0;
  let acc = 5;
  for (const v of paths){
    for (let i=0, j=v.length-2; i<v.length; j=i, i+=2){ const ax = v[j], ay = v[j+1], bx = v[i], by = v[i+1], dx = bx-ax, dy = by-ay, L = Math.hypot(dx, dy); if (L < .6) continue;
      if (!inFocus((ax+bx)/2, (ay+by)/2, 5)) continue;
      const nx = -dy/L*W, ny = dx/L*W, q = [[ax-nx, ay-ny], [bx-nx, by-ny], [bx+nx, by+ny], [ax+nx, ay+ny]].map(([x, y]) => P(x, y, .07));
      for (const t of [0,1,2,0,2,3,0,2,1,0,3,2]) pos.push(q[t].x, q[t].y, q[t].z);
      // planting spots every 20 m or so, a couple of metres onto the grass on either side
      acc += L; if (acc < 10) continue; acc = 0; k++;
      const mx = (ax+bx)/2, my = (ay+by)/2, ux = -dy/L, uy = dx/L, r = hash(k*7 + 3); if (r > .9) continue;
      for (const s of [1, -1]){ const off = r < .26 ? 3.1 : 2.3, x = mx + ux*s*off, y = my + uy*s*off;
        if (!within(greens, gb, x, y) || within(hard, hb, x, y) || within(hard, hb, x + ux*s*1.6, y + uy*s*1.6)) continue;
        if (r < .26) beds.push([x, y, 1.35 + hash(k*13)*.7]); else shrubs.push([x, y, 1.1 + hash(k*17 + s)*.8, hash(k*5 + s)*6.28, hash(k*29 + s)]);
        break; } } }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); eg.computeVertexNormals();
  const edge = new THREE.Mesh(eg, new THREE.MeshLambertMaterial({ color:0xe6e0d0 })); edge.receiveShadow = true; group.add(edge);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), Y = new THREE.Vector3(0,1,0), c = new THREE.Color();
  // --- flower beds
  const bedIM = new THREE.InstancedMesh(bedGeometry(), new THREE.MeshLambertMaterial({ vertexColors:true }), Math.max(1, beds.length));
  beds.forEach(([x, y, r], i) => { q.setFromAxisAngle(Y, hash(i*3)*6.28); M.compose(P(x, y, .02), q, s.set(r, r, r)); bedIM.setMatrixAt(i, M); });
  bedIM.count = beds.length; bedIM.receiveShadow = true; group.add(bedIM);
  // --- shrubs: green in leaf, snow-capped twiggy brown in winter
  const shrubIM = new THREE.InstancedMesh(shrubGeometry(), snowy(new THREE.MeshLambertMaterial({ vertexColors:true }), .85), Math.max(1, shrubs.length));
  shrubs.forEach(([x, y, r, a], i) => { q.setFromAxisAngle(Y, a); M.compose(P(x, y, 0), q, s.set(r, r*.95, r)); shrubIM.setMatrixAt(i, M); });
  shrubIM.count = shrubs.length; shrubIM.castShadow = true; group.add(shrubIM);
  const tones = { leaf:[0x4c8a3a, 0x5a9a42, 0x437c36, 0x6aa548, 0x3f7a40], autumn:[0xc98a2e, 0x9a9a3c, 0xb5562c, 0x6f8a3a, 0xd9a83a], bare:[0x6b5a48, 0x75634f] };
  return { group, counts:{ beds:beds.length, shrubs:shrubs.length },
    setSeason(season, style){ const winter = season === 'winter', pal = style.paper ? [0xdedfd8] : winter ? tones.bare : season === 'autumn' ? tones.autumn : tones.leaf;
      shrubs.forEach((sh, i) => shrubIM.setColorAt(i, c.set(pal[Math.floor(sh[4]*pal.length)]).multiplyScalar(style.night ? .4 : 1))); if (shrubIM.instanceColor) shrubIM.instanceColor.needsUpdate = true;
      bedIM.visible = (season === 'spring' || season === 'summer') && !style.paper; edge.material.color.set(style.paper ? 0xf4f3f0 : style.night ? 0x55565c : 0xe6e0d0); } };
}
