/* National figures of Belarusian letters, seated on benches around the centre. Each is one and a half times the size
   of the people in the street and opens a card with a well-known line in Belarusian when clicked.
   Every figure takes the place of an existing bench nearest to its chosen spot, so it sits beside a path and faces it.
   Quotes: checked against published texts, December 2026. All but Karatkievič's are long out of copyright; his is a single short line. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* Welding. A figure or a balcony is put together from dozens of little parts (fingers, buttons, balusters), and every part
   built on its own is a separate job for the browser on every frame, however small it is. The parts under `root` that never
   move and share a material are welded here into one mesh per material: the picture is exactly the same, the work far less.
   Left alone: anything invisible (the boxes that catch clicks), see-through, instanced, with children or with a special shader. */
export function fuse(root){
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4(), buckets = new Map(), plain = THREE.Material.prototype.onBeforeCompile;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o === root || o.children.length || !o.visible || o.userData.keep) return;
    const m = o.material, g0 = o.geometry;
    if (Array.isArray(m) || m.visible === false || m.transparent || m.vertexColors || m.onBeforeCompile !== plain || !g0.attributes.position || !g0.attributes.normal) return;
    for (let q = o.parent; q && q !== root; q = q.parent) if (!q.visible) return;
    rel.multiplyMatrices(inv, o.matrixWorld);
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2), 2));
    g.clearGroups(); g.applyMatrix4(rel);
    if (rel.determinant() < 0) for (const a of Object.values(g.attributes)){ const e = a.array, n = a.itemSize;      // mirrored part: keep its faces facing out
      for (let i = 0; i + 3*n <= e.length; i += 3*n) for (let k = 0; k < n; k++){ const t = e[i + n + k]; e[i + n + k] = e[i + 2*n + k]; e[i + 2*n + k] = t; } }
    const key = m.uuid + '|' + o.castShadow + '|' + o.receiveShadow + '|' + o.renderOrder + '|' + o.layers.mask;
    let b = buckets.get(key); if (!b) buckets.set(key, b = { m, o, geos:[], old:[] });
    b.geos.push(g); b.old.push(o);
  });
  for (const b of buckets.values()){
    if (b.geos.length < 2) continue;
    const g = mergeGeometries(b.geos, false); if (!g) continue;
    const mesh = new THREE.Mesh(g, b.m); mesh.castShadow = b.o.castShadow; mesh.receiveShadow = b.o.receiveShadow; mesh.renderOrder = b.o.renderOrder; mesh.layers.mask = b.o.layers.mask; mesh.userData.fused = b.old.length;
    for (const o of b.old) o.parent.remove(o);
    root.add(mesh);
  }
  return root;
}

