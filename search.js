/* Place search that forgives the way people actually type an address.
   - Words in any order, any of them shortened: "маркса 42", "42 к маркса", "карла маркс".
   - Russian or Belarusian spelling: the map's addresses come from OpenStreetMap in Belarusian, so both the query and the
     names are reduced to one rough "skeleton" (і/ы→и, ў→в, я/э/ё→е, о→а, щ→шч, soft/hard signs and double letters dropped),
     which makes Карла Маркса = Карла Маркса, Кісялёва = Киселёва, Казлова = Козлова, Дзяржынскага = Дзержинского.
     Names that are different words in the two languages (Незалежнасці / Независимости) get a Russian alias below.
   - Latin letters are transliterated, so "karla marksa 42" works too.
   - Punctuation is ignored, so the comma in "вуліца Карла Маркса, 42" no longer gets in the way.
   - A house number matches only that number (with any letter or block after it): "4" finds 4, 4А, 4 к2, but not 42. */

const LAT = [['shch','шч'],['sch','шч'],['zh','ж'],['kh','х'],['ch','ч'],['sh','ш'],['ts','ц'],['ya','я'],['ja','я'],['yu','ю'],['ju','ю'],
  ['ye','е'],['je','е'],['yo','ё'],['jo','ё'],['a','а'],['b','б'],['v','в'],['w','в'],['g','г'],['h','г'],['d','д'],['e','е'],['z','з'],['i','и'],
  ['y','ы'],['j','й'],['k','к'],['l','л'],['m','м'],['n','н'],['o','о'],['p','п'],['r','р'],['s','с'],['t','т'],['u','у'],['f','ф'],['x','кс'],
  ['c','ц'],['q','к']];
const LAT_RE = new RegExp(LAT.map(([a]) => a).join('|'), 'g'), LAT_MAP = Object.fromEntries(LAT);

export function skel(s){
  s = (s || '').toLowerCase().normalize('NFC');
  s = s.replace(/[ćč]/g, 'ch').replace(/[śš]/g, 'sh').replace(/[źž]/g, 'zh').replace(/ŭ/g, 'u').replace(/ł/g, 'l').replace(/ń/g, 'n');
  if (/[a-z]/.test(s)) s = s.replace(LAT_RE, m => LAT_MAP[m]);
  return s.replace(/щ/g, 'шч').replace(/[ёэя]/g, 'е').replace(/[іы]/g, 'и').replace(/ў/g, 'в').replace(/о/g, 'а')
    .replace(/[ьъʼ'’`]/g, '').replace(/([а-я])\1+/g, '$1');
}
const words = s => skel(s).replace(/(\d)(?=[a-zа-я])|([a-zа-я])(?=\d)/g, '$1$2 ').split(/[^a-z0-9а-я]+/).filter(Boolean);

/* Belarusian name → Russian name(s), only where the skeleton alone cannot join them */
const ALIAS = [
  ['вуліца', 'улица ул'], ['завулак', 'переулок пер'], ['плошча', 'площадь пл'], ['праспект', 'проспект пр пр-т'], ['бульвар', 'бул б-р'],
  ['набярэжная', 'набережная наб'], ['тупік', 'тупик'],
  ['Незалежнасці', 'Независимости'], ['Пераможцаў', 'Победителей'], ['Кастрычніцкая', 'Октябрьская'], ['Чырвонаармейская', 'Красноармейская'],
  ['Чырвоназоркав', 'Краснозвездная Краснозвездный'], ['Чырвоная', 'Красная'], ['Траецкая', 'Троицкая'], ['Рэвалюцыйная', 'Революционная'],
  ['Першамайская', 'Первомайская'], ['Камуністычная', 'Коммунистическая'], ['Інтэрнацыянальная', 'Интернациональная'], ['Усходняя', 'Восточная'],
  ['Паўночны', 'Северный'], ['Вайсковы', 'Военный'], ['Студэнцкі', 'Студенческий'], ['Прыгожы', 'Красивый'], ['Стэпавы', 'Степной'],
  ['Музычны', 'Музыкальный'], ['Акадэмічная', 'Академическая'], ['Бранявы', 'Броневой'], ['Берасцянская', 'Брестская'], ['Лінейны', 'Линейный'],
  ['Кузьмы Чорнага', 'Кузьмы Черного'], ['Веры Харужай', 'Веры Хоружей'], ['Гарадскі Вал', 'Городской Вал'], ['Шостая Лінія', 'Шестая Линия'],
  ['Кірылы і Мяфодзія', 'Кирилла и Мефодия'], ['Дамашэўская', 'Домашевская'], ['Трасцянецкая', 'Тростенецкая'], ['Саламяная', 'Соломенная'],
  ['Францішка Багушэвіча', 'Франциска Богушевича'], ['Новаўфімская', 'Новоуфимская'],
].map(([be, ru]) => [skel(be), ru]);
function aliases(text){ const k = skel(text); return ALIAS.filter(([b]) => k.includes(b)).map(([, ru]) => ru).join(' '); }

/* make the searchable form of one index entry (called once per entry when the index is built) */
export function searchKey(...texts){
  const t = texts.filter(Boolean).join(' ');
  return { w: words(t + ' ' + aliases(t)), nw: words(texts[0]) };
}

const isNum = w => /^\d/.test(w);
function tokScore(q, w){                       // how well one query word matches one word of a name, 0 = not at all
  if (isNum(q)) { if (w === q) return 4; return w.startsWith(q) && !/\d/.test(w[q.length]) ? 3 : 0; }
  if (w === q) return 4;
  if (w.startsWith(q)) return 3;
  return q.length >= 3 && w.includes(q) ? 1 : 0;
}

/* entries: items with a .key made by searchKey; returns the best `limit` of them for the query, best first */
export function search(entries, query, limit = 8){
  const qs = words(query);
  if (!qs.length) return [];
  const out = [];
  entries.forEach((r, i) => {
    const k = r.key; if (!k) return;
    let s = 0, used = new Set();
    for (const q of qs){
      let best = 0, bj = -1;
      k.w.forEach((w, j) => { if (used.has(j)) return; const t = tokScore(q, w); if (t > best){ best = t; bj = j; } });
      if (!best) return;
      used.add(bj); s += best;
    }
    if (qs.every(q => k.nw.some(w => tokScore(q, w)))) s += 2;   // everything typed is in the name itself, not just the address under it
    out.push([s, k.w.length, i, r]);
  });
  out.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]);
  const seen = new Set(), res = [];
  for (const [, , , r] of out){ const d = r.n + '|' + (r.sub || ''); if (seen.has(d)) continue; seen.add(d); res.push(r); if (res.length >= limit) break; }
  return res;
}
