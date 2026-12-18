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