export const FIGURES = [
  { id:'skaryna', n:'Francysk Skaryna', o:'Францыск Скарына', y:'c. 1470 – c. 1551', role:'First printer', at:[-1450, -1260],
    look:{ coat:0x7a1f2b, legs:0x7a1f2b, robe:true, hat:'beret', hatC:0x3a1015, hair:0x4a3526, book:0xc9a227 },
    q:'Люди, где зродилися и ускормлены суть по Бозе, к тому месту великую ласку имають.',
    from:'Preface to the Book of Judith, Prague, 1519, in the Old Belarusian of the original',
    en:'People hold a great love for the place where they were born and, by God\'s will, raised.',
    who:'A doctor from Polatsk who printed the first book in an East Slavic language, in Prague in 1517.' },
  { id:'ciotka', n:'Ciotka (Alaiza Paškievič)', o:'Цётка (Алаіза Пашкевіч)', y:'1876–1916', role:'Poet and teacher', at:[-1440, -1075],
    look:{ coat:0x2f4a5a, legs:0x2f4a5a, skirt:true, hat:'bun', hair:0x3b2a1e, book:0xe8e2d0 },
    q:'Хто адрокся мовы бацькоў сваіх, хто ўздзеў чужую апратку – той адышоў ад народа далёка-далёка.',
    from:'«Шануйце роднае слова!», 1914',
    en:'Whoever has renounced the language of their parents and put on foreign clothes has gone far, far from their people.',
    who:'Poet, teacher and nurse; wrote the first Belarusian reading books for children.' },
  { id:'bahusevic', n:'Francišak Bahuševič', o:'Францішак Багушэвіч', y:'1840–1900', role:'Poet', at:[-600, -445],
    look:{ coat:0x4a3a2c, legs:0x2a2622, hat:'none', hair:0x8a8a86, beard:0x8a8a86, book:0x6b2f2f },
    q:'Не пакідайце ж мовы нашай беларускай, каб не ўмёрлі!',
    from:'Preface to «Дудка беларуская», 1891',
    en:'Do not abandon our Belarusian language, lest you die!',
    who:'A lawyer and poet whose prefaces first argued that Belarusian is a language in its own right.' },
  { id:'bahdanovic', n:'Maksim Bahdanovič', o:'Максім Багдановіч', y:'1891–1917', role:'Poet', at:[-475, -520],
    look:{ coat:0x23262e, legs:0x23262e, hat:'none', hair:0x2a1d14, beard:0x2a1d14, book:0x2e5d86 },
    q:'І тчэ, забыўшыся, рука,\nЗаміж персідскага узора,\nЦвяток радзімы васілька.',
    from:'«Слуцкія ткачыхі», 1912',
    en:'And the hand, forgetting itself, weaves, in place of the Persian pattern, the cornflower of home.',
    who:'Born in Minsk; in a life of twenty-five years he brought the sonnet, the triolet and the rondeau into Belarusian verse.' },
  { id:'karatkievic', n:'Uładzimir Karatkievič', o:'Уладзімір Караткевіч', y:'1930–1984', role:'Writer', at:[-499, -690],
    look:{ coat:0x8a8478, legs:0x33383f, hat:'none', hair:0x5a4632, book:0x7a2430 },
    q:'Чалавек носіць сваё неба з сабою.',
    from:'«Ладдзя роспачы»',
    en:'A person carries their own sky with them.',
    who:'Novelist and poet of Belarusian history; he lived nearby, on Karla Marksa Street.' },
  { id:'kupala', n:'Yanka Kupala', o:'Янка Купала', y:'1882–1942', role:'Poet', at:[-215, -120],
    look:{ coat:0x2b2d33, legs:0x2b2d33, hat:'hat', hatC:0x1d1e22, hair:0x3a2c20, beard:0x3a2c20, book:0x2f6b45 },
    q:'А чаго ж, чаго захацелась ім,\nПагарджаным век, ім, сляпым, глухім?\n– Людзьмі звацца.',
    from:'«А хто там ідзе?», 1905–1907',
    en:'And what is it they have come to want, scorned for an age, blind and deaf? To be called human.',
    who:'People\'s Poet of Belarus. The park beside this bench carries his name.' },
  { id:'kolas', n:'Yakub Kolas', o:'Якуб Колас', y:'1882–1956', role:'Poet and novelist', at:[300, 70],
    look:{ coat:0x6a6258, legs:0x34302c, hat:'cap', hatC:0x4a443d, hair:0x8f8b84, beard:0x8f8b84, book:0x9a6b2a },
    q:'Мой родны кут, як ты мне мілы!..\nЗабыць цябе не маю сілы!',
    from:'«Новая зямля», 1923',
    en:'My native corner, how dear you are to me! I have not the strength to forget you.',
    who:'People\'s Poet of Belarus; a village teacher whose verse epic "The New Land" is a portrait of peasant life.' },
  { id:'mielez', n:'Ivan Mielež', o:'Іван Мележ', y:'1921–1976', role:'Novelist', at:[-1000, -700],
    look:{ coat:0x4b5563, legs:0x2b2d33, hat:'none', hair:0x3a3028, book:0x3f6b3a },
    q:'Хаты былі на востраве.',
    from:'The opening sentence of «Людзі на балоце», 1962',
    en:'The houses stood on an island.',
    who:'His "Palessie Chronicle" follows a marsh village through the 1920s and is counted among the best Belarusian novels.' },
  { id:'baradulin', n:'Ryhor Baradulin', o:'Рыгор Барадулін', y:'1935–2014', role:'Poet', at:[-800, -560],
    look:{ coat:0x6b4f3a, legs:0x33383f, hat:'none', hair:0xb9b6b0, beard:0xb9b6b0, book:0x8a2f2f },
    q:'І душой, і думкамі, і ўспамінамі я на сваёй радзіме.',
    from:'From his "rules of life", collected by Siarhiej Šapran',
    en:'In soul, in thought and in memory I am in my homeland.',
    who:'People\'s Poet of Belarus, from a farmstead near Ušačy; he said he never felt at home in Minsk.' },
  { id:'lucanok', n:'Ihar Łučanok', o:'Ігар Лучанок', y:'1938–2018', role:'Composer', at:[-300, -330],
    look:{ coat:0x2b2d33, legs:0x2b2d33, hat:'none', hair:0x9a968f, accordion:true },
    q:'Бог даў мне мелодыю, ад таты, ад мамы.',
    from:'From an interview',
    en:'God gave me melody, from my father, from my mother.',
    who:'Composer of songs known across the Soviet Union, among them «Алеся» and «Вераніка».' },
  { id:'dubouka', n:'Uładzimir Duboŭka', o:'Уладзімір Дубоўка', y:'1900–1976', role:'Poet', at:[100, 0],
    look:{ coat:0x5a5348, legs:0x2f2c28, hat:'hat', hatC:0x3a352f, hair:0x8f8b84, beard:0x8f8b84, book:0xa33a3a },
    q:'О Беларусь, мая шыпшына,\nзялёны ліст, чырвоны цвет!\nУ ветры дзікім не загінеш,\nчарнобылем не зарасцеш.',
    from:'«О Беларусь, мая шыпшына…», 1925',
    en:'O Belarus, my wild rose, green of leaf and red of bloom! You will not perish in the wild wind, nor be overgrown with wormwood.',
    who:'The leading poet of the 1920s; he then spent almost three decades in camps and exile.' },
  { id:'krapiva', n:'Kandrat Krapiva', o:'Кандрат Крапіва', y:'1896–1991', role:'Satirist and playwright', at:[-650, -250],
    look:{ coat:0x3f4a3a, legs:0x2b2d2b, hat:'none', hair:0xc9c6c0, book:0x4a6b8a },
    q:'Другі баран – ні «бэ», ні «мя»,\nА любіць гучнае імя.',
    from:'The moral of the fable «Дыпламаваны баран», 1926',
    en:'Many a ram can say neither "baa" nor "meh", yet loves a grand title.',
    who:'Fable writer and author of the comedy «Хто смяецца апошнім»; his pen name means "nettle".' },
  { id:'harecki', n:'Maksim Harecki', o:'Максім Гарэцкі', y:'1893–1938', role:'Writer', at:[-1250, -1000],
    look:{ coat:0x3a3f52, legs:0x2a2c33, hat:'none', hair:0x2f241c, beard:0x2f241c, book:0x6b5a2a },
    q:'Жыццё, жыццё, што ты такое ёсць?',
    from:'From his prose',
    en:'Life, life, what are you?',
    who:'Prose writer and historian of Belarusian literature; shot in 1938.' },
  { id:'zylka', n:'Uładzimir Žyłka', o:'Уладзімір Жылка', y:'1900–1933', role:'Poet', at:[430, 250],
    look:{ coat:0x2f3640, legs:0x2f3640, hat:'none', hair:0x4a3a2a, book:0x7a6a8a },
    q:'Няшчасце і пакута заложаны не ў рэчах, а ў нас саміх.',
    from:'Diary, 15 March 1923',
    en:'Unhappiness and suffering lie not in things but in ourselves.',
    who:'A lyric poet of West Belarus and Prague who moved to Minsk in 1926 and died in exile.' },
  { id:'corny', n:'Kuźma Čorny', o:'Кузьма Чорны', y:'1900–1944', role:'Novelist', at:[-60, -330],
    look:{ coat:0x4a4038, legs:0x2b2622, hat:'cap', hatC:0x2f2a26, hair:0x2a2018, book:0x2f4f4f },
    q:'Божа, напішы за мяне мае раманы…',
    from:'Diary, 1944',
    en:'God, write my novels for me…',
    who:'The founder of the Belarusian psychological novel; he died weeks after writing this.' },
  { id:'biadulia', n:'Zmitrok Biadulia', o:'Змітрок Бядуля', y:'1886–1941', role:'Poet and prose writer', at:[-1164.0, -168.3], dir:310, own:true,
    look:{ coat:0x3d3a36, legs:0x2b2826, hat:'hat', hatC:0x26231f, hair:0x2e241c, beard:0x2e241c, book:0x7a5a2a },
    q:'Тут кожны крок абвеен казкай сівай',
    from:'«Беларусь», from the collection «Пад родным небам», 1922',
    en:'Here every step is wrapped in an ancient tale.',
    who:'Born Samuil Plavnik into a Jewish family, he wrote in Belarusian and became one of the classic writers of the Nasha Niva generation. Old Nemiga was one of the main streets of Jewish Minsk.' },
];

