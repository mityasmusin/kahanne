/* Street life: cars driving along the streets (yellow taxis, red, black, white, blue), yellow-blue trolleybuses
   on the main roads, and people in coloured coats on sidewalks and squares, as in the paintings. */
import * as THREE from 'three';

function boxG(w, h, d, x, y, z){ const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h/2, z); return g.toNonIndexed(); }
function cylG(r, h, x, y, z, axleX){ const g = new THREE.CylinderGeometry(r, r, h, 7, 1, true); if (axleX) g.rotateZ(Math.PI/2); g.translate(x, y, z); return g.toNonIndexed(); }
export function paint(parts){            // parts: [geometry, [r,g,b]]; white parts take the instance colour
  const pos = [], nor = [], col = [];
  for (const [g, c] of parts){ pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i=0;i<g.attributes.position.count;i++) col.push(...c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const W = [1,1,1], GLASS = [.06,.09,.14], TYRE = [.08,.08,.08], LIGHT = [1,.95,.8];
// side profile (z forward, y up) extruded across the car's width with rounded (bevelled) edges
function sideExtrude(shape, width, bevel = .07){
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, width - 2*bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel*.8, bevelSegments: 2, curveSegments: 5 });
  g.deleteAttribute('uv'); g.translate(0, 0, -(width - 2*bevel)/2); g.rotateY(-Math.PI/2);   // shape x -> world +z, extrusion -> world x
  return g.index ? g.toNonIndexed() : g;
}
function wheelG(x, z, r = .31, w = .22){
  const tyre = new THREE.CylinderGeometry(r, r, w, r > .4 ? 14 : 10); tyre.rotateZ(Math.PI/2); tyre.translate(x, r, z);
  const hub = new THREE.CylinderGeometry(r*.55, r*.55, .02, 8); hub.rotateZ(Math.PI/2); hub.translate(x + Math.sign(x)*(w/2 + .005), r, z);
  return [[tyre.toNonIndexed(), TYRE], [hub.toNonIndexed(), r > .4 ? [.9,.9,.86] : [.62,.64,.66]]];
}
/* cartoon car: a short, tall bubble on big wheels with round lamps and chrome bumpers, as small cars are painted
   in naive pictures; proportions are deliberately toy-like */
