/* Spots in the new districts that are not buildings: history pins (Castle Hill, Niamiha station, the Nemiga memorial,
   the Town Scales), the Nemiga river drawn as a faint glowing stream under its street, and four original characters
   (a lamplighter, newlyweds at the Town Hall, a ballet dancer at the opera, an accordion player). Every one opens a card.
   Facts were checked against encyclopedia articles in December 2026; nothing here is a copy of a real artwork or mascot.
   Positions are map metres (x east, y north). `dir` is the way a character faces, as a compass bearing, and the bearing
   the camera takes when it flies in. */
import * as THREE from 'three';

const HIST = ['#4a5d73', 'i', 64], CHAR = ['#b5642a'];
export const SPOTS = {
  castle: { at:[-1036, 36], pin:HIST, dist:70, dir:200, elev:30,
    en:{ h:'Castle Hill (Zamčyšča)', sub:'Where Minsk began · 11th century', p:[
      'In the second half of the 11th century a fort stood here on a low rise by the mouth of the Nemiga, where it ran into the Svislach: an oval of about three hectares behind an earth rampart some 8 metres high, topped with wooden walls, with a gate on the south side.',
      'The chronicle first names Minsk under the year 1067, in the same entry as the Nemiga. After the wars of the mid-17th century the fort lost its purpose and its rampart was slowly buried under new streets. Today the avenue runs straight across it, and shops, houses and the Palace of Sports stand on the old hill.'] },
    be:{ h:'Замчышча', sub:'Тут пачынаўся Мінск · XI стагоддзе', p:[
      'У другой палове XI стагоддзя тут, на невысокім узвышшы ля вусця Нямігі, дзе яна ўпадала ў Свіслач, стаяў замак: авал плошчай каля трох гектараў за земляным валам вышынёй каля 8 метраў з драўлянымі сценамі па грэбні і брамай з паўднёвага боку.',
      'Летапіс упершыню называе Менск пад 1067 годам, у тым жа запісе, што і Нямігу. Пасля войнаў сярэдзіны XVII стагоддзя замак страціў ваеннае значэнне, і вал паступова схаваўся пад новымі вуліцамі. Сёння праз яго проста праходзіць праспект, а на старым узвышшы стаяць крамы, дамы і Палац спорту.'] },
    ru:{ h:'Замчище', sub:'Здесь начинался Минск · XI век', p:[
      'Во второй половине XI века здесь, на невысоком возвышении у устья Немиги, где она впадала в Свислочь, стоял замок: овал площадью около трёх гектаров за земляным валом высотой около 8 метров с деревянными стенами по гребню и воротами с южной стороны.',
      'Летопись впервые называет Менск под 1067 годом, в той же записи, что и Немигу. После войн середины XVII века замок утратил военное значение, и вал постепенно скрылся под новыми улицами. Сегодня через него прямо проходит проспект, а на старом возвышении стоят магазины, дома и Дворец спорта.'] } },

  metro: { at:[-994.4, -61.1], pin:HIST, dist:55, dir:150, elev:28,
    en:{ h:'Niamiha station', sub:'Minsk Metro · opened 31 December 1990', p:[
      'Architects Yu. Gradov and L. Levin, artist L. Khobatov. The station lies under the oldest part of the city, so archaeologists dug the site first, and the builders had to protect the layers below and shore up and shield from vibration the foundations of the old buildings around it.',
      'It takes its name from the river that still runs, hidden, beneath the street.'] },
    be:{ h:'Станцыя «Няміга»', sub:'Мінскае метро · адкрыта 31 снежня 1990 года', p:[
      'Архітэктары Ю. Градаў і Л. Левін, мастак Л. Хобатаў. Станцыя ляжыць пад самай старой часткай горада, таму спачатку на яе месцы працавалі археолагі, а будаўнікам давялося берагчы культурны пласт і ўмацоўваць і абараняць ад вібрацыі падмуркі старых будынкаў вакол.',
      'Назву ёй дала рака, якая і цяпер цячэ, схаваная, пад вуліцай.'] },
    ru:{ h:'Станция «Немига»', sub:'Минское метро · открыта 31 декабря 1990 года', p:[
      'Архитекторы Ю. Градов и Л. Левин, художник Л. Хоботов. Станция лежит под самой старой частью города, поэтому сначала на её месте работали археологи, а строителям пришлось беречь культурный слой и укреплять и защищать от вибрации фундаменты старых зданий вокруг.',
      'Название ей дала река, которая и сейчас течёт, скрытая, под улицей.'] } },

  memorial: { at:[-1068, 4], pin:['#3f3f4a', 'i', 64], dist:45, dir:200, elev:24,
    en:{ h:'The Nemiga memorial', sub:'30 May 1999', p:[
      'On the evening of 30 May 1999 a crowd leaving an open-air festival by the river ran from a sudden thunderstorm with hail into the underpass of Niamiha station. People slipped on the wet steps and the crowd kept pressing in behind them.',
      '53 people died in the crush, most of them between 14 and 20 years old, among them two police officers who tried to save others. More than 250 were injured. The memorial at the exit carries the words below.'],
      q:'53 рубцы на сэрцы Беларусі. 30 мая 1999 года' },
    be:{ h:'Мемарыял на Нямізе', sub:'30 мая 1999 года', p:[
      'Увечары 30 мая 1999 года натоўп, які ішоў са свята пад адкрытым небам ля ракі, пабег ад раптоўнай навальніцы з градам у падземны пераход станцыі «Няміга». Людзі слізгаліся на мокрых прыступках, а натоўп ззаду ўсё напіраў.',
      'У цісканіне загінулі 53 чалавекі, большасць ва ўзросце ад 14 да 20 гадоў, сярод іх два міліцыянеры, якія ратавалі іншых. Больш за 250 былі параненыя. На мемарыяле ля выхаду напісана:'],
      q:'53 рубцы на сэрцы Беларусі. 30 мая 1999 года' },
    ru:{ h:'Мемориал на Немиге', sub:'30 мая 1999 года', p:[
      'Вечером 30 мая 1999 года толпа, шедшая с праздника под открытым небом у реки, бросилась от внезапной грозы с градом в подземный переход станции «Немига». Люди скользили на мокрых ступенях, а толпа сзади продолжала напирать.',
      'В давке погибли 53 человека, большинство в возрасте от 14 до 20 лет, среди них два милиционера, которые спасали других. Более 250 были ранены. На мемориале у выхода написано:'],
      q:'53 рубцы на сэрцы Беларусі. 30 мая 1999 года' } },

  scales: { at:[-876, -201], pin:HIST, dist:30, dir:180, elev:24,
    en:{ h:'The Town Scales', sub:'Kiryly i Miafodzija Street', p:[
      'A bronze set of scales in the Upper Town. It recalls that the Town Hall, a few steps away, kept the town\u2019s standard weights and measures: the ones the traders of the Upper Market had to match.'] },
    be:{ h:'Гарадскія шалі', sub:'Вуліца Кірылы і Мяфодзія', p:[
      'Бронзавыя шалі ў Верхнім горадзе. Яны нагадваюць, што ў Ратушы за некалькі крокаў адсюль захоўваліся гарадскія эталоны вагі і аб\u2019ёму, з якімі павінны былі зверацца гандляры Высокага рынку.'] },
    ru:{ h:'Городские весы', sub:'Улица Кирилла и Мефодия', p:[
      'Бронзовые весы в Верхнем городе. Они напоминают, что в Ратуше в нескольких шагах отсюда хранились городские эталоны веса и объёма, с которыми должны были сверяться торговцы Высокого рынка.'] } },

  river: { at:[-1235, -272], pin:['#2f7fb0', '\u2248', 70], dist:130, dir:40, elev:34,      // looking down the street towards the Svislach, where the river ran out
    path:[[-1072, -80], [-1085, -103], [-1235, -272], [-1388, -463], [-1478, -578], [-1536, -644], [-1612, -707]],
    en:{ h:'The Nemiga, under the street', sub:'A river in a pipe', p:[
      'Nemiga Street follows a small river that now runs underground beneath it, and it joined the Svislach by Castle Hill. In 1067 the chronicle tells of a bloody battle on the Nemiga between Prince Usiaslau of Polatsk and the sons of Yaroslav of Kyiv: the first time Minsk is mentioned.',
      'The Tale of Igor\u2019s Campaign remembers that battle as a deadly harvest, in the words below. By the 19th century the river had dwindled to a brook along the street, and in the 20th it was put into a pipe. The pale stream on the map shows where it flows.'],
      q:'На Немизѣ снопы стелютъ головами, молотятъ чепи харалужными', qfrom:'The Tale of Igor\u2019s Campaign, 12th century' },
    be:{ h:'Няміга пад вуліцай', sub:'Рака ў трубе', p:[
      'Вуліца Няміга ідзе ўздоўж невялікай ракі, якая цяпер цячэ пад ёй пад зямлёй і ўпадала ў Свіслач ля Замчышча. Пад 1067 годам летапіс расказвае пра крывавую бітву на Нямізе паміж полацкім князем Усяславам і сынамі Яраслава Кіеўскага: так упершыню згадваецца Менск.',
      '«Слова пра паход Ігаравы» памятае тую бітву як смяротную жніво, словамі ніжэй. Да XIX стагоддзя рака змялела да ручая ўздоўж вуліцы, а ў XX стагоддзі яе схавалі ў трубу. Бледны струмень на карце паказвае, дзе яна цячэ.'],
      q:'На Немизѣ снопы стелютъ головами, молотятъ чепи харалужными', qfrom:'«Слова пра паход Ігаравы», XII стагоддзе' },
    ru:{ h:'Немига под улицей', sub:'Река в трубе', p:[
      'Улица Немига идёт вдоль небольшой реки, которая теперь течёт под ней под землёй и впадала в Свислочь у Замчища. Под 1067 годом летопись рассказывает о кровавой битве на Немиге между полоцким князем Всеславом и сыновьями Ярослава Киевского: так впервые упоминается Менск.',
      '«Слово о полку Игореве» помнит ту битву как смертельную жатву, словами ниже. К XIX веку река обмелела до ручья вдоль улицы, а в XX веке её убрали в трубу. Бледный ручей на карте показывает, где она течёт.'],
      q:'На Немизѣ снопы стелютъ головами, молотятъ чепи харалужными', qfrom:'«Слово о полку Игореве», XII век' } },

  lamplighter: { at:[-873.5, -303.6], char:'lamplighter', pin:[...CHAR, '\u2726', 66], dist:9, dir:200, elev:9,
    en:{ h:'The lamplighter', sub:'Upper Town', p:[
      'Before electric light, the streets of the old town were lit by oil and then kerosene lamps, and every evening a lamplighter went round with his pole to light them one by one.',
      'This one keeps the habit. When dusk falls on the map, his little lantern comes on.'] },
    be:{ h:'Ліхтаршчык', sub:'Верхні горад', p:[
      'Да электрычнага святла вуліцы старога горада асвятлялі алейныя, а потым газавыя ліхтары, і кожны вечар ліхтаршчык абыходзіў іх са сваім шостам і запальваў адзін за адным.',
      'Гэты захаваў звычку. Калі на карце настае змрок, загараецца і яго маленькі ліхтарык.'] },
    ru:{ h:'Фонарщик', sub:'Верхний город', p:[
      'До электрического света улицы старого города освещали масляные, а потом керосиновые фонари, и каждый вечер фонарщик обходил их со своим шестом и зажигал один за другим.',
      'Этот сохранил привычку. Когда на карте наступают сумерки, загорается и его маленький фонарик.'] } },

  newlyweds: { at:[-905, -250], char:'newlyweds', pin:[...CHAR, '\u2665', 70], dist:10, dir:160, elev:10,
    en:{ h:'Newlyweds at the Town Hall', sub:'Freedom Square', p:[
      'The Upper Town is where Minsk comes for its wedding photographs. On a summer Saturday couples wait their turn by the Town Hall and the cathedrals, and the photographers know every good corner of the square.'] },
    be:{ h:'Маладыя ля Ратушы', sub:'Плошча Свабоды', p:[
      'Верхні горад – тое месца, куды Мінск прыходзіць фатаграфавацца ў дзень вяселля. Летняй суботай пары чакаюць сваёй чаргі ля Ратушы і сабораў, а фатографы ведаюць кожны добры куток плошчы.'] },
    ru:{ h:'Молодожёны у Ратуши', sub:'Площадь Свободы', p:[
      'Верхний город – то место, куда Минск приходит фотографироваться в день свадьбы. Летней субботой пары ждут своей очереди у Ратуши и соборов, а фотографы знают каждый хороший уголок площади.'] } },

  ballerina: { at:[-570.2, 425.8], char:'ballerina', pin:[...CHAR, '\u273F', 66], dist:13, dir:30, elev:20,
    en:{ h:'A dancer from the Bolshoi', sub:'Opera and Ballet Theatre', p:[
      'The theatre on the hill has its own ballet company, and its first Belarusian ballet, Mikhail Kroshner\u2019s \u201cThe Nightingale\u201d, was staged here in 1939\u20131940. This dancer has slipped out to warm up in the fresh air before the evening performance.'] },
    be:{ h:'Танцоўшчыца з Вялікага', sub:'Тэатр оперы і балета', p:[
      'У тэатра на пагорку свая балетная трупа, і першы беларускі балет, «Салавей» Міхаіла Крошнера, паставілі менавіта тут у 1939\u20131940 гадах. Гэтая танцоўшчыца выйшла размяцца на свежым паветры перад вечаровым спектаклем.'] },
    ru:{ h:'Танцовщица из Большого', sub:'Театр оперы и балета', p:[
      'У театра на холме своя балетная труппа, и первый белорусский балет, «Соловей» Михаила Крошнера, поставили именно здесь в 1939\u20131940 годах. Эта танцовщица вышла размяться на свежем воздухе перед вечерним спектаклем.'] } },

  busker: { at:[-858.5, -141.5], char:'busker', pin:[...CHAR, '\u266A', 70], dist:9, dir:150, elev:9,
    en:{ h:'The accordion player', sub:'Upper Town', p:[
      'On warm evenings the lanes of the Upper Town fill with street music. This player knows the old waltzes and the folk tunes, and his open case is always ready for a coin.'] },
    be:{ h:'Гарманіст', sub:'Верхні горад', p:[
      'Цёплымі вечарамі завулкі Верхняга горада напаўняюцца вулічнай музыкай. Гэты музыка ведае старыя вальсы і народныя мелодыі, а яго адкрыты футарал заўсёды чакае манетку.'] },
    ru:{ h:'Аккордеонист', sub:'Верхний город', p:[
      'Тёплыми вечерами переулки Верхнего города наполняются уличной музыкой. Этот музыкант знает старые вальсы и народные мелодии, а его открытый футляр всегда ждёт монетку.'] } },
};