/* choose a bench for each figure (nearest to its spot, already turned to face a path) and take it out of the ordinary benches */
export function prepFigures(D){
  const used = new Set(); D.figs = [];
  for (const F of FIGURES){
    let best = -1, bd = 1e9;
    D.objects.forEach((o, i) => { if (o[0] !== 'bench' || !(o[5] >= 0) || used.has(i)) return;
      if (D.figs.some(g => Math.hypot(g.x - o[1], g.y - o[2]) < 30)) return;
      const d = Math.hypot(o[1] - F.at[0], o[2] - F.at[1]); if (d < bd){ bd = d; best = i; } });
    if (F.own || best < 0 || bd > 260){ D.figs.push({ F, x:F.at[0], y:F.at[1], dir:F.dir ?? 180 }); continue; }      // own: a bench of its own at `at`, facing `dir`
    used.add(best); const o = D.objects[best]; D.figs.push({ F, x:o[1], y:o[2], dir:o[5] });
  }
  // the ordinary bench is replaced; neighbours closer than 3 m would poke through the larger one
  D.objects = D.objects.filter((o, i) => !(o[0] === 'bench' && (used.has(i) || D.figs.some(g => Math.hypot(g.x - o[1], g.y - o[2]) < 3))));
}

export function buildFigures({ D, P, camera }){
  const group = new THREE.Group(), pick = [], S = 1.5;
  const mats = new Map(), mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color:c })); return mats.get(c); };
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = '#9b2335'; x.lineWidth = 8; x.stroke();
    x.fillStyle = '#9b2335'; x.font = 'bold 84px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('«»', 64, 58);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const SKIN = 0xf0c9a8, WOOD = 0x7a5a3c, IRON = 0x2b2b2b;
  D.figs.forEach((f, i) => {
    const L = f.F.look, g = new THREE.Group();
    const add = (geo, c, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
    const box = (w, h, d, c, x, y, z) => add(new THREE.BoxGeometry(w, h, d), c, x, y + h/2, z);
    const cap = (r, len, c, x, y, z, rx = 0, rz = 0) => add(new THREE.CapsuleGeometry(r, len, 3, 8), c, x, y, z, rx, rz);
    // bench: plank seat and back on iron ends (seat faces +z)
    for (const z of [-.14, 0, .14]) box(1.8, .05, .12, WOOD, 0, .43, z);
    for (const y of [.58, .74, .9]) box(1.8, .11, .04, WOOD, 0, y, -.24);
    for (const x of [-.8, .8]){ box(.06, .45, .46, IRON, x, 0, 0); box(.06, .58, .05, IRON, x, .45, -.24); box(.06, .05, .4, IRON, x, .62, -.03); }
    // seated figure, a little left of centre with a book beside or in hand
    const X = -.12;
    if (L.skirt || L.robe){ const sk = new THREE.CylinderGeometry(.2, .3, .5, 10); add(sk, L.legs, X, .25, .3); cap(.2, .22, L.legs, X, .56, .14, Math.PI/2); }
    else { for (const s of [-.11, .11]){ cap(.085, .3, L.legs, X + s, .56, .16, Math.PI/2); cap(.075, .3, L.legs, X + s, .27, .36); } }
    for (const s of [-.11, .11]) cap(.075, .1, 0x18130f, X + s, .06, .43, Math.PI/2);
    cap(.25, .36, L.coat, X, .9, -.04, -.08);                                   // torso
    cap(.07, .3, L.coat, X - .3, .92, .02, .5, -.12); cap(.07, .3, L.coat, X + .3, .92, .02, .5, .12);       // upper arms
    cap(.06, .22, L.coat, X - .24, .72, .22, 1.35, .35); cap(.06, .22, L.coat, X + .24, .72, .22, 1.35, -.35); // forearms to the lap
    add(new THREE.SphereGeometry(.065, 8, 6), SKIN, X - .13, .7, .33); add(new THREE.SphereGeometry(.065, 8, 6), SKIN, X + .13, .7, .33);
    if (L.accordion){                                                           // a button accordion on the knees
      box(.14, .36, .2, 0x8a1c24, X - .2, .62, .3); box(.14, .36, .2, 0x8a1c24, X + .2, .62, .3);
      for (let k=-2;k<=2;k++) box(.035, .32, .18, k % 2 ? 0x1c1c1c : 0xf2efe6, X + k*.05, .64, .3);
    } else {
      box(.3, .035, .22, L.book, X, .665, .34).rotation.x = -.35;               // an open book on the lap
      box(.26, .012, .19, 0xfaf6ea, X, .7, .34).rotation.x = -.35; }
    add(new THREE.SphereGeometry(.19, 14, 10), SKIN, X, 1.46, 0);               // head
    const hairG = new THREE.SphereGeometry(.2, 14, 8, 0, Math.PI*2, 0, Math.PI*.52); add(hairG, L.hair, X, 1.47, -.02, -.25);
    if (L.beard) add(new THREE.SphereGeometry(.105, 10, 6), L.beard, X, 1.37, .13).scale.set(1.25, .5, .6);   // moustache
    if (L.id === 'beardFull') {}
    if (L.hat === 'beret'){ add(new THREE.CylinderGeometry(.24, .2, .08, 12), L.hatC, X, 1.63, 0); }
    if (L.hat === 'hat'){ add(new THREE.CylinderGeometry(.3, .3, .025, 16), L.hatC, X, 1.6, 0); add(new THREE.CylinderGeometry(.17, .19, .16, 14), L.hatC, X, 1.69, 0); }
    if (L.hat === 'cap'){ add(new THREE.CylinderGeometry(.2, .2, .08, 14), L.hatC, X, 1.63, -.01); box(.2, .02, .12, L.hatC, X, 1.6, .2); }
    if (L.hat === 'bun') add(new THREE.SphereGeometry(.09, 8, 6), L.hair, X, 1.56, -.17);
    g.scale.setScalar(S); g.position.copy(P(f.x, f.y, 0)); g.rotation.y = -THREE.MathUtils.degToRad(f.dir); group.add(g);
    f.tgt = g.position.clone(); f.tgt.y += 1.25*S;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2, 1.9, 1.1), new THREE.MeshBasicMaterial({ visible:false })); hit.position.set(0, .95, .08); hit.userData.figure = i; g.add(hit); pick.push(hit);
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, depthTest:false, transparent:true, fog:false })); mark.renderOrder = 5;
    mark.position.copy(g.position); mark.position.y += 3.9; mark.userData.figure = i; group.add(mark); pick.push(mark);
  });
  fuse(group);
  const tick = () => { for (const s of pick) if (s.isSprite){ const d = camera.position.distanceTo(s.position), k = THREE.MathUtils.clamp(d*.024, 1.2, 10); s.scale.set(k, k, 1); s.visible = d < 1100; } };
  return { group, pick, tick, list:D.figs };
}

