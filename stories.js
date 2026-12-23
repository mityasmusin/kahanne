/* Building stories: only the buildings listed here open a card when clicked. Keyed by OpenStreetMap id.
   Each story is written from the sources linked at its foot; uncertain points are left out. */
export const STORIES = {
  'w26475910': {
    n: 'Kamarouka Market', be: 'Камароўскі рынак', y: '1979',
    p: [
      'The city\u2019s main food market stands under one concrete shell more than a hundred metres square, resting on its four corners, with no column anywhere inside. Each side is a shallow arch of glass under a deep white edge.',
      'The name is older than the building: the village of Kamarouka stood here, and Yakub Kolas Square next door was first called Kamarouskaja too. The open rows, the smaller halls and the bronze figures on the square all belong to the market.'
    ],
    t: ['village of Kamarouka', '1979 the covered hall opens'],
  },
  'w25325882': {
    n: 'Saint Roch\u2019s Church', be: 'Касцёл Святой Тройцы (Святога Роха)', y: '1861–1864', ar: 'M. Sivitski',
    p: [
      'A small white neo-Gothic church on Zalataja Horka, the Golden Hill: a slim tower over the door, pointed windows between buttresses and a red roof. Its parish, the Holy Trinity, is the oldest Catholic parish in Minsk with records to prove it, founded by Jogaila in the fourteenth century.',
      'The present church was built in 1861 to 1864 with money given by people of several faiths, in thanks to Saint Roch for the end of a cholera epidemic. In the 1930s it was closed and turned into a book store; its restoration began in 1983, and it is a working church again.'
    ],
    t: ['14th century: the parish is founded', '1861–1864 the stone church', '1930s closed', '1983 restoration begins'],
  },
  'w100418249': {
    n: 'Red Church', be: 'Касцёл Святых Сымона і Алены', y: '1908–1910', ar: 'Tomasz Pajzderski (Warsaw)',
    p: [
      'The church was paid for by the landowner Edward Woyniłłowicz and his wife Olimpia, and it is named after their two children, who both died young: Szymon at twelve, and Helena one day before her nineteenth birthday.',
      'A family legend says that shortly before she died Helena saw the church in a dream and sketched it the next morning, and that the Warsaw architect Tomasz Pajzderski worked from her drawing. The tall tower is read as the parents’ grief, the two smaller ones as the brother and sister.',
      'After 1917 the church was closed. In the 1920s it housed a Polish state theatre and then the film studio “Soviet Belarus”, and later the House of Cinema. It went back to the Catholic Church after the fall of the Soviet Union, and Edward Woyniłłowicz’s remains were later brought here and buried inside.',
      'In front of it stand the Nagasaki Bell, in memory of the victims of nuclear disasters, and a statue of Saint Michael slaying the dragon.'
    ],
    t: ['1908 building begins', '1910 consecrated', '1920s theatre, then film studio', 'Soviet years: House of Cinema', '1990s a church again'],
    src: [['Wikipedia', 'https://en.wikipedia.org/wiki/Church_of_Saints_Simon_and_Helena'], ['In Your Pocket', 'https://www.inyourpocket.com/belarus/minsk-russian/venues/kostel-vo-imya-sv-simeona-i-eleny']]
  },
  'w25327619': {
    n: 'Yanka Kupala National Theatre', be: 'Нацыянальны тэатр імя Янкі Купалы', y: '1888–1890', ar: 'Karol Kozłowski and Konstantin Vvedensky',
    p: [
      'This was the Minsk City Theatre, built with money collected from the townspeople. The governor, Prince Nikolai Trubetskoy, a keen theatregoer, pushed it through, even though the Orthodox bishop objected to a theatre standing so close to a chapel.',
      'The first stone was laid in June 1888 and the theatre opened on 5 June 1890, less than two years later. Its horseshoe-shaped hall seated about 550.',
      'In 1920 the company became the Belarusian State Theatre, the first national theatre, and it later took the name of the poet Yanka Kupala. The building was altered after the war: the front was rebuilt in the 1950s with side wings. A restoration in 2010–2013 brought back the look of 1890.'
    ],
    t: ['1888 first stone', '1890 opens as the City Theatre', '1920 Belarusian State Theatre', '1958 front rebuilt with wings', '2013 restored to its 1890 look'],
    src: [['Theatre history', 'https://kupalauski.by/en/teatr/history/'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Janka_Kupala_National_Theatre']]
  },
  'w100041810': {
    n: 'House of Government', be: 'Дом Ураду', y: '1930–1934', ar: 'Iosif Langbard',
    p: [
      'In 1929 a Soviet-wide competition was held for a government house for the young Belarusian republic. It was won by Iosif Langbard, a little-known architect from Leningrad, ahead of better-known names.',
      'Built between 1930 and 1934, it was the largest building in pre-war Belarus and a landmark of Constructivism: blocks of different heights rising in steps to the two tall towers. Minsk had no general plan then, and much of the square in front was still a dense old district.',
      'It was one of the few buildings in the centre to survive the Second World War. Under the occupation it housed German offices; the Lenin statue in front was pulled down and melted, and was recast after the war from the original model.',
      'Today it houses the Parliament of Belarus. Langbard went on to build the Officers’ House, the Opera Theatre and the Academy of Sciences, all on this map.'
    ],
    t: ['1929 competition won by Langbard', '1930–1934 built', '1941–1944 survives the war', 'Today the Parliament'],
    src: [['Wikipedia', 'https://en.wikipedia.org/wiki/Government_House,_Minsk'], ['Iosif Langbard', 'https://en.wikipedia.org/wiki/Iosif_Langbard']]
  },
  'w25327584': {
    n: 'Former Ecclesiastical Consistory', be: 'Будынак былой духоўнай кансісторыі', y: '1860s',
    p: [
      'One of the oldest buildings on the avenue, built in the 1860s on what was then Zakharyevskaya Street for the consistory of the Orthodox diocese of Minsk.',
      'The consistory was the diocese’s office and court. It kept the church records and dealt with marriages and divorces, changes of faith, disputes among the clergy and the church’s land.',
      'It survived the war and the post-war rebuilding of the avenue, so its modest classical front now stands among the much grander Stalin-era blocks.'
    ],
    t: ['1860s built for the consistory', 'Survives 1941–1944', 'Today a listed monument'],
    src: [['Vetliva', 'https://vetliva.com/belarus/what-to-see/zdanie-dukhovnoy-konsistorii-v-minske/']]
  },
  'w25327580': {
    n: 'Jubilee House', be: 'Юбілейны дом', y: '1913', ar: 'V. Struev and I. Fomin',
    p: [
      'A little piece of old Russian fairy tale on the avenue: a house with a tent-roofed tower and narrow loophole windows, built in 1913 in the Russian Revival style.',
      'It was built at the bishop’s compound to house the church and archaeological museum. Because it went up in the year of the 300th anniversary of the Romanov dynasty, people called it the Jubilee House.',
      'During the First World War the collection was evacuated to Ryazan. It came back in 1922, but the museum was never reopened. Over the following century the house was, among other things, a cinema and a book store; today it is again used by the church.'
    ],
    t: ['1913 built as a museum', '1915 collection evacuated', '1922 collection returns, museum not reopened', 'Today a church centre'],
    src: [['My Places', 'https://my-places.by/en/places/minsk-yubilejnyj-dom'], ['National Archives', 'https://archives.gov.by/en/?p=625284']]
  },  'w25387473': {
    n: 'Agricultural Insurance Society building', be: 'Дом Мінскага таварыства ўзаемнага сельскагаспадарчага страхавання', y: '1913–1915', ar: 'Henryk Gay and Stanisław Hajdukiewicz',
    p: [
      'Built in 1915 for the Minsk society of mutual agricultural insurance, a body that insured landowners’ farms against fire. The society’s board sat on the second floor; the rest held shops and offices.',
      'Its architect, Henryk Gay, was one of the busiest architects in pre-revolutionary Minsk, and this four-storey neoclassical block, with its sculptures on the corner, was one of the biggest and grandest buildings on what was then Zakharyevskaya Street.',
      'From 1920 it housed the Belarusian Cheka, the Soviet secret police. It was one of only about ten buildings on the avenue to survive the war.',
      'After the war Mikhail Parusnikov, the architect of this part of the avenue, did not demolish it. He built on it instead: its neoclassical style and its height set the tone for the whole stretch between Independence and October Squares. Today it is the Ministry of Internal Affairs.'
    ],
    t: ['1915 built for the insurance society', '1920 the Cheka moves in', '1941–1944 survives the war', '1940s–50s becomes the model for the avenue', 'Today the Ministry of Internal Affairs'],
    src: [['Wikipedia (ru)', 'https://ru.wikipedia.org/wiki/Дом_Минского_товарищества_взаимного_сельскохозяйственного_страхования'], ['KYKY', 'https://kyky.org/places/kak-stroilas-nezavisimost-istoriya-minskogo-prospekta'], ['Hata.by', 'https://www.hata.by/architecture/genrih_gaj_polskij_sled_v_belorusskoj_arhitekture-4685/']]
  },
  'w35996172': {
    n: 'The Red House', be: 'Чырвоны дом (Дом народнай міліцыі)', y: 'early 1900s',
    p: [
      'A red-brick building in the eclectic style on the corner of Karla Marksa and Valadarskaga, put up at the start of the 20th century, when the street was still called Padgornaja.',
      'Before the revolution it held the city police department. In 1917 it became the seat of the People’s Militia, the police force of the revolutionary period, and that is the name it is still known by.',
      'It is one of the few red-brick buildings left in this part of the centre, among the stucco of the 1930s and 1950s, and it is listed as a historical and cultural monument.'
    ],
    t: ['Early 1900s built', 'City police department', '1917 People’s Militia', 'Today a listed monument'],
    src: [['My Places', 'https://my-places.by/be/places/minsk-dom-narodnoj-milicii'], ['Wikipedia (be)', 'https://be.wikipedia.org/wiki/Вуліца_Карла_Маркса_(Мінск)']]
  },
  'w379991097': {
    n: 'Belarusian State University', be: 'Галоўны корпус БДУ', y: '1962 (university founded 1921)', ar: 'A. Dukhan and M. Baklanov',
    p: [
      'The Belarusian State University was founded in 1921 and at first had no home of its own; it was spread over old buildings around the city.',
      'From 1928 a whole university quarter was built here to designs by Georgy Lavrov and Ivan Zaporozhets. It was the first big building project of inter-war Minsk: by 1931 there were five teaching blocks. The first main building, finished in 1930, was a Constructivist block facing the square where the House of Government was going up. It still exists, rebuilt, hidden inside the Pedagogical University next door.',
      'The building you see here, the university’s present main building, was finished in 1962 to a design by Abram Dukhan and Mikhail Baklanov, and it closes the southern side of Independence Square.'
    ],
    t: ['1921 university founded', '1928–1931 university quarter built', '1930 first main building', '1962 present main building'],
    src: [['Strelka: Soviet architecture', 'https://sovietarch.strelka.com/en/city/minsk'], ['TUT.BY', 'https://news.tut.by/culture/691264.html'], ['National Archives', 'https://archives.gov.by/en/?p=670191']]
  },
  'w25327569': {
    n: 'Central House of Officers', be: 'Цэнтральны Дом афіцэраў', y: '1934–1939', ar: 'Iosif Langbard',
    p: [
      'Built as the House of the Red Army, a club, theatre and sports centre for the garrison of the Western Military District. The site had held the Pokrovskaya church and the bishop’s residence since the first half of the 19th century.',
      'Langbard, the architect of the House of Government, did not clear the site: he built on the two-storey former bishop’s house and wrapped it into the new building. The foundation was laid in February 1934; the central block, the cinema hall and the sports club opened in 1936, and a theatre hall for a thousand people followed in 1940.',
      'Its great surprise was the first indoor swimming pool in the Belarusian capital. A second grand front, with a sweeping staircase down to the river, was planned but never built.',
      'It survived the Second World War and remains one of the best examples of pre-war Minsk architecture. Today it is the main cultural centre of the Belarusian armed forces.'
    ],
    t: ['1934 foundation laid', '1936 central block, cinema and sports club', '1939 completed', '1940 theatre hall for 1,000', 'Survives 1941–1944'],
    src: [['SB Belarus Today', 'https://www.sb.by/articles/paradnyy-rasch2et.html'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Central_House_of_Officers_(Minsk)']]
  },
  'w25528665': {
    n: 'National Academy of Sciences', be: 'Нацыянальная акадэмія навук Беларусі', y: '1932–1939', ar: 'Iosif Langbard (first design by Georgy Lavrov)',
    p: [
      'The main building of the Belarusian Academy of Sciences was first designed by Georgy Lavrov, the architect of the university quarter; the project was then reworked and the building completed under Iosif Langbard.',
      'Built from 1932 to 1939, it stands at the far end of the avenue behind a deep colonnade and a tall attic, closing the long view up the street.',
      'It was one of the few big pre-war buildings in Minsk to come through the Second World War, together with Langbard’s House of Government and Opera Theatre. Its damaged interiors were restored to their pre-war look in 1949, again under Langbard. Today it houses the Presidium of the National Academy of Sciences.'
    ],
    t: ['1932 building begins', '1939 completed', 'Survives 1941–1944', '1949 interiors restored'],
    src: []
  },
  'w27422412': {
    n: 'GUM department store', be: 'ГУМ', y: '1951', ar: 'L. Melegi and R. Gegart',
    p: [
      'Before the war Minsk had no big department store, only small shops scattered through the centre. The destruction of the war cleared the ground for one, and GUM opened its doors on 5 November 1951.',
      'Its architects took their cue from Italy: the arcades of the front recall Palladio’s Basilica in Vicenza and Sansovino’s library in Venice. Three arches on the ground floor form the grand entrance, and the front is rich with small pediments, stucco and majolica.',
      'It is still a working department store, often called the last of its kind in the former Soviet Union, where you can buy almost anything, from a needle and thread to a fridge.'
    ],
    t: ['Before 1941 small shops only', '5 November 1951 opens', 'Today still a department store'],
    src: []
  },
  'w25387549': {
    n: 'Main Post Office', be: 'Галоўпаштамт', y: '1949–1953', ar: 'Vladimir Korol and Abram Dukhan',
    p: [
      'Often called the “capital letter” of Independence Avenue. It was built from 1949 to 1953 and opened to its first customers on 28 March 1955; people say much of it was built by hand, without special machinery.',
      'The front, with its giant Corinthian columns, a massive arched entrance and a high attic, is often compared with a Roman Baroque palace, the Palazzo Poli behind the Trevi Fountain.',
      'Behind the main block stands a domed rotunda, about 30 metres across, holding the great public hall. Inside are marble and stucco, fifteen stained-glass windows showing historic buildings of Belarus, and a clock by which, it is said, Minsk sets its watches.'
    ],
    t: ['1949 building begins', '1953 completed', '28 March 1955 opens to the public', 'Today still the main post office'],
    src: []
  },
  'w25327558': {
    n: 'Palace of Culture of the Trade Unions', be: 'Палац культуры прафсаюзаў', y: '1954–1956', ar: 'Vladimir Ershov',
    p: [
      'Designed by Vladimir Ershov and opened on 3 July 1956, it was built to look like an ancient Greek temple, with a portico of tall columns facing October Square.',
      'Up on the front stand allegorical figures of the people the palace was built for: a girl with a violin, a worker, a peasant woman, an athlete, a schoolboy with a globe and an engineer. They were made by the Belarusian sculptors Aleksei Glebov, Viktor Popov and Sergei Selikhanov, and are said to have had real people as models.',
      'Inside are a theatre hall for about 850 people and a columned hall rich in stucco. It is still busy with concerts, festivals and amateur ensembles.'
    ],
    t: ['1954 building begins', '3 July 1956 opens', 'Today concerts and festivals'],
    src: []
  },
  'w1118730334': {
    n: 'Belarusian State Circus', be: 'Беларускі дзяржаўны цырк', y: '1954–1959', ar: 'V. Zhukov',
    p: [
      'Minsk’s circus history goes back to 1853, when an Austrian troupe performed in a booth in the Trinity suburb. The city’s previous circus building, in the Governor’s Garden, burned down in a bombing raid at the very start of the war.',
      'The new circus was first meant for the outskirts. It is said that it was built in the centre thanks to the opera star Larisa Aleksandrovskaya, a great lover of the circus. Building began on 30 October 1954.',
      'It opened on 11 February 1959, the date now kept as the birthday of the Belarusian circus, and was then the largest and most beautiful circus in the Soviet Union: a round drum under a low saucer dome, with a curved colonnade at the front. After a full refit it reopened in 2011.'
    ],
    t: ['1853 first circus show in Minsk', '1941 the old circus burns', '1954 building begins', '1959 opens', '2011 reopens after a refit'],
    src: []
  },
  // Nemiga and the Upper Town, the opera, Asmolovka (December 2026)
  'w25387231': {
    n: "Town Hall", be: "Ратуша", y: "rebuilt 2002–2004", ar: "after Feodor Kramer’s design of the 1790s",
    p: [
      "Minsk received Magdeburg rights, the right to govern itself, in 1499, and its council met in the town hall on the Upper Market. The first one is recorded around 1600 and had the only public clock in town. In the 1790s the governorate architect Feodor Kramer rebuilt it in classical style.",
      "The building also kept the town’s standard weights and measures, its court and archive. After the Russian Empire abolished the Magdeburg law in 1795 it housed a music school and, in 1844–1851, a theatre: Gogol’s “The Government Inspector” was first staged in Belarus here in 1848.",
      "In 1857 it was pulled down on an order bearing the signature of Nicholas I. The official reason was that it cramped the square; people at the time believed the real one was that it reminded the town of its old liberties. It was rebuilt from old drawings in 2002–2004."
    ],
    t: ["1499 Magdeburg rights", "about 1600 first town hall", "1790s rebuilt by Kramer", "1857 demolished", "2002–2004 rebuilt"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Минская_ратуша"]]
  },
  'w538208752': {
    n: "Holy Spirit Cathedral", be: "Свята-Духаў кафедральны сабор", y: "1633–1642",
    p: [
      "It was built in 1633–1642 as the church of a convent of Bernardine nuns, at the initiative of Aleksander Słuszka, voivode of Trakai, and consecrated in 1687. The convent buildings closed a courtyard to the north, and old descriptions speak of underground passages, one of them leading towards the Svislach.",
      "The convent was closed in 1852. In the 1860s the church became Orthodox, and in 1870 a monastery moved here from Slutsk with its library and treasures, and the church was consecrated to the Descent of the Holy Spirit.",
      "Today it is the cathedral of the Belarusian Orthodox Church and one of the landmarks of the Upper Town, its two towers standing over the slope down to Nemiga."
    ],
    t: ["1633–1642 built for Bernardine nuns", "1687 consecrated", "1852 convent closed", "1870 Holy Spirit monastery", "Today the Orthodox cathedral"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Свято-Духов_собор_(Минск)"]]
  },
  'w482601336': {
    n: "Cathedral of the Holy Name of Mary", be: "Архікафедральны касцёл Імя Найсвяцейшай Панны Марыі", y: "1710",
    p: [
      "Built in 1710 as the church of the Jesuit college, in the style known as Vilnius baroque. When the Pope dissolved the Jesuit order in 1773 it became a parish church, and after the Minsk diocese was created at the end of the 18th century, its cathedral. It was badly burnt in 1797 and restored.",
      "Soviet authorities closed it in 1934. The Germans let it open again during the war, but afterwards it was closed once more; in 1951 its towers were knocked down and the building was handed to the Spartak sports society as a gym.",
      "It was returned to the Catholic Church in 1993 and restored by 1997, towers and all. The 18th-century frescoes hidden under Soviet plaster are being uncovered, and in 2005 a new organ from Austria was installed."
    ],
    t: ["1710 Jesuit church", "1773 Jesuit order dissolved", "1934 closed", "1951 towers knocked down, a gym", "1993 returned to Catholics"],
    src: [["Wikipedia", "https://en.wikipedia.org/wiki/Cathedral_of_Saint_Virgin_Mary,_Minsk"]]
  },
  'w25387312': {
    n: "Church of Saints Peter and Paul", be: "Сабор Святых апосталаў Пятра і Паўла", y: "1611–1620s",
    p: [
      "The oldest church still standing in Minsk. In 1609 Orthodox townspeople and nobles formed a brotherhood, and in 1611–1612 they began a stone church and monastery here, on land given “for all time” by Princess Aŭdoccia Drutskaya-Gorskaya, reaching down to the Svislach. The brotherhood ran a printing house, a school and a hospital.",
      "After the partitions of the Commonwealth it was renamed after Saint Catherine at Empress Catherine II’s wish and for a time was the cathedral; people called it the Yellow Church. In 1870–1872 it was rebuilt with an onion dome and side towers.",
      "In Soviet times it was a fish store, after the war flats, then an archive. A restoration in 1972–1979 brought back its look of the 17th and 18th centuries, and it is a church again."
    ],
    t: ["1611 building begins", "1790s renamed for Saint Catherine", "1870–1872 rebuilt", "Soviet years: a store, flats, an archive", "1972–1979 restored"],
    src: [["Wikipedia", "https://be.wikipedia.org/wiki/Сабор_Святых_апосталаў_Пятра_і_Паўла_(Мінск)"]]
  },
  'w25327517': {
    n: "Vańkovič House", be: "Дом Ваньковічаў", y: "about 1800",
    p: [
      "A classical town manor with a front courtyard between two wings, very likely by the governorate architect Feodor Kramer. It belonged to the Drutsky-Lubetsky princes; in 1811 it was bought by the writer and historian Jan Chodźka, and in the 1840s it passed to the Vańkovič family.",
      "The family’s best-known son is the painter Valenty Vańkovič (1800–1842), a friend of Adam Mickiewicz, whose portrait of the poet on the Ayu-Dag rock in Crimea is one of the best-known images of him. The house is now a museum of his life and of Minsk in the first half of the 19th century."
    ],
    t: ["late 18th c. manor of the Drutsky-Lubetskys", "1811 bought by Jan Chodźka", "1840s the Vańkovič family", "Today a museum"],
    src: [["Wikipedia", "https://be.wikipedia.org/wiki/Дом_Ваньковічаў"]]
  },
  'w35606087': {
    n: "Fogel and Zalkind House", be: "Дом Фогеля – Залкінда", y: "early 19th century, rebuilt 1880s",
    p: [
      "A classical house of the early 19th century on what was then Koidanovskaya Street. It was badly damaged in the great fire of 1881, and its owner, the nobleman Alexander Fogel, rebuilt it with an arched carriage passage in the middle and a balcony above it.",
      "At the end of the century the merchant Shepsel Zalkind bought it and in 1898–1899 added a third floor. From 1910 most of the upper floors were taken by a private girls’ gymnasium; there were shops and a bakery on the ground floor.",
      "After 1920 it was nationalised and cut up into communal flats. The last residents moved out in 2013, and after restoration in 2017–2018 it reopened as a hotel with a bar and restaurant."
    ],
    t: ["early 19th c. built", "1881 fire, rebuilt by Fogel", "1898–1899 Zalkind adds a floor", "1910 girls’ gymnasium", "2017–2018 restored"],
    src: [["Wikipedia", "https://be.wikipedia.org/wiki/Дом_Фогеля_%E2%80%94_Залкінда"]]
  },
  'w25327595': {
    n: "Hotel Europe", be: "Гатэль «Еўропа»", y: "rebuilt 2004–2007",
    p: [
      "An inn stood on this corner of Cathedral Square from the early 19th century, built by the merchant Veniamin Polyak. After a fire in 1884 it was rebuilt and named Europe, and in 1906–1909 it grew into a six-storey Art Nouveau hotel, the largest civil building in Minsk: each of its 130 rooms had a telephone and a bath, and there was a lift.",
      "In February 1918 Belarusian and Polish units tried to arrest the Bolshevik commissar Karl Lander here; he escaped through the back door. After the revolution it was a canteen, then a hotel again.",
      "It was destroyed completely in the Second World War. In 2004 it was decided to rebuild it, and the new Europe took its first guests in 2007."
    ],
    t: ["early 19th c. an inn", "1884 named Europe", "1906–1909 six storeys", "1941–1944 destroyed", "2007 rebuilt"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Европа_(гостиница,_Минск)"]]
  },
  'w25387466': {
    n: "Governor’s House", be: "Дом губернатара", y: "1699", ar: "rebuilt by Feodor Kramer about 1799",
    p: [
      "Built in 1699 as the school of the Jesuit college next door. During the Great Northern War Peter I, Hetman Ivan Mazepa and Charles XII of Sweden each stayed here, and in 1812 Napoleon’s marshal Davout.",
      "From 1799 to 1917, rebuilt in classical style by Feodor Kramer, it was the residence of the Minsk governor. In 1821–1822 the Decembrist Nikita Muravyov worked in its library and wrote here the first draft of his constitution for Russia.",
      "In February 1918 the People’s Secretariat of the Belarusian Democratic Republic sat here, and the First Constituent Charter was adopted in this building; in January 1919 it housed the Soviet government of Belarus. After the war it became a music school; today it is the Republican Music College."
    ],
    t: ["1699 Jesuit school", "1799–1917 the governor’s residence", "1918 People’s Secretariat of the BNR", "1919 Soviet government", "Today a music college"],
    src: [["Wikipedia", "https://be.wikipedia.org/wiki/Дом_губернатара_(Мінск)"]]
  },
  'w960722750': {
    n: "Na Niamizie department store", be: "Гандлёвы дом «На Нямізе»", y: "opened 1993",
    p: [
      "Old Nemiga, one of the oldest streets in Minsk, a dense row of shops and houses that had grown up since the 12th century, was pulled down between 1968 and 1975 to cut a straight, wide road through.",
      "In 1972 a team of architects led by S. Musinsky proposed a new Nemiga in the spirit of Moscow’s New Arbat, with people lifted onto a raised walkway and footbridges, away from the cars. Only part of it was ever built: this store, with its terraces and the bridge across the street, opened in 1993."
    ],
    t: ["1968–1975 old Nemiga demolished", "1972 Musinsky’s plan", "1993 opens"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Улица_Немига"]]
  },
  'w25327478': {
    n: "Opera and Ballet Theatre", be: "Вялікі тэатр оперы і балета", y: "1933–1938", ar: "Iosif Langbard (with Georgy Lavrov)",
    p: [
      "The opera company opened on 25 May 1933 with “Carmen”, but had no house of its own and played on the stage of the Belarusian drama theatre. That same year building began here, on the site of the Trinity market, the oldest in the city, which was cleared away.",
      "Iosif Langbard, who also designed the House of Government, planned a hall for 5,000, with sculpture, reliefs and underground passages; costs were cut in 1937 and the hall shrank to a fraction of that. What survived is the main idea: three huge drums stacked on one another. The theatre opened on 10 March 1939.",
      "It was badly damaged in the war and reopened in 1947. A restoration of 2006–2008 gave the building back the look its architect had intended."
    ],
    t: ["1933 company founded", "1933–1938 building", "1939 opens", "1947 reopens after the war", "2006–2008 restored"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Большой_театр_Беларуси"]]
  },
  'w25327624': {
    n: "Belarusian State Academy of Music", be: "Беларуская дзяржаўная акадэмія музыкі", y: "1958",
    p: [
      "Founded on 15 November 1932 as the Belarusian State Conservatory, on the basis of a music college that had existed since 1924. Its main building here dates from 1958.",
      "It became the Academy of Music in 1992. Most of Belarus’s composers, conductors, singers and players have studied here, and the hall in this building is one of the city’s concert stages."
    ],
    t: ["1932 founded as the Conservatory", "1958 this building", "1992 Academy of Music"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Белорусская_государственная_академия_музыки"]]
  },
  'r21588': {
    n: "Ministry of Defence", be: "Міністэрства абароны", y: "1945–1946",
    p: [
      "A classical building put up in 1945–1946, straight after the war, as the headquarters of the Belarusian Military District, on the site of the “White Church” and a church school for girls; some sources say the school’s building of 1867–1870 was built into it.",
      "Today it houses the Ministry of Defence of Belarus."
    ],
    t: ["1867–1870 girls’ church school", "1945–1946 Military District headquarters", "Today the Ministry of Defence"],
    src: [["Wikipedia", "https://ru.wikipedia.org/wiki/Троицкое_предместье"]]
  },
  'asmolovka': {
    n: "Asmolovka", be: "Асмалоўка", y: "late 1940s – early 1950s", ar: "Mikhail Osmolovsky and Mikhail Ruchko",
    p: [
      "A quarter of two-storey houses built just after the war, largely by German and Italian prisoners of war. Architects Mikhail Osmolovsky, after whom it is named, and Mikhail Ruchko planned it for officers of the Belarusian Military District headquarters, party officials, senior civil servants and artists.",
      "The houses follow standard designs from a 1947 catalogue of two-storey houses, yet together they make a quiet, green ensemble in the middle of the city, with courtyards, galleries and bay windows. Marshal Semyon Timoshenko and General Aleksei Burdeyny lived here.",
      "Plans to pull it down for new towers met a public campaign to save it in the 2010s, and in 2019 Asmolovka was declared a historical and cultural value, protected by the state."
    ],
    t: ["late 1940s – early 1950s built", "2010s campaign to save it", "2019 protected"],
    src: [["Wikipedia", "https://be.wikipedia.org/wiki/Асмалоўка"], ["Belarus TV", "https://www.tvr.by/eng/news/obshchestvo/osmolovka_mikrorayon_v_samom_tsentre_minska_s_osoboy_atmosferoy_i_bogatoy_istoriey/"]]
  }
};

/* Asmolovka: one story for the whole quarter, opened from any of its two-storey houses */
export const ASMOLOVKA = ["w25431816", "w25431819", "w25431820", "w25431821", "w25431822", "w25431823", "w25431824", "w25431825", "w25431827", "w25431828", "w25431829", "w25431837", "w25432403", "w25432407", "w25432453", "w25432454", "w25432455", "w25432458", "w25432460", "w25432475", "w25432493", "w25432494", "w25432495", "w25432521", "w25432522", "w25432525", "w25432526", "w25432528", "w25432530", "w25432535", "w25432536", "w25432537", "w25432539", "w25432546", "w25432558", "w25432560", "w25432561", "w25432580", "w983377063"];
for (const id of ASMOLOVKA) STORIES[id] = STORIES.asmolovka;
