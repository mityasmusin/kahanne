/* Spots in the new districts that are not buildings: history pins (Castle Hill, Niamiha station, the Nemiga memorial,
   the Town Scales), the Nemiga river drawn as a faint glowing stream under its street, and four original characters
   (a lamplighter, newlyweds at the Town Hall, a ballet dancer at the opera, an accordion player), and the jazz evening on
   Freedom Square (jazz.js). Every one opens a card.
   Facts were checked against encyclopedia articles in December 2026; nothing here is a copy of a real artwork or mascot.
   Positions are map metres (x east, y north). `dir` is the way a character faces, as a compass bearing, and the bearing
   the camera takes when it flies in. */
import * as THREE from 'three';
import { person, mesh, ball } from './people.js';
import { buildJazz, JAZZ } from './jazz.js';
import { buildScales } from './scales.js';
import { buildKolas, buildLady, buildHorse } from './kolas.js';
// bronze monuments that are built by hand instead of the generic statue: builder, the way its front faces (map x, y), scale, height of the pin
const MONUMENT = { scales:[buildScales, [.247, -.969], 1.15, 8.6], kolas:[buildKolas, [.66887, -.74338], 1, 11.5], lady:[buildLady, [-.342, -.94], 1, 3.6], horse:[buildHorse, [-.683, -.731], 1, 3.4] };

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

  scales: { at:[-876.5, -201.2], monument:'scales', pin:HIST, dist:17, dir:20, elev:16,
    en:{ h:'The Town Scales', sub:'Freedom Square \u00b7 2014', p:[
      'Under the little shingled roof, goods are being weighed. The weigher bends over the loaded pan of a big hanging balance, the buyer waits with his purse, and the seller looks on with his hands on his hips.',
      'In 1499 Minsk was granted Magdeburg law, the rights of a self-governing town, and official scales were part of that life: a trader on the market square could not simply trust his own. The Town Hall, where the standard weights and measures were kept, stands a few steps away.'] },
    be:{ h:'Гарадскія шалі', sub:'Плошча Свабоды \u00b7 2014', p:[
      'Пад невялікім гонтавым дахам важаць тавар. Вагаўшчык схіліўся над поўнай шаляй вялікіх падвесных вагаў, пакупнік чакае з кашальком, а прадавец назірае, узяўшыся ў бокі.',
      'У 1499 годзе Менск атрымаў Магдэбургскае права, правы горада з самакіраваннем, і афіцыйныя гарадскія вагі былі часткай гэтага жыцця: на рынкавай плошчы гандляр не мог мераць толькі сваімі. Ратуша, дзе захоўваліся эталоны вагі і аб\u2019ёму, стаіць за некалькі крокаў адсюль.'] },
    ru:{ h:'Городские весы', sub:'Площадь Свободы \u00b7 2014', p:[
      'Под небольшой гонтовой крышей взвешивают товар. Весовщик склонился над полной чашей больших подвесных весов, покупатель ждёт с кошельком, а продавец наблюдает, уперев руки в бока.',
      'В 1499 году Минск получил Магдебургское право, права города с самоуправлением, и официальные городские весы были частью этой жизни: на рыночной площади торговец не мог мерить только своими. Ратуша, где хранились эталоны веса и объёма, стоит в нескольких шагах отсюда.'] } },

  kolas: { at:[848.6, 1056.5], monument:'kolas', pin:HIST, dist:46, dir:318, elev:10,
    en:{ h:'Yakub Kolas', sub:'Yakub Kolas Square \u00b7 1972', p:[
      'The poet sits on a boulder with his chin on his hand and looks towards the avenue. The books give the bronze eight metres; measured on the street panoramas the figure is about six, seven with its boulder. On his right hand sit Symon the musician with his violin and Hanna, on his left old Talash with his rifle and young Panas: people out of his own books.',
      'The monument was unveiled on 3 November 1972, the ninetieth anniversary of his birth. The sculptor was Zair Azgur, the architects Yury Hradau, Heorhi Zaborski and Leanid Levin. The square stands where the village of Kamarouka used to be.'] },
    be:{ h:'Якуб Колас', sub:'Плошча Якуба Коласа \u00b7 1972', p:[
      'Паэт сядзіць на валуне, падпёршы рукой падбароддзе: восем метраў бронзы, тварам да праспекта. Па правую руку ад яго сядзяць Сымон-музыка са скрыпкай і Ганна, па левую дзед Талаш са стрэльбай і малады Панас: героі яго ўласных кніг.',
      'Помнік адкрылі 3 лістапада 1972 года, у дзевяностую гадавіну з дня нараджэння паэта. Скульптар Заір Азгур, архітэктары Юрый Градаў, Георгій Заборскі і Леанід Левін. Плошча стаіць там, дзе раней была вёска Камароўка.'] },
    ru:{ h:'Якуб Колас', sub:'Площадь Якуба Коласа \u00b7 1972', p:[
      'Поэт сидит на валуне, подперев рукой подбородок: восемь метров бронзы, лицом к проспекту. По правую руку от него сидят Сымон-музыка со скрипкой и Ганна, по левую дед Талаш с ружьём и молодой Панас: герои его собственных книг.',
      'Памятник открыли 3 ноября 1972 года, в девяностую годовщину со дня рождения поэта. Скульптор Заир Азгур, архитекторы Юрий Градов, Георгий Заборский и Леонид Левин. Площадь стоит там, где раньше была деревня Комаровка.'] } },

  lady: { at:[512.5, 1387.3], monument:'lady', pin:HIST, dist:13, dir:20, elev:12,
    en:{ h:'The Lady with a Little Dog', sub:'Kamarouka market square', p:[
      'A bronze lady in a crinoline and a bonnet stands at a piece of iron railing, a closed parasol in one hand and her little dog at her feet. A few steps away a photographer stands by his camera on its tripod and holds out his hat: he is taking her picture, and anyone can step into it. Both are by the sculptor Uladzimir Zhbanau.'] },
    be:{ h:'Пані з сабачкам', sub:'Плошча каля Камароўскага рынку', p:[
      'Бронзавая пані ў крыналіне і капялюшыку стаіць каля кавалка каванай агароджы: у адной руцэ складзены парасон, ля ног сабачка. За некалькі крокаў фатограф стаіць каля апарата на трынозе і трымае капялюш у выцягнутай руцэ: ён здымае яе, і кожны можа стаць у кадр. Абедзве скульптуры зрабіў Уладзімір Жбанаў.'] },
    ru:{ h:'Дама с собачкой', sub:'Площадь у Комаровского рынка', p:[
      'Бронзовая дама в кринолине и шляпке стоит у куска кованой ограды: в одной руке сложенный зонтик, у ног собачка. В нескольких шагах фотограф стоит у аппарата на треноге и держит шляпу в вытянутой руке: он снимает её, и каждый может встать в кадр. Обе скульптуры сделал Владимир Жбанов.'] } },

  horse: { at:[531.4, 1411.1], monument:'horse', pin:HIST, dist:11, dir:43, elev:12,
    en:{ h:'The Horse and the Sparrow', sub:'Kamarouka market square', p:[
      'A saddled bronze horse stands straight on the paving in front of the market hall and lowers its head to the ground. It is small enough for children to be lifted onto its back, which is why the bronze there is worn bright.'] },
    be:{ h:'Конь і верабей', sub:'Плошча каля Камароўскага рынку', p:[
      'Асядланы бронзавы конь стаіць проста на бруку перад крытым рынкам і схіляе галаву да зямлі. Ён невялікі, таму дзяцей саджаюць яму на спіну, і бронза там выцерта да бляску.'] },
    ru:{ h:'Лошадь и воробей', sub:'Площадь у Комаровского рынка', p:[
      'Осёдланная бронзовая лошадь стоит прямо на мостовой перед крытым рынком и склоняет голову к земле. Она невелика, поэтому детей сажают ей на спину, и бронза там вытерта до блеска.'] } },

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

  jazz: { at:JAZZ.at, stage:'jazz', pin:['#5b3c8f', '\u266B', 70], dist:44, dir:56, elev:19,
    en:{ h:'Jazz evenings in the Upper Town', sub:'Freedom Square \u00b7 summer Saturdays', p:[
      'On summer Saturday evenings a stage goes up on Freedom Square, a few steps from the Town Hall, and the Upper Town fills with jazz. Entry is free, and the crowd spreads right across the square.',
      'The band on the map is invented: a singer, saxophone, trumpet, double bass, piano and drums.'] },
    be:{ h:'Джазавыя вечары ў Верхнім горадзе', sub:'Плошча Свабоды \u00b7 летнія суботы', p:[
      'Летнімі суботнімі вечарамі на плошчы Свабоды, за некалькі крокаў ад Ратушы, ставяць сцэну, і Верхні горад напаўняецца джазам. Уваход вольны, і натоўп займае ўсю плошчу.',
      'Гурт на карце выдуманы: спявачка, саксафон, труба, кантрабас, фартэпіяна і ўдарныя.'] },
    ru:{ h:'Джазовые вечера в Верхнем городе', sub:'Площадь Свободы \u00b7 летние субботы', p:[
      'Летними субботними вечерами на площади Свободы, в нескольких шагах от Ратуши, ставят сцену, и Верхний город наполняется джазом. Вход свободный, и толпа занимает всю площадь.',
      'Группа на карте выдуманная: певица, саксофон, труба, контрабас, фортепиано и ударные.'] } }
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
      box:(w, h, d, c, x, y, z, rx = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, rz) };
  }

  const BUILD = {
    // the characters are built on the shared rig (people.js): every arm and leg runs joint to joint, so nothing floats
    lamplighter(g){ const k = kit(g), COAT = 0x2e3a33, CAPC = 0x1f2622;
      const p = person({ top:COAT, legs:0x23221f, hair:0x5a4632, hat:'peaked', hatColor:CAPC, moustache:0x6a5440,
        skirt:{ c:COAT, r0:.2, r1:.29, y0:.34, y1:.8 },
        pose:{ rE:[.37, .24, .1], rH:[.42, .47, .25], lE:[-.27, .24, .06], lH:[-.25, .02, .16] } });
      g.add(p.g);
      for (const y of [.42, .55, .68]) k.sph(.022, 0xc9a227, 0, .78 + y, .17);
      k.cyl(.2, .2, .04, 0x15110e, 0, .86, 0);                                                // the belt
      k.cyl(.02, .02, 3.3, 0x4a3a2a, .42, 1.65, .25);                                         // the long pole, in his right hand
      k.cyl(.05, .035, .12, 0x2b2b2b, .42, 3.32, .25); lamps.push(k.sph(.05, 0xffd27a, .42, 3.41, .25, true));   // the wick at its top
      k.box(.11, .15, .11, 0x2b2b2b, -.25, .62, .16); lamps.push(k.sph(.042, 0xffd27a, -.25, .62, .22, true));   // his own small lantern, in his left hand
      k.cyl(.012, .012, .1, 0x2b2b2b, -.25, .74, .16);
    },
    newlyweds(g){ const k = kit(g), WHITE = 0xfbf8f2, SUIT = 0x1e2430;
      const bride = person({ top:WHITE, slim:true, legs:WHITE, shoes:WHITE, hair:0x7a4a26, hairStyle:'bun',
        skirt:{ c:WHITE, r0:.16, r1:.5, y0:0, y1:.9 },
        pose:{ lE:[-.21, .26, .12], lH:[-.05, .24, .3], rE:[.21, .26, .12], rH:[.05, .24, .3] } });
      const groom = person({ top:SUIT, legs:SUIT, shoes:0x0d0b09, hair:0x2a2018, shirt:0xffffff, tie:0x101010,
        pose:{ lE:[-.3, .26, .05], lH:[-.27, .03, .12], rE:[.28, .25, .05], rH:[.25, .02, .12] } });
      bride.g.position.x = -.4; groom.g.position.x = .4; bride.g.rotation.y = .3; groom.g.rotation.y = -.3; g.add(bride.g, groom.g);
      const bq = new THREE.Group(); bride.upper.add(bq); bq.position.set(0, .26, .34);      // the bouquet, held in both hands
      ball(.1, 0xe85d7a, bq); for (const [x, y] of [[-.06, .05], [.07, .04], [0, -.04], [-.03, -.06]]) ball(.05, 0xffffff, bq, x, y, .05);
      const veil = new THREE.Mesh(new THREE.ConeGeometry(.28, .95, 16, 1, true), new THREE.MeshLambertMaterial({ color:WHITE, transparent:true, opacity:.5, side:THREE.DoubleSide }));
      veil.position.set(0, -.36, -.1); bride.head.add(veil);
      ball(.035, 0xe85d7a, groom.upper, -.12, .42, .16);                                     // a flower in his buttonhole
    },
    ballerina(g){ const PINK = 0xf2b8c6, TIGHTS = 0xf3dcd0, TUTU = 0xf7d6df;
      const p = person({ top:PINK, slim:true, sleeve:0xb7c4d6, forearm:SKIN, legs:TIGHTS, shoes:PINK, hair:0x3a2416, hairStyle:'bun',
        skirt:{ c:TUTU, r0:.42, r1:.47, y0:.84, y1:.89 },
        pose:{ pointe:true, lE:[-.31, .77, .05], lH:[-.08, 1.05, .08], rE:[.31, .77, .05], rH:[.08, 1.05, .08],      // arms raised in a soft oval over the head: fifth position
          lK:[-.065, .42, .01], lF:[-.05, .08, 0], rK:[.065, .42, .01], rF:[.05, .08, 0] } });
      g.add(p.g);
      const t2 = mesh(new THREE.CylinderGeometry(.38, .42, .04, 20), 0xffffff, p.g); t2.position.y = .83;      // the tutu's second layer
      const rim = mesh(new THREE.TorusGeometry(.465, .018, 5, 28), TUTU, p.g); rim.rotation.x = Math.PI/2; rim.position.y = .865;
    },
    busker(g){ const k = kit(g), COAT = 0x5a3f2e;
      const p = person({ top:COAT, legs:0x2a2826, hair:0x8a8a86, hat:'bowler', moustache:0x8a8a86,
        pose:{ lE:[-.33, .19, .08], lH:[-.35, .27, .3], rE:[.33, .19, .08], rH:[.35, .27, .3] } });
      g.add(p.g);
      // the accordion across his chest, between his hands: red ends, pleated bellows, keys
      const acc = new THREE.Group(); p.upper.add(acc); acc.position.set(0, .27, .3); const a = kit(acc);
      a.box(.13, .4, .28, 0xa8222c, -.25, -.2, 0); a.box(.13, .4, .28, 0xa8222c, .25, -.2, 0);
      for (let i = -3; i <= 3; i++) a.box(.05, .38, .26, i % 2 ? 0x2b2b2b : 0xe8e2d0, i*.055, -.19, 0);
      for (let i = 0; i < 6; i++) a.box(.03, .03, .05, 0xffffff, -.32, -.15 + i*.05, .1);
      const scarf = mesh(new THREE.TorusGeometry(.09, .035, 6, 14), 0x8a2f3a, p.upper); scarf.rotation.x = Math.PI/2; scarf.position.y = .55;      // a scarf at his neck
      // his open case on the ground, with a few coins in it
      k.box(.7, .06, .32, 0x2b2b2b, .1, .03, .75); k.box(.66, .02, .28, 0x8a2f3a, .1, .065, .75);
      for (const [x, z] of [[-.05, .72], [.12, .8], [.25, .7]]) k.cyl(.025, .025, .01, 0xd4af37, x, .08, z);
    }
  };

  for (const id in SPOTS){ const s = SPOTS[id]; const [x, y] = s.at; let tgtH = 1.5, markH = 4;
    if (s.char){ const g = new THREE.Group(); BUILD[s.char](g); g.scale.setScalar(S); g.position.copy(P(x, y, 0)); g.rotation.y = -THREE.MathUtils.degToRad(s.dir); group.add(g);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(s.char === 'newlyweds' ? 2 : 1.3, 2.3, 1.2), new THREE.MeshBasicMaterial({ visible:false })); hit.position.set(0, 1.15, 0); hit.userData.spot = id; g.add(hit); pick.push(hit);
      tgtH = 1.2*S; markH = (s.char === 'lamplighter' ? 3.6 : 2.3)*S + .7; }
    if (s.monument){ const [build, f, k, mh] = MONUMENT[s.monument], o = build(); o.group.position.copy(P(x, y, 0)); o.group.rotation.y = Math.atan2(f[0], -f[1]); o.group.scale.setScalar(k); group.add(o.group); o.hit.userData.spot = id; pick.push(o.hit); tgtH = mh*.4; markH = mh; }
    if (s.stage){ const j = buildJazz({ P }); group.add(j.group); j.hit.userData.spot = id; pick.push(j.hit); list.stage = j; tgtH = 3; markH = 10; }      // the jazz evening: stage, band and crowd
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
    if (list.stage){ const st = list.stage, vis = camera.position.distanceTo(st.group.position) < 1600; st.group.visible = vis; if (vis) st.tick(t, n, camera.position); }
  };
  return { group, pick, list, tick };
}
