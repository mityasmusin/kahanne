/* Monuments and small landscape elements: the Victory Monument, statues, busts, obelisks, the T-34 tank,
   fountains, Minsk street lamps (modern, retro cast-iron, park), trolleybus wires, stop shelters, benches, flagpoles, wrought-iron fences and walls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BRONZE = 0x5a5f4c, GRANITE = 0x7d7672, GRANITE_DARK = 0x4f4846, GOLD = 0xd9a93a;

function addBox(list, w, h, d, x, y, z, color, ry=0){ const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h/2, 0); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push([g, color]); }
function addCyl(list, r0, r1, h, x, y, z, color, seg=12){ const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(x, y + h/2, z); list.push([g, color]); }
function merged(list){
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [g0, color] of list){ const g = g0.index ? g0.toNonIndexed() : g0; c.set(color);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i=0;i<g.attributes.position.count;i++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function star(rOut, rIn, depth){
  const s = new THREE.Shape();
  for (let i=0;i<10;i++){ const a = Math.PI/2 + i*Math.PI/5, r = i % 2 ? rIn : rOut; const x = Math.cos(a)*r, y = Math.sin(a)*r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled:false }); g.translate(0, 0, -depth/2); return g;
}
function figure(h){            // standing bronze figure: legs, coat, arms, shoulders and head, in proportion
  const k = h/1.8, parts = [];
  const cap = (r, len, x, y, z, rz=0, rx=0) => { const c = new THREE.CapsuleGeometry(r*k, len*k, 3, 8); c.rotateZ(rz); c.rotateX(rx); c.translate(x*k, y*k, z*k); parts.push(c.toNonIndexed()); };
  cap(.075, .62, -.1, .42, 0, .03); cap(.075, .62, .1, .42, .04, -.03);            // legs, one a little forward
  const coat = new THREE.CylinderGeometry(.17*k, .24*k, .72*k, 10); coat.translate(0, 1.0*k, 0); parts.push(coat.toNonIndexed());   // coat skirt
  const chest = new THREE.CylinderGeometry(.2*k, .17*k, .5*k, 10); chest.scale(1, 1, .7); chest.translate(0, 1.5*k, 0); parts.push(chest.toNonIndexed());
  const sh = new THREE.SphereGeometry(.21*k, 10, 5, 0, Math.PI*2, 0, Math.PI/2); sh.scale(1.1, .45, .75); sh.translate(0, 1.74*k, 0); parts.push(sh.toNonIndexed());
  cap(.06, .52, -.26, 1.43, 0, .12); cap(.06, .5, .25, 1.45, .06, -.25, -.25);     // arms, one bent forward
  const neck = new THREE.CylinderGeometry(.055*k, .06*k, .1*k, 8); neck.translate(0, 1.8*k, 0); parts.push(neck.toNonIndexed());
  const head = new THREE.SphereGeometry(.105*k, 10, 8); head.scale(.9, 1.1, 1); head.translate(0, 1.93*k, .01*k); parts.push(head.toNonIndexed());
  for (const p of parts) p.deleteAttribute('uv');
  const g = mergeGeometries(parts); g.translate(0, .02, 0); return g;
}

/* the Victory Monument, Minsk (1954): stepped granite podium with bronze reliefs, 38 m tapering obelisk,
   bronze band and gilded Order of Victory on top, eternal flame in front */
function victoryMonument(){
  const L = [];
  for (let i=0;i<3;i++) addBox(L, 26 - i*3, .45, 26 - i*3, 0, i*.45, 0, GRANITE);
  addBox(L, 11.5, 1.2, 11.5, 0, 1.35, 0, GRANITE_DARK);
  addBox(L, 9.5, 4.8, 9.5, 0, 2.55, 0, GRANITE);
  for (const [x, z, ry] of [[0, 4.8, 0], [0, -4.8, 0], [4.8, 0, Math.PI/2], [-4.8, 0, Math.PI/2]]) addBox(L, 7.4, 3.2, .3, x, 3.3, z, BRONZE, ry);   // relief panels
  addBox(L, 10.2, .6, 10.2, 0, 7.35, 0, GRANITE_DARK);
  // tapering square shaft
  const shaft = new THREE.CylinderGeometry(1.15*Math.SQRT2, 2.4*Math.SQRT2, 28.5, 4, 1); shaft.rotateY(Math.PI/4); shaft.translate(0, 7.95 + 14.25, 0); L.push([shaft, 0x8a8480]);
  addCyl(L, 1.55*Math.SQRT2, 1.5*Math.SQRT2, 1.1, 0, 31.6, 0, BRONZE, 4);   // bronze band with wreath
  L[L.length-1][0].rotateY(Math.PI/4);
  const top = new THREE.CylinderGeometry(.5, 1.15*Math.SQRT2, 2.6, 4, 1); top.rotateY(Math.PI/4); top.translate(0, 32.7 + 1.3, 0); L.push([top, 0x8a8480]);
  const s1 = star(2.1, .9, .45); s1.translate(0, 37.2, 0); L.push([s1, GOLD]);
  const s2 = star(2.1, .9, .45); s2.rotateY(Math.PI/2); s2.translate(0, 37.2, 0); L.push([s2, GOLD]);
  // eternal flame bowl in front (towards the avenue side, +z local)
  addCyl(L, 1.4, 1.1, .6, 0, 1.35, 9.5, BRONZE, 16);
  return merged(L);
}
function statueModel(kind){
  const L = [];
  if (kind === 'bust'){
    addBox(L, 1.1, 2.4, 1.1, 0, 0, 0, GRANITE);
    const sh = new THREE.SphereGeometry(.42, 10, 6, 0, Math.PI*2, 0, Math.PI/2); sh.scale(1.3, 1, .8); sh.translate(0, 2.4, 0); L.push([sh, BRONZE]);
    const head = new THREE.SphereGeometry(.26, 10, 8); head.translate(0, 3.05, 0); L.push([head, BRONZE]);
    addCyl(L, .12, .12, .3, 0, 2.62, 0, BRONZE, 8);
  } else if (kind === 'tank'){
    addBox(L, 8, 2.6, 4, 0, 0, 0, GRANITE);
    addBox(L, 6.1, 1.1, 3, 0, 2.6, 0, 0x4b5a3c);
    addBox(L, 6.4, .7, 3.3, 0, 2.45, 0, 0x3a4530);
    addCyl(L, 1.15, 1.0, .8, -.4, 3.7, 0, 0x4b5a3c, 10);
    const gun = new THREE.CylinderGeometry(.09, .11, 3.6, 8); gun.rotateZ(Math.PI/2); gun.translate(2.1, 4.1, 0); L.push([gun, 0x4b5a3c]);
  } else if (kind === 'urn'){
    // Victory Square: granite blocks holding urns with soil from the hero cities, a name plate on each
    addBox(L, 1.3, .2, 1.3, 0, 0, 0, GRANITE_DARK);
    addBox(L, 1.0, 1.1, 1.0, 0, .2, 0, GRANITE);
    addBox(L, .7, .32, .04, 0, .65, .52, BRONZE);
    addCyl(L, .3, .22, .35, 0, 1.3, 0, BRONZE, 10); addCyl(L, .34, .34, .05, 0, 1.62, 0, BRONZE, 10);
  } else if (kind === 'post'){
    addCyl(L, .07, .07, 1, 0, 0, 0, 0x8d9296, 6);
  } else if (kind === 'obelisk'){
    addBox(L, 3, .8, 3, 0, 0, 0, GRANITE_DARK);
    const sh = new THREE.CylinderGeometry(.35*Math.SQRT2, .9*Math.SQRT2, 8, 4, 1); sh.rotateY(Math.PI/4); sh.translate(0, 4.8, 0); L.push([sh, GRANITE]);
  } else {
    addBox(L, 2.4, .5, 2.4, 0, 0, 0, GRANITE_DARK);
    addBox(L, 1.8, 2.6, 1.8, 0, .5, 0, GRANITE);
    const f = figure(3.4); f.translate(0, 3.1, 0); L.push([f, BRONZE]);
  }
  return merged(L);
}
/* Street lighting as on the Minsk streets:
   0 modern single: light-grey tapered steel pole (~10 m) with one swan-neck arm and a flat LED head
   1 modern double: the same with arms over both sides (medians of wide roads)
   2 retro (Independence Avenue, Independence Square – Kazlova St.): dark cast-iron column with a moulded base,
     collar rings and two scrolled brackets carrying lanterns
   3 park lantern: low black post with a lantern head
   Each geometry is built with its arm(s) along +x; lamp heads are returned for the night glow. */