function toyCarGeometry(){
  const WA = .52, FZ = 1.02, RZ = -1.02, BY = .34, CHROME = [.82,.84,.86];
  const body = new THREE.Shape();
  body.moveTo(1.7, BY + .1);
  body.lineTo(FZ + WA, BY); body.absarc(FZ, BY + .1, WA, -.14, Math.PI + .14, false);
  body.lineTo(RZ + WA, BY); body.absarc(RZ, BY + .1, WA, -.14, Math.PI + .14, false);
  body.lineTo(-1.68, BY + .1);
  body.quadraticCurveTo(-1.86, .66, -1.72, 1.06); body.quadraticCurveTo(-1.5, 1.2, -1.1, 1.2);
  body.lineTo(.72, 1.16); body.quadraticCurveTo(1.5, 1.12, 1.72, .9); body.quadraticCurveTo(1.88, .6, 1.7, BY + .1);
  const cabin = new THREE.Shape();
  cabin.moveTo(-1.18, 1.16); cabin.quadraticCurveTo(-1.05, 1.86, -.5, 1.92); cabin.lineTo(.12, 1.92);
  cabin.quadraticCurveTo(.6, 1.84, .86, 1.16); cabin.lineTo(-1.18, 1.16);
  const roof = new THREE.Shape();
  roof.moveTo(-1.0, 1.72); roof.quadraticCurveTo(-.2, 2.0, .56, 1.74); roof.lineTo(.42, 1.9); roof.quadraticCurveTo(-.2, 2.08, -.9, 1.9); roof.lineTo(-1.0, 1.72);
  const parts = [[sideExtrude(body, 1.92, .14), W], [sideExtrude(cabin, 1.62, .14), GLASS], [sideExtrude(roof, 1.7, .08), W]];
  for (const x of [.84, -.84]) parts.push([boxG(.06, .62, .12, x, 1.2, -.2), W]);                    // door pillars
  for (const [x, z] of [[.9, FZ], [-.9, FZ], [.9, RZ], [-.9, RZ]]) parts.push(...wheelG(x, z, .44, .3));
  for (const x of [.56, -.56]){
    const h = new THREE.SphereGeometry(.19, 10, 6); h.scale(1, 1, .5); h.translate(x, .86, 1.74); parts.push([h.toNonIndexed(), LIGHT]);
    const t = new THREE.SphereGeometry(.12, 8, 5); t.scale(1, 1, .5); t.translate(x*1.15, .84, -1.76); parts.push([t.toNonIndexed(), [.8, .1, .08]]);
  }
  parts.push([boxG(1.76, .13, .1, 0, .4, 1.76), CHROME], [boxG(1.76, .13, .1, 0, .4, -1.8), CHROME]);   // bumpers
  parts.push([boxG(.62, .16, .04, 0, .62, 1.82), [.2,.21,.23]]);                                       // grille
  return paint(parts);
}
function carLowGeometry(){
  return paint([
    [boxG(1.8, .62, 4.3, 0, .28, 0), W], [boxG(1.5, .5, 2.2, 0, .9, -.25), GLASS],
    [boxG(1.86, .3, .8, 0, .05, 1.35), TYRE], [boxG(1.86, .3, .8, 0, .05, -1.35), TYRE],
  ]);
}
function carGeometry(){
  const WA = .42, FZ = 1.33, RZ = -1.33, BY = .26;
  const body = new THREE.Shape();
  body.moveTo(2.2, BY + .06);
  body.lineTo(FZ + WA, BY);
  body.absarc(FZ, BY + .06, WA, -.14, Math.PI + .14, false);      // front wheel arch
  body.lineTo(RZ + WA, BY);
  body.absarc(RZ, BY + .06, WA, -.14, Math.PI + .14, false);      // rear wheel arch
  body.lineTo(-2.17, BY + .06);
  body.quadraticCurveTo(-2.27, .5, -2.18, .84);                    // rounded rear bumper and boot lid
  body.quadraticCurveTo(-1.9, .93, -1.45, .93);
  body.lineTo(1.0, .9);                                            // waist line
  body.quadraticCurveTo(1.85, .86, 2.17, .72);                     // bonnet sloping to the nose
  body.quadraticCurveTo(2.29, .5, 2.2, BY + .06);
  const cabin = new THREE.Shape();                                  // glasshouse: raked windscreen and rear window
  cabin.moveTo(-1.5, .9); cabin.quadraticCurveTo(-1.25, 1.33, -.95, 1.38); cabin.lineTo(.2, 1.4);
  cabin.quadraticCurveTo(.5, 1.36, 1.02, .9); cabin.lineTo(-1.5, .9);
  const roof = new THREE.Shape();
  roof.moveTo(-1.08, 1.33); roof.quadraticCurveTo(-.4, 1.47, .3, 1.36); roof.lineTo(.18, 1.44); roof.quadraticCurveTo(-.45, 1.5, -1.0, 1.42); roof.lineTo(-1.08, 1.33);
  const parts = [[sideExtrude(body, 1.78, .09), W], [sideExtrude(cabin, 1.5, .1), GLASS], [sideExtrude(roof, 1.56, .05), W]];
  for (const x of [.79, -.79]) parts.push([boxG(.04, .44, .1, x, .92, -.38), W]);                  // B-pillars
  for (const [x, z] of [[.84, FZ], [-.84, FZ], [.84, RZ], [-.84, RZ]]) parts.push(...wheelG(x, z));
  for (const x of [.58, -.58]){
    const h = new THREE.SphereGeometry(.13, 6, 3); h.scale(1.5, .6, .45); h.translate(x, .7, 2.17); parts.push([h.toNonIndexed(), LIGHT]);       // headlights
    parts.push([boxG(.36, .12, .04, x, .74, -2.2), [.75, .08, .06]]);                              // tail lights
  }
  parts.push([boxG(.5, .13, .03, 0, .38, 2.25), [.25,.26,.28]]);                                     // grille / number plate
  return paint(parts);
}
// Minsk public transport: since 2014 buses are bright yellow and trolleybuses lime green.
// Both are 12 m low-floor vehicles (MAZ-203 bus, BKM-321 / MAZ-203T trolleybus): long window band,
// three doors on the right, raked windscreen; trolleybuses carry a roof fairing and two poles to the wires.
function rrect(x0, y0, x1, y1, r){ const s = new THREE.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; }
export function cityVehicle(body, trolley, L = 12, toy = false, polesDown = false){
  const H = L/2, Wd = toy ? 2.6 : 2.5, WR = toy ? .64 : .5, DARK = [.16,.17,.19], SKIRT = [.3,.31,.33], WHITE = [.95,.95,.93], DOOR = [.18,.2,.24];
  // side profile: rounded rear, gently raked and rounded front, rounded roof edges
  const sh = new THREE.Shape();
  sh.moveTo(-H + .25, .38); sh.lineTo(H - .35, .38); sh.quadraticCurveTo(H + .02, .4, H + .05, .95);
  sh.lineTo(H - .05, 2.75); sh.quadraticCurveTo(H - .12, 3.22, H - .6, 3.24); sh.lineTo(-H + .5, 3.24);
  sh.quadraticCurveTo(-H + .02, 3.22, -H, 2.8); sh.lineTo(-H, .7); sh.quadraticCurveTo(-H, .38, -H + .25, .38);
  const parts = [[sideExtrude(sh, Wd, .16), body]];
  parts.push([sideExtrude(rrect(-H + .7, 1.25, H - 1.0, 2.62, .18), Wd + .04, .05), GLASS]);          // window band, rounded corners
  parts.push([sideExtrude(rrect(-H + .4, 3.0, H - .8, 3.26, .1), Wd - .16, .06), WHITE]);              // white roof
  parts.push([sideExtrude(rrect(-H + .3, .4, H - .3, .72, .12), Wd + .03, .04), SKIRT]);               // dark skirt
  // windscreen and rear window: rounded panes on the end faces
  { const g = new THREE.ShapeGeometry(rrect(-Wd/2 + .14, .95, Wd/2 - .14, 2.78, .25), 4); g.translate(0, 0, H + .085); parts.push([g.toNonIndexed(), GLASS]);
    const r = new THREE.ShapeGeometry(rrect(-Wd/2 + .3, 1.5, Wd/2 - .3, 2.55, .2), 4); r.rotateY(Math.PI); r.translate(0, 0, -H - .08); parts.push([r.toNonIndexed(), GLASS]); }
  parts.push([boxG(Wd - .5, .26, .04, 0, 2.86, H + .02), [.2,.2,.18]]);                                 // destination display
  for (const x of [.85, -.85]){ const h = new THREE.SphereGeometry(toy ? .21 : .14, 8, 5); h.scale(toy ? 1 : 1.3, toy ? 1 : .8, .4); h.translate(x, toy ? .8 : .72, H + .06); parts.push([h.toNonIndexed(), LIGHT]); }
  for (const z of [H - 1.25, .3, -H + 2.6]) parts.push([sideExtrude(rrect(z - .62, .45, z + .62, 2.75, .15), Wd + .06, .02), DOOR]);   // doors on both sides (fine at this scale)
  for (const z of [H - 2.4, -H + 2.2]) for (const x of [1.1, -1.1]){
    const t = new THREE.CylinderGeometry(WR, WR, .34, 14); t.rotateZ(Math.PI/2); t.translate(x, WR, z); parts.push([t.toNonIndexed(), TYRE]);
    const c = new THREE.CylinderGeometry(WR*.5, WR*.5, .02, 10); c.rotateZ(Math.PI/2); c.translate(x + Math.sign(x)*.175, WR, z); parts.push([c.toNonIndexed(), toy ? [.92,.92,.88] : [.7,.72,.74]]); }
  if (trolley){
    parts.push([sideExtrude(rrect(Math.max(-3.6, -H + .7), 3.2, Math.min(3.0, H - 1.2), 3.72, .22), Wd - .5, .12), WHITE]);                 // roof equipment fairing
    // the poles: raised to the wires, or (on batteries, off the wires) lowered back along the roof into their hooks at the rear
    if (!polesDown) for (const x of [.32, -.32]){ const g = new THREE.CylinderGeometry(.035, .035, 6.2, 5, 1, true); g.rotateX(-Math.PI/2 + .32); g.translate(x, 4.85, -H + 1.4); parts.push([g.toNonIndexed(), DARK]); }
    else { const bz = -H + 4.35, len = 5.4, tilt = .035;
      for (const x of [.32, -.32]){ const g = new THREE.CylinderGeometry(.035, .035, len, 5, 1, true); g.rotateX(-Math.PI/2 + tilt); g.translate(x, 3.86 + len/2*Math.sin(tilt), bz - len/2*Math.cos(tilt)); parts.push([g.toNonIndexed(), DARK]);
        parts.push([boxG(.1, .28, .08, x, 3.5, -H + .12), DARK]); } }      // the retaining hooks on the back
  } else parts.push([sideExtrude(rrect(-H + 1.1, 3.2, -H + 3.3, 3.55, .15), Wd - .6, .1), WHITE]);  // air-conditioning pod
  return paint(parts);
}
/* an articulated bus, the "гармошка" of the Minsk lines (a MAZ-105: about 18 m, three axles, four doors, the engine in
   the front section): a front section with the nose, a trailer with the rear window, and the black concertina bellows that
   joins them. Returned as three geometries, each centred on its own middle, with their lengths, so routes.js can bend
   the bus round corners: the front section and the trailer each follow the street, the bellows sits on the joint. */
