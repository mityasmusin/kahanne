/* The Svislač and other water: lowered water surface with an animated, reflective shader (painted wave strokes
   in the Painted style, ice floes in winter), granite embankment walls with coping and parapet, and bridges
   with decks, side beams, piers and railings. */
import * as THREE from 'three';
import { RINKS } from './life.js';

const LEVEL = -3.1;          // water surface below street level (the Svislač runs ~3 m under its embankments)
const NOISE = `
uniform sampler2D uNoiseT;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.-2.*f);       // the lattice comes from the shared noise texture (see index.html)
  vec4 t = texelFetch(uNoiseT, ivec2(i) & 511, 0);
  return mix(mix(t.x, t.y, f.x), mix(t.z, t.w, f.x), f.y); }
float fbm(vec2 p){ return .5*vn(p)+.3*vn(p*2.3)+.2*vn(p*5.1); }`;

function triangulate(rings, y, G){
  const pos = [];
  for (const r of rings){
    // a pond sits level at its lowest bank; the long river follows the valley, each bank point the same drop below its embankment
    let yr = y, long = false; if (G){ let lo = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i=0;i<r[0].length;i+=2){ const px = r[0][i], py = r[0][i+1]; lo = Math.min(lo, G(px, py)); x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
      yr = y + lo; long = Math.hypot(x1 - x0, y1 - y0) > 300; }
    const outer = [], holes = [];
    r.forEach((ring, k) => { const v = []; for (let i=0;i<ring.length;i+=2) v.push(new THREE.Vector2(ring[i], ring[i+1]));
      const ccw = THREE.ShapeUtils.area(v) > 0; if ((k === 0) !== ccw) v.reverse(); (k === 0 ? outer : holes).push(...(k === 0 ? v : [v])); });
    const all = outer.concat(...holes);
    for (const t of THREE.ShapeUtils.triangulateShape(outer, holes)) for (const k of [0,1,2]){ const v = all[t[k]]; pos.push(v.x, long ? y + G(v.x, v.y) : yr, -v.y); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i%3 === 1 ? 1 : 0), 3));
  return g;
}

function mergeGeos(list){ let n = 0; for (const g of list) n += g.toNonIndexed().attributes.position.count;
  const pos = new Float32Array(n*3), nor = new Float32Array(n*3); let o = 0;
  for (const g0 of list){ const g = g0.toNonIndexed(); pos.set(g.attributes.position.array, o*3); nor.set(g.attributes.normal.array, o*3); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos,3)); g.setAttribute('normal', new THREE.BufferAttribute(nor,3)); return g; }
