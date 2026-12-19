# Nemiga: what the panoramas of 2026 showed (standpoint in map metres, direction)

Nemiga Street
- (-1133,-136) NW: Peter and Paul church pale yellow, white trim; right of it a dark glass and grey concrete hall (shops on the ground floor).
  SE: a 10-storey beige office slab with blue glass bands (row 1808), then a 3-storey cream house with a dark mansard and a glazed shop floor.
- (-1180,-197) NW: the tall white panel houses behind the church gate (white walls, long balcony bands, 9 to 16 floors); the trade house terrace in grey concrete with broad steps.
  SE: Nemiga 3: 4-storey fronts in cream, yellow and white sections, dark red mansard roofs with dormers, shop floor behind a tree row.
- (-1227,-258) NW: under the trade house bridge (nothing to read). SE: corner of Revalucyjnaja: white 3-storey with red mansard (left),
  a white rounded 4-storey new house (centre), a cream and pink round corner tower of 6 floors with a terracotta ground floor (right, rows 2647/321).
- (-1273,-320) NW: under the overhang. SE: 4-storey white front, pink rusticated ground floor with shops, tree row (row 321).
- (-1367,-442) NNW: corner of Ramanauskaja Slabada: a round blue-grey glass drum (row 1837), a beige plastered 4-storey block with a glazed entrance, a dark brown clad wing to its left;
  behind them the white panel towers of the long house.
  SE: the corner house with METRO lettering (rows 322/323): cream upper floors over a two-storey terracotta pink arcade of arched shop windows, rounded corner.
- (-1418,-509) looking SW: on the right Nemiga 30 under a scaffolding net, then a grey-beige office of 6 to 7 floors with strip windows.

Freedom Square (panorama of 2019 at -879,-217)
- N: Holy Spirit Cathedral white, light green roofs, dark cupolas; right of it a low white arcade with a green roof and behind it the Bernardine monastery, cream with a red tile roof.
- E: the former Basilian church (No. 23A, concert hall) in ivory plaster.
- S: the Town Hall, white, columned porches, pale green roof, tower; right a cream corner house with a rounded corner.
- W: the long two-storey row Nos 4 to 8, cream with white window frames, a pink plinth and a red-brown roof.

Revalucyjnaja (2026)
- at (-1028,-270) looking SW: No. 1A on the left in bare red brick, 4 floors; white 3 to 4 storey houses on the right.
- at (-1101,-329): No. 8 salmon pink, rusticated, 4 floors; No. 10 yellow, 2 floors; No. 5 cream yellow; No. 6 ochre with a red mansard and a balcony; No. 3 cream.

Internacyjanalnaja (2026, at -945,-429): No. 13 a long cream-beige front of 3 to 4 floors; opposite it a pink-red brick house behind firs.
Zybickaja: the panorama point opened inside a bar; not seen yet.