export function articulatedVehicle(body, toy = false){
  const k = toy ? .72 : 1, L1 = 10.8*k, L2 = 6.6*k, gap = .9*k, Wd = toy ? 2.6 : 2.5, WR = toy ? .64 : .5, SKIRT = [.3,.31,.33], WHITE = [.95,.95,.93], DOOR = [.18,.2,.24];
  const section = (L, nose, tail, doors, axles, pod) => { const H = L/2, sh = new THREE.Shape();
    sh.moveTo(-H + (tail ? .25 : 0), .38); sh.lineTo(H - (nose ? .35 : 0), .38);
    if (nose){ sh.quadraticCurveTo(H + .02, .4, H + .05, .95); sh.lineTo(H - .05, 2.75); sh.quadraticCurveTo(H - .12, 3.22, H - .6, 3.24); }
    else { sh.lineTo(H, 3.12); sh.quadraticCurveTo(H, 3.24, H - .12, 3.24); }
    if (tail){ sh.lineTo(-H + .5, 3.24); sh.quadraticCurveTo(-H + .02, 3.22, -H, 2.8); sh.lineTo(-H, .7); sh.quadraticCurveTo(-H, .38, -H + .25, .38); }
    else { sh.lineTo(-H + .12, 3.24); sh.quadraticCurveTo(-H, 3.24, -H, 3.12); sh.lineTo(-H, .38); }
    const parts = [[sideExtrude(sh, Wd, .16), body]];
    parts.push([sideExtrude(rrect(-H + (tail ? .7 : .35), 1.25, H - (nose ? 1.0 : .35), 2.62, .18), Wd + .04, .05), GLASS]);       // window band
    parts.push([sideExtrude(rrect(-H + (tail ? .4 : .1), 3.0, H - (nose ? .8 : .1), 3.26, .1), Wd - .16, .06), WHITE]);              // white roof
    parts.push([sideExtrude(rrect(-H + (tail ? .3 : .05), .4, H - (nose ? .3 : .05), .72, .12), Wd + .03, .04), SKIRT]);             // dark skirt
    if (nose){ const g = new THREE.ShapeGeometry(rrect(-Wd/2 + .14, .95, Wd/2 - .14, 2.78, .25), 4); g.translate(0, 0, H + .085); parts.push([g.toNonIndexed(), GLASS]);
      parts.push([boxG(.04, 1.75, .03, 0, 1.0, H + .1), [.2,.2,.22]]);                                                             // the windscreen is in two halves
      parts.push([boxG(Wd - .5, .26, .04, 0, 2.86, H + .02), [.2,.2,.18]]);                                                        // route display over it
      for (const x of [.85, -.85]){ const h = new THREE.SphereGeometry(toy ? .21 : .14, 8, 5); h.scale(toy ? 1 : 1.3, toy ? 1 : .8, .4); h.translate(x, toy ? .8 : .72, H + .06); parts.push([h.toNonIndexed(), LIGHT]); } }
    if (tail){ const r = new THREE.ShapeGeometry(rrect(-Wd/2 + .3, 1.5, Wd/2 - .3, 2.55, .2), 4); r.rotateY(Math.PI); r.translate(0, 0, -H - .08); parts.push([r.toNonIndexed(), GLASS]); }
    else { const r = new THREE.ShapeGeometry(rrect(-Wd/2 + .1, .45, Wd/2 - .1, 3.18, .1), 2); r.rotateY(Math.PI); r.translate(0, 0, -H - .01); parts.push([r.toNonIndexed(), [.12,.12,.13]]); }
    if (!nose){ const r = new THREE.ShapeGeometry(rrect(-Wd/2 + .1, .45, Wd/2 - .1, 3.18, .1), 2); r.translate(0, 0, H + .01); parts.push([r.toNonIndexed(), [.12,.12,.13]]); }   // the open ends meet the bellows
    for (const z of doors) parts.push([sideExtrude(rrect(z - .62*k, .45, z + .62*k, 2.75, .15), Wd + .06, .02), DOOR]);
    for (const z of axles) for (const x of [1.1, -1.1]){
      const t = new THREE.CylinderGeometry(WR, WR, .34, 14); t.rotateZ(Math.PI/2); t.translate(x, WR, z); parts.push([t.toNonIndexed(), TYRE]);
      const c = new THREE.CylinderGeometry(WR*.5, WR*.5, .02, 10); c.rotateZ(Math.PI/2); c.translate(x + Math.sign(x)*.175, WR, z); parts.push([c.toNonIndexed(), toy ? [.92,.92,.88] : [.7,.72,.74]]); }
    if (pod) parts.push([sideExtrude(rrect(pod[0], 3.2, pod[1], 3.55, .15), Wd - .6, .1), WHITE]);
    return paint(parts); };
  const H1 = L1/2, H2 = L2/2;
  const front = section(L1, true, false, [H1 - 1.25*k, -.4*k], [H1 - 2.4*k, -H1 + 2.3*k], [-H1 + 1.4*k, -H1 + 3.9*k]);      // door 1 ahead of the front axle, door 2 in the middle; the driven axle at the back
  const rear = section(L2, false, true, [H2 - 1.4*k, -H2 + .95*k], [-.3*k]);                                                    // doors 3 and 4 either side of the trailer's axle
  // the bellows: a dark concertina, its folds standing out a little
  const bp = [[boxG(Wd - .2, 2.7, gap, 0, .5, 0), [.13,.13,.14]]];
  for (let z = -gap/2 + .06; z < gap/2 - .03; z += .12) bp.push([boxG(Wd - .08, 2.78, .045, 0, .46, z), [.2,.2,.21]]);
  return { front, rear, bellows:paint(bp), L1, L2, gap };
}
/* instance colours tint only the white parts of a model (coat, car body); faces, glass, tyres and lamps keep their own colour */
export function tintWhiteOnly(mat){
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => (key ? key() : '') + '|tintWhite';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `
      #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
        vColor = vec3( 1.0 );
      #endif
      #ifdef USE_COLOR
        vColor *= color;
      #endif
      #ifdef USE_INSTANCING_COLOR
        #ifdef USE_COLOR
          if (min(color.r, min(color.g, color.b)) > .995) vColor.xyz *= instanceColor.xyz;
        #else
          vColor.xyz *= instanceColor.xyz;
        #endif
      #endif`); };
  return mat;
}
export function personGeometry(){
  // a friendly, rounded figure: capsule coat, short legs, mittened arms, a big round head with a hat
  const SKIN = [.96,.8,.68], TROUSERS = [.16,.16,.2], SHOE = [.1,.08,.08], HAT = [.28,.24,.27], SCARF = [.75,.2,.18];
  const cap = (r, len, x, y, z, rz=0) => { const g = new THREE.CapsuleGeometry(r, len, 3, 8); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g.toNonIndexed(); };
  const parts = [
    [cap(.085, .36, .1, .3, 0), TROUSERS], [cap(.085, .36, -.1, .3, 0), TROUSERS],
    [cap(.09, .12, .1, .07, .05), SHOE], [cap(.09, .12, -.1, .07, .05), SHOE],
    [cap(.27, .42, 0, .96, 0), W],                                   // coat
    [cap(.075, .4, .33, .98, 0, .3), W], [cap(.075, .4, -.33, .98, 0, -.3), W],    // sleeves
    [cap(.17, .03, 0, 1.38, 0), SCARF],
  ];
  for (const x of [.4, -.4]){ const h = new THREE.SphereGeometry(.07, 6, 4); h.translate(x, .74, 0); parts.push([h.toNonIndexed(), [.35,.2,.18]]); }   // mittens
  const head = new THREE.SphereGeometry(.19, 12, 9); head.translate(0, 1.62, 0); parts.push([head.toNonIndexed(), SKIN]);
  const hat = new THREE.SphereGeometry(.2, 12, 6, 0, Math.PI*2, 0, Math.PI*.4); hat.translate(0, 1.66, 0); parts.push([hat.toNonIndexed(), HAT]);
  const pom = new THREE.SphereGeometry(.055, 6, 4); pom.translate(0, 1.87, 0); parts.push([pom.toNonIndexed(), HAT]);
  return paint(parts);
}