/* The station attendant: an original character (not the metro's own mascot) who stands by an entrance to
   Kastryčnickaja / Kupalaŭskaja and tells the story of the Minsk Metro. One and a half times life size, like the writers. */
export function buildAttendant({ P, camera }){
  const X0 = -601.3, Y0 = -501.6, DIR = 51, S = 1.5;
  const group = new THREE.Group(), g = new THREE.Group(), pick = [];
  const mats = new Map(), mat = (c, o) => { const k = c + (o ? 'b' : ''); if (!mats.has(k)) mats.set(k, o ? new THREE.MeshBasicMaterial({ color:c, toneMapped:false }) : new THREE.MeshLambertMaterial({ color:c })); return mats.get(k); };
  const add = (geo, c, x, y, z, rx = 0, rz = 0, basic = false) => { const m = new THREE.Mesh(geo, mat(c, basic)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
  const cap = (r, len, c, x, y, z, rx = 0, rz = 0) => add(new THREE.CapsuleGeometry(r, len, 4, 10), c, x, y, z, rx, rz);
  const sph = (r, c, x, y, z) => add(new THREE.SphereGeometry(r, 12, 9), c, x, y, z);
  const NAVY = 0x1f3a6b, GOLD = 0xe0b84a, SKIN = 0xf2cdb0, WHITE = 0xf4f1ea, RED = 0xc8262e;
  // legs and polished shoes
  for (const s of [-.12, .12]){ cap(.09, .42, 0x16294d, s, .36, 0); cap(.085, .14, 0x15110e, s, .07, .06, Math.PI/2); }
  // a long uniform coat over a comfortable belly, gold buttons, a belt
  cap(.3, .5, NAVY, 0, 1.0, 0); sph(.31, NAVY, 0, .86, .05);
  add(new THREE.CylinderGeometry(.33, .36, .28, 14), NAVY, 0, .62, 0);
  add(new THREE.TorusGeometry(.325, .028, 6, 20), 0x15110e, 0, .84, .02, Math.PI/2);
  sph(.035, GOLD, 0, .84, .345);
  for (const y of [.98, 1.1, 1.22]) for (const s of [-.07, .07]) sph(.026, GOLD, s, y, .295 - (y - .98)*.12);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.2, .035, .09), GOLD, s*.3, 1.4, 0);                // epaulettes
  add(new THREE.CylinderGeometry(.11, .15, .1, 10), WHITE, 0, 1.42, .02);                              // collar
  // right arm raised in a wave, left arm holding the signal disc
  cap(.075, .3, NAVY, -.4, 1.42, 0, 0, .95); cap(.065, .26, NAVY, -.62, 1.72, 0, 0, .25); sph(.085, WHITE, -.67, 1.93, 0);
  cap(.075, .3, NAVY, .38, 1.18, .06, -.5, -.3); cap(.065, .24, NAVY, .46, 1.0, .3, -1.25, -.1); sph(.08, WHITE, .47, .98, .46);
  add(new THREE.CylinderGeometry(.018, .018, .5, 6), 0x3a2c20, .47, 1.2, .46);
  add(new THREE.CylinderGeometry(.19, .19, .025, 20), WHITE, .47, 1.52, .46, Math.PI/2);
  add(new THREE.TorusGeometry(.16, .028, 6, 22), RED, .47, 1.52, .475); add(new THREE.CylinderGeometry(.07, .07, .03, 14), RED, .47, 1.52, .47, Math.PI/2);
  // a round, kind face: rosy cheeks, bright eyes with smile lines, a white moustache over a wide smile
  sph(.22, SKIN, 0, 1.66, 0);
  for (const s of [-1, 1]){
    add(new THREE.SphereGeometry(.03, 8, 6), 0x23180f, s*.08, 1.7, .2, 0, 0, true);
    add(new THREE.SphereGeometry(.011, 6, 4), 0xffffff, s*.072, 1.71, .226, 0, 0, true);
    const brow = add(new THREE.TorusGeometry(.045, .012, 4, 10, Math.PI), 0xd9d6cf, s*.08, 1.735, .2); brow.rotation.z = s*-.15;
    const ch = sph(.055, 0xf0a59a, s*.13, 1.62, .165); ch.scale.set(1, .8, .5);
    sph(.05, SKIN, s*.215, 1.66, 0).scale.set(.5, 1, .8);                                              // ears
    const m2 = add(new THREE.CapsuleGeometry(.03, .09, 3, 8), WHITE, s*.06, 1.59, .21, 0, s*1.25); m2.scale.set(1, 1, .7);
    add(new THREE.SphereGeometry(.2, 10, 6, 0, Math.PI*2, Math.PI*.42, Math.PI*.25), 0xdedbd4, 0, 1.66, -.02);   // grey hair under the cap
  }
  sph(.04, 0xeeb49c, 0, 1.64, .22);                                                                   // nose
  const smile = add(new THREE.TorusGeometry(.075, .014, 5, 14, Math.PI), 0x8a2f2f, 0, 1.585, .185, 0, 0, true); smile.rotation.z = Math.PI; smile.rotation.x = -.25;
  // peaked cap: navy crown, red band, gold badge, shiny peak
  add(new THREE.CylinderGeometry(.215, .2, .07, 18), RED, 0, 1.83, 0);
  add(new THREE.CylinderGeometry(.27, .22, .09, 18), NAVY, 0, 1.91, 0);
  const peak = add(new THREE.CylinderGeometry(.2, .2, .02, 16, 1, false, -Math.PI/2.6, Math.PI/1.3), 0x15110e, 0, 1.8, .1); peak.rotation.x = .18;
  sph(.035, GOLD, 0, 1.845, .205);
  g.scale.setScalar(S); g.position.copy(P(X0, Y0, 0)); g.rotation.y = -THREE.MathUtils.degToRad(DIR); group.add(g);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 1), new THREE.MeshBasicMaterial({ visible:false })); hit.position.set(0, 1.1, 0); hit.userData.attendant = 1; g.add(hit); pick.push(hit);
  const tgt = g.position.clone(); tgt.y += 1.2*S;
  // his pointer, like the writers' and the residents': tap it for the story of the metro (the page paints the pin on it)
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest:false, transparent:true, fog:false })); mark.renderOrder = 5;
  mark.position.copy(g.position); mark.position.y += 2.15*S + .7; mark.userData.attendant = 1; group.add(mark); pick.push(mark);
  fuse(group);
  const tick = () => { const d = camera.position.distanceTo(mark.position), k = THREE.MathUtils.clamp(d*.024, 1.2, 10); mark.scale.set(k, k, 1); mark.visible = d < 1100; };
  return { group, pick, tgt, dir:DIR, tick };
}
