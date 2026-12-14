/* Winter-only decorations on October Square in front of the Palace of the Republic:
   the city's main New Year tree and an open-air skating rink with skaters. Shown only in the winter season. */
import * as THREE from 'three';

export function buildWinter({ P, personGeometry, camera, tint }){
  const g = new THREE.Group(); g.visible = false;
  const lit = (c) => new THREE.MeshBasicMaterial({ color:c, toneMapped:false });
  const ANG = 37.6 * Math.PI/180;                         // the Palace's axis, in data coordinates
  const ux = Math.cos(ANG), uy = Math.sin(ANG);
  const at = (cx, cy, a, b) => [cx + a*ux - b*uy, cy + a*uy + b*ux];

  /* --- New Year tree: tiered cone of fir green on a skirted base, garlands of lights spiralling up, baubles, a red star --- */
  const TX = -559, TY = -372, TH = 26, TR = 8;
  const base = P(TX, TY, 0);
  const fir = new THREE.MeshStandardMaterial({ color:0x1c6b3a, roughness:.9 });
  const tiers = 7;
  for (let k=0;k<tiers;k++){
    const y0 = 1.6 + k*(TH - 3)/tiers, h = (TH - 3)/tiers*1.55, r = TR*(1 - k/tiers)*1.02 + .6;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 1, true), fir);
    c.position.set(base.x, base.y + y0 + h/2, base.z); c.castShadow = true; g.add(c);
  }
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(TR*.55, TR*.6, 1.6, 24), new THREE.MeshStandardMaterial({ color:0xb3202e, roughness:.6 }));
  skirt.position.set(base.x, base.y + .8, base.z); g.add(skirt);
  // fairy lights: several spirals of bulbs around the cone
  const bulbs = [], cols = [0xffd27a, 0xff4b4b, 0xfff3d6, 0x6fd3ff, 0xffb347];
  for (let s=0;s<4;s++) for (let t=0;t<1;t+=.006){
    const y = 2 + t*(TH - 4), r = TR*(1 - t)*1.02 + .75, a = t*Math.PI*14 + s*Math.PI/2;
    bulbs.push([Math.cos(a)*r, y, Math.sin(a)*r, (s + Math.floor(t*60)) % 5]);
  }
  const bIm = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 6, 4), lit(0xffffff), bulbs.length);
  const M = new THREE.Matrix4(), col = new THREE.Color();
  bulbs.forEach(([x,y,z,c], i) => { M.makeTranslation(base.x + x, base.y + y, base.z + z); bIm.setMatrixAt(i, M); bIm.setColorAt(i, col.set(cols[c])); });
  g.add(bIm);
  // big baubles
  const balls = []; let h = 1;
  for (let i=0;i<70;i++){ h = (h*9301 + 49297) % 233280; const t = .05 + (h/233280)*.85; h = (h*9301 + 49297) % 233280; const a = (h/233280)*Math.PI*2;
    const r = TR*(1 - t) + .55; balls.push([Math.cos(a)*r, 2 + t*(TH - 4), Math.sin(a)*r, i % 4]); }
  const ballCols = [0xd62839, 0xf2c14e, 0x2a6fdb, 0xe6e6f0];
  const baIm = new THREE.InstancedMesh(new THREE.SphereGeometry(.45, 10, 8), new THREE.MeshStandardMaterial({ roughness:.25, metalness:.4 }), balls.length);
  balls.forEach(([x,y,z,c], i) => { M.makeTranslation(base.x + x, base.y + y, base.z + z); baIm.setMatrixAt(i, M); baIm.setColorAt(i, col.set(ballCols[c])); });
  g.add(baIm);
  // star on top
  const sh = new THREE.Shape();
  for (let k=0;k<10;k++){ const a = Math.PI/2 + k*Math.PI/5, r = k%2 ? .7 : 1.7; k ? sh.lineTo(Math.cos(a)*r, Math.sin(a)*r) : sh.moveTo(Math.cos(a)*r, Math.sin(a)*r); }
  const starG = new THREE.ExtrudeGeometry(sh, { depth:.35, bevelEnabled:false }); starG.translate(0, 0, -.175);
  for (const rot of [0, Math.PI/2]){ const st = new THREE.Mesh(starG, lit(0xff3030)); st.position.set(base.x, base.y + TH + .9, base.z); st.rotation.y = rot; g.add(st); }
  // low fence ring around the tree
  const fence = new THREE.Mesh(new THREE.TorusGeometry(TR + 2.5, .08, 4, 48), new THREE.MeshStandardMaterial({ color:0x333333 }));
  fence.rotation.x = Math.PI/2; fence.position.set(base.x, base.y + .9, base.z); g.add(fence);

  /* --- skating rink: rounded rectangle of ice inside white boards, string lights on posts, skaters gliding round --- */
  const RX = -539, RY = -397, L = 34, W = 20, rr = 5;
  const rect = new THREE.Shape(); const hw = L/2, hh = W/2;
  rect.moveTo(-hw + rr, -hh); rect.lineTo(hw - rr, -hh); rect.quadraticCurveTo(hw, -hh, hw, -hh + rr); rect.lineTo(hw, hh - rr);
  rect.quadraticCurveTo(hw, hh, hw - rr, hh); rect.lineTo(-hw + rr, hh); rect.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  rect.lineTo(-hw, -hh + rr); rect.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  const c0 = P(RX, RY, 0);
  const iceG = new THREE.ShapeGeometry(rect, 6); iceG.rotateX(-Math.PI/2);
  const ice = new THREE.Mesh(iceG, new THREE.MeshStandardMaterial({ color:0xd8eefa, roughness:.08, metalness:.1 }));
  ice.position.set(c0.x, c0.y + .12, c0.z); ice.rotation.y = ANG; ice.receiveShadow = true; g.add(ice);
  // boards: an outline extruded upwards
  const pts = rect.getPoints(8), bpos = [];
  for (let i=0;i<pts.length;i++){ const a = pts[i], b = pts[(i+1)%pts.length];
    for (const [p, y] of [[a,0],[b,0],[b,1.1],[a,0],[b,1.1],[a,1.1]]) bpos.push(p.x, y, -p.y); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3)); bg.computeVertexNormals();
  const boards = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color:0xf6f6f6, side:THREE.DoubleSide, roughness:.6 }));
  boards.position.copy(ice.position).setY(c0.y); boards.rotation.y = ANG; g.add(boards);
  const capG = new THREE.BufferGeometry(); const cp = [];
  for (let i=0;i<pts.length;i++){ const a = pts[i], b = pts[(i+1)%pts.length]; for (const [p, y] of [[a,1.1],[b,1.1],[b,1.25],[a,1.1],[b,1.25],[a,1.25]]) cp.push(p.x, y, -p.y); }
  capG.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); capG.computeVertexNormals();
  const cap = new THREE.Mesh(capG, new THREE.MeshStandardMaterial({ color:0x1f4e9c, side:THREE.DoubleSide })); cap.position.copy(boards.position); cap.rotation.y = ANG; g.add(cap);
  // light posts at the corners and mid-sides, with swags of bulbs between them
  const posts = [[-hw,-hh],[0,-hh],[hw,-hh],[hw,hh],[0,hh],[-hw,hh]].map(([a,b]) => at(RX, RY, a*1.04, b*1.08));
  const postM = new THREE.MeshStandardMaterial({ color:0x2b2b2b });
  const swag = [];
  posts.forEach(([x,y], i) => {
    const p = P(x, y, 0), pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 5, 6), postM); pole.position.set(p.x, p.y + 2.5, p.z); g.add(pole);
    const [x2, y2] = posts[(i+1) % posts.length], q = P(x2, y2, 0);
    for (let t=0;t<=1;t+=1/24){ swag.push([p.x + (q.x-p.x)*t, p.y + (q.y-p.y)*t + 4.9 - 4*t*(1-t)*1.2, p.z + (q.z-p.z)*t, Math.round(t*24) % 5]); }
  });
  const sIm = new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 6, 4), lit(0xffffff), swag.length);
  swag.forEach(([x,y,z,c], i) => { M.makeTranslation(x, y, z); sIm.setMatrixAt(i, M); sIm.setColorAt(i, col.set(cols[c])); });
  g.add(sIm);
  // skaters: figures circling the ice anticlockwise, animated by tick()
  const skaters = [], N = 18, coatCols = [0xd62839, 0x2a6fdb, 0xf2c14e, 0x3a3a3a, 0x2a9d8f, 0xe76f51, 0x7b2cbf, 0xffffff];
  const pg = personGeometry ? personGeometry() : new THREE.CapsuleGeometry(.25, 1.1, 3, 6);
  const skIm = new THREE.InstancedMesh(pg, (tint && personGeometry ? tint : (m => m))(new THREE.MeshStandardMaterial({ roughness:.8, vertexColors:!!personGeometry })), N);
  for (let i=0;i<N;i++){ skaters.push({ ph: i/N + (i%3)*.013, lane: .55 + (i%4)*.1, sp: .018 + (i%5)*.003 }); skIm.setColorAt(i, col.set(coatCols[i % coatCols.length])); }
  skIm.castShadow = true; g.add(skIm);
  const q = new THREE.Quaternion(), s = new THREE.Vector3(1,1,1), up = new THREE.Vector3(0,1,0);
  const place = (t) => {
    skaters.forEach((k, i) => {
      const a = (k.ph + t*k.sp) * Math.PI*2, ea = Math.cos(a)*hw*k.lane, eb = Math.sin(a)*hh*k.lane;
      const [x, y] = at(RX, RY, ea, eb), p = P(x, y, 0);
      const da = -Math.sin(a)*hw, db = Math.cos(a)*hh;   // direction of travel
      const dx = da*ux - db*uy, dy = da*uy + db*ux;
      q.setFromAxisAngle(up, Math.atan2(dx, -dy) + Math.PI);
      M.compose(new THREE.Vector3(p.x, p.y + .15, p.z), q, s); skIm.setMatrixAt(i, M);
    });
    skIm.instanceMatrix.needsUpdate = true;
  };
  place(0);
  // a loudspeaker on a post at the rink: tap it for the rink's song
  const pick = [];
  const [sx, sy] = at(RX, RY, 0, -hh*1.25), sp = P(sx, sy, 0);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 4.2, 6), postM); post.position.set(sp.x, sp.y + 2.1, sp.z); g.add(post);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(.5, .8, 12, 1, true), new THREE.MeshStandardMaterial({ color:0xb9bcc2, metalness:.6, roughness:.4, side:THREE.DoubleSide }));
  horn.position.set(sp.x, sp.y + 4.2, sp.z); horn.rotation.x = Math.PI/2; horn.rotation.z = -ANG; g.add(horn);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = '#1f4e9c'; x.lineWidth = 8; x.stroke();
  x.fillStyle = '#1f4e9c'; x.font = 'bold 80px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('\u266B', 64, 68);
  const nt = new THREE.CanvasTexture(c); nt.colorSpace = THREE.SRGBColorSpace;
  const note = new THREE.Sprite(new THREE.SpriteMaterial({ map:nt, depthTest:false, transparent:true, fog:false })); note.renderOrder = 5;
  note.position.set(sp.x, sp.y + 6, sp.z); note.userData.song = 1; g.add(note); pick.push(note);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5, 1.6), new THREE.MeshBasicMaterial({ visible:false })); hit.position.set(sp.x, sp.y + 2.5, sp.z); hit.userData.song = 1; g.add(hit); pick.push(hit);
  return { group:g, pick, tick(sec){ if (!g.visible) return; place(sec);
    if (camera){ const d = camera.position.distanceTo(note.position), k = THREE.MathUtils.clamp(d*.024, 1.2, 10); note.scale.set(k, k, 1); } }, tree:[TX, TY], rink:[RX, RY] };
}