export function ladyGeometry(){
  const SKIN = [.96,.8,.68], STOCK = [.82,.72,.62], SHOE = [.35,.1,.1], BERET = [.7,.16,.2], HAIR = [.36,.22,.14], BAG = [.3,.2,.14];
  const cap = (r, len, x, y, z, rz=0) => { const g = new THREE.CapsuleGeometry(r, len, 3, 8); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g.toNonIndexed(); };
  const parts = [
    [cap(.06, .34, .09, .28, 0), STOCK], [cap(.06, .34, -.09, .28, 0), STOCK],
    [cap(.075, .1, .09, .06, .04), SHOE], [cap(.075, .1, -.09, .06, .04), SHOE],
    [cap(.21, .3, 0, 1.12, 0), W],
    [cap(.065, .36, .28, 1.04, 0, .35), W], [cap(.065, .36, -.28, 1.04, 0, -.35), W],
  ];
  const skirt = new THREE.CylinderGeometry(.2, .4, .62, 12); skirt.translate(0, .72, 0); parts.push([skirt.toNonIndexed(), W]);   // flared coat
  const head = new THREE.SphereGeometry(.18, 12, 9); head.translate(0, 1.6, 0); parts.push([head.toNonIndexed(), SKIN]);
  const hair = new THREE.SphereGeometry(.195, 12, 8, 0, Math.PI*2, 0, Math.PI*.62); hair.translate(0, 1.6, -.03); parts.push([hair.toNonIndexed(), HAIR]);
  const beret = new THREE.SphereGeometry(.2, 12, 6); beret.scale(1.1, .38, 1.1); beret.translate(.04, 1.78, 0); parts.push([beret.toNonIndexed(), BERET]);
  const bag = boxG(.07, .16, .2, .42, .62, 0); parts.push([bag, BAG]);
  for (const x of [.36, -.36]){ const h = new THREE.SphereGeometry(.06, 6, 4); h.translate(x, .8, 0); parts.push([h.toNonIndexed(), SKIN]); }
  return paint(parts);
}

