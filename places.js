/* Cinemas, restaurants, cafés and a bookshop that are open today, each drawn the way its own front looks on the street
   panoramas of 2026 (Yandex Maps, checked 15 December 2026): the real lettering and its colours, the awnings, the
   glazed terraces, the parasols, the porticoes. Names are written in plain lettering: no logos are copied.
   Decoration only: nothing here can be tapped.

   Everything is built in the frame of a wall: a point on the wall (data coordinates), the wall's outward normal, then
   s = metres to the right as you face the wall, h = metres above the pavement, d = metres out from the wall.
   All the solid pieces of all the places are merged into one mesh, the summer furniture into a second, the glass into
   a third, and every piece of lettering is cut from one shared texture: five draw calls for the lot. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildPlaces({ P, camera }){
  const group = new THREE.Group(), solid = [], summer = [], glass = [], signs = [], signsOut = [], list = [], blocks = [];

  /* --- one texture for all the lettering --- */
  const AW = 2048, AH = 2048, cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const cx = cv.getContext('2d');
  let ax = 4, ay = 4, rowH = 0;
  const FONT = { sans:s => `bold ${s}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`, wide:s => `bold ${s}px "Helvetica Neue", Arial, sans-serif`, thin:s => `${s}px "Helvetica Neue", Arial, sans-serif`,
    serif:s => `bold ${s}px Georgia, "Times New Roman", serif`, script:s => `italic bold ${s}px Georgia, "Times New Roman", serif`, gothic:s => `bold ${s}px "Old English Text MT", "UnifrakturCook", Georgia, serif` };
  const label = (text, o = {}) => { const sz = o.px || 76; cx.font = FONT[o.font || 'sans'](sz);
    const padX = Math.round(sz*(o.bg ? .5 : .14)), padY = Math.round(sz*(o.bg ? .3 : .14)), tw = Math.ceil(cx.measureText(text).width) + 2*padX, th = Math.ceil(sz*1.16) + 2*padY;
    if (ax + tw + 4 > AW){ ax = 4; ay += rowH + 4; rowH = 0; }
    const x0 = ax, y0 = ay; ax += tw + 4; rowH = Math.max(rowH, th);
    if (o.bg){ cx.fillStyle = o.bg; cx.fillRect(x0, y0, tw, th); if (o.edge){ cx.strokeStyle = o.edge; cx.lineWidth = Math.max(3, sz*.06); cx.strokeRect(x0 + cx.lineWidth, y0 + cx.lineWidth, tw - 2*cx.lineWidth, th - 2*cx.lineWidth); } }
    cx.font = FONT[o.font || 'sans'](sz); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    if (o.stroke){ cx.strokeStyle = o.stroke; cx.lineWidth = sz*(o.sw || .12); cx.strokeText(text, x0 + tw/2, y0 + th/2 + sz*.04); }
    cx.fillStyle = o.col || '#ffffff'; cx.fillText(text, x0 + tw/2, y0 + th/2 + sz*.04);
    return { u0:x0/AW, u1:(x0 + tw)/AW, v0:1 - (y0 + th)/AH, v1:1 - y0/AH, asp:tw/th }; };
  // a poster for the cinemas' light boxes: an invented one, bands of colour and a title bar (no real film's poster)
  const poster = (c1, c2, c3) => { const tw = 150, th = 220; if (ax + tw + 4 > AW){ ax = 4; ay += rowH + 4; rowH = 0; } const x0 = ax, y0 = ay; ax += tw + 4; rowH = Math.max(rowH, th);
    const g = cx.createLinearGradient(x0, y0, x0, y0 + th); g.addColorStop(0, c1); g.addColorStop(1, c2); cx.fillStyle = g; cx.fillRect(x0, y0, tw, th);
    cx.fillStyle = c3; cx.beginPath(); cx.arc(x0 + tw*.5, y0 + th*.42, tw*.26, 0, 7); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillRect(x0 + 16, y0 + th - 46, tw - 32, 12); cx.fillRect(x0 + 34, y0 + th - 26, tw - 68, 7);
    return { u0:x0/AW, u1:(x0 + tw)/AW, v0:1 - (y0 + th)/AH, v1:1 - y0/AH, asp:tw/th }; };

  /* --- the frame of a wall --- */
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const frame = (x, y, nx, ny) => { const l = Math.hypot(nx, ny); nx /= l; ny /= l; const ux = -ny, uy = nx, o = P(x, y, 0); o.y = P(x + nx*1.5, y + ny*1.5, 0).y;
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, -uy), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, -ny)).setPosition(o);
    const F = { m, x, y, nx, ny };
    // a patch of ground that somebody on foot has to walk round (walk.js): from s0 to s1 along the wall, out to d1
    F.block = (s0, s1, d1, d0 = 0) => blocks.push([[s0, d0], [s1, d0], [s1, d1], [s0, d1]].flatMap(([s, d]) => [x + ux*s + nx*d, y + uy*s + ny*d]));
    const add = (bin, g, col) => { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n*3), c = lin(col);
      for (let i=0;i<n;i++){ a[i*3] = c[0]; a[i*3+1] = c[1]; a[i*3+2] = c[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); bin.push(g); };
    // solid pieces (bin: solid, or summer for what is taken indoors for the winter)
    F.box = (col, w, hh, dd, s, h, d, o = {}) => { const g = new THREE.BoxGeometry(w, hh, dd); if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); g.translate(s, h + (o.rx ? 0 : hh/2), d); add(o.bin || solid, g, col); };
    F.cyl = (col, r, hh, s, h, d, o = {}) => { const g = new THREE.CylinderGeometry(o.r2 ?? r, r, hh, o.seg || 12); g.translate(s, h + hh/2, d); add(o.bin || solid, g, col); };
    F.ball = (col, r, s, h, d, o = {}) => { const g = new THREE.SphereGeometry(r, 10, 8); if (o.sy) g.scale(1, o.sy, 1); g.translate(s, h, d); add(o.bin || solid, g, col); };
    F.pane = (w, hh, s, h, d, ry = 0) => { const g = new THREE.BoxGeometry(w, hh, .04); if (ry) g.rotateY(ry); g.translate(s, h + hh/2, d); add(glass, g, 0x9fb4c4); };
    // lettering: hgt is the height of the whole plate; its width follows from the text
    F.sign = (L, s, h, d, hgt, o = {}) => { const w = o.w || hgt*L.asp, g = new THREE.PlaneGeometry(w, hgt); const uv = g.attributes.uv; for (let i=0;i<uv.count;i++){ uv.setXY(i, L.u0 + uv.getX(i)*(L.u1 - L.u0), L.v0 + uv.getY(i)*(L.v1 - L.v0)); }
      if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); g.translate(s, h + hgt/2, d); g.applyMatrix4(m); (o.out ? signsOut : signs).push(g.toNonIndexed()); return w; };
    /* ready-made things */
    F.awning = (col, s, h, w, out = 1.1, o = {}) => { F.box(col, w, .05, out*1.12, s, h + .28, out/2 + .05, { rx:.5 }); F.box(o.val || col, w, .4, .04, s, h - .42, out + .04); if (o.text) F.sign(o.text, s, h - .41, out + .07, .38); };
    F.topiary = (s, d, k = 1) => { F.cyl(0x5a4a3c, .24*k, .42*k, s, 0, d, { r2:.3*k, seg:8 }); F.cyl(0x4a3a2a, .04*k, .5*k, s, .4*k, d, { seg:5 }); F.ball(0x2f6b34, .3*k, s, 1.1*k, d); F.ball(0x356f38, .2*k, s, 1.55*k, d); };
    F.flowers = (s, h, d, w, col = 0xd8457a, boxCol = 0x3a3a3e) => { F.box(boxCol, w, .26, .3, s, h, d); const n = Math.max(2, Math.round(w/.42)); for (let i=0;i<n;i++){ const x = s - w/2 + (i + .5)*w/n; F.ball(i % 3 === 1 ? col : 0x3f7d3a, .17, x, h + .32, d, { sy:.8 }); } };
    F.door = (col, s, w = 1.6, hh = 2.6, d = .05) => { F.box(col, w, hh, .1, s, 0, d); F.box(0x1b1b1d, .05, hh*.92, .12, s, .04, d); };
    F.posterBox = (art, s, h = 1.35, w = 1.05, d = 0) => { const hh = w/art.asp; F.box(0x26282c, w + .14, hh + .14, .12, s, h - .07, d + .07); F.sign(art, s, h, d + .14, hh, { w }); };
    F.table = (s, d, o = {}) => { const bin = o.bin || summer, top = o.top || 0xf2efe8, ch = o.chair || 0x26262a;
      F.cyl(top, .38, .04, s, .72, d, { bin, seg:10 }); F.cyl(0x2a2a2c, .04, .72, s, 0, d, { bin, seg:5 });
      for (const k of [-1, 1]){ F.box(ch, .4, .05, .4, s + k*.62, .44, d, { bin }); F.box(ch, .05, .42, .4, s + k*.82, .46, d, { bin }); F.box(ch, .3, .44, .3, s + k*.62, 0, d, { bin }); } };
    F.parasol = (col, s, d, size = 3, o = {}) => { const bin = o.bin || summer; F.cyl(0x8c8c8c, .04, 2.75, s, 0, d, { bin, seg:6 }); F.cyl(0x55565a, .28, .1, s, 0, d, { bin, seg:8 });
      const g = new THREE.ConeGeometry(size*.72, .62, 4, 1); g.rotateY(Math.PI/4); g.translate(s, 2.72, d); add(bin, g, col); F.box(col, size, .2, size, s, 2.24, d, { bin }); };
    /* a glazed terrace in front of the wall: posts, a flat roof, glass all round, planters with flowers along the front, tables inside */
    F.pergola = (col, s0, s1, depth, o = {}) => { const hh = o.h || 2.85, w = s1 - s0, sm = (s0 + s1)/2, roof = o.roof || col; F.block(s0 - .1, s1 + .1, depth + .5);
      F.box(roof, w + .3, .16, depth + .3, sm, hh, depth/2); F.box(col, w + .3, .56, .12, sm, hh - .56, depth + .06);
      const n = Math.max(2, Math.round(w/3.4)); for (let i=0;i<=n;i++){ const s = s0 + i*w/n; F.box(col, .12, hh, .12, s, 0, depth); if (i < n) F.pane(w/n - .14, hh - .62, s + w/n/2, .05, depth); }
      for (const s of [s0, s1]){ F.box(col, .12, hh, .12, s, 0, depth*.5); F.pane(depth - .1, hh - .45, s, .05, depth/2, Math.PI/2); }
      F.box(o.deck || 0x6b5a4c, w, .1, depth, sm, 0, depth/2);
      if (o.planters !== false){ const k = Math.max(2, Math.round(w/3.2)); for (let i=0;i<k;i++) F.flowers(s0 + (i + .5)*w/k, 0, depth + .32, w/k - .5, o.bloom || 0xd8457a, o.tub || 0x4a3b30); }
      const t = Math.max(1, Math.round(w/2.6)); for (let i=0;i<t;i++) F.table(s0 + (i + .5)*w/t, depth*.52, { bin:solid, top:o.top || 0xf2efe8, chair:o.chair || 0x2a2a2c });
      if (o.text) F.sign(o.text, o.ts ?? sm, hh - .56, depth + .13, .56); };
    return F; };

  /* ================= the cinemas ================= */
  const pArt = [poster('#1d2b64', '#f8cdda', '#ffd27a'), poster('#42275a', '#734b6d', '#f4a261'), poster('#0f2027', '#2c5364', '#e9c46a'), poster('#7b1e3a', '#f08a5d', '#fff1c1'), poster('#134e5e', '#71b280', '#fdf6e3'), poster('#3a1c71', '#d76d77', '#ffaf7b')];

  { // «Центральный», Independence Avenue 13. The arcade and its lettering (red ЦЭНТРАЛЬНЫ between two dark «Кінатэатр») are already
    // part of the house (details.js); here are the poster cases on the piers and the clipped trees in tubs by the doors
    const F = frame(-1125.3, -932.14, .635, -.773);
    for (const k of [-1, 0, 1]){ F.topiary(k*8.6 - 1.9, 1.0); F.topiary(k*8.6 + 1.9, 1.0); }
    for (const [i, s] of [-12.9, -4.3, 4.3, 12.9].entries()) F.posterBox(pArt[i], s, 1.5, 1.0, .42);
    list.push({ id:'kino-centralny', F }); }

  { // «Победа», Internatsionalnaya 20: the ochre portico of four columns up the steps, «Победа» in script on the roof, «КІНАТЭАТР» over the left wing
    const F = frame(-1021.35, -516.45, -.469, .883), OC = 0xd9bd92, OCL = 0xeee3cc;   // sandy ochre like the walls (street photos, 18 December 2026)
    for (const s of [-6.3, -2.1, 2.1, 6.3]){ F.cyl(OC, .46, 6.9, s, .5, 3.9, { r2:.4, seg:14 }); F.box(OCL, 1.1, .3, 1.1, s, .2, 3.9); F.box(OCL, 1.15, .32, 1.15, s, 7.4, 3.9); }
    F.box(OC, 15.2, .95, 1.5, 0, 7.7, 3.9); F.box(OCL, 15.6, .18, 1.9, 0, 8.6, 3.9); F.box(OC, 15.2, .22, 3.6, 0, 8.4, 1.8);
    for (let i=0;i<4;i++) F.box(0xbdb4a6, 17 + i*.8, .15, 1.9 + i*.5, 0, .45 - i*.15, 3.9 + .2 + (i*.5)/2);
    F.box(0xcfc6b6, 15.6, .2, 4.9, 0, .4, 2.45);
    for (const s of [-4.2, 0, 4.2]){ F.box(0x4a2c1a, 1.5, 2.9, .1, s, .6, .06); F.box(0x1b1b1d, .05, 2.7, .12, s, .62, .06); }
    F.sign(label('Победа', { font:'script', col:'#eef1f4', stroke:'#4b5058', sw:.09, px:150 }), 0, 8.9, 3.7, 2.7);
    for (const s of [-3.4, 0, 3.4]) F.box(0x5a5f66, .07, 1.2, .07, s, 8.78, 3.6);
    F.sign(label('КІНАТЭАТР', { font:'wide', col:'#d5d9df', stroke:'#7c2f2a', sw:.07, px:84 }), -12.97, 8.62, 4.35, 1.3);
    for (const s of [-15, -11]) F.ball(0xf3efe2, .22, s, 4.2, 4.75);
    for (const s of [-8.4, 8.4]) F.flowers(s, .0, 6.6, 1.4, 0xd8457a, 0x8c8478);
    list.push({ id:'kino-pobeda', F }); }

  { // «Пионер» and the Puppet Theatre, Engelsa 20: the same glass front; grey spaced letters on a white fascia over each entrance
    const F = frame(-418.9, -725.6, .796, .605);
    for (const [txt, s] of [['п и о н е р', 13], ['ТЭАТР  ЛЯЛЕК', -14]]){ F.box(0xeeeeea, 9.4, 1.3, .5, s, 3.3, .3); F.sign(label(txt, { font:'wide', col:'#6a6f77', px:84 }), s, 3.36, .57, 1.18);
      F.box(0xc9a13c, .1, 3.3, .1, s - 1.9, 0, .2); F.box(0xc9a13c, .1, 3.3, .1, s + 1.9, 0, .2); F.box(0xc9a13c, .1, 3.3, .1, s, 0, .2); }
    F.posterBox(pArt[1], 8.2, 1.3); F.posterBox(pArt[4], 17.6, 1.3);
    list.push({ id:'kino-pioner', F }); }

  { // «Мир», Kozlova 4A: КИНОТЕАТР, big red МИР, КІНАТЭАТР along the top, poster cases either side of the door
    const F = frame(744.5, 283.8, .611, .791);
    F.sign(label('МИР', { font:'wide', col:'#d3352e', stroke:'#ffffff', sw:.05, px:150 }), 0, 5.55, .42, 1.9);
    const d = { font:'wide', col:'#2f3237', px:84 }; F.sign(label('КИНОТЕАТР', d), -7.4, 5.25, .42, .78); F.sign(label('КІНАТЭАТР', d), 7.4, 5.25, .42, .78);
    F.box(0xe6e2da, 5.4, .16, 1.7, 0, 3.0, .85); F.door(0x2a2422, 0, 2.2, 2.7);
    for (const [i, s] of [-10.4, -8.9, 8.9, 10.4].entries()) F.posterBox(pArt[(i*2 + 1) % 6], s, 1.2, 1.0);
    for (let i=0;i<3;i++) F.box(0xbdb7ac, 22 + i, .15, 2.2 + i*.5, 0, .3 - i*.15, (2.2 + i*.5)/2);
    F.topiary(-1.9, 1.0); F.topiary(1.9, 1.0);
    list.push({ id:'kino-mir', F }); }

  /* ================= on the avenue ================= */
  { // «Васількі», Independence Avenue 16: white name on the stone between two cornflowers, and the long dark glazed terrace under it
    const F = frame(-935.4, -835.4, -.643, .766);
    const w = F.sign(label('ВАСІЛЬКІ', { font:'wide', col:'#ffffff', stroke:'#3b3d42', sw:.07, px:92 }), 0, 5.9, .42, 1.5); for (const k of [-1, 1]) F.ball(0x3f6fd8, .3, k*(w/2 + .3), 6.65, .5, { sy:1 });
    F.pergola(0x34373c, -7, 27, 4.6, { roof:0x3d4046, text:label('ВАСІЛЬКІ', { font:'wide', col:'#ffffff', px:60 }), ts:-3, bloom:0x4f7fe0, tub:0x2c2e32 });
    list.push({ id:'vasilki', F }); }

  { // Marumi, Independence Avenue 18: the black terrace with the name in white capitals
    const F = frame(-818.1, -734.8, -.649, .761);
    F.pergola(0x1c1c1e, -7, 7, 4.2, { text:label('MARUMI', { font:'wide', col:'#ffffff', px:72 }), bloom:0xe8e4da, tub:0x1c1c1e, top:0x2a2a2c, chair:0x3a3a3c });
    list.push({ id:'marumi', F }); }

  { // the Central Bookshop (Belkniga), Independence Avenue 19: gold lettering over the shop windows by the corner
    const F = frame(-892.95, -736.9, .616, -.788), gold = { col:'#c79a1e', stroke:'#5a4310', sw:.06 };
    F.sign(label('Цэнтральная', { font:'script', px:96, ...gold }), -9, 4.75, .42, 1.6); F.sign(label('КНІГАРНЯ', { font:'serif', px:88, ...gold }), 5, 4.85, .42, 1.4);
    F.door(0x3a2a22, 6.6, 1.7, 2.7); F.topiary(5.4, .7, .8); F.topiary(7.8, .7, .8);
    for (const [i, s] of [-9.5, -3, 1.2].entries()){ F.box(0x4a5058, 3.2, 2.9, .08, s, .9, .05); F.posterBox(pArt[(i + 2) % 6], s, 1.45, 1.25); }
    list.push({ id:'kniharnia', F }); }

  { // Mak.by, Independence Avenue 23, at the corner with Lenina: white name on the stone, dark panels in the two arches, white parasols behind a wooden fence
    const F = frame(-688.8, -566.2, .628, -.778);
    F.sign(label('Mak.by', { font:'wide', col:'#ffffff', stroke:'#3b3d42', sw:.07, px:100 }), 0, 6.3, .42, 1.8);
    F.sign(label('MakCafe', { font:'wide', col:'#ffffff', bg:'#1f2622', px:66 }), 0, 4.7, .42, .95); F.sign(label('Mak.by', { font:'wide', col:'#ffffff', bg:'#1c1c1e', px:66 }), 7, 4.7, .42, .95);
    F.box(0x8a6a48, 18, .1, 5.2, 13, 0, 4.9, { bin:summer });
    for (const s of [5.2, 9.6, 14, 18.4, 21.8]) F.box(0x8a6238, 3.6, .95, .12, Math.min(s, 20.2), 0, 7.5, { bin:summer });
    for (const s of [7.5, 13, 18.5]){ F.parasol(0xf6f4ee, s, 5, 3.6); F.table(s - 1.1, 4.4, { top:0xcbb08a, chair:0x8a6238 }); F.table(s + 1.1, 5.8, { top:0xcbb08a, chair:0x8a6238 }); }
    list.push({ id:'mak', F }); }

  { // «Скіф», Independence Avenue 34: «кафе Скіф» in black gothic letters over each of the two arches of the corner tower, and the dark terrace with its striped edge along Frunze Street
    const ink = '#17171a', k = label('кафе', { font:'gothic', col:ink, px:70 }), n = label('Скіф', { font:'gothic', col:ink, px:110 });
    for (const [x, y, nx, ny] of [[249.45, 88.1, -.602, .799], [249.1, 84.95, -.799, -.602]]){ const F = frame(x, y, nx, ny); F.sign(k, 0, 7.3, .42, 1.1); F.sign(n, 0, 5.75, .42, 1.8); F.box(0x2a211c, 1.9, 3.6, .08, 0, .6, .04); for (let i=0;i<3;i++) F.box(0x9d968c, 3.2 + i*.6, .2, .5 + i*.4, 0, .4 - i*.2, (.5 + i*.4)/2); }
    const F = frame(255.5, 75.4, -.839, -.545);
    F.pergola(0x3a2a22, -6.5, 6.5, 4.3, { roof:0x2a2a2c, bloom:0xd8457a, tub:0x3a2a22, chair:0x3a2a22 });
    for (let i=0;i<26;i++) F.box(i % 2 ? 0xf3f1ec : 0x1c1c1e, .5, .5, .05, -6.25 + i*.5, 2.1, 4.4);
    list.push({ id:'skif', F }); }

  { // «Берёзка», Independence Avenue 40, on Victory Square: the dark glazed terrace round the curve of the house, flowers all along it
    const F = frame(413.8, 272.5, -.951, .309);
    F.pergola(0x1e1f22, -13, 13, 4.2, { text:label('БЕРЁЗКА', { font:'serif', col:'#f4efe2', px:72 }), bloom:0xe85a8a, tub:0x1e1f22, top:0xf2efe8 });
    F.sign(label('БЕРЁЗКА', { font:'serif', col:'#f4efe2', bg:'#1e1f22', px:72 }), 0, 4.2, .3, 1.15);
    list.push({ id:'berezka', F }); }

  /* ================= the side streets ================= */
  { // «Хинкальня», Karla Marksa 21: the name in white script on the yellow wall, the raised terrace behind iron railings thick with greenery, steps down to the right
    const F = frame(-953.7, -1008.2, .622, -.783);
    F.sign(label('Хинкальня', { font:'script', col:'#ffffff', stroke:'#3b3d42', sw:.07, px:96 }), -1, 4.5, .42, 1.6);
    F.block(-4.6, 4.5, 2.4); F.box(0x8f8a82, 6.6, 1.15, 2.3, -1.2, 0, 1.15); for (let i=0;i<5;i++) F.box(0x8f8a82, .42, 1.15 - i*.23, 1.1, 2.3 + i*.42, 0, 1.75);
    F.box(0x161618, 6.6, .05, .05, -1.2, 2.1, 2.28); for (let i=0;i<=11;i++) F.box(0x161618, .04, .95, .04, -4.5 + i*.6, 1.15, 2.28);
    for (let i=0;i<8;i++) F.ball(0x3c7a3a, .34, -4.2 + i*.85, 1.5, 2.2, { sy:.9 });
    F.table(-2.6, 1.2, { bin:solid, top:0x2a2a2c, chair:0x1f1f21 }); F.door(0x2a2422, -1, 1.4, 2.6, .06);
    for (const s of [-8.4, -6.2]) F.table(s, 3.2, { top:0x2a2a2c, chair:0x1f1f21 }); F.parasol(0xf1e6cf, -7.3, 3.2, 3.2);
    list.push({ id:'hinkalnia', F }); }

  { // Da Claudio, Karla Marksa 25, on the Komsomolskaya side: white name on the grey fascia, two big cream parasols, white cloths, a black fence with flowers
    const F = frame(-824.3, -897.7, -.829, -.56), nm = label('da Claudio', { font:'thin', col:'#ffffff', px:84 }), red = label('da Claudio', { font:'script', col:'#8e2a2f', px:72 });
    F.box(0x8d9196, 5.6, 1.05, .14, 0, 3.25, .08); F.sign(nm, 0, 3.3, .17, .95); F.door(0x2e2a28, 0, 1.5, 2.6);
    for (const s of [-2.9, 2.9]){ F.parasol(0xf3ead6, s, 4.1, 4.3); for (const [a, b] of [[-1.1, 3.1], [1.1, 3.1], [-1.1, 5.1], [1.1, 5.1]]) F.table(s + a, b, { top:0xffffff, chair:0x1e1e20 }); }
    for (const s of [-2.9, 2.9]) F.sign(red, s, 2.2, 6.27, .26, { out:true });
    F.box(0x18181a, 11.4, .9, .06, 0, 0, 6.9, { bin:summer }); for (const s of [-4.2, 0, 4.2]) F.flowers(s, .9, 6.9, 2.6, 0xd8457a, 0x18181a);
    list.push({ id:'claudio', F }); }

  { // «Кухмістр», Karla Marksa 40: the dark wooden terrace with flower boxes in front of the pilastered house
    const F = frame(-279.6, -508.0, -.617, .787);
    F.pergola(0x3b2b22, -6, 6, 3.6, { roof:0x2e2520, text:label('КУХМІСТР', { font:'serif', col:'#d9b45a', px:66 }), bloom:0xc94f6d, tub:0x5a4332, top:0xe9dcc3, chair:0x4a3426 });
    list.push({ id:'kuhmistr', F }); }

  { // Grand Café, Lenina 2: navy awnings over the arched windows, lanterns on brackets between them, flowers on the sills
    const F = frame(-892.1, -421.0, .57, -.822), t = label('Grand Café', { font:'serif', col:'#d9c58a', px:60 });
    for (const s of [-6.3, -2.1, 2.1, 6.3]){ F.awning(0x1c2a4a, s, 3.5, 3.1, 1.0, { text:t }); F.flowers(s, .95, .3, 2.4, 0xd8457a, 0x2a2a2e); }
    for (const s of [-4.2, 0, 4.2]){ F.box(0x1a1a1c, .06, .06, .5, s, 3.6, .3); F.box(0xf7e3a6, .26, .42, .26, s, 3.15, .5); F.box(0x1a1a1c, .32, .06, .32, s, 3.57, .5); }
    list.push({ id:'grand', F }); }

  { // «Планета Суши», Lenina 3: cream parasols on the pavement terrace behind a hedge, red awnings at the windows
    const F = frame(-824.8, -416.5, -.776, -.631);
    F.sign(label('ПЛАНЕТА СУШИ', { font:'wide', col:'#ffffff', bg:'#b8232a', px:66 }), 0, 4.2, .42, 1.05);
    for (const s of [-10.2, -7.2]) F.awning(0xb8232a, s, 3.3, 2.4, .9, { val:0xf3efe6 });
    for (const s of [-4.4, 0, 4.4]){ F.parasol(0xf0e8d6, s, 4.6, 3.4); F.table(s - .9, 4.2, { top:0x3a2f28, chair:0x2a2420 }); F.table(s + .9, 5.4, { top:0x3a2f28, chair:0x2a2420 }); }
    for (let i=0;i<9;i++) F.ball(0x3a7a3a, .55, -6.4 + i*1.6, .55, 7.2, { sy:1.0, bin:summer });
    list.push({ id:'planeta', F }); }

  { // 1884 D'Europe, in the Hotel Europe, Internatsionalnaya 28: burgundy awnings with the name in gold
    const F = frame(-850.0, -372.9, -.598, .802), t = label('1884 D’EUROPE', { font:'serif', col:'#e0c27a', px:60 });
    for (const s of [-4.4, 0, 4.4]){ F.awning(0x6b1f2b, s, 3.4, 3.2, 1.05, { text:t }); F.flowers(s, 0, 1.6, 2.2, 0xc94f6d, 0x3a2a26); }
    list.push({ id:'europe', F }); }

  { // Stories, Internatsionalnaya 14: a small black sign on a bracket, a rolled beige awning, window boxes, yellow chairs outside
    const F = frame(-1114.7, -561.2, -.576, .817), t = label('Stories', { font:'serif', col:'#ffffff', bg:'#151517', px:66 });
    F.box(0x151517, .1, .86, 1.3, 2.2, 3.0, .75); F.sign(t, 2.26, 3.02, .75, .82, { ry:Math.PI/2, w:1.26 }); F.sign(t, 2.14, 3.02, .75, .82, { ry:-Math.PI/2, w:1.26 }); F.sign(t, -.6, 3.6, .42, .8);
    F.box(0xd9c9a6, 3.6, .22, .3, -.6, 3.25, .2);
    for (const s of [-3.2, -.6, 2.0]) F.flowers(s, 1.0, .25, 1.5, 0x3f7d3a, 0x2a2420);
    for (const s of [-3.4, -1.2, 1.0]) F.table(s, 1.9, { top:0x8f9499, chair:0xf2c230 });
    list.push({ id:'stories', F }); }

  /* --- merge and add --- */
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mk = (bin, mat, shadow) => { if (!bin.length) return null; const m = new THREE.Mesh(mergeGeometries(bin), mat); m.castShadow = !!shadow; m.receiveShadow = !!shadow; group.add(m); return m; };
  const body = mk(solid, new THREE.MeshLambertMaterial({ vertexColors:true }), true);
  const out = mk(summer, new THREE.MeshLambertMaterial({ vertexColors:true }), true);
  mk(glass, new THREE.MeshLambertMaterial({ color:0x93a9ba, transparent:true, opacity:.3, depthWrite:false }), false);
  const ink = new THREE.MeshBasicMaterial({ map:tex, alphaTest:.45, side:THREE.DoubleSide, toneMapped:false });
  const text = mk(signs, ink, false), textOut = mk(signsOut, ink, false); for (const t of [text, textOut]) if (t) t.renderOrder = 2;
  const setSeason = season => { for (const m of [out, textOut]) if (m) m.visible = season !== 'winter'; };
  return { group, list, blocks, setSeason, atlas:cv, used:() => [ax, ay + rowH] };
}