export function buildSpots({ P, camera }){
  const group = new THREE.Group(), pick = [], list = {}, lamps = [];
  const mats = new Map(), mat = (c, glow) => { const k = c + (glow ? 'g' : ''); if (!mats.has(k)) mats.set(k, glow ? new THREE.MeshBasicMaterial({ color:c, toneMapped:false }) : new THREE.MeshLambertMaterial({ color:c })); return mats.get(k); };
  const S = 1.5, SKIN = 0xf2cdb0;

  // a small kit of shapes for the characters (all in metres at life size; the group is scaled by S)
  function kit(g){
    const add = (geo, c, x, y, z, rx = 0, rz = 0, glow = false) => { const m = new THREE.Mesh(geo, mat(c, glow)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
    return { add,
      cap:(r, len, c, x, y, z, rx = 0, rz = 0) => add(new THREE.CapsuleGeometry(r, len, 4, 10), c, x, y, z, rx, rz),
      sph:(r, c, x, y, z, glow) => add(new THREE.SphereGeometry(r, 12, 9), c, x, y, z, 0, 0, glow),
      cyl:(r0, r1, h, c, x, y, z, rx = 0, rz = 0) => add(new THREE.CylinderGeometry(r0, r1, h, 14), c, x, y, z, rx, rz),
      box:(w, h, d, c, x, y, z, rx = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, rz),
      face:(y, hair, hairUp) => {      // a round friendly face at height y
        add(new THREE.SphereGeometry(.2, 14, 10), SKIN, 0, y, 0);
        for (const s of [-1, 1]){ add(new THREE.SphereGeometry(.026, 8, 6), 0x23180f, s*.07, y + .03, .18, 0, 0, true); const ch = add(new THREE.SphereGeometry(.045, 8, 6), 0xf0a59a, s*.11, y - .04, .15); ch.scale.set(1, .8, .5); }
        const sm = add(new THREE.TorusGeometry(.055, .012, 5, 12, Math.PI), 0x8a2f2f, 0, y - .07, .17, 0, 0, true); sm.rotation.z = Math.PI; sm.rotation.x = -.25;
        add(new THREE.SphereGeometry(.035, 8, 6), 0xeeb49c, 0, y - .01, .2);
        if (hair != null){ add(new THREE.SphereGeometry(.21, 12, 8, 0, Math.PI*2, 0, Math.PI*.3), hair, 0, y + .01, -.015);      // the crown, above the eyes
          add(new THREE.SphereGeometry(.205, 12, 8, Math.PI*.15, Math.PI*.7, 0, Math.PI*(hairUp ? .55 : .5)), hair, 0, y, -.02).rotation.y = Math.PI; }      // and down the back of the head
      } };
  }

  const BUILD = {
    lamplighter(g){ const k = kit(g), COAT = 0x2e3a33, CAPC = 0x1f2622;
      for (const s of [-.11, .11]){ k.cap(.085, .42, 0x23221f, s, .36, 0); k.cap(.08, .13, 0x15110e, s, .07, .06, Math.PI/2); }
      k.cyl(.26, .36, .9, COAT, 0, .95, 0); k.cap(.26, .3, COAT, 0, 1.35, 0);
      for (const y of [1.1, 1.25, 1.4]) k.sph(.025, 0xc9a227, 0, y, .26);
      k.cyl(.27, .27, .05, 0x15110e, 0, 1.05, 0);
      k.cap(.07, .32, COAT, -.33, 1.28, .05, 0, .35); k.sph(.07, SKIN, -.42, 1.08, .08);      // left arm down
      k.cap(.07, .28, COAT, .3, 1.42, .12, -.9, -.2); k.sph(.07, SKIN, .36, 1.52, .36);       // right hand holds the pole
      k.cyl(.02, .02, 2.6, 0x4a3a2a, .37, 2.05, .4, -.12, 0);                                 // the long pole
      k.cyl(.055, .04, .12, 0x2b2b2b, .37, 3.32, .56);                                        // the wick holder at its top
      const lamp = k.sph(.05, 0xffd27a, .37, 3.4, .57, true); lamps.push(lamp);
      k.face(1.7, 0x5a4632);
      k.cyl(.2, .2, .1, CAPC, 0, 1.87, 0); const peak = k.add(new THREE.CylinderGeometry(.2, .2, .02, 16, 1, false, -Math.PI/2.6, Math.PI/1.3), CAPC, 0, 1.83, .08); peak.rotation.x = .15;
      // his own small lantern at the belt
      k.box(.1, .14, .1, 0x2b2b2b, -.22, .98, .22); const belt = k.sph(.04, 0xffd27a, -.22, .98, .28, true); lamps.push(belt);
    },
    newlyweds(g){ const k = kit(g), bride = new THREE.Group(), groom = new THREE.Group(); g.add(bride, groom);
      bride.position.x = -.42; groom.position.x = .42; bride.rotation.y = .35; groom.rotation.y = -.35;
      const b = kit(bride), m = kit(groom), WHITE = 0xfbf8f2, SUIT = 0x1e2430;
      // bride: a full white gown, a veil, a bouquet held in front
      b.cyl(.14, .55, 1.05, WHITE, 0, .52, 0); b.cap(.17, .32, WHITE, 0, 1.25, 0);
      b.cap(.055, .3, SKIN, -.2, 1.15, .12, -.9, .1); b.cap(.055, .3, SKIN, .2, 1.15, .12, -.9, -.1);
      b.sph(.11, 0xe85d7a, 0, 1.05, .34); for (const [x, y] of [[-.06, 1.1], [.07, 1.09], [0, 1.0]]) b.sph(.05, 0xffffff, x, y, .38);
      b.face(1.62, 0x7a4a26, true); b.sph(.1, 0x7a4a26, 0, 1.78, -.12);
      const veil = b.add(new THREE.ConeGeometry(.3, 1.0, 14, 1, true), WHITE, 0, 1.3, -.12); veil.material = new THREE.MeshLambertMaterial({ color:WHITE, transparent:true, opacity:.55, side:THREE.DoubleSide }); veil.castShadow = false;
      // groom: dark suit, white shirt, a bow tie, a buttonhole flower
      for (const s of [-.1, .1]){ m.cap(.085, .45, SUIT, s, .4, 0); m.cap(.08, .13, 0x0d0b09, s, .07, .06, Math.PI/2); }
      m.cap(.25, .45, SUIT, 0, 1.15, 0); m.box(.12, .3, .05, 0xffffff, 0, 1.3, .22); m.box(.1, .04, .04, 0x101010, 0, 1.43, .25);
      m.sph(.035, 0xe85d7a, -.14, 1.38, .22);
      m.cap(.07, .34, SUIT, -.3, 1.13, 0, 0, .25); m.cap(.07, .3, SUIT, .27, 1.13, .1, -.6, -.5); m.sph(.07, SKIN, .14, 1.0, .3);
      m.face(1.68, 0x2a2018);
    },
    ballerina(g){ const k = kit(g), PINK = 0xf2b8c6, TUTU = 0xf7d6df;
      // on pointe: thin legs in pale tights, satin shoes
      k.cap(.055, .6, 0xf3dcd0, -.06, .42, 0, 0, .05); k.cap(.055, .6, 0xf3dcd0, .06, .42, 0, 0, -.05);
      k.cap(.045, .08, PINK, -.08, .06, .02); k.cap(.045, .08, PINK, .08, .06, .02);
      const tutu = k.cyl(.48, .48, .05, TUTU, 0, .86, 0); tutu.scale.set(1, 1, .95); k.cyl(.36, .36, .07, 0xffffff, 0, .9, 0);
      k.cap(.15, .32, PINK, 0, 1.12, 0); k.cyl(.05, .05, .12, SKIN, 0, 1.36, 0);
      // arms raised in a soft arch over the head
      for (const sd of [-1, 1]){      // fifth position: upper arms out and up, forearms curving in so the hands almost meet above the bun
        k.cap(.04, .26, SKIN, sd*.27, 1.56, 0, 0, sd*.28); k.cap(.038, .22, SKIN, sd*.22, 1.84, 0, 0, -sd*.55); k.cap(.036, .14, SKIN, sd*.09, 1.98, 0, 0, -sd*1.25); }
      k.face(1.52, 0x3a2416, true); k.sph(.08, 0x3a2416, 0, 1.6, -.17);       // the bun
      // a warm wrap thrown over her shoulders: it is cold outside
      const wrap = k.add(new THREE.TorusGeometry(.16, .05, 6, 16), 0xb7c4d6, 0, 1.3, 0, Math.PI/2); wrap.scale.set(1, 1.1, 1);
    },
    busker(g){ const k = kit(g), COAT = 0x5a3f2e, HAT = 0x2b2522;
      for (const s of [-.11, .11]){ k.cap(.085, .42, 0x2a2826, s, .36, 0); k.cap(.08, .13, 0x15110e, s, .07, .06, Math.PI/2); }
      k.cap(.26, .5, COAT, 0, 1.1, 0); k.cyl(.12, .14, .1, 0xd9d2c4, 0, 1.43, .02);
      // the accordion across his chest: red body, pleated bellows, keys
      k.box(.16, .42, .3, 0xa8222c, -.3, 1.05, .32); k.box(.16, .42, .3, 0xa8222c, .3, 1.05, .32);
      for (let i = -2; i <= 2; i++) k.box(.08, .4, .28, i % 2 ? 0x2b2b2b : 0xe8e2d0, i*.09, 1.05, .32);
      for (let i = 0; i < 6; i++) k.box(.03, .03, .1, 0xffffff, -.39, .9 + i*.06, .32);
      k.cap(.07, .26, COAT, -.36, 1.2, .2, -.6, .3); k.cap(.07, .26, COAT, .36, 1.2, .2, -.6, -.3);
      k.face(1.65, 0x8a8a86); k.cap(.03, .1, 0x8a8a86, -.05, 1.58, .2, 0, 1.3); k.cap(.03, .1, 0x8a8a86, .05, 1.58, .2, 0, -1.3);
      k.cyl(.24, .24, .03, HAT, 0, 1.8, 0); k.cyl(.15, .16, .14, HAT, 0, 1.88, 0);
      // his open case on the ground, with a few coins in it
      k.box(.7, .06, .32, 0x2b2b2b, .1, .03, .75); k.box(.66, .02, .28, 0x8a2f3a, .1, .065, .75);
      for (const [x, z] of [[-.05, .72], [.12, .8], [.25, .7]]) k.cyl(.025, .025, .01, 0xd4af37, x, .08, z);
    }
  };

  for (const id in SPOTS){ const s = SPOTS[id]; const [x, y] = s.at; let tgtH = 1.5, markH = 4;
    if (s.char){ const g = new THREE.Group(); BUILD[s.char](g); g.scale.setScalar(S); g.position.copy(P(x, y, 0)); g.rotation.y = -THREE.MathUtils.degToRad(s.dir); group.add(g);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(s.char === 'newlyweds' ? 2 : 1.3, 2.3, 1.2), new THREE.MeshBasicMaterial({ visible:false })); hit.position.set(0, 1.15, 0); hit.userData.spot = id; g.add(hit); pick.push(hit);
      tgtH = 1.2*S; markH = (s.char === 'lamplighter' ? 3.6 : 2.3)*S + .7; }
    if (s.path){      // the river: a faint glowing stream on the street surface, its ripples drifting down towards the Svislach
      const pts = s.path.map(([a, b]) => new THREE.Vector2(a, b)), pos = [], uv = [], idx = []; let run = 0;
      for (let i = 0; i < pts.length; i++){ const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], d = q.clone().sub(o).normalize(), n = new THREE.Vector2(-d.y, d.x);
        if (i) run += p.distanceTo(pts[i - 1]);
        for (const side of [-1, 1]){ const w = 1.7, v = P(p.x + n.x*w*side, p.y + n.y*w*side, .45); pos.push(v.x, v.y, v.z); uv.push(run/9, side < 0 ? 0 : 1); }
        if (i){ const a = (i - 1)*2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
      const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x2 = c.getContext('2d');
      const gr = x2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(120,200,255,0)'); gr.addColorStop(.35, 'rgba(120,200,255,.85)'); gr.addColorStop(.65, 'rgba(120,200,255,.85)'); gr.addColorStop(1, 'rgba(120,200,255,0)');
      x2.fillStyle = gr; x2.fillRect(0, 0, 128, 64); x2.strokeStyle = 'rgba(255,255,255,.75)'; x2.lineWidth = 3;
      for (const yy of [22, 42]){ x2.beginPath(); for (let i = 0; i <= 128; i += 4) x2.lineTo(i, yy + Math.sin(i/128*Math.PI*2)*5); x2.stroke(); }
      const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.MeshBasicMaterial({ map:tex, transparent:true, opacity:.55, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4, toneMapped:false, side:THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 2; mesh.userData.spot = id; group.add(mesh); pick.push(mesh); list.riverTex = tex; list.riverMat = m; markH = 6; }
    const base = P(x, y, 0), tgt = base.clone(); tgt.y += tgtH;
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest:false, transparent:true, fog:false })); mark.renderOrder = 5;
    mark.position.copy(base); mark.position.y += markH; mark.userData.spot = id; mark.userData.pin = s.pin; group.add(mark); pick.push(mark);
    list[id] = { tgt, s, mark };
  }

  const tick = (t, night) => {
    for (const id in SPOTS){ const m = list[id].mark, d = camera.position.distanceTo(m.position), k = THREE.MathUtils.clamp(d*.024, 1.2, 10); m.scale.set(k, k, 1); m.visible = d < 1100; }
    if (list.riverTex) list.riverTex.offset.x = -(t*.06 % 1);
    const n = THREE.MathUtils.clamp(night || 0, 0, 1);
    for (const l of lamps){ l.material.color.setRGB(.55 + .45*n, .45 + .4*n, .25 + .2*n); l.scale.setScalar(1 + .6*n); }
    if (list.riverMat) list.riverMat.opacity = .45 + .25*n;
  };
  return { group, pick, list, tick };
}