const LAMP_HEADS = [[[2.1, 9.55]], [[2.1, 9.55], [-2.1, 9.55]], [[1.25, 8.15], [-1.25, 8.15]], [[0, 3.9]]];
function lampGeometry(type){
  const L = [];
  if (type === 0 || type === 1){
    const G = 0xb4b8bb;
    addCyl(L, .13, .07, 10, 0, 0, 0, G, 8); addCyl(L, .2, .19, .35, 0, 0, 0, 0x9ea2a5, 8);
    for (const sgn of (type ? [1, -1] : [1])){
      const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 9.2, 0), new THREE.Vector3(0, 10.1, 0), new THREE.Vector3(sgn*.9, 9.95, 0), new THREE.Vector3(sgn*1.85, 9.7, 0));
      L.push([new THREE.TubeGeometry(curve, 6, .05, 5, false), G]);
      const head = new THREE.BoxGeometry(.75, .12, .32); head.rotateZ(sgn*-.08); head.translate(sgn*2.15, 9.62, 0); L.push([head, 0x8d9194]);
      const lens = new THREE.BoxGeometry(.6, .02, .24); lens.translate(sgn*2.15, 9.55, 0); L.push([lens, 0xf3efe2]);
    }
  } else if (type === 2){
    const C = 0x2d3133, D = 0x23272a;
    addCyl(L, .42, .36, .25, 0, 0, 0, D, 8); addCyl(L, .34, .3, 1.0, 0, .25, 0, C, 8);           // moulded base
    addCyl(L, .36, .36, .1, 0, 1.25, 0, D, 8); addCyl(L, .25, .22, .35, 0, 1.35, 0, C, 8);
    addCyl(L, .17, .11, 5.6, 0, 1.7, 0, C, 10);                                                     // fluted shaft
    for (const y of [3.2, 5.0, 7.3]) addCyl(L, .19, .19, .08, 0, y, 0, D, 10);                       // collar rings
    addCyl(L, .12, .1, .8, 0, 7.3, 0, C, 8); addCyl(L, .06, .02, .7, 0, 8.1, 0, D, 6);               // capital and finial
    for (const sgn of [1, -1]){
      const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 7.5, 0), new THREE.Vector3(sgn*.5, 7.45, 0), new THREE.Vector3(sgn*1.0, 8.2, 0), new THREE.Vector3(sgn*1.25, 8.6, 0));
      L.push([new THREE.TubeGeometry(curve, 6, .045, 5, false), C]);
      const scroll = new THREE.TorusGeometry(.16, .03, 4, 10); scroll.translate(sgn*.45, 7.75, 0); L.push([scroll, C]);
      addCyl(L, .2, .24, .55, sgn*1.25, 7.85, 0, 0xfff1c9, 6);                                     // lantern glass
      addCyl(L, .27, .05, .25, sgn*1.25, 8.4, 0, D, 6);                                             // lantern cap
      addCyl(L, .1, .17, .14, sgn*1.25, 7.72, 0, D, 6);
    }
  } else {
    addCyl(L, .12, .07, 3.4, 0, 0, 0, 0x1f2224, 8); addCyl(L, .17, .15, .4, 0, 0, 0, 0x1f2224, 8);
    addCyl(L, .17, .2, .45, 0, 3.6, 0, 0xfff1c9, 6); addCyl(L, .25, .04, .22, 0, 4.05, 0, 0x1f2224, 6); addCyl(L, .08, .12, .1, 0, 3.5, 0, 0x1f2224, 6);
  }
  return merged(L);
}
function benchGeometry(){
  const L = [];
  addBox(L, 1.8, .06, .45, 0, .45, 0, 0x7a5a3c);
  addBox(L, 1.8, .45, .05, 0, .55, -.22, 0x7a5a3c);
  for (const x of [-.75, .75]){ addBox(L, .06, .45, .45, x, 0, 0, 0x2b2b2b); addBox(L, .06, .5, .05, x, .5, -.22, 0x2b2b2b); }
  return merged(L);
}

