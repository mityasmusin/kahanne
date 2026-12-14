/* Cafés that are open today (checked December 2026), each on the street front of its own building:
   a sign over the entrance, an awning and a summer terrace with tables and parasols. Decoration only: nothing here is clickable.
   Positions are a point on the building's street-facing wall and that wall's outward normal (data coordinates). */
import * as THREE from 'three';

export const CAFES = [
  { id:'centralny', n:'«Центральный» coffee bar', sign:'ЦЕНТРАЛЬНЫЙ', o:'Кафетэрый «Цэнтральны»', addr:'Independence Avenue 23',
    x:-623.5, y:-513.6, nx:.628, ny:-.778, bi:2460, col:'#7a1f2b', awn:['#7a1f2b','#f3e9d6'],
    what:'The coffee bar in the «Центральный» food hall next to October Square — a Minsk institution. The shop has carried its name since 1977, and people still come for the "Oskar": coffee with raw egg whipped to a foam and a drop of cognac, drunk at the counter with a view of the avenue.' },
  { id:'lakomka', n:'«Лакомка»', sign:'ЛАКОМКА', o:'«Ласунка»', addr:'Independence Avenue 19',
    x:-835.6, y:-688.5, nx:.625, ny:-.781, bi:2492, col:'#b24a72', awn:['#d0668e','#fff3f7'],
    what:'A confectioner\'s shop with a coffee bar, one of about fifteen branches of the «Лакомка» chain: cakes and pastries by the counter, coffee to stay or take away.' },
  { id:'news', n:'News Café', sign:'NEWS CAFÉ', o:'News Café', addr:'Karla Marksa Street 34',
    x:-524.9, y:-701.0, nx:-.605, ny:.796, bi:2449, col:'#1f2937', awn:['#1f2937','#e5e7eb'],
    what:'For years one of the places to be seen on Karla Marksa: Italian and international cooking, breakfasts from eight in the morning, and a reputation that made a booking wise on busy evenings.' },
  { id:'grunvald', n:'«Грюнвальд»', sign:'ГРЮНВАЛЬД', o:'«Грунвальд»', addr:'Karla Marksa Street 19',
    x:-982.8, y:-1031.0, nx:.614, ny:-.789, bi:2503, col:'#5a3a1e', awn:['#6b4423','#e9dcc3'],
    what:'Old Belarusian cooking in rooms dressed like a 19th-century gentry manor, with house-made fruit and herb liqueurs. Rated 4.9 from more than three thousand reviews on Yandex Maps; in summer there is a terrace on the street.' },
  { id:'yanki', n:'«У Янки»', sign:'У ЯНКІ', o:'«У Янкі»', addr:'Karla Marksa Street 21',
    x:-921.8, y:-982.9, nx:.622, ny:-.783, bi:2497, col:'#2f5d3a', awn:['#2f5d3a','#f1ead8'],
    what:'Belarusian home cooking — dumplings, draniki, sausages from the grill — and a summer terrace. Named among the best cafés of 2026 in the 2GIS awards.' },
];