export function buildRiver(ctx){
  const { D, P, G, snowy, U, sunDir } = ctx;
  const group = new THREE.Group(), out = { group };
  const water = (D.flat.water || []);
  if (!water.length) return out;

  /* --- water surface --- */
  const uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime:{ value:0 }, uDeep:{ value:new THREE.Color(0x1d3f52) }, uSky:{ value:new THREE.Color(0x6f9fd6) }, uHor:{ value:new THREE.Color(0xdce6ec) },
    uSun:{ value:new THREE.Vector3(-.55,.62,.56) }, uSunC:{ value:new THREE.Color(0xfff1dc) }, uPaint:{ value:0 }, uSnow:{ value:0 }, uNight:{ value:0 } }]);
  uni.uRink = { value:RINKS.map(([x, y, r]) => new THREE.Vector3(x, -y, r)) };      // the patches of ice swept clear for skating (see life.js)
  uni.uPaint = U.paint; uni.uSnow = U.snow; uni.uNight = U.dark || U.night; uni.uTime = U.time; uni.uNoiseT = U.noiseT;
  const mat = new THREE.ShaderMaterial({ uniforms:uni, fog:true, transparent:false,
    vertexShader:`varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vec3 transformed = position; vec4 w = modelMatrix*vec4(transformed, 1.); vW = w.xyz;
        vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform float uTime; uniform vec3 uDeep; uniform vec3 uSky; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunC;
      uniform float uPaint; uniform float uSnow; uniform float uNight; uniform vec3 uRink[3]; varying vec3 vW;
      #include <fog_pars_fragment>
      ${NOISE}
      float waves(vec2 p){ return fbm(p*.09 + vec2(uTime*.05, uTime*.03)) + .5*fbm(p*.31 - vec2(uTime*.11, -uTime*.07)); }
      void main(){
        vec2 p = vW.xz;
        float e = .6, h0 = waves(p), hx = waves(p + vec2(e, 0.)), hz = waves(p + vec2(0., e));
        vec3 n = normalize(vec3(-(hx - h0)*1.6, 1., -(hz - h0)*1.6));
        vec3 v = normalize(cameraPosition - vW);
        float dist = length(cameraPosition - vW);
        n = normalize(mix(n, vec3(0., 1., 0.), smoothstep(120., 700., dist)*.8));
        float fr = .04 + .96*pow(1. - max(dot(n, v), 0.), 5.);
        vec3 r = reflect(-v, n);
        vec3 sky = mix(uHor, uSky, pow(clamp(r.y, 0., 1.), .5));
        vec3 col = mix(uDeep*(.8 + .35*h0), sky*.85, clamp(fr*.9, 0., .7));
        col += uSunC * pow(max(dot(reflect(-normalize(uSun), n), v), 0.), 160.) * 2.2 * (1. - uNight);
        if (uPaint > .5) {
          // painted water: deep blue, dense short white wave strokes
          col = mix(vec3(.022,.06,.15), vec3(.045,.11,.24), vn(p*.04)) * (.9 + .2*h0);
          vec2 q = vec2(p.x*.22 + p.y*.1, p.y*1.05 - p.x*.16) + vec2(uTime*.15, 0.);
          vec2 cell = floor(q), f = fract(q);
          float rnd = h2(cell);
          float stroke = smoothstep(.18, .0, abs(f.y - .5 - (f.x - .5)*.25)) * step(.25, f.x) * step(f.x, .25 + .45*rnd) * step(.55, rnd);
          float sfade = 1. - smoothstep(250., 900., dist);
          col = mix(col, vec3(.85,.88,.9), stroke*.9*sfade);
        }
        // winter: the river is frozen over and snowed on, with the wind baring the ice here and there and a few dark leads of
        // open water left; and where children skate, the snow has been swept off into a low bank round the clear ice
        if (uSnow > .01) {
          float rk = 0., bank = 0., hold = 0., ring = 0.;
          for (int i = 0; i < 3; i++){ float d = length(p - uRink[i].xy) - uRink[i].z;
            rk = max(rk, 1. - smoothstep(-.5, .2, d)); bank = max(bank, 1. - smoothstep(.4, 2.6, d)); hold = max(hold, 1. - smoothstep(8., 26., d));
            ring = max(ring, (1. - smoothstep(-.5, .2, d))*smoothstep(.9, 1., sin((d + 5.*vn(p*.09 + float(i)*7.))*2.9))*smoothstep(.42, .6, vn(p*.23 + 3.))); }
          float ice = max(smoothstep(.31, .37, fbm(p*.025)), hold);
          vec3 snowC = mix(vec3(.80,.87,.93), vec3(.94,.96,.99), vn(p*.4));
          snowC = mix(snowC, vec3(.64,.76,.88), .7*smoothstep(.47, .6, fbm(p*.07 + 9.)));        // bare, wind-swept ice
          vec3 clearC = mix(vec3(.47,.63,.80), vec3(.62,.76,.89), vn(p*.17));
          clearC = mix(clearC, sky, clamp(fr*.9, 0., .4)) + .07*ring*(1. - smoothstep(50., 220., dist));      // glossy, and scored by skates
          vec3 iceC = mix(snowC, vec3(.97,.98,1.), bank);
          iceC = mix(iceC, clearC, rk);
          col = mix(col, iceC, uSnow*ice);
        }
        col *= mix(1., .45, uNight);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const wmesh = new THREE.Mesh(triangulate(water, LEVEL, G), mat); wmesh.renderOrder = -4; group.add(wmesh);
  out.water = wmesh; out.mat = mat;

  /* --- banks: the river and large ponds get granite walls (coping, granite posts, cast-iron railing, stair
     descents to the water); small ponds get natural grassy slopes --- */
  const wallPos = [], wallNor = [], copPos = [], copNor = [], grassPos = [], grassNor = [], railPos = [], railUv = [], railNor = [];
  const posts = [], stairs = [];
  const quad = (arr, nrm, a, b, c, d, n) => { for (const p of [a, b, c, a, c, d]){ arr.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); } };
  // where two water outlines overlap (a river reach drawn over a pond, say) the shared edge is open water, not a bank
  const inR = (r, x, y) => { let c = false; for (let i=0, j=r.length-2; i<r.length; j=i, i+=2) if ((r[i+1] > y) !== (r[j+1] > y) && x < (r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1]) + r[i]) c = !c; return c; };
  const wb = water.map(rs => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i=0;i<rs[0].length;i+=2){ x0 = Math.min(x0, rs[0][i]); x1 = Math.max(x1, rs[0][i]); y0 = Math.min(y0, rs[0][i+1]); y1 = Math.max(y1, rs[0][i+1]); } return [x0, y0, x1, y1]; });
  const otherWater = (self, x, y) => water.some((rs, k) => rs !== self && x > wb[k][0] && x < wb[k][2] && y > wb[k][1] && y < wb[k][3] && inR(rs[0], x, y) && !rs.slice(1).some(h => inR(h, x, y)));
  // the footprints of the bridge decks, and a bank edge cut into the stretches that lie under a deck and those that do not
  const decks = (D.bridges || []).flatMap(([w0, cls, c]) => { const hw = (w0 + (cls === 'path' ? 1 : 3.5))/2 + .4, list = [];
    for (let i=0;i<c.length-2;i+=2){ const L = Math.hypot(c[i+2]-c[i], c[i+3]-c[i+1]); if (L > .2) list.push([c[i], c[i+1], (c[i+2]-c[i])/L, (c[i+3]-c[i+1])/L, L, hw]); } return list; });
  const underDeck = (x, y) => decks.some(([x0, y0, ux, uy, L, hw]) => { const s2 = (x-x0)*ux + (y-y0)*uy; return s2 > -5 && s2 < L + 5 && Math.abs((y-y0)*ux - (x-x0)*uy) < hw; });
  const cutAtDecks = (a, b, L) => {
    const mx = (a.x + b.x)/2, my = (a.y + b.y)/2;
    if (!decks.some(([x0, y0, ux, uy, Ld, hw]) => Math.hypot(x0 + ux*Ld/2 - mx, y0 + uy*Ld/2 - my) < L/2 + Ld/2 + hw + 8)) return [[0, L, false]];
    const n = Math.max(1, Math.ceil(L/.5)), out = []; let d0 = 0, cur = null;
    for (let k=0;k<n;k++){ const t = (k + .5)/n, u = underDeck(a.x + (b.x-a.x)*t, a.y + (b.y-a.y)*t);
      if (cur === null) cur = u; else if (u !== cur){ const d = k/n*L; out.push([d0, d, cur]); d0 = d; cur = u; } }
    out.push([d0, L, cur]); return out;
  };
  let skipped = 0;
  for (const rings of water){
    const area = rings.reduce((s2, ring, k) => { const v = []; for (let i=0;i<ring.length;i+=2) v.push(new THREE.Vector2(ring[i], ring[i+1])); return s2 + (k ? -1 : 1)*Math.abs(THREE.ShapeUtils.area(v)); }, 0);
    const granite = area > 6000;
    for (const ring of rings){
      const v = []; for (let i=0;i<ring.length;i+=2) v.push(new THREE.Vector2(ring[i], ring[i+1]));
      if (Math.abs(THREE.ShapeUtils.area(v)) < 150) continue;
      const isOuter = ring === rings[0], ccw = THREE.ShapeUtils.area(v) > 0;
      if (isOuter !== ccw) v.reverse();
      let run = 0, nextStair = 70;
      for (let i=0;i<v.length;i++){
        const a = v[i], b = v[(i+1)%v.length], L = a.distanceTo(b); if (L < .3) continue;
        const a_ = a, b_ = b, L_ = L;
        const nIn = new THREE.Vector3(-(b.y - a.y)/L, 0, -(b.x - a.x)/L);    // scene normal pointing into the water
        const o = new THREE.Vector2(-(b.y - a.y)/L, (b.x - a.x)/L).multiplyScalar(-1);   // unit vector towards the bank
        { const mx = (a.x + b.x)/2 + o.x*1.5, my = (a.y + b.y)/2 + o.y*1.5; if (otherWater(rings, mx, my)){ skipped++; continue; } }
        if (!granite){
          // natural bank: grass sloping from the path level down to the water over ~5 m
          const a2 = a.clone().addScaledVector(o, 5), b2 = b.clone().addScaledVector(o, 5);
          const up = new THREE.Vector3(nIn.x*.5, 1, nIn.z*.5).normalize();
          quad(grassPos, grassNor, P(a.x, a.y, LEVEL - .3), P(b.x, b.y, LEVEL - .3), P(b2.x, b2.y, .02), P(a2.x, a2.y, .02), up);
          continue;
        }
        // under a bridge the bank is only a wall below the deck: its coping, posts and railing would otherwise run straight across the roadway
        for (const [d0, d1, under] of cutAtDecks(a_, b_, L_)){
          const a = a_.clone().lerp(b_, d0/L_), b = a_.clone().lerp(b_, d1/L_), L = d1 - d0;
          if (under){ quad(wallPos, wallNor, P(a.x, a.y, LEVEL - .6), P(b.x, b.y, LEVEL - .6), P(b.x, b.y, -1.15), P(a.x, a.y, -1.15), nIn); run += L; continue; }
          quad(wallPos, wallNor, P(a.x, a.y, LEVEL - .6), P(b.x, b.y, LEVEL - .6), P(b.x, b.y, .3), P(a.x, a.y, .3), nIn);
          // coping slab, slightly proud of the wall face, then a low granite plinth carrying the railing
          const a0 = a.clone().addScaledVector(o, -.12), b0 = b.clone().addScaledVector(o, -.12);
          const a2 = a.clone().addScaledVector(o, .7), b2 = b.clone().addScaledVector(o, .7);
          quad(copPos, copNor, P(a0.x, a0.y, .12), P(b0.x, b0.y, .12), P(b0.x, b0.y, .45), P(a0.x, a0.y, .45), nIn);
          quad(copPos, copNor, P(a0.x, a0.y, .45), P(b0.x, b0.y, .45), P(b2.x, b2.y, .45), P(a2.x, a2.y, .45), new THREE.Vector3(0,1,0));
          quad(copPos, copNor, P(b2.x, b2.y, .02), P(a2.x, a2.y, .02), P(a2.x, a2.y, .45), P(b2.x, b2.y, .45), nIn.clone().negate());
          // cast-iron railing between granite posts every ~3.6 m
          const am = a.clone().addScaledVector(o, .3), bm = b.clone().addScaledVector(o, .3), u = L/2.2;
          for (const [p, t] of [[P(am.x, am.y, .45),[0,0]],[P(bm.x, bm.y, .45),[u,0]],[P(bm.x, bm.y, 1.4),[u,1]],[P(am.x, am.y, .45),[0,0]],[P(bm.x, bm.y, 1.4),[u,1]],[P(am.x, am.y, 1.4),[0,1]]]){ railPos.push(p.x, p.y, p.z); railUv.push(...t); railNor.push(nIn.x, 0, nIn.z); }
          for (let d = (run % 3.6 ? 3.6 - run % 3.6 : 0); d < L; d += 3.6){ const c = am.clone().lerp(bm, d/L); posts.push([c.x, c.y, Math.atan2(b.y - a.y, b.x - a.x)]); }
          // a flight of steps down to a landing at the water every ~140 m of straight-ish wall
          if (run + L > nextStair && L > 14){
            const t0 = Math.max(0, nextStair - run) / L, c = a.clone().lerp(b, Math.min(.85, Math.max(.15, t0)));
            stairs.push([c.x, c.y, Math.atan2(b.y - a.y, b.x - a.x), o.x, o.y]); nextStair = run + L + 140;
          }
          run += L;
        }
      }
    }
  }
  const mk = (pos, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
  const graniteMat = (base) => { const m = new THREE.MeshStandardMaterial({ color:base, roughness:.85 });
    m.customProgramCacheKey = () => 'granite';
    m.onBeforeCompile = sh => { sh.uniforms.uSnow = U.snow; sh.uniforms.uNoiseT = U.noiseT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; uniform float uSnow;' + NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float rowH = .62; float row = floor(vGW.y/rowH);
          float along = (vGW.x + vGW.z)*.9 + mod(row, 2.)*.6;
          vec2 q = vec2(along, vGW.y/rowH), f = fract(q), w = fwidth(q);
          float j = max(1.-smoothstep(0., w.x*1.3+.03, min(f.x, 1.-f.x)), 1.-smoothstep(0., w.y*1.3+.05, min(f.y, 1.-f.y)));
          diffuseColor.rgb *= (1. - .25*j) * (.88 + .24*h2(floor(q)));
          diffuseColor.rgb *= mix(.55, 1., smoothstep(${(LEVEL + .15).toFixed(2)}, ${(LEVEL + .9).toFixed(2)}, vGW.y));   // damp band at the waterline`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.95,.99), uSnow*smoothstep(.5,.9,wn.y)*.9);`); };
    return m; };
  const walls = new THREE.Mesh(mk(wallPos, wallNor), graniteMat(0x93877d)); walls.receiveShadow = walls.castShadow = true; group.add(walls);
  const coping = new THREE.Mesh(mk(copPos, copNor), graniteMat(0x7c726b)); coping.receiveShadow = coping.castShadow = true; group.add(coping);
  out.walls = walls; out.coping = coping; out.skipped = skipped;
  if (grassPos.length){
    const gm = snowy(new THREE.MeshLambertMaterial({ color:0x6f8f45 }), 1); gm.customProgramCacheKey = () => 'bank-grass';
    const gr = new THREE.Mesh(mk(grassPos, grassNor), gm); gr.receiveShadow = true; group.add(gr); out.grass = gr;
  }
  if (railPos.length){
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(railPos,3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(railUv,2)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(railNor,3));
    const rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color:0x1e1d1c, map:ctx.fenceTex, alphaTest:.5, side:THREE.DoubleSide })); rm.castShadow = true; group.add(rm);
  }
  const Mx = new THREE.Matrix4(), qx = new THREE.Quaternion(), sx = new THREE.Vector3(1,1,1), Y = new THREE.Vector3(0,1,0);
  if (posts.length){
    const pg = new THREE.BoxGeometry(.5, 1.15, .5); pg.translate(0, .45 + .575, 0);
    const im = new THREE.InstancedMesh(pg, graniteMat(0x7a706a), posts.length);
    posts.forEach(([x, y, a], i) => { qx.setFromAxisAngle(Y, a); Mx.compose(P(x, y, 0), qx, sx); im.setMatrixAt(i, Mx); });
    im.castShadow = true; group.add(im);
  }
  if (stairs.length){
    // steps run along the wall face, from street level down to a landing just above the water
    const parts = [];
    const n = 12, rise = (0 - (LEVEL + .35)) / n;
    for (let k=0;k<n;k++){ const g = new THREE.BoxGeometry(.9, .12 + k*0 + .0, 2.2); g.translate(-6 + k*.9 + .45, -(k+1)*rise + .06, -1.3); parts.push(g); }
    const land = new THREE.BoxGeometry(5, .35, 2.6); land.translate(6.2, LEVEL + .35 - .175, -1.3); parts.push(land);
    const side = new THREE.BoxGeometry(17, .25, .3); side.translate(1.5, LEVEL + .5, -2.75); parts.push(side);
    const sg = mergeGeos(parts);
    const im = new THREE.InstancedMesh(sg, graniteMat(0x948a82), stairs.length);
    stairs.forEach(([x, y, a, ox, oy], i) => { qx.setFromAxisAngle(Y, a); Mx.compose(P(x, y, 0), qx, sx); im.setMatrixAt(i, Mx); });
    im.castShadow = im.receiveShadow = true; group.add(im); out.stairs = im;
  }

  /* --- bridges: deck slab with fascia, piers in the water, railings --- */
  const deck = [], deckN = [], piers = [];
  const rpos = [], ruv = [], rnor = [];
  for (const [w0, cls, c] of D.bridges || []){
    const w = w0 + (cls === 'path' ? 1 : 3.5);
    for (let i=0;i<c.length-2;i+=2){
      const x0 = c[i], y0 = c[i+1], x1 = c[i+2], y1 = c[i+3], L = Math.hypot(x1-x0, y1-y0); if (L < .2) continue;
      const ox = -(y1-y0)/L*w/2, oy = (x1-x0)/L*w/2, n1 = new THREE.Vector3(-(y1-y0)/L, 0, -(x1-x0)/L);
      const A = (s, z) => P(x0 + ox*s, y0 + oy*s, z), B = (s, z) => P(x1 + ox*s, y1 + oy*s, z);
      quad(deck, deckN, A(1,-1.1), B(1,-1.1), B(1,.08), A(1,.08), n1.clone().negate().multiplyScalar(-1));
      quad(deck, deckN, B(-1,-1.1), A(-1,-1.1), A(-1,.08), B(-1,.08), n1.clone().negate());
      quad(deck, deckN, A(-1,-1.1), B(-1,-1.1), B(1,-1.1), A(1,-1.1), new THREE.Vector3(0,-1,0));
      // railings on both edges (wrought iron, as on the Minsk bridges in the paintings)
      for (const s of [1, -1]){ const a = A(s, .08), b = B(s, .08), a2 = A(s, 1.15), b2 = B(s, 1.15), u = L/2.2;
        for (const [p, t] of [[a,[0,0]],[b,[u,0]],[b2,[u,1]],[a,[0,0]],[b2,[u,1]],[a2,[0,1]]]){ rpos.push(p.x, p.y, p.z); ruv.push(...t); rnor.push(n1.x*s, 0, n1.z*s); } }
      // a pier every ~22 m
      const nP = Math.floor(L / 22);
      for (let k=1;k<=nP;k++){ const t = k/(nP+1); piers.push([x0 + (x1-x0)*t, y0 + (y1-y0)*t, Math.atan2(y1-y0, x1-x0), w]); }
    }
  }
  if (deck.length){
    const dm = new THREE.Mesh(mk(deck, deckN), graniteMat(0x8a837d)); dm.castShadow = dm.receiveShadow = true; group.add(dm); out.deck = dm;
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rpos,3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv,2)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(rnor,3));
    const rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color:0x1e1d1c, map:ctx.fenceTex, alphaTest:.5, side:THREE.DoubleSide })); rm.castShadow = true; group.add(rm);
    if (piers.length){
      const pg = new THREE.BoxGeometry(1.6, 1, 1); pg.translate(0, .5, 0);
      const im = new THREE.InstancedMesh(pg, graniteMat(0x7f7771), piers.length);
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      piers.forEach(([x, y, a, w], i) => { q.setFromAxisAngle(new THREE.Vector3(0,1,0), a); M.compose(P(x, y, LEVEL - .6), q, s.set(1.6, -LEVEL - .5, w*.9)); im.setMatrixAt(i, M); });
      im.castShadow = true; group.add(im);
    }
  }
  return out;
}

export function styleRiver(out, S){
  if (!out.mat) return;
  const u = out.mat.uniforms;
  u.uDeep.value.set(S.night ? 0x0a1724 : S.paint ? 0x1d3f5c : 0x1d3f52);
  u.uSky.value.set(S.sky[0]); u.uHor.value.set(S.sky[1]);
  u.uSunC.value.set(S.sun[1]);
}