export function buildTraffic(ctx){
  const { D, P, snowy } = ctx;
  const group = new THREE.Group(), out = { group, cars:[], buses:[], trolleys:[] };
  const hash = (i) => ((i*2654435761)>>>0) / 4294967296;
  // polylines with cumulative lengths
  const lines = D.roadlines.map(([cls, w, oneway, c]) => {
    const pts = []; for (let i=0;i<c.length;i+=2) pts.push([c[i], c[i+1]]);
    const cum = [0]; for (let i=1;i<pts.length;i++) cum.push(cum[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
    return { cls, w, oneway, pts, cum, L: cum[cum.length-1] };
  });
  /* dual carriageways: a stretch the map marks two-way but that runs beside a twin carriageway (the avenue's bridge
     pieces, for one) is really one-way; traffic keeps to the right, so the twin must lie on its left */
  const headAt = (l, end) => { const n = l.pts.length, a = end ? l.pts[n-2] : l.pts[0], b = end ? l.pts[n-1] : l.pts[1], d = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return [(b[0]-a[0])/d, (b[1]-a[1])/d]; };
  const nearestOn = (l, x, y) => { let best = 1e9, bi = 0, bt = 0; for (let i=1;i<l.pts.length;i++){ const a = l.pts[i-1], b = l.pts[i], dx = b[0]-a[0], dy = b[1]-a[1], L2 = dx*dx + dy*dy || 1;
      const t = Math.max(0, Math.min(1, ((x-a[0])*dx + (y-a[1])*dy)/L2)), d = Math.hypot(a[0] + dx*t - x, a[1] + dy*t - y); if (d < best){ best = d; bi = i; bt = t; } }
    const a = l.pts[bi-1], b = l.pts[bi], d = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1; return { d:best, x:a[0] + (b[0]-a[0])*bt, y:a[1] + (b[1]-a[1])*bt, ux:(b[0]-a[0])/d, uy:(b[1]-a[1])/d }; };
  for (const l of lines){ if (l.oneway || l.cls !== 0 || l.L < 15) continue;
    let votes = 0;
    for (const f of [.25, .5, .75]){ let s = l.L*f, i = 1; while (i < l.cum.length - 1 && l.cum[i] < s) i++;
      const a = l.pts[i-1], b = l.pts[i], t = (s - l.cum[i-1]) / ((l.cum[i] - l.cum[i-1]) || 1), x = a[0] + (b[0]-a[0])*t, y = a[1] + (b[1]-a[1])*t;
      const d = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, ux = (b[0]-a[0])/d, uy = (b[1]-a[1])/d;
      for (const m of lines){ if (m === l || m.cls !== 0) continue; const q = nearestOn(m, x, y);
        if (q.d < 7 || q.d > 32 || Math.abs(q.ux*ux + q.uy*uy) < .9) continue;
        const side = (q.x - x)*(-uy) + (q.y - y)*ux;      // > 0: the twin lies to the left of travel along the line
        votes += side > 0 ? 1 : -1; break; } }
    if (Math.abs(votes) >= 2){ l.oneway = 1; l.twin = true;
      if (votes < 0){ l.pts.reverse(); const cum = [0]; for (let i=1;i<l.pts.length;i++) cum.push(cum[i-1] + Math.hypot(l.pts[i][0]-l.pts[i-1][0], l.pts[i][1]-l.pts[i-1][1])); l.cum = cum; } } }
  /* junction graph: every line end links to the line ends within a few metres (a wider search where nothing is that close),
     so vehicles carry straight on across bridges and junctions instead of turning round in the road */
  const ends = []; lines.forEach((l, li) => { l.i = li; ends.push([l.pts[0], li, true], [l.pts[l.pts.length-1], li, false]); });
  out.next = new Map();
  for (const [p, li, start] of ends){
    const near = (R) => ends.filter(([q, lj]) => lj !== li && Math.hypot(q[0]-p[0], q[1]-p[1]) < R);
    let c = near(6); if (!c.length) c = near(16);
    out.next.set(li*2 + (start ? 0 : 1), c.map(([, lj, st]) => [lj, st]));
  }
  // entries: places where traffic comes into the map (a line start nothing leads into); dead ends send their cars back to one
  out.entries = [];
  lines.forEach((l, li) => { for (const st of (l.oneway ? [true] : [true, false])){
    const into = (out.next.get(li*2 + (st ? 0 : 1)) || []).some(([lj, s2]) => !s2 || !lines[lj].oneway);
    if (!into) out.entries.push([li, st]); } });
  out.headAt = headAt; out.lines = lines; out.ends = ends;      // ends: also used by routes.js to find the way for the timetabled lines
  const laneOff = (l, dir, lane) => { const lanes = Math.max(1, Math.round(l.w / 3.3 / (l.oneway ? 1 : 2))); lane = Math.min(lane, lanes - 1);
    return l.oneway ? (-l.w/2 + 1.65 + lane*3.3) : (1.65 + lane*3.3); };
  out.laneOff = laneOff;
  // trolleybuses only run where the overhead wires are: a street counts if most of it lies under a wire
  const wg = new Map(), wk = (x, y) => Math.floor(x/12) + ',' + Math.floor(y/12);
  for (const tw of (D.twires || [])){ const c = tw[2]; for (let i=0;i+3<c.length;i+=2){ const ax=c[i], ay=c[i+1], bx=c[i+2], by=c[i+3], n = Math.max(1, Math.ceil(Math.hypot(bx-ax, by-ay)/4));
    for (let j=0;j<=n;j++){ const x = ax + (bx-ax)*j/n, y = ay + (by-ay)*j/n, kk = wk(x, y); if (!wg.has(kk)) wg.set(kk, []); wg.get(kk).push(x, y); } } }
  const nearWire = (x, y) => { const gx = Math.floor(x/12), gy = Math.floor(y/12);
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++){ const arr = wg.get((gx+a) + ',' + (gy+b)); if (arr) for (let i=0;i<arr.length;i+=2) if ((arr[i]-x)**2 + (arr[i+1]-y)**2 < 196) return true; } return false; };
  lines.forEach(l => { let hit = 0, tot = 0;
    for (let s = 0; s <= l.L; s += 6){ let i = 1; while (i < l.cum.length - 1 && l.cum[i] < s) i++;
      const a = l.pts[i-1], b = l.pts[i], t = (s - l.cum[i-1]) / ((l.cum[i] - l.cum[i-1]) || 1); tot++; if (nearWire(a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)) hit++; }
    l.wired = tot > 0 && hit/tot > .7; });
  let k = 0;
  lines.forEach((l) => {
    const n = Math.floor(l.L / (l.cls === 0 ? 38 : 85));
    for (let i=0;i<n;i++){
      const dir = l.oneway ? 1 : (i % 2 ? 1 : -1), lane = Math.floor(hash(k*3+1) * 3);
      const r = hash(k*7+5), trolley = l.wired && r < .16, big = trolley || (l.cls === 0 && r < .04);
      const v = { l, s: hash(k*11+2)*l.L, dir, lane, off: laneOff(l, dir, lane), speed: (big ? 7 : 9 + hash(k)*6), ci: k, big, trolley };
      (trolley ? out.trolleys : big ? out.buses : out.cars).push(v);
      k++;
    }
  });
  const carCols = [0xe9b824, 0xe9b824, 0xb8322a, 0x1d1f24, 0xeeeeea, 0x2f5fa8, 0x9aa0a6, 0x6a2a2a, 0x2f6b4a];
  const mkIM = (geo, list, colFn) => {
    const im = new THREE.InstancedMesh(geo, tintWhiteOnly(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.55, metalness:.05, envMapIntensity:.4 })), Math.max(1, list.length));
    const c = new THREE.Color();
    list.forEach((v, i) => im.setColorAt(i, c.set(colFn(v, i))));
    im.castShadow = false; im.frustumCulled = false; im.userData.anim = true; group.add(im); return im;
  };
  const GEO = { car:[carGeometry(), null], bus:[cityVehicle([.95,.77,.1], false), null], trol:[cityVehicle([.62,.8,.27], true), null] };
  out.carIM = mkIM(GEO.car[0], out.cars, (v, i) => carCols[Math.floor(hash(i*5+3)*carCols.length)]);
  // distant cars use a light stand-in; each frame cars are sorted into the near (detailed) and far meshes
  out.carLowIM = mkIM(carLowGeometry(), out.cars, (v, i) => carCols[Math.floor(hash(i*5+3)*carCols.length)]);
  out.carCol = out.carIM.instanceColor.array.slice();
  out.busIM = mkIM(GEO.bus[0], out.buses, () => 0xffffff);
  out.trolIM = mkIM(GEO.trol[0], out.trolleys, () => 0xffffff);
  // people
  const coats = [0xb8322a, 0xe0b23a, 0x2f5fa8, 0x6b4a36, 0x2f6b4a, 0x3a3d48, 0x8a5aa0, 0xd8d0c0, 0xc46a3a, 0x5a7fa8, 0x9a3550, 0xc9b28a];
  // two figures share the crowd: every third person is a lady in a flared coat; about one in nine is a child
  const ppl = D.people, men = [], ladies = [];
  ppl.forEach((pt, i) => (i % 3 === 1 ? ladies : men).push([pt, i]));
  const pmat = tintWhiteOnly(new THREE.MeshLambertMaterial({ vertexColors:true }));
  const pim = new THREE.InstancedMesh(personGeometry(), pmat, Math.max(1, men.length)), lim = new THREE.InstancedMesh(ladyGeometry(), pmat, Math.max(1, ladies.length));
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1,1,1), c = new THREE.Color(), Y = new THREE.Vector3(0,1,0);
  const crowd = (k) => { for (const [im, list] of [[pim, men], [lim, ladies]]){
      list.forEach(([[x, y], i], j) => { q.setFromAxisAngle(Y, hash(i*3)*6.28); const sc = (hash(i*17+5) < .11 ? .6 : .9 + hash(i*7)*.2)*k;
        M.compose(P(x, y, .15), q, s.set(sc, sc, sc)); im.setMatrixAt(j, M); });
      im.instanceMatrix.needsUpdate = true; } };
  crowd(1);
  men.forEach(([, i], j) => pim.setColorAt(j, c.set(coats[Math.floor(hash(i*13+1)*coats.length)])));
  ladies.forEach(([, i], j) => lim.setColorAt(j, c.set(coats[Math.floor(hash(i*13+1)*coats.length)])));
  pim.castShadow = lim.castShadow = false; group.add(pim, lim); out.people = pim; out.ladies = lim;
  /* cartoon proportions: toy cars and stubby buses on big wheels, drawn larger than life, and a taller crowd */
  out.toy = false;
  out.setToy = (on) => { on = !!on; if (on === out.toy) return; out.toy = on;
    if (on && !GEO.car[1]){ GEO.car[1] = toyCarGeometry(); GEO.bus[1] = cityVehicle([.95,.77,.1], false, 8.6, true); GEO.trol[1] = cityVehicle([.62,.8,.27], true, 8.6, true); }
    const k = on ? 1 : 0; out.carIM.geometry = GEO.car[k]; out.busIM.geometry = GEO.bus[k]; out.trolIM.geometry = GEO.trol[k];
    crowd(on ? 1.4 : 1); };
  return out;
}