function metroGeometry(){            // stair opening with granite parapets on three sides, steps going down
  const L = [], W = 3.4, Ln = 7.5;
  addBox(L, .4, 1.05, Ln, -W/2, 0, 0, GRANITE); addBox(L, .4, 1.05, Ln, W/2, 0, 0, GRANITE);
  addBox(L, W + .4, 1.05, .4, 0, 0, -Ln/2, GRANITE);
  addBox(L, .55, .12, Ln + .1, -W/2, 1.05, 0, GRANITE_DARK); addBox(L, .55, .12, Ln + .1, W/2, 1.05, 0, GRANITE_DARK);
  addBox(L, W + .5, .12, .55, 0, 1.05, -Ln/2, GRANITE_DARK);
  // the ground does not hide what is below it, so the well is shown as a dark opening with the first treads at its mouth
  for (let k=0;k<3;k++) addBox(L, W - .4, .05, .45, 0, .035 + k*.0, Ln/2 - .3 - k*.5, [0xa8a29a, 0x8c8780, 0x6f6b66][k]);
  // handrails
  addBox(L, .05, .05, Ln, -W/2 + .35, .85, 0, 0x2b2b2b); addBox(L, .05, .05, Ln, W/2 - .35, .85, 0, 0x2b2b2b);
  return merged(L);
}
function metroSignTex(){
  // the Minsk metro entrance sign: a light box with the red letter "M" and the word "пераход" under it
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const x = c.getContext('2d');
  x.fillStyle = '#5b6066'; x.fillRect(0, 0, 128, 192); x.fillStyle = '#ffffff'; x.fillRect(6, 6, 116, 180);
  x.fillStyle = '#d3202a'; x.font = 'bold 112px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('M', 64, 78);
  x.fillStyle = '#1d3f8f'; x.font = 'bold 22px Arial, sans-serif'; x.fillText('ПЕРАХОД', 64, 160);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function planterGeometry(kind){
  const L = [];
  if (kind === 0){ addBox(L, 2.4, .62, 1.0, 0, 0, 0, 0x8b8580); addBox(L, 2.5, .08, 1.1, 0, .62, 0, 0x6f6a66); addBox(L, 2.2, .1, .8, 0, .6, 0, 0x4a3b2e); }
  else { addCyl(L, .55, .75, .7, 0, 0, 0, 0x9a948c, 16); addCyl(L, .78, .8, .08, 0, .7, 0, 0x7b7570, 16); }
  return merged(L);
}
export const fenceTex = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.strokeStyle = '#fff'; x.lineWidth = 4; x.lineCap = 'round';
  x.beginPath(); x.moveTo(0, 8); x.lineTo(128, 8); x.moveTo(0, 58); x.lineTo(128, 58); x.stroke();
  x.lineWidth = 3;
  for (let i=0;i<8;i++){ const cx = 8 + i*16; x.beginPath(); x.moveTo(cx, 4); x.lineTo(cx, 60); x.stroke(); x.beginPath(); x.moveTo(cx-3, 6); x.lineTo(cx, 0); x.lineTo(cx+3, 6); x.stroke(); }
  for (const cx of [32, 96]){ x.beginPath(); x.arc(cx, 33, 12, 0, Math.PI*2); x.stroke(); x.beginPath(); x.arc(cx, 33, 5, 0, Math.PI*2); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };

// shop and building signs, checked on panoramas: p = point on the facade, n = its outward normal (data coords), z = letter centre height, h = letter height
const SIGNS = [
  { text:'УНІВЕРМАГ', p:[-767.5, -631.5], n:[.637, -.771], z:5.85, h:1.5, ink:0xc99a36, font:'600 {S}px Georgia, serif', track:.18, off:.9 },   // GUM, over the triple-arched entrance
  { text:'КАРАВАЙ', p:[396.6, 208.9], n:[.773, .634], z:4.95, h:.6, ink:0xc9a24a, font:'600 {S}px Georgia, serif', track:.12, door:[2.6, 4.1] },        // Karavai bakery, Victory Square corner of Zakharova St
  { text:'ЦЕНТРАЛЬНЫЙ', p:[-649.2, -534.2], n:[.628, -.778], z:6.45, h:.8, ink:0xb3262e, font:'700 {S}px Arial, sans-serif', track:2.3, off:.35 },   // Universam Tsentralny: red letters spread one per pier over the arched shop windows
];
function textTexture(text, font, track){
  const S = 120, cv = document.createElement('canvas'), g = cv.getContext('2d'), f = font.replace('{S}', S);
  g.font = f; const sp = S*track, w = Math.ceil([...text].reduce((a, ch) => a + g.measureText(ch).width + sp, 0) + 16);
  cv.width = Math.min(4096, w); cv.height = Math.round(S*1.25);
  g.font = f; g.fillStyle = '#fff'; g.textBaseline = 'middle'; let x = 8;
  for (const ch of text){ g.fillText(ch, x, cv.height*.54); x += g.measureText(ch).width + sp; }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, aspect: cv.width/cv.height };
}
const FRIEZES = [
  // u: along the front; n: outward front normal (data coords); c: band centre; la x ls: band size; z0..z1: height
  { text:'ПАЛАЦ РЭСПУБЛІКІ', u:[.8,.6], n:[.6,-.8], c:[-610.8, -303.5], la:85.4, ls:113.5, z0:28.5, z1:35.2, color:0xeee9e0, ink:0x3e3228, tw:52, since:2001 },
];
export function buildMonuments(ctx){
  const { D, P, snowy, U } = ctx;
  const group = new THREE.Group(), out = { group, glow:[], water:[] };
  const vmat = () => snowy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.6, metalness:.15 }), .8);
  const hash = (i) => ((i*2654435761)>>>0) / 4294967296;
  const by = (k) => D.objects.filter(o => o[0] === k);

  // Victory Monument (single, accurate model) + eternal flame
  for (const [, x, y] of by('victory')){
    const m = new THREE.Mesh(victoryMonument(), vmat()); m.position.copy(P(x, y, 0));
    // the flame faces the avenue (south-west of the monument)
    m.rotation.y = Math.atan2(-.84, .55);
    m.castShadow = m.receiveShadow = true; group.add(m); out.victory = m;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.6, 8), new THREE.MeshBasicMaterial({ color:0xffa23a, transparent:true, opacity:.9, toneMapped:false }));
    flame.position.set(0, 2.75, 9.5); m.add(flame); out.flame = flame;
  }
  // statues, busts, obelisks, tank: one merged mesh per kind, instanced
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1,1,1), up = new THREE.Vector3(0,1,0);
  // statues right by the Victory Monument are the hero-city urns; its bronze wreath is part of the monument itself
  const vic = by('victory')[0];
  const nearVic = (o) => vic && Math.hypot(o[1] - vic[1], o[2] - vic[2]) < 60;
  const urns = by('statue').filter(o => nearVic(o) && !/Вянок/.test(o[3] || ''));
  const byK = (kind) => kind === 'urn' ? urns : kind === 'statue' ? by('statue').filter(o => !nearVic(o) && !/шалі|^Якуб Колас$|Сымон Музыка|Дзед Талаш|Фатограф|Пані з сабакам|^Конь$|^Карова$|^Гусі$/.test(o[3] || ''))      /* these have models of their own (scales.js, kolas.js); the cow and the geese of Kamarouka are not men on plinths and are not drawn yet */ : by(kind);
  for (const kind of ['statue', 'bust', 'obelisk', 'tank', 'urn', 'post']){
    const list = byK(kind); if (!list.length) continue;
    const im = new THREE.InstancedMesh(statueModel(kind), vmat(), list.length);
    list.forEach(([, x, y, name, h, dir], i) => {
      const rot = dir >= 0 ? -THREE.MathUtils.degToRad(dir) + Math.PI : hash(i*7+kind.length)*Math.PI*2;
      q.setFromAxisAngle(up, rot);
      const sc = kind === 'obelisk' && h > 3 ? h/8.8 : 1;
      if (kind === 'post') M.compose(P(x, y, 0), q, s.set(1, h || 3, 1)); else M.compose(P(x, y, 0), q, s.set(sc, sc, sc)); im.setMatrixAt(i, M);
    });
    im.castShadow = im.receiveShadow = true; im.userData.list = list; im.userData.kind = kind; group.add(im);
  }
  // street lamps: instanced, lanterns glow at night
  const lamps = by('lamp');
  if (lamps.length){
    const gpos = [];
    out.lampMeshes = [];
    for (let type=0; type<4; type++){
      const list = lamps.filter(o => (o[4] | 0) === type); if (!list.length) continue;
      const im = new THREE.InstancedMesh(lampGeometry(type), snowy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.5, metalness:.4, emissive:0x000000 }), .6), list.length);
      list.forEach(([, x, y, , , dir], i) => {
        const a = dir >= 0 || dir < 0 ? THREE.MathUtils.degToRad(dir) : hash(i)*Math.PI;     // arm points along +x towards the road
        q.setFromAxisAngle(up, a); M.compose(P(x, y, 0), q, s.set(1,1,1)); im.setMatrixAt(i, M);
        for (const [hx, hy] of LAMP_HEADS[type]){ const p = P(x + Math.cos(a)*hx, y + Math.sin(a)*hx, hy - .1); gpos.push(p.x, p.y, p.z); }
      });
      im.castShadow = false; im.userData.kind = 'lamp'; group.add(im); out.lampMeshes.push(im);
    }
    out.lamps = out.lampMeshes[0];
    // glow sprites for night
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3));
    const gm = new THREE.PointsMaterial({ color:0xffc677, size:9, sizeAttenuation:true, transparent:true, opacity:.55, depthWrite:false, blending:THREE.AdditiveBlending, map:glowTex(), toneMapped:false });
    const pts = new THREE.Points(gg, gm); pts.visible = false; group.add(pts); out.glowPts = pts;
    // a pool of warm light on the ground under every lantern, for the hours when the lamps are lit
    const pq = new THREE.PlaneGeometry(1, 1); pq.rotateX(-Math.PI/2);
    const pools = new THREE.InstancedMesh(pq, new THREE.MeshBasicMaterial({ color:0xffbb74, map:glowTex(), transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, fog:false }), gpos.length/3);
    for (let i=0;i<gpos.length/3;i++){ const x = gpos[i*3], z = gpos[i*3+2], sz = 21 + hash(i*3 + 1)*5; M.compose(P(x, -z, .32), q.identity(), s.set(sz, 1, sz)); pools.setMatrixAt(i, M); }
    pools.userData.kind = 'pool'; pools.visible = false; pools.renderOrder = 2; group.add(pools); out.pools = pools;
  }
  // granite kerbstones along carriageway edges where they meet sidewalks and squares
  if (D.kerbs && D.kerbs.length){
    const segs = [];
    for (const c of D.kerbs) for (let i=0;i<c.length-2;i+=2){ const L = Math.hypot(c[i+2]-c[i], c[i+3]-c[i+1]); if (L > .05) segs.push([c[i], c[i+1], c[i+2], c[i+3], L]); }
    const kg = new THREE.BoxGeometry(1, .16, .26); kg.translate(0, .08, 0);
    const km = new THREE.InstancedMesh(kg, snowy(new THREE.MeshLambertMaterial({ color:0xb9b6af }), .9), segs.length);
    segs.forEach(([x0, y0, x1, y1, L], i) => {
      q.setFromAxisAngle(up, Math.atan2(y1 - y0, x1 - x0)); M.compose(P((x0+x1)/2, (y0+y1)/2, 0), q, s.set(L + .04, 1, 1)); km.setMatrixAt(i, M); });
    km.castShadow = false; km.receiveShadow = true; km.userData.kind = 'kerb'; group.add(km); out.kerbs = km;
  }
  // trolleybus overhead: a pair of contact wires above each direction, as along all Minsk trolleybus routes
  if (D.twires && D.twires.length){
    const wp = [];
    for (const [oneway, w, c] of D.twires){
      const offs = oneway ? [-.3, .3] : [w*.25 - .3, w*.25 + .3, -w*.25 - .3, -w*.25 + .3];
      for (let i=0;i<c.length-2;i+=2){
        const x0 = c[i], y0 = c[i+1], x1 = c[i+2], y1 = c[i+3], L = Math.hypot(x1-x0, y1-y0) || 1, nx = -(y1-y0)/L, ny = (x1-x0)/L;
        for (const o of offs){ const a = P(x0 + nx*o, y0 + ny*o, 5.9), b = P(x1 + nx*o, y1 + ny*o, 5.9); wp.push(a.x, a.y, a.z, b.x, b.y, b.z); }
      }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color:0x2a2a2a, transparent:true, opacity:.75 }));
    group.add(wires); out.wires = wires;
  }
  // stop shelters: glass sides and back on a grey steel frame, flat roof, bench, and the stop sign on a post
  if (D.stops && D.stops.length){
    const L = [];
    const F = 0x6d7276;
    for (const x of [-2, 2]) for (const z of [-.75, .75]) addBox(L, .08, 2.5, .08, x, 0, z, F);
    addBox(L, 4.4, .12, 1.9, 0, 2.5, 0, 0x8d9296);
    addBox(L, 3.9, .45, .4, 0, 0, -.45, 0x7a5a3c); addBox(L, 3.9, .05, .45, 0, .45, -.45, 0x7a5a3c);
    addBox(L, .1, .6, 3.6, 2.6, 2.1, -.6 + 1.6, F); addBox(L, .05, .45, 3.0, 2.6, 2.3, 1.0, 0xffffff);   // sign post and plate
    const frame = merged(L);
    const glass = new THREE.BoxGeometry(4.0, 2.0, .04); glass.translate(0, 1.35, -.78);
    const side = new THREE.BoxGeometry(.04, 2.0, 1.4); const s1 = side.clone().translate(-2, 1.35, -.05), s2 = side.clone().translate(2, 1.35, -.05);
    const gGeo = mergeGeometries([glass, s1, s2]);
    const fm = new THREE.InstancedMesh(frame, snowy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.55, metalness:.3 }), .9), D.stops.length);
    const gl = new THREE.InstancedMesh(gGeo, new THREE.MeshStandardMaterial({ color:0xb7c9d3, transparent:true, opacity:.35, roughness:.1, metalness:.1, depthWrite:false }), D.stops.length);
    D.stops.forEach(([x, y, dir, side], i) => {
      // the open side faces the kerb
      q.setFromAxisAngle(up, THREE.MathUtils.degToRad(dir) + (side > 0 ? Math.PI : 0)); M.compose(P(x, y, 0), q, s.set(1,1,1)); fm.setMatrixAt(i, M); gl.setMatrixAt(i, M); });
    fm.castShadow = true; group.add(fm, gl); out.stops = fm;
  }
  // festive garlands between lamp posts along the main streets: sagging wire with warm bulbs
  if (D.garlands && D.garlands.length){
    const bulbs = [], wire = [];
    for (const [x0, y0, x1, y1] of D.garlands){
      const L = Math.hypot(x1-x0, y1-y0); if (L > 60) continue;
      const n = Math.max(4, Math.round(L/.7));
      let prev = null;
      for (let k=0;k<=n;k++){ const t = k/n, sag = 1.3*4*t*(1-t);
        const p = P(x0 + (x1-x0)*t, y0 + (y1-y0)*t, 8.6 - sag);
        if (k > 0 && k < n) bulbs.push(p.x, p.y, p.z);
        if (prev) wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); prev = p; }
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
    const bm = new THREE.PointsMaterial({ color:0xfff0b8, size:.35, sizeAttenuation:true, toneMapped:false });
    const bp = new THREE.Points(bg, bm);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color:0x3a3632, transparent:true, opacity:.6 }));
    const gg = new THREE.Group(); gg.add(bp, wl); group.add(gg); out.garlands = gg; out.bulbMat = bm;
  }
  // benches and flagpoles
  const benches = by('bench');
  if (benches.length){ const im = new THREE.InstancedMesh(benchGeometry(), snowy(new THREE.MeshLambertMaterial({ vertexColors:true }), .8), benches.length);
    benches.forEach(([, x, y, , , dir], i) => { q.setFromAxisAngle(up, dir >= 0 ? -THREE.MathUtils.degToRad(dir) : hash(i*3)*Math.PI*2); M.compose(P(x, y, 0), q, s.set(1,1,1)); im.setMatrixAt(i, M); });
    im.castShadow = true; group.add(im); }
  const flags = by('flagpole');
  if (flags.length){ const g = new THREE.CylinderGeometry(.05, .08, 10, 6); g.translate(0, 5, 0);
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color:0xd8d8d8, metalness:.6, roughness:.3 }), flags.length);
    flags.forEach(([, x, y], i) => { M.compose(P(x, y, 0), q.identity(), s.set(1,1,1)); im.setMatrixAt(i, M); }); group.add(im); }

  // fountains: granite basin rims around mapped fountain areas, water surface and jets; small round basins for point fountains
  const waterMat = new THREE.MeshStandardMaterial({ color:0x6fa7c4, roughness:.08, metalness:.2, transparent:true, opacity:.9 });
  const rimMat = snowy(new THREE.MeshStandardMaterial({ color:0x8c8580, roughness:.8 }), .9);
  const jetMat = new THREE.MeshBasicMaterial({ color:0xe8f4ff, transparent:true, opacity:.55, depthWrite:false });
  const jets = [];
  const addFountain = (outer) => {
    // rim: extruded ring
    const shp = new THREE.Shape(outer.map(v => new THREE.Vector2(v.x, v.y)));
    const inner = outer.map(v => v.clone());
    const cx = outer.reduce((a, v) => a + v.x, 0)/outer.length, cy = outer.reduce((a, v) => a + v.y, 0)/outer.length;
    const shrink = inner.map(v => new THREE.Vector2(cx + (v.x-cx)*.9, cy + (v.y-cy)*.9));
    shp.holes.push(new THREE.Path(shrink.slice().reverse()));
    const rg = new THREE.ExtrudeGeometry(shp, { depth:.55, bevelEnabled:false }); rg.rotateX(-Math.PI/2);
    // ExtrudeGeometry is built in data (x, y), mapped to scene (x, z=-y) by the rotation and flip above
    // the basin sits on the ground at its lowest edge (it was built at height 0, so in the river valley it floated)
    const g0 = Math.min(...outer.map(v => P(v.x, v.y, 0).y));
    const rim = new THREE.Mesh(rg, rimMat); rim.position.y = g0; rim.receiveShadow = rim.castShadow = true; group.add(rim);
    const wg = new THREE.ShapeGeometry(new THREE.Shape(shrink)); wg.rotateX(-Math.PI/2); wg.translate(0, .35, 0);
    const w = new THREE.Mesh(wg, waterMat); w.position.y = g0; group.add(w); out.water.push(w);
    const r = Math.max(.6, Math.min(3, Math.sqrt(Math.abs(THREE.ShapeUtils.area(shrink)))/6));
    const jet = new THREE.Mesh(new THREE.ConeGeometry(r*.35, r*2.4, 10, 1, true), jetMat); jet.position.copy(P(cx, cy, 0)); jet.position.y = g0 + .35 + r*1.2; group.add(jet); jets.push(jet);
  };
  for (const rings of D.fountains){ const o = []; const r = rings[0]; for (let i=0;i<r.length;i+=2) o.push(new THREE.Vector2(r[i], r[i+1])); if (THREE.ShapeUtils.area(o) < 0) o.reverse(); addFountain(o); }
  for (const [, x, y] of by('fountain')){ const o = []; for (let i=0;i<16;i++){ const a = i/16*Math.PI*2; o.push(new THREE.Vector2(x + Math.cos(a)*3, y + Math.sin(a)*3)); } addFountain(o); }
  out.jets = jets;

  // fences (wrought iron, alpha-tested) and walls (solid, plastered)
  const fpos = [], fuv = [], fnor = [], wpos = [], wnor = [];
  for (const [kind, h, c] of D.fences){
    for (let i=0;i<c.length-2;i+=2){
      const x0=c[i], y0=c[i+1], x1=c[i+2], y1=c[i+3], L = Math.hypot(x1-x0, y1-y0); if (L < .2) continue;
      const nx = (y1-y0)/L, nz = (x1-x0)/L;
      const A = P(x0,y0,0), B = P(x1,y1,0), C = P(x1,y1,h), E = P(x0,y0,h);
      if (kind === 0){ const u = L/2.2; for (const [p, t] of [[A,[0,0]],[B,[u,0]],[C,[u,1]],[A,[0,0]],[C,[u,1]],[E,[0,1]]]){ fpos.push(p.x,p.y,p.z); fuv.push(...t); fnor.push(nx,0,nz); } }
      else {
        const t = .35, ox = nx*t/2, oz = nz*t/2;
        const quad = (a, b, cc, d, n) => { for (const p of [a, b, cc, a, cc, d]){ wpos.push(p.x, p.y, p.z); wnor.push(...n); } };
        const off = (p, s) => new THREE.Vector3(p.x + ox*s, p.y, p.z + oz*s);
        quad(off(A,1), off(B,1), off(C,1), off(E,1), [nx,0,nz]); quad(off(B,-1), off(A,-1), off(E,-1), off(C,-1), [-nx,0,-nz]);
        quad(off(E,1), off(C,1), off(C,-1), off(E,-1), [0,1,0]);
      }
    }
  }
  if (fpos.length){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(fpos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(fuv,2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(fnor,3));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color:0x1f1e1d, map:fenceTex(), alphaTest:.5, side:THREE.DoubleSide })); m.castShadow = true; group.add(m); out.fence = m; }
  if (wpos.length){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wpos,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(wnor,3));
    const m = new THREE.Mesh(g, snowy(new THREE.MeshLambertMaterial({ color:0xd8cfbf }), 1)); m.castShadow = m.receiveShadow = true; group.add(m); out.wall = m; }

  // the Minsk TV tower behind the TV centre (Kamunistychnaja 6), after photographs: a square steel lattice in red and white
  // bands, flaring at the foot and slimming upwards; round galleries with railings strung up its upper half; at the top a
  // wide flat wheel of trusses, braced from below like an umbrella, with a ring of tall antenna rods and a taller centre mast
  for (const [, x, y] of by('mast')){
    const h = 170;                                                                    // 170 m to the tip since the 1976 rebuild (Wikipedia); the map data said 176
    const L = [], legs = [[1,1],[1,-1],[-1,-1],[-1,1]], RED = 0xb8382c, WHITE = 0xeeebe4, GREY = 0x8d9096;
    const seg = (a, b, r, col) => { const d = new THREE.Vector3().subVectors(b, a), L2 = d.length();
      const g = new THREE.CylinderGeometry(r, r, L2, 4, 1); g.translate(0, L2/2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize())); g.translate(a.x, a.y, a.z); L.push([g, col]); };
    const V = (a, b, c) => new THREE.Vector3(a, b, c);
    const yW = h*.86;                                                                   // top of the lattice, under the wheel
    const hw = (yv) => { const t = yv/yW; return t < .18 ? 9.5 - (9.5 - 5.2)*(t/.18) : 5.2 - (5.2 - 3.2)*((t - .18)/.82); };
    const N = 16;
    for (let k=0;k<N;k++){ const y0 = k/N*yW, y1 = (k+1)/N*yW, h0 = hw(y0), h1 = hw(y1), col = Math.floor(k/2) % 2 ? RED : WHITE;
      for (let j=0;j<4;j++){ const [sx, sz] = legs[j], [tx, tz] = legs[(j+1)%4];
        seg(V(sx*h0, y0, sz*h0), V(sx*h1, y1, sz*h1), .3, col);
        seg(V(sx*h0, y0, sz*h0), V(tx*h1, y1, tz*h1), .1, col); seg(V(tx*h0, y0, tz*h0), V(sx*h1, y1, sz*h1), .1, col);
        seg(V(sx*h1, y1, sz*h1), V(tx*h1, y1, tz*h1), .12, col); } }
    // panel antennas on the middle of the shaft
    for (const t of [.36, .44]) for (let k=0;k<4;k++){ const a = k*Math.PI/2 + Math.PI/4, r = hw(t*yW)*1.35 + .3;
      addBox(L, 1.4, 3.2, .4, Math.cos(a)*r, t*yW, Math.sin(a)*r, WHITE, -a + Math.PI/2); }
    // round galleries: a deck, a red rim and a railing round the shaft
    for (const t of [.52, .62, .71, .8, .9]){ const yv = t*yW, r = hw(yv)*1.55 + 1.2;
      addCyl(L, r, r, .45, 0, yv, 0, GREY, 20); addCyl(L, r + .05, r + .05, .25, 0, yv + .45, 0, RED, 20);
      for (let k=0;k<16;k++){ const a = k*Math.PI/8, b = (k+1)*Math.PI/8;
        seg(V(Math.cos(a)*r, yv + 1.25, Math.sin(a)*r), V(Math.cos(b)*r, yv + 1.25, Math.sin(b)*r), .05, WHITE);
        seg(V(Math.cos(a)*r, yv + .45, Math.sin(a)*r), V(Math.cos(a)*r, yv + 1.25, Math.sin(a)*r), .05, WHITE); }
      for (let k=0;k<4;k++){ const a = k*Math.PI/2 + Math.PI/4, rr = hw(yv)*1.41; seg(V(Math.cos(a)*rr, yv - 2.4, Math.sin(a)*rr), V(Math.cos(a)*r, yv, Math.sin(a)*r), .1, WHITE); } }   // brackets
    // the wheel: a flat ring of radial trusses, struts from the shaft below, and the rim
    const R = 11, yR = yW + 2.2, rims = 24;
    for (let k=0;k<rims;k++){ const a = k*Math.PI*2/rims, b = (k+1)*Math.PI*2/rims, c = Math.cos(a), sn = Math.sin(a);
      seg(V(c*R, yR, sn*R), V(Math.cos(b)*R, yR, Math.sin(b)*R), .2, RED);                       // outer rim, top and bottom chords
      seg(V(c*R, yR - 1.3, sn*R), V(Math.cos(b)*R, yR - 1.3, Math.sin(b)*R), .16, RED);
      seg(V(c*R*.6, yR, sn*R*.6), V(Math.cos(b)*R*.6, yR, Math.sin(b)*R*.6), .12, RED);
      seg(V(c*R, yR - 1.3, sn*R), V(c*R, yR, sn*R), .1, RED);
      if (k % 2 === 0){ seg(V(c*2.5, yR, sn*2.5), V(c*R, yR, sn*R), .14, RED);                   // radial trusses
        seg(V(c*2.5, yR - 1.3, sn*2.5), V(c*R, yR - 1.3, sn*R), .12, RED);
        seg(V(c*3, yW - 7, sn*3), V(c*R*.95, yR - 1.3, sn*R*.95), .14, RED); } }                 // umbrella struts
    addCyl(L, R*.62, R*.62, .25, 0, yR - .1, 0, GREY, 24);                                       // inner deck
    // the ring of antenna rods and the centre mast
    for (let k=0;k<8;k++){ const a = k*Math.PI/4 + .1, rr = R*.95, hh = 10;        // eight antennas on the 1976 platform
      addCyl(L, .16, .1, hh, Math.cos(a)*rr, yR, Math.sin(a)*rr, k % 3 ? RED : WHITE, 5); }
    const yT = yR, mH = Math.max(10, h - yT);
    for (let i=0;i<4;i++) addCyl(L, .45 - i*.08, .37 - i*.08, mH/4, 0, yT + i*mH/4, 0, i % 2 ? WHITE : RED, 6);
    const m = new THREE.Mesh(merged(L), vmat()); m.position.copy(P(x, y, 0)); m.castShadow = true; m.userData.since = 1956; group.add(m);      // television came to Minsk on 1 January 1956
  }
  // metro entrances: granite-walled stair wells with the red "M" / "пераход" light box on a post at the open end
  const metros = by('metro');
  if (metros.length){
    const im = new THREE.InstancedMesh(metroGeometry(), vmat(), metros.length);
    const poleG = new THREE.CylinderGeometry(.06, .06, 3.4, 8); poleG.translate(0, 1.7, 0);
    const pole = new THREE.InstancedMesh(poleG, new THREE.MeshLambertMaterial({ color:0x3a3a3a }), metros.length);
    const signG = new THREE.BoxGeometry(.8, 1.2, .16); signG.translate(0, 3.5, 0);
    const sign = new THREE.InstancedMesh(signG, new THREE.MeshBasicMaterial({ map:metroSignTex(), toneMapped:false }), metros.length);
    metros.forEach(([, x, y, , , dir], i) => {
      const a = THREE.MathUtils.degToRad(dir);
      const rot = Math.atan2(Math.cos(a), -Math.sin(a));
      q.setFromAxisAngle(up, rot); M.compose(P(x, y, 0), q, s.set(1, 1, 1)); im.setMatrixAt(i, M);
      const off = new THREE.Vector3(2.3, 0, 3.6).applyQuaternion(q), pp = P(x, y, 0).add(off);
      M.compose(pp, q, s.set(1, 1, 1)); pole.setMatrixAt(i, M); sign.setMatrixAt(i, M);
    });
    const wg = new THREE.BoxGeometry(3.0, .03, 7.0); wg.translate(0, .02, -.25);
    // the ground hides what is below it, so the flight of steps is painted on the opening: treads fading into the tunnel
    const sc = document.createElement('canvas'); sc.width = 64; sc.height = 256; const sx = sc.getContext('2d');
    for (let i=0;i<16;i++){ const k = i/15, v = Math.round(200 - 150*k); sx.fillStyle = `rgb(${v},${Math.round(v*.97)},${Math.round(v*.93)})`; sx.fillRect(0, 256 - (i+1)*16, 64, 16);
      sx.fillStyle = `rgba(40,36,34,${.55 + .3*k})`; sx.fillRect(0, 256 - (i+1)*16, 64, 4); }
    sx.fillStyle = 'rgba(60,54,50,.55)'; sx.fillRect(0, 0, 5, 256); sx.fillRect(59, 0, 5, 256);
    sx.fillStyle = '#b9862f'; sx.fillRect(9, 0, 2, 256); sx.fillRect(53, 0, 2, 256);          // brass handrails
    const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const well = new THREE.InstancedMesh(wg, [0,1,2,3,4,5].map(i => i === 2 ? new THREE.MeshLambertMaterial({ map:stex }) : new THREE.MeshLambertMaterial({ color:0x6f6a64 })), metros.length);
    for (let i=0;i<metros.length;i++){ im.getMatrixAt(i, M); well.setMatrixAt(i, M); }
    im.castShadow = im.receiveShadow = true; pole.castShadow = true; group.add(im, pole, sign, well); out.metroSign = sign;
    for (const o of [im, pole, sign, well]) o.userData.since = 1984;      // the metro opened in 1984
  }
  // planters: granite flower boxes (flowers in summer, fir branches in winter) and round pots holding thujas
  for (const kind of [0, 1]){
    const list = (D.planters || []).filter(p => p[2] === kind); if (!list.length) continue;
    const im = new THREE.InstancedMesh(planterGeometry(kind), vmat(), list.length);
    list.forEach(([x, y, , dir], i) => { q.setFromAxisAngle(up, -THREE.MathUtils.degToRad(dir)); M.compose(P(x, y, 0), q, s.set(1,1,1)); im.setMatrixAt(i, M); });
    im.castShadow = im.receiveShadow = true; group.add(im);
    if (kind === 0){   // planting: small clumps whose colour follows the season
      const g = new THREE.IcosahedronGeometry(.2, 0); g.scale(1.2, .55, 1);
      const fl = new THREE.InstancedMesh(g, snowy(new THREE.MeshLambertMaterial({ vertexColors:false }), .9), list.length*3);
      const bed = new THREE.BoxGeometry(2.15, .22, .78); bed.translate(0, .72, 0);
      const bm = new THREE.InstancedMesh(bed, snowy(new THREE.MeshLambertMaterial({ color:0x4d6e34 }), 1), list.length);
      list.forEach(([x, y, , dir], i) => { q.setFromAxisAngle(up, -THREE.MathUtils.degToRad(dir)); M.compose(P(x, y, 0), q, s.set(1,1,1)); bm.setMatrixAt(i, M); });
      group.add(bm);
      const col = new THREE.Color();
      list.forEach(([x, y, , dir], i) => { q.setFromAxisAngle(up, -THREE.MathUtils.degToRad(dir));
        for (let k=0;k<3;k++){ const pp = P(x, y, .86).add(new THREE.Vector3((k-1)*.65, 0, ((k*7+i)%3-1)*.15).applyQuaternion(q)); M.compose(pp, q, s.set(1,1,1)); fl.setMatrixAt(i*3+k, M);
          fl.setColorAt(i*3+k, col.set([0xd9435a, 0xe8b23a, 0xb24a9a][(i+k)%3])); } });
      fl.userData.planterFlowers = true; group.add(fl); out.flowers = fl;
    }
  }
  // stone friezes with bronze lettering (Palace of the Republic: a band wraps the colonnade, the name above the front)
  for (const F of FRIEZES){
    const th = Math.atan2(F.u[1], F.u[0]), H = F.z1 - F.z0;
    const box = new THREE.Mesh(new THREE.BoxGeometry(F.la, H, F.ls), snowy(new THREE.MeshStandardMaterial({ color:F.color, roughness:.8 }), .6));
    box.position.copy(P(F.c[0], F.c[1], F.z0 + H/2)); box.rotation.y = th; box.castShadow = box.receiveShadow = true; group.add(box);
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 128;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.font = '700 100px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.letterSpacing = '18px'; g.fillText(F.text, 1024, 68);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const tw = F.tw, plane = new THREE.Mesh(new THREE.PlaneGeometry(tw, tw/16), new THREE.MeshStandardMaterial({ color:F.ink, map:tex, alphaMap:tex, transparent:true, alphaTest:.05, depthWrite:false, roughness:.45, metalness:.5 }));
    const fx = F.c[0] + F.n[0]*(F.ls/2 + .06), fy = F.c[1] + F.n[1]*(F.ls/2 + .06);
    plane.position.copy(P(fx, fy, F.z0 + H*.5)); plane.rotation.y = th; group.add(plane);
    box.userData.since = plane.userData.since = F.since || 0;      // for the time machine: not there before this year
  }
  for (const sg of SIGNS){
    const { tex, aspect } = textTexture(sg.text, sg.font, sg.track || 0), H = sg.h*1.25;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(H*aspect, H), new THREE.MeshStandardMaterial({ color:sg.ink, map:tex, alphaMap:tex, transparent:true, alphaTest:.05, depthWrite:false, roughness:.35, metalness:.75, emissive:sg.ink, emissiveIntensity:.08 }));
    const o = sg.off ?? .12; m.position.copy(P(sg.p[0] + sg.n[0]*o, sg.p[1] + sg.n[1]*o, sg.z)); m.rotation.y = Math.atan2(sg.n[0], -sg.n[1]);
    m.userData.sign = sg.text; group.add(m); (out.signs ||= []).push(m);
    if (sg.door){   // arched entrance under the sign: dark glazed doors in a stone surround
      const [dw, dh] = sg.door, cv = document.createElement('canvas'); cv.width = 128; cv.height = Math.round(128*dh/dw);
      const g = cv.getContext('2d'), W = cv.width, Hh = cv.height, r = W/2;
      const arch = (inset) => { g.beginPath(); g.moveTo(inset, Hh); g.lineTo(inset, r); g.arc(r, r, r - inset, Math.PI, 0); g.lineTo(W - inset, Hh); g.closePath(); };
      g.fillStyle = '#efe6cf'; arch(0); g.fill(); g.fillStyle = '#3a2e26'; arch(10); g.fill();
      g.strokeStyle = '#8a6a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(r, r*0.6); g.lineTo(r, Hh); g.stroke();
      g.fillStyle = 'rgba(150,170,180,.35)'; g.fillRect(16, r + 6, W/2 - 22, Hh - r - 20); g.fillRect(W/2 + 6, r + 6, W/2 - 22, Hh - r - 20);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshStandardMaterial({ map:t2, transparent:true, alphaTest:.5, roughness:.6 }));
      const o2 = (sg.off ?? .12) - .04; d.position.copy(P(sg.p[0] + sg.n[0]*o2, sg.p[1] + sg.n[1]*o2, dh/2)); d.rotation.y = m.rotation.y; group.add(d); out.signs.push(d);
    }
  }
  return out;
}
function glowTex(){ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,220,160,.6)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

