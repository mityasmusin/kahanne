/* What is new on the map, and what is being built right now.

   NEWS is the map's own diary, newest first: one line per district, feature or big fix. The "New" button over the map lists
   it, flies to each entry, and marks the entries a visitor has not seen since their last visit (so people can come back
   to watch the city grow). To add a line: date (YYYY-MM-DD), a title and a short note in the three languages, and the view
   to fly to (x, y in map metres, distance, compass bearing, tilt), as the share links give them.

   BUILDING is the district under construction: tower cranes stand on it until it opens. Move it when the work moves on,
   or set it to null when nothing is being built. */
import * as THREE from 'three';

export const NEWS = [
  { date:'2026-12-21', kind:'feature',
    t:{ be:'Гісторыі і людзі новых раёнаў', ru:'Истории и люди новых районов', en:'Stories and people in the new districts' },
    n:{ be:'Ратуша, саборы, опера, Асмалоўка і іншыя будынкі адкрываюць свае гісторыі; новыя жыхары на балконах, Змітрок Бядуля на лаўцы, ліхтаршчык, маладыя, танцоўшчыца і гарманіст, а пад вуліцай Няміга зноў бачна раку. Будынкі, якія можна адкрыць, цяпер ціха свецяцца',
        ru:'Ратуша, соборы, опера, Осмоловка и другие здания открывают свои истории; новые жители на балконах, Змитрок Бядуля на скамейке, фонарщик, молодожёны, танцовщица и аккордеонист, а под улицей Немига снова видна река. Здания, которые можно открыть, теперь тихо светятся',
        en:'The Town Hall, the cathedrals, the opera, Asmolovka and more now open their stories; new residents on their balconies, Zmitrok Biadulia on a bench, a lamplighter, newlyweds, a dancer and an accordion player, and the river shows again under Nemiga Street. Buildings that open a card now glow softly' },
    view:[-950, -230, 330, 200, 40] },
  { date:'2026-12-20', kind:'feature',
    t:{ be:'Тралейбус 22 і аўтобус 100, гукі горада, паштоўкі', ru:'Троллейбус 22 и автобус 100, звуки города, открытки', en:'Trolleybus 22 and bus 100, city sounds, postcards' },
    n:{ be:'Транспарт ходзіць па сапраўдным раскладзе: націсніце на машыну, каб праехацца. Кнопка з дынамікам уключае гукі вуліцы, кнопка з камерай робіць паштоўку з віду',
        ru:'Транспорт ходит по настоящему расписанию: нажмите на машину, чтобы проехаться. Кнопка с динамиком включает звуки улицы, кнопка с камерой делает открытку из вида',
        en:'Transport runs to its real timetable: click a vehicle to ride it. The speaker button turns on the sounds of the street, the camera button makes a postcard of the view' },
    view:[-409, -384, 230, 40, 16] },
  { date:'2026-12-18', kind:'district',
    t:{ be:'Няміга і Верхні горад', ru:'Немига и Верхний город', en:'Nemiga and the Upper Town' },
    n:{ be:'Ратуша, саборы і вуліца Няміга. Дамы яшчэ правяраюцца з вуліцы, дом за домам', ru:'Ратуша, соборы и улица Немига. Дома ещё проверяются с улицы, дом за домом', en:'The town hall, the cathedrals and Nemiga street. The houses are still being checked from the street, house by house' },
    view:[-1000, -380, 720, 60, 34] },
  { date:'2026-12-17', kind:'district',
    t:{ be:'Опера і наваколле', ru:'Опера и окрестности', en:'The Opera and its surroundings' },
    n:{ be:'Тэатр оперы і балета на пагорку над Свіслаччу і кварталы вакол яго', ru:'Театр оперы и балета на холме над Свислочью и кварталы вокруг него', en:'The Opera and Ballet Theatre on its hill above the Svislach, and the blocks around it' },
    view:[-560, 420, 520, 15, 32] },
  { date:'2026-12-17', kind:'district',
    t:{ be:'Асмалоўка', ru:'Осмоловка', en:'Asmolovka' },
    n:{ be:'Пасляваенныя двух- і трохпавярховыя дамы паміж Камуністычнай і Куйбышава, кожны па панарамах', ru:'Послевоенные двух- и трёхэтажные дома между Коммунистической и Куйбышева, каждый по панорамам', en:'The post-war two- and three-storey houses between Kamunistychnaya and Kuybyshava, each from the panoramas' },
    view:[-560, 800, 480, 35, 36] },
  { date:'2026-12-14', kind:'district',
    t:{ be:'Праспект: ад плошчы Незалежнасці да плошчы Перамогі', ru:'Проспект: от площади Независимости до площади Победы', en:'The avenue: Independence Square to Victory Square' },
    n:{ be:'Першая версія карты. Фасады і паверхі звераны з вулічнымі панарамамі, дом за домам', ru:'Первая версия карты. Фасады и этажи сверены с уличными панорамами, дом за домом', en:'The first version of the map. Facades and storeys checked against the street panoramas, house by house' },
    view:[-560, -385, 900, 42, 30] },
];

export const BUILDING = { x:-1250, y:-650, r:230, since:'2026-12-17',
  t:{ be:'Няміга', ru:'Немига', en:'Nemiga' } };

/* tower cranes on the district under construction: a lattice mast, a jib with its trolley and hook, a counter-jib with
   the weights, a cab; they turn slowly, as cranes do when nobody is watching */