const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function buildCafes({ P, D, camera }){
  const group = new THREE.Group(), terrace = new THREE.Group(), pick = [], list = [];
  group.add(terrace);
  const cup = tex(128, 128, (x) => { x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = '#6b4423'; x.lineWidth = 8; x.stroke();
    x.fillStyle = '#6b4423'; x.beginPath(); x.moveTo(36, 52); x.lineTo(84, 52); x.lineTo(78, 90); x.quadraticCurveTo(60, 98, 42, 90); x.closePath(); x.fill();
    x.lineWidth = 7; x.beginPath(); x.arc(86, 66, 10, -1.3, 1.3); x.stroke();
    x.lineWidth = 4; x.strokeStyle = '#a07850'; for (const s of [48, 60, 72]){ x.beginPath(); x.moveTo(s, 44); x.quadraticCurveTo(s - 6, 36, s, 28); x.stroke(); } });
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color:c, roughness:.8, ...o });
  const metal = M(0x2b2b2b, { metalness:.5, roughness:.5 }), white = M(0xf4f1ea), wood = M(0x8a6a48);
  for (const C of CAFES){
    const ux = -C.ny, uy = C.nx;                                     // along the wall
    const g0 = P(C.x + C.nx*1.5, C.y + C.ny*1.5, 0).y;                // pavement level just outside the door
    const at = (d, s = 0, h = 0) => { const v = P(C.x + C.nx*d + ux*s, C.y + C.ny*d + uy*s, 0); v.y = g0 + h; return v; };
    const rot = Math.atan2(C.nx, -C.ny);                             // local +z points out of the wall
    const put = (mesh, d, s, h) => { mesh.position.copy(at(d, s, h)); mesh.rotation.y = rot; mesh.castShadow = true; return mesh; };
    // sign: a lit lettered panel above the entrance
    const sw = Math.max(4.2, C.sign.length*.55);
    const signT = tex(512, 96, (x, w, h) => { x.fillStyle = C.col; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8d6a8'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
      x.fillStyle = '#fff6e0'; x.font = `bold ${C.sign.length > 10 ? 50 : 58}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(C.sign, w/2, h/2 + 3); });
    const sign = put(new THREE.Mesh(new THREE.BoxGeometry(sw, sw*96/512, .12), [M(C.col), M(C.col), M(C.col), M(C.col), new THREE.MeshBasicMaterial({ map:signT, toneMapped:false }), M(C.col)]), .2, 0, 3.75);
    group.add(sign);
    // striped awning sloping out from the wall
    const awT = tex(256, 64, (x, w, h) => { for (let i=0;i<16;i++){ x.fillStyle = C.awn[i % 2]; x.fillRect(i*w/16, 0, w/16 + 1, h); } });
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(sw + 1.2, 1.8), new THREE.MeshStandardMaterial({ map:awT, side:THREE.DoubleSide, roughness:.9 }));
    put(aw, .95, 0, 3.05); aw.rotation.order = 'YXZ'; aw.rotation.x = -1.05; group.add(aw);
    const val = put(new THREE.Mesh(new THREE.PlaneGeometry(sw + 1.2, .28), new THREE.MeshStandardMaterial({ map:awT, side:THREE.DoubleSide })), 1.75, 0, 2.48); group.add(val);
    // terrace: three tables with two chairs and a parasol each, shown outside winter
    for (const s of [-sw*.42, 0, sw*.42]){
      const t = new THREE.Group(); t.position.copy(at(2.3, s, 0)); t.rotation.y = rot; terrace.add(t);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .04, 16), white); top.position.y = .74; t.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .74, 6), metal); leg.position.y = .37; t.add(leg);
      for (const k of [-1, 1]){ const ch = new THREE.Group(); ch.position.set(k*.65, 0, 0); ch.rotation.y = k*Math.PI/2; t.add(ch);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(.42, .04, .42), wood); seat.position.y = .45; ch.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(.42, .42, .04), wood); back.position.set(0, .68, .2); ch.add(back);
        for (const [a, b] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]]){ const l = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .45, 4), metal); l.position.set(a, .225, b); ch.add(l); } }
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.4, 6), metal); pole.position.y = 1.2; t.add(pole);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.25, .45, 8, 1, true), new THREE.MeshStandardMaterial({ color:C.awn[0], side:THREE.DoubleSide, roughness:.9 })); um.position.y = 2.35; t.add(um);
      t.traverse(m => { if (m.isMesh) m.castShadow = true; });
    }
    list.push({ C, tgt:at(0, 0, 2.6), bear:(Math.atan2(-C.nx, -C.ny)*180/Math.PI + 360) % 360 });
  }
  const tick = () => { for (const s of pick) if (s.isSprite){ const d = camera.position.distanceTo(s.position), k = THREE.MathUtils.clamp(d*.022, 1.1, 9); s.scale.set(k, k, 1); s.visible = d < 1000; } };
  const setSeason = (season) => { terrace.visible = season !== 'winter'; };
  return { group, pick, list, tick, setSeason };
}