Street-level comparison, 18 December 2026
- Method: the map is rendered from the exact point, direction and field of view of each panorama (life.py "eye" shots: 95.4 degrees
  wide, eye 2.6 m above ground, the orbit control's floor lifted) and set beside it. 90 panoramas, sheets in the chat.
- Fixed from it: heights of Muzychny 1/2, Herzen 12, Zybickaja 8, the guard booth, Miasnikova 5, Kalektarnaja 4, Nemiga 12A and 30,
  the Herzen/Muzychny corner, the carriage wing; white churches on Freedom Square that were yellow; Nemiga 5 in three blocks; mansard
  roofs on Nemiga 3, Revalucyjnaja 6 and 17, Zybickaja 2, 4, 6 and the corner house, the Herzen/Muzychny corner.
- Renderer: checked colours are no longer pushed to paint strength (olive stayed olive, cream stopped turning yellow); checked plaster
  is drawn smooth ('smooth'), without the block joints the naive look gives half the houses.
- Still off: the coloured glass in windows (the naive look's style), balcony positions, arched windows, shopfronts, dormers drawn by
  the generic rule rather than where they are.

Window pass, 18 December 2026 (nemiga.py WIN and windows())
- Read off the same 90 street-level pairs: rows of windows counted, window kind (tall framed for the old houses, which OpenStreetMap
  left as plain modern ones), shop floors, round-headed rows, dormers kept only where the photo shows them, balconies, roof colour.
- Shop windows need walls marked as facing the street: street_edges() finds them (a point 5 m out lies on road or pavement).
- New map feature 'blank@x/y': the wall through that point gets no windows (the museum's blind end wall on Freedom Square).
- The Town Hall tower is 6 m square (OpenStreetMap: 8 m); the ground floor has round-headed windows all round.

Three-street pass, 18 December 2026: Internacyjanalnaja, Lenina, Muzychny (WIN entries after the "three-street pass" comment)
- 99 new panoramas, taken every 36 m along each street from OpenStreetMap's own street lines, looking 50 degrees off the street
  axis to both sides (25 in the narrow lane), so each photo shows a run of facades and their roofs; the map is drawn from the same
  points beside them. Lenina beyond Kirava (the brewery wall and the factory) lies outside the map and was left alone.
- Lenina between the avenue and Kirava was drawn as haze (outside every focus outline); LENINA_AREA brings it into the map.
- New in windows(): roof='flat'/'mansard', rc, wall, base, bt (base band top), nobase.

## Four more streets (18 December 2026)

Karla Marksa, Kirava, Kamsamolskaja and Revalucyjnaja, house by house, from 82 new Yandex panoramas
(one every 60 to 70 m, looking 50 degrees off the street to each side). Kirava from Lenina to the avenue
was haze and is now drawn in full (KIRAVA_AREA). The changes are in the WIN table under
"Karla Marksa, Kirava, Kamsamolskaja and Revalucyjnaja": mostly wall and ground-floor colours
(dark brown Karla Marksa 14, khaki Kamsamolskaja 38 and 32, white Kirava 49 and Chyrvonaarmejskaja 11,
the terracotta shops at Karla Marksa 33), round-headed windows where the photos show them, the Pobeda
cinema as one tall floor, and flat roofs on the white Kirava buildings.

## Zybitskaja, Freedom Square and the lanes between (18 December 2026)

129 new Yandex panoramas on Zybitskaja, Herzena, Kiryly i Mjafodzija, Muzychny, Freedom Square, the stretch of
Lenina and Internacyjanalnaja along it, Revalucyjnaja, pedestrian Kamsamolskaja and Rakauskaja, each compared with
the map drawn from the same point. The changes are in the WIN table under "Zybitskaja, Freedom Square, Herzena,
Kiryly i Mjafodzija, Revalucyjnaja and Kamsamolskaja":
- Zybitskaja 27 is two houses: white 27/1 and 27/2 under grey-green mansards, and the red brick corner block.
  Zybitskaja 25 (St Kiryla Turauski) is white under green roofs on a red-brown plinth, not a row of pastel houses.
  Kiryly i Mjafodzija 7 is white over a grey ground floor; the low red brick house with four arched gates stands at the corner.
- The cafe pavilion and the parking booth at the foot of Zybitskaja were 10 m yellow blocks: now one low storey each.
- The Zhuravinka hotel is pinkish tan stone with dark red awnings; the Europe hotel has a white ground floor under
  dark red awnings instead of dark arches.
- Herzena 6, the Rapaport house: two storeys of dark timber boarding. Herzena 8E has its arched windows back; its
  northern part is bare buff brick. Muzychny 2 is dark red brick.
- Freedom Square 11 is red brick, four storeys (it was ochre and five). Freedom Square 7, the Jesuit college, is three
  tall storeys of pale cream (it was a five-storey yellow block). Freedom Square 4 is three storeys with balconies, red
  cafe awnings and a domed turret at its east end. Freedom Square 8 is light grey, five storeys over dark glazed cafes.
  Freedom Square 17 is beige stone with ribbon windows over red-brown granite (it was white with an orange wing).
- Revalucyjnaja 3 is ochre with white pilasters; Nemiga 3A is dark grey-brown; Nemiga 5 on Haradski Val is pastel over a
  terracotta arcade storey; the Kristall corner on Kamsamolskaja is cream over two rose storeys; Rakauskaja 12 is a tall
  grey house with a blind wall to the corner.

Pipeline and renderer changes made on the way:
- A plinth (bt under 2 m) now stays a plinth: before, every base band was rounded up to a whole storey, so the plinths
  of Lenina 14 and 30/2 had become dark ground floors.
- roof='mansard' finds and reuses its roof when an earlier step has flattened the house, so nemiga.py stays idempotent.
- rc no longer repaints gilded domes ('gold') unless the entry says gold=1.
- New features: 'boards' (horizontal timber boarding on the walls) and 'awn:rrggbb' (the colour of a house's shop awnings;
  dark green when not given).
- Lesson: the sunny cartoon light lifts roofs and base bands a lot. A dark brown roof needs about #4a2e25 to read as brown,
  and a pinkish base band needs a little blue in it (#bb9a98) not to turn orange.

## Karla Marksa again (19 December 2026)

The street still looked wrong, so it was redone from 64 new panoramas, one every 30 m from Engelsa to Sviardlova,
each looking 60 or 120 degrees off the street to both sides. Entries are in the WIN table under
"Karla Marksa again". Main corrections:
- Orange window hoods (the 'H' window style) on Nos. 34, 30, 20, 16, 21, 9, 7, 5 and 3 replaced by the plain white
  surrounds the photos show ('S').
- The Writers' House (No. 36) has its tall round-arched shop windows; Nos. 24 and 6 have arched ground floors;
  Nos. 34, 26, 19, 17 have plain ground-floor windows instead of shopfronts and awnings.
- No. 31 (university faculties) is five storeys, not four; No. 25 is six storeys of cream-white, not four over pink.
- Colours: No. 26 grey-white not yellow, No. 35 cream with rustication, No. 14 dark grey-khaki stone over a low
  granite plinth (it had a dark brown storey), No. 5 a darker red brick, No. 3 ochre over dark red granite,
  No. 1 without the white pilaster stripes, No. 33 with its terracotta shop front over two storeys.
- No. 10, the Palace of Chess and Draughts, has its black and white chequerboard (new 'checker' feature)
  instead of a yellow block; trees added in its courtyard and on the lawns at the Engelsa corner (KM_TREES).
- Dark surveyed walls may now go down to lightness .28 (was .36), so brick and dark stone stay dark.

## Roof and base colours true to the photos (19 December 2026)

The sunny cartoon light and the painter's saturation push (x1.4 in the final pass) lifted checked brown roofs to
terracotta and pink or terracotta base storeys to orange, so earlier passes had darkened those colours by hand.
Now the renderer compensates: roofG() lays an orange-brown roof darker than mid (hue .025 to .11, lightness under .42)
down 30 % darker and 20 % greyer (red tiles, hue under .025, are left alone), and warm saturated base colours lose a
quarter of their saturation before they reach the shader. The hand-darkened values were put back to the photo
colours (Zybitskaja 4 and 6 roofs, Lenina 3, the Kristall corner, Nemiga 5, Karla Marksa 33), and the renders match
the hand-tuned ones, so new entries can now be written straight from the photos.

## Storey check and hipped roofs (19 December 2026)

- Storey counts were compared on 211 older panoramas (Muzychny, Internacyjanalnaja, Lenina, Kamsamolskaja, Kirava,
  Nemiga and the square), photo beside the map from the same point. They agree almost everywhere; corrected were
  Lenina 28 (four plain storeys, no shopfronts, pinkish beige) and the Weisbrem house on Kamsamolskaja (white surrounds).
  The height mistakes of the last run (Freedom Square 7 and 11, Rakauskaja 12, the pavilions at the foot of Zybitskaja)
  came from OpenStreetMap levels; Karla Marksa 31 and 25 were also short by a storey.
- New roof='hip' in the WIN table: hipped() lays an even-pitched roof (35 degrees) over any outline, inset as deep as
  the footprint allows, for old houses too ragged for one gable. Used on Revalucyjnaja 6V, the white wing of
  Muzychny 1/2 and the low house of the Zybitskaja 25 church yard.

## Nemiga street, Maxima Bahdanovicha, Ramanauskaja Slabada (19 December 2026)

26 new panoramas along the parts of these streets inside the detailed area. Corrected: the Trinity row on Maxima
Bahdanovicha (Trajeckaja embankment 2 pinkish beige instead of the orange-yellow default, Nos. 3, 9 and 11), and the
beige concrete canopy over the long Nemiga gallery. Rakauskaja west of Nemiga, Staravilenskaja and most of the Trinity
Suburb lie outside the detailed area (drawn as haze); taking them in would need a new focus outline, as was done for
Lenina and Kirava. Not modelled yet: the alternating pastel sections and the white corner rotunda of Nemiga 5 on Nemiga
street, and the dark arcade under the Nemiga gallery canopy.

## Four Upper Town landmarks redone, checked by a separate reviewer (19 December 2026)

Mitya flagged four buildings: the Peter and Paul cathedral ("doesn't even look like a church"), the Town Hall
("wrong in many ways"), the former Church of the Holy Spirit on Freedom Square 23A and the Europe hotel. About 60
panoramas were taken round them (rings of nine views plus close views from the gate, Nemiga, Herzena, Engelsa,
Lenina and Internacyjanalnaja), heights were read off them, and every change was judged by a separate reviewer agent
that saw only photo and render side by side. It sent the work back twice; after the third round it judged all four
close enough (scores 8 to 8.5 of 10).

- Peter and Paul (w25387312): now a hand-built model in landmarks.js (ppChurch). Two towers with belfries under dark
  green bell helmets and crosses, the pediment wall set back between them behind a low porch (the panoramas from the
  gate showed the towers coming forward), the tall nave (17.5 m cornice, 23 m ridge) under a dull red roof, lower
  aisles under slate lean-to roofs with eyebrow dormers and one wide round-headed window a bay, a polygonal apse.
  The two gate chapels got steep dark pyramid roofs (WIN, roof='hip' with the new pitch field).
- Town Hall (w25387231): hand-built (townHall). White block under a low grey-green hip, the wing to the square with
  its own pedimented portico, Ionic porticos with balconies on both ends, the tower with a balustraded base, an arched
  window, a clock stage, a convex dark dome, a lantern and a needle, the one-storey annex along the south side. The
  old arcade of blue arches is gone.
- Holy Spirit (w156144834, the parts over 11 m): hand-built (holySpirit). Steep brick-red roof, four lancet windows
  each side, a polygonal apse under its own red roof, and the four-tier gable with scrolled shoulders capped in green.
  The low annex keeps its map outline with plain walls; the entrance pavilion is dark with a glass front.
- Europe hotel (w25327595): the two domed towers were wrong and are gone. The corner is rounded in the outline
  (radius 4 m, the mansard and shop edges follow) with five round balconies; broad low gables stand on the cornice
  (europeDecor: one over the corner, three on Lenina, a low one over the bay on Internacyjanalnaja), the glass canopy on
  green posts, warm cream walls, a darker cream ground floor, bays of 2.65 m. New features in details.js: 'ironrail'
  (thin see-through iron railings) and 'balmany' (balconies in every other bay on every floor but the top).