const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1,1,1), _Y = new THREE.Vector3(0,1,0);
function hash2(i){ return ((i*2654435761)>>>0) / 4294967296; }
// move along the line; at its end carry on into a street meeting there, mostly straight ahead; at a dead end the car
// leaves the map and a new one drives in at one of the entries
function advance(out, v, ds){
  v.s += ds * v.dir;
  for (let guard = 0; guard < 4 && (v.s > v.l.L || v.s < 0); guard++){
    const atEnd = v.s > v.l.L, over = atEnd ? v.s - v.l.L : -v.s;
    const h0 = out.headAt(v.l, atEnd), hx = atEnd ? h0[0] : -h0[0], hy = atEnd ? h0[1] : -h0[1];
    v.hops = (v.hops || 0) + 1;
    const cand = (out.next.get(v.l.i*2 + (atEnd ? 1 : 0)) || []).filter(([li, start]) => (start || !out.lines[li].oneway) && (v.trolley ? out.lines[li].wired : (!v.big || out.lines[li].cls === 0)))
      .map(([li, start]) => { const l2 = out.lines[li], h = out.headAt(l2, !start), cx = start ? h[0] : -h[0], cy = start ? h[1] : -h[1]; return [li, start, hx*cx + hy*cy]; })
      .filter(c => c[2] > -.5);                                     // no turning back
    if (cand.length){
      cand.sort((a, b) => b[2] - a[2]);
      const r = hash2(v.ci*31 + v.hops), pick = (r < .72 || cand.length === 1) ? cand[0] : cand[1 + Math.floor((r - .72)/.28*(cand.length - 1))] || cand[0];
      const [li, start] = pick;
      v.l = out.lines[li]; v.dir = start ? 1 : -1; v.s = start ? over : v.l.L - over;
    } else {
      const pool = out.entries.filter(([li]) => v.trolley ? out.lines[li].wired : (!v.big || out.lines[li].cls === 0));
      if (pool.length){ const [li, st] = pool[Math.floor(hash2(v.ci*17 + v.hops*7)*pool.length)]; v.l = out.lines[li]; v.dir = st ? 1 : -1; v.s = st ? 0 : v.l.L; v.px = undefined; v.oc = undefined; }
      else { v.dir = -v.dir; v.s = atEnd ? v.l.L : 0; }
    }
    v.off = out.laneOff(v.l, v.dir, v.lane);
  }
  v.s = Math.min(Math.max(v.s, 0), v.l.L);
}
function place(v, P, k = 1){
  const l = v.l, s = v.s;
  let i = v.seg && v.seg < l.cum.length && l.cum[v.seg-1] <= s ? v.seg : 1;
  while (i < l.cum.length - 1 && l.cum[i] < s) i++;
  v.seg = i;
  const a = l.pts[i-1], b = l.pts[i], seg = l.cum[i] - l.cum[i-1] || 1, t = (s - l.cum[i-1]) / seg;
  const dx = (b[0]-a[0])/seg, dy = (b[1]-a[1])/seg;
  const sgn = v.dir;
  // drive on the right: offset to the right of the travel direction
  const rx = dy*sgn, ry = -dx*sgn;
  const o = v.oc ?? v.off;
  const x = a[0] + (b[0]-a[0])*t + rx*o, y = a[1] + (b[1]-a[1])*t + ry*o;
  // follow the target point with limited speed: at corners and lane changes the vehicle drives a short curve
  // instead of jumping to the new line's offset
  let hx = x, hy = y, head = Math.atan2(dx*sgn, -dy*sgn);
  if (v.px !== undefined && v.maxStep !== undefined){
    const ex = x - v.px, ey = y - v.py, e = Math.hypot(ex, ey);
    if (e > 60){ /* first placement or far reset */ }
    else if (e > v.maxStep){ hx = v.px + ex/e*v.maxStep; hy = v.py + ey/e*v.maxStep; }
    const mx = hx - v.px, my = hy - v.py;
    if (mx*mx + my*my > 1e-4){ const h2 = Math.atan2(mx, -my); let dh = h2 - (v.h ?? h2); dh = Math.atan2(Math.sin(dh), Math.cos(dh)); head = (v.h ?? h2) + dh*.35; }
    else head = v.h ?? head;
  }
  v.px = hx; v.py = hy; v.h = head;
  _q.setFromAxisAngle(_Y, head);
  _M.compose(P(hx, hy, .05), _q, _s.setScalar(k));
  return _M;
}
/* the timetabled trolleybuses and buses (routes.js) keep to their own timetable and to the kerb lane, and do not see the
   traffic, so the traffic keeps out of their way: a car in their lane behind one (or just ahead of it, being caught up)
   moves over a lane and waits behind until it is clear; where the street has only the one lane, it waits behind */