/* night: the night style (lamps full on); tale: the winter tale's afternoon glow; lamps (0-1, "right now" mode): how far the
   lamps have come on - given, it alone decides, and the lamps stay dark by day */
const WARM = new THREE.Color(0xffd27a);
export function animateMonuments(out, t, night, tale=0, lamps){
  if (out.flame){ const k = 1 + Math.sin(t*9)*.08 + Math.sin(t*23)*.05; out.flame.scale.set(1/k, k, 1/k); }
  for (const j of out.jets || []){ j.scale.y = 1 + Math.sin(t*3 + j.position.x)*.06; }
  // lanterns glow at night, and softly through the afternoon of the winter tale
  if (lamps !== undefined){
    if (out.glowPts){ out.glowPts.visible = lamps > .02; out.glowPts.material.opacity = .62*lamps; out.glowPts.material.size = 6.5 + 3.5*lamps; }
    if (out.bulbMat){ out.bulbMat.size = .35 + .55*lamps; out.bulbMat.color.set(0xfff0b8).lerp(WARM, lamps); }
    for (const m of out.lampMeshes || []) m.material.emissive.set(0x5a3c12).multiplyScalar(lamps);
    if (out.pools){ out.pools.visible = lamps > .02; out.pools.material.opacity = .27*lamps; }
    return; }
  if (out.pools) out.pools.visible = false;
  if (out.glowPts){ out.glowPts.visible = !!night || tale > 0; out.glowPts.material.opacity = night ? .55 : .42; out.glowPts.material.size = night ? 9 : 6.5; }
  if (out.bulbMat){ out.bulbMat.size = night ? .9 : .35; out.bulbMat.color.set(night ? 0xffd27a : 0xfff0b8); }
  for (const m of out.lampMeshes || []) m.material.emissive.set(night ? 0x2a2418 : tale > 0 ? 0x4a3410 : 0x000000);
}