export function buildCranes({ P, site = BUILDING, n = 3, free = () => true }){
  const group = new THREE.Group(), cranes = [];
  if (!site) return { group, cranes, tick(){} };
  const yellow = new THREE.MeshStandardMaterial({ color:0xf0b429, roughness:.6, metalness:.2 }), red = new THREE.MeshStandardMaterial({ color:0xc8102e, roughness:.6 });
  const grey = new THREE.MeshStandardMaterial({ color:0x50555c, roughness:.7, metalness:.3 }), lamp = new THREE.MeshBasicMaterial({ color:0xff3030 });
  const box = (w, h, d, m) => { const g = new THREE.BoxGeometry(w, h, d); return new THREE.Mesh(g, m); };
  const lattice = (len, s, along) => {      // a square lattice beam: four chords and a few diagonals, as one merged mesh
    const g = new THREE.Group(), c = s/2, t = s*.2;
    for (const [a, b] of [[c, c], [c, -c], [-c, c], [-c, -c]]){ const m = along === 'y' ? box(t, len, t, yellow) : box(len, t, t, yellow); if (along === 'y') m.position.set(a, len/2, b); else m.position.set(len/2, a, b); g.add(m); }
    const step = s*1.5; for (let u = step/2; u < len; u += step){ const m = along === 'y' ? box(s, t, t, yellow) : box(t, s, t, yellow); if (along === 'y') m.position.set(0, u, c*(Math.floor(u/step) % 2 ? 1 : -1)); else m.position.set(u, 0, c*(Math.floor(u/step) % 2 ? 1 : -1)); g.add(m); }
    return g; };
  for (let i=0;i<n;i++){
    // a spot on open ground near its place on the ring (not inside a house or in the river)
    const a0 = i/n*Math.PI*2 + .7, H = 34 + i*5, J = 30 + i*4; let x = site.x + Math.cos(a0)*site.r*.75, y = site.y + Math.sin(a0)*site.r*.75;
    const clear = (px, py) => [[0, 0], [3, 3], [-3, 3], [3, -3], [-3, -3]].every(([ox, oy]) => free(px + ox, py + oy));
    search: for (let k = 0; k < 60; k++){ const a = a0 + (k % 2 ? 1 : -1)*Math.floor((k + 1)/2)*.17, r = site.r*(.75 - .012*k); const px = site.x + Math.cos(a)*r, py = site.y + Math.sin(a)*r;
      if (clear(px, py)){ x = px; y = py; break search; } }
    const cr = new THREE.Group(); cr.position.copy(P(x, y, 0));
    const base = box(5, .8, 5, grey); base.position.y = .4; cr.add(base);
    cr.add(lattice(H, 2.2, "y"));
    const top = new THREE.Group(); top.position.y = H; cr.add(top);
    const slew = box(2.2, 1.6, 2.2, yellow); slew.position.y = .8; top.add(slew);
    const cab = box(1.6, 1.8, 1.8, grey); cab.position.set(1.6, 2.2, 1.4); top.add(cab);
    const jib = lattice(J, 1.3, 'x'); jib.position.set(1, 1.6, 0); top.add(jib);
    const cj = lattice(9, 1.3, 'x'); cj.rotation.y = Math.PI; cj.position.set(-1, 1.6, 0); top.add(cj);
    const cw = box(1.4, 1.6, 2.4, grey); cw.position.set(-8.5, 1.9, 0); top.add(cw);
    const apex = lattice(7, .8, 'y'); apex.position.set(0, 2.4, 0); top.add(apex);
    for (const [ex, ey] of [[J*.95, 1.9], [-8.5, 2.3]]){ const d = Math.hypot(ex, 9.4 - ey), tie = box(d, .06, .06, grey); tie.position.set(ex/2, (9.4 + ey)/2, 0); tie.rotation.z = Math.atan2(9.4 - ey, ex); top.add(tie); }
    const light = new THREE.Mesh(new THREE.SphereGeometry(.25, 6, 5), lamp); light.position.set(0, 9.7, 0); top.add(light);
    const trolley = box(1.2, .5, 1.5, red); trolley.position.set(J*.5, 1.2, 0); top.add(trolley);
    const cable = box(.05, 1, .05, grey); cable.position.set(0, -.5, 0); trolley.add(cable);
    const hook = box(.5, .7, .5, red); hook.position.set(0, -1, 0); trolley.add(hook);
    const load = box(2.4, 1.2, 1.2, i % 2 ? red : grey); load.position.y = -.9; hook.add(load);
    cr.traverse(m => { if (m.isMesh){ m.castShadow = true; m.receiveShadow = false; } });
    cranes.push({ g:cr, top, trolley, cable, hook, J, H, ph:i*2.1, light });
    group.add(cr);
  }
  return { group, cranes, site,
    tick(t, night = 0){ for (const c of cranes){ const s = t*.05 + c.ph;
      c.top.rotation.y = Math.sin(s)*1.4 + Math.sin(s*.37)*.6;
      const u = .35 + .3*Math.sin(s*1.7 + 1), drop = 6 + (c.H - 8)*(.5 + .5*Math.sin(s*1.1)); c.trolley.position.x = c.J*u;
      c.cable.scale.y = drop; c.cable.position.y = -drop/2; c.hook.position.y = -drop;
      c.light.visible = night > .3 ? (Math.floor(t*1.2) % 2 === 0) : false; } } };
}