function giveWay(out, v){
  const B = out.blockers; if (!B || !B.length || v.px === undefined || v.h === undefined) return true;
  const fx = Math.sin(v.h), fy = -Math.cos(v.h);
  for (const b of B){ const dx = v.px - b.x, dy = v.py - b.y; if (dx*dx + dy*dy > 1600) continue;
    const bx = Math.sin(b.h), by = -Math.cos(b.h); if (fx*bx + fy*by < .7) continue;      // only traffic going the same way
    const along = dx*bx + dy*by, lat = dx*by - dy*bx;
    if (Math.abs(lat) > 2.4 || along < -32 - (b.rear ?? 6.5) + 6.5 || along > 14) continue;
    const lanes = Math.max(1, Math.round(v.l.w/3.3/(v.l.oneway ? 1 : 2)));
    if (lanes > 1 && v.lane >= lanes - 1){ v.lane = Math.floor(hash2(v.ci*7 + 3)*(lanes - 1)); v.off = out.laneOff(v.l, v.dir, v.lane); }      // the kerb lane is theirs: any other lane will do
    if (along < -(b.rear ?? 6.5) && (lanes === 1 || Math.abs((v.oc ?? v.off) - v.off) > 1.2)) return false; }      // b.rear: how far the vehicle reaches back from its middle (an articulated bus, much further)      // still in the way (or nowhere to go): wait behind
  return true;
}
const CAR_NEAR = 220;
export function animateTraffic(out, dt, P, moving=true, cam=null){
  if (!out || !out.carIM) return;
  const kc = out.toy ? 1.25 : 1, kb = out.toy ? 1.12 : 1;
  const step = (list, im) => { for (let i=0;i<list.length;i++){ const v = list[i], go = moving && giveWay(out, v); if (go) advance(out, v, v.speed * dt);
      v.maxStep = (go ? v.speed*dt : 0)*1.25 + .02;
      // lane changes and U-turns: slide sideways at up to 3.5 m/s instead of jumping
      if (v.oc === undefined) v.oc = v.off; else { const d = v.off - v.oc, mx = 3.5*Math.max(dt, .016); v.oc += Math.max(-mx, Math.min(mx, d)); } im.setMatrixAt(i, place(v, P, kb)); }
    im.instanceMatrix.needsUpdate = true; };
  step(out.buses, out.busIM); step(out.trolleys, out.trolIM);
  const list = out.cars, hi = out.carIM, lo = out.carLowIM, ca = out.carCol, hc = hi.instanceColor.array, lc = lo.instanceColor.array;
  let nh = 0, nl = 0;
  for (let i=0;i<list.length;i++){ const v = list[i], go = moving && giveWay(out, v); if (go) advance(out, v, v.speed * dt);
    v.maxStep = (go ? v.speed*dt : 0)*1.25 + .02;
    if (v.oc === undefined) v.oc = v.off; else { const d = v.off - v.oc, mx = 3.5*Math.max(dt, .016); v.oc += Math.max(-mx, Math.min(mx, d)); }
    const m = place(v, P, kc), e = m.elements;
    const near = !cam || Math.hypot(e[12] - cam.x, e[13] - cam.y, e[14] - cam.z) < CAR_NEAR;
    if (near){ hi.setMatrixAt(nh, m); hc[nh*3] = ca[i*3]; hc[nh*3+1] = ca[i*3+1]; hc[nh*3+2] = ca[i*3+2]; nh++; }
    else { lo.setMatrixAt(nl, m); lc[nl*3] = ca[i*3]; lc[nl*3+1] = ca[i*3+1]; lc[nl*3+2] = ca[i*3+2]; nl++; }
  }
  hi.count = nh; lo.count = nl;
  hi.instanceMatrix.needsUpdate = lo.instanceMatrix.needsUpdate = hi.instanceColor.needsUpdate = lo.instanceColor.needsUpdate = true;
}
