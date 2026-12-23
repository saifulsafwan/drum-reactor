import * as THREE from 'three';
const D = window.PSM, P = D.PROJECT;
const RUNS = D.RUNS.map(r => ({ n: r[0], w: r[1], h: r[2], c: r[3], mr: r[4], y: r[5], whc: r[6], wv: r[7], col: r[8] }));
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => cl((t - a) / (b - a));
const ez = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, fx = (v, d = 1) => (+v).toFixed(d), lerp = (a, b, t) => a + (b - a) * t;
let sd = 11; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;

/* ---------- small 3D helpers ---------- */
const mt = (c, m = .2, r = .6, o = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o });
const M = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const Bx = (w, h, d, m, x, y, z) => M(new THREE.BoxGeometry(w, h, d), m, x, y, z);
const Cy = (r, h, m, x, y, z, open = false) => M(new THREE.CylinderGeometry(r, r, h, 32, 1, open), m, x, y, z);
const G = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const poly = pts => { const v = pts.map(p => new THREE.Vector3(...p)), L = [0]; for (let i = 1; i < v.length; i++) L.push(L[i - 1] + v[i].distanceTo(v[i - 1])); const T = L[L.length - 1];
  return { at(u, o = new THREE.Vector3()) { const d = u * T; let i = 1; while (i < v.length - 1 && L[i] < d) i++; return o.lerpVectors(v[i - 1], v[i], cl((d - L[i - 1]) / (L[i] - L[i - 1]))); } }; };
function puffTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const PUFF = puffTex();
function smoke(n = 36) { const g = new THREE.Group(), a = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PUFF, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { a: 1 }; g.add(s); a.push(s); }
  let acc = 0;
  return { g, up(dt, rate, col, op, x, y, z) { acc += rate * dt * 12;
    a.forEach(s => { const u = s.userData;
      if (u.a >= 1 && acc >= 1) { acc--; u.a = 0; s.position.set(x + rnd() * 3 - 1.5, y, z + rnd() * 3 - 1.5); }
      if (u.a < 1) { u.a += dt * .22; s.position.y += dt * 24; s.position.x += dt * 5; s.scale.setScalar(8 + u.a * 34); s.material.color.set(col); s.material.opacity = op * (1 - u.a); }
      else s.material.opacity = 0; }); } }; }

/* ---------- the drum reactor model (cm) ---------- */
const R = 28.5, H = 88;
function reactor(cut) {
  const ts = cut ? Math.PI * .25 : 0, tl = cut ? Math.PI * 1.5 : Math.PI * 2, ds = THREE.DoubleSide;
  const steel = mt(0x7b878f, .7, .4), dark = mt(0x2a2e33, .6, .5), cu = mt(0xb5703c, .8, .35);
  const ring = (r, h, y, m) => M(new THREE.CylinderGeometry(r, r, h, 56, 1, true, ts, tl), m, 0, y, 0);
  const P = {};
  P.shell = G(ring(R, H, H / 2, mt(0x8d99a1, .4, .5, { side: ds })), M(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), mt(0x2c3034, .5, .7), 0, .3, 0));
  P.blanket = G(ring(R + 2.5, 80, 44, mt(0xe6d8b0, 0, .95, { side: ds })));
  P.sheet = G(ring(R + 3.4, 82, 43, mt(0xdfe6ea, .35, .35, { side: ds })));
  const flueM = mt(0x3a322c, .5, .5, { emissive: 0xff5a1f, emissiveIntensity: 0 });
  P.flue = G(Bx(8, 78, 8, flueM, 0, 43, 0), Bx(6, .2, 6, mt(0x050505), 0, 82.2, 0), Bx(1.2, 1.2, 22, steel, 0, 60, 0));
  const A = Math.PI / 180, thI = 50 * A, thC = 95 * A, rI = R + 3.4 + 6.5, rC = R + 3.4 + 8.5, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const dI = V(Math.sin(thI), 0, Math.cos(thI)), dC = V(Math.sin(thC), 0, Math.cos(thC)), ix = dI.x * rI, iz = dI.z * rI, cx = dC.x * rC, cz = dC.z * rC;
  const pipe = (a, b, rad, m) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, d.length(), 12), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  /* air inlet (ignition) and condensation column sit 45 degrees apart around the drum */
  P.inlet = G(Bx(12.5, 12.5, 12.5, steel, rI, 6.3, 0), Bx(5, 16, 5, steel, rI, 20, 0), Bx(R + 3.4, 8, 8, flueM, (R + 3.4) / 2, 8, 0)); P.inlet.rotation.y = thI - Math.PI / 2;
  const vinM = mt(0xb87a2c, 0, .3, { transparent: true, opacity: .9 }), vin = Bx(8, 1, 8, vinM, rC, 9.5, 0);
  P.column = G(Bx(10, 78, 10, mt(0x9fb4c0, .3, .2, { transparent: true, opacity: .28 }), rC, 47, 0), vin, Bx(3.5, 3.5, 3.5, mt(0x2b7fd4), rC + 6, 7, 0)); P.column.rotation.y = thC - Math.PI / 2;
  const retA = V(cx, 27.5, cz), retB = V(ix, 11, iz), ret = new THREE.LineCurve3(retA, retB);
  P.pipes = G(pipe(V(dC.x * (R - 1), 80, dC.z * (R - 1)), V(cx, 80, cz), 1.4, cu), pipe(retA, retB, 1.2, cu));
  const lid = M(new THREE.CylinderGeometry(R + 3.8, R + 3.8, 2.5, 56), mt(0x3f7a5e, .3, .5), 0, 89.3, 0);
  const lat = [-1, 1].map(s => Bx(3, 5, 2.5, dark, s * (R + 3.8), 88, 0));
  const cap = Bx(11, 2, 11, dark, 0, 106, 0);
  P.cover = G(lid, Bx(8, 14, 8, steel, 0, 98, 0), Bx(6, .2, 6, mt(0x050505), 0, 105.2, 0), ...lat, cap);
  const cap2 = Bx(7, 1.5, 7, dark, rI, 28.5, 0); P.inlet.add(cap2);
  const flame = M(new THREE.ConeGeometry(3, 10, 16), new THREE.MeshBasicMaterial({ color: 0xff8a2b, transparent: true, opacity: .9 }), ix, 33, iz);
  const light = new THREE.PointLight(0xff7a2a, 0, 0, 2); light.position.set(ix, 36, iz + 8);
  const root = G(...Object.values(P), flame, light);
  return { root, P, flueM, vin, lat, cap, cap2, flame, light, ix, iz, cx, cz, gas: poly([[dC.x * (R - 3), 80, dC.z * (R - 3)], [cx, 80, cz], [cx, 29, cz]]), ret };
}

/* ---------- 3D rigs ---------- */
const rigs = {};
const label = (txt, x, y, z, cls = '') => { const el = document.createElement('div'); el.className = 'lb ' + cls; el.textContent = txt; return { el, p: new THREE.Vector3(x, y, z), show: true }; };
rigs.hero = (v) => { const g = new THREE.Group(), r = reactor(false), sm = smoke(30); g.add(r.root, sm.g);
  return { g, cam: [[0, 92, 240], [0, 48, 0]], orbit: 0, up(t, dt) { r.root.rotation.y = t * .3; r.cap.visible = r.cap2.visible = false; r.lat.forEach(l => l.visible = true);
    r.flame.scale.setScalar(.01); sm.up(dt, v ? .25 : .5, 0xb9b9b9, .35, 0, 108, 0); } }; };
rigs.design = () => { const g = new THREE.Group(), r = reactor(true), lb = [];
  const order = [['shell', 'Mild-steel 200 L drum · Ø570 × 882.5 mm', [-R + 6, 22, 24]], ['blanket', 'Ceramic fiber blanket · 25 mm', [-R - 3, 70, 8]], ['sheet', 'Galvanised steel cover', [R + 4, 10, 14]],
    ['flue', 'Central square flue', [-14, 74, 0]], ['inlet', 'Air inlet box · 125 × 125 mm', [r.ix, 40, r.iz]], ['column', 'Condensation column + drain valve', [r.cx + 4, 45, r.cz]],
    ['pipes', 'Outlet pipe + gas return pipe', [r.cx * .85 + 6, 96, r.cz * .85]], ['cover', 'Cover, clips, mild steel chimney', [0, 112, 0]]];
  order.forEach(o => lb.push(label(o[1], ...o[2]))); g.add(r.root);
  return { g, lb, cam: [[120, 115, 235], [0, 50, 0]], orbit: .45, up(t) { order.forEach((o, i) => { const d = 1 + i * 2.2, k = ez(seg(t, d, d + 1.6)), p = r.P[o[0]];
    p.visible = t >= d; p.position.y = (1 - k) * 90; lb[i].show = t >= d + 1.6; }); r.cap.visible = r.cap2.visible = false; r.flame.scale.setScalar(.01); } }; };


/* ---------- oil palm plantation surroundings (operation scene) ---------- */
function frondTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.strokeStyle = '#3f6a2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 256); g.stroke();
  for (let y = 6; y < 252; y += 7) { const w = 30 * (1 - Math.abs(y - 110) / 190); g.strokeStyle = y % 14 ? '#4f8236' : '#5e9440'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(32, y); g.lineTo(32 - w, y + 16); g.moveTo(32, y); g.lineTo(32 + w, y + 16); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const FROND = frondTex();
function frondGeo(len, droop) { const n = 12, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = u * len, y = Math.sin(u * Math.PI * .55) * len * .22 - droop * u * u * len, w = len * .2 * Math.sin(Math.PI * Math.min(1, u * 1.15 + .05));
    pos.push(x, y, -w, x, y, w); uv.push(0, u, 1, u); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function palmTree(h, s = 1) { const p = new THREE.Group(), trunkM = mt(0x6b5a43, 0, .95), lean = (rnd() - .5) * .12;
  const tr = M(new THREE.CylinderGeometry(3.2 * s, 4.6 * s, h, 9), trunkM, 0, h / 2, 0); p.add(tr);
  for (let y = 6; y < h - 4; y += 7 * s) { const k = M(new THREE.CylinderGeometry(4.4 * s, 4.4 * s, 2.2 * s, 7), mt(0x5a4a36, 0, 1), 0, y, 0); k.rotation.y = rnd() * 3; p.add(k); }
  const fm = new THREE.MeshStandardMaterial({ map: FROND, side: THREE.DoubleSide, alphaTest: .5, transparent: false, roughness: .9, color: 0xffffff });
  const crown = new THREE.Group(); crown.position.y = h;
  for (let i = 0; i < 20; i++) { const f = new THREE.Mesh(frondGeo((62 + rnd() * 14) * s, .35 + rnd() * .35), fm); f.rotation.y = i / 20 * Math.PI * 2 + rnd() * .2; f.rotation.z = (rnd() - .3) * .5; crown.add(f); }
  crown.add(M(new THREE.SphereGeometry(4.5 * s, 8, 6), mt(0x4a3d2c, 0, 1)));
  p.add(crown); p.rotation.z = lean; p.rotation.x = (rnd() - .5) * .1; return p; }
function plantation() { const g = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying float vy; void main(){ vec3 a = vec3(.93,.95,.86), b = vec3(.55,.76,.9); gl_FragColor = vec4(mix(a, b, clamp(vy*1.6,0.,1.)), 1.); }' }));
  g.add(sky);
  const ground = M(new THREE.CircleGeometry(540, 64).rotateX(-Math.PI / 2), mt(0x8f7a55, 0, 1), 0, -.2, 0); g.add(ground);
  const grass = M(new THREE.RingGeometry(70, 540, 64).rotateX(-Math.PI / 2), mt(0x6f8a44, 0, 1), 0, -.1, 0); g.add(grass);
  const lit = [0x7a6a45, 0x9a8455, 0x5f7a3a]; for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = 50 + rnd() * 160;
    const b = Bx(2.2, .8, 18 + rnd() * 16, mt(lit[i % 3], 0, 1), Math.cos(a) * r, .4, Math.sin(a) * r); b.rotation.y = rnd() * 3; g.add(b); }
  /* planted rows of palms, keeping the view in front of the camera clear */
  for (let row = -5; row <= 5; row++) for (let col = -5; col <= 5; col++) {
    const x = col * 95 + (row % 2 ? 47 : 0) + (rnd() - .5) * 12, z = row * 85 + (rnd() - .5) * 10, d = Math.hypot(x, z);
    if (d < 110 || d > 480) continue; if (z > 40 && x > -60 && x < 230) continue;
    const t = palmTree(62 + rnd() * 26, 1 + rnd() * .15); t.position.set(x, 0, z); t.rotation.y = rnd() * 6.28; g.add(t); }
  return g; }

const STG = [
  ['1. Prepare feedstock', 'Section 3.3', ['Collect oil palm fronds (OPF) at the plantation', 'Cut with a parang to 30–40 cm', 'Weigh each batch: 2, 4 or 6 kg']],
  ['2. Inspect and check moisture', 'Section 3.6.1', ['Place the reactor on open ground (ventilation, safe smoke dispersion)', 'Check cover, clips, condensation column and pipes', 'Measure moisture with Habotest HT73', 'Fresh >50% · Moderate 20–50% · Dried <20%']],
  ['3. Load feedstock', 'Section 3.6.2', ['Load OPF around the central flue, up to the set weight', 'Add a small amount of dry wood to help ignition']],
  ['4. Seal the cover', 'Sections 3.4.7, 3.6.2', ['Close the cover and secure the clips and M8 bolt-and-nut', 'Goal: near-airtight chamber']],
  ['5. Ignite', 'Section 3.6.2', ['Light the dry wood through the air inlet box', 'Fire starter and kerosene', 'Start the timer once combustion is stable']],
  ['6. Early carbonization', 'Section 3.6.3', ['Thick white/grey smoke: moisture is evaporating', 'Pyrolytic gas leaves through the outlet pipe into the condensation column']],
  ['7. Steady pyrolysis', 'Sections 3.4.9, 3.6.3', ['Thinner, lighter smoke: most volatiles are out', 'Gas cools in the column and condenses into wood vinegar', 'Non-condensable gas returns to the air inlet as extra fuel', 'Ceramic blanket keeps the heat in']],
  ['8. Terminate the run', 'Section 3.6.4', ['Stop at the set time: 2, 4 or 6 h', 'Seal all openings to cut off the air supply']],
  ['9. Cool down', 'Section 3.6.4', ['Cool naturally for at least 15 min', 'Prevents biochar from re-igniting in air']],
  ['10. Collect products', 'Section 3.6.4', ['Collect biochar by hand and weigh it', 'Drain wood vinegar into a measuring cylinder (mL)']],
  ['11. Evaluate performance', 'Sections 3.6.6, 3.8', ['Yield, weight reduction, WHC', 'Wood vinegar volume and carbonization grade']]];
const SL = 4.3;
rigs.process = () => { const g = new THREE.Group(), r = reactor(true), sm = smoke(40), gd = [], rd = [];
  g.add(plantation(), r.root, sm.g);
  const N = 240, bedG = new THREE.Group(), bedM = mt(0x7d8f3a, .05, .85, { emissive: 0xff4a10, emissiveIntensity: 0 }), bed = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 1.3, 32), bedM, N), o = new THREE.Object3D(), ys = [];
  for (let i = 0; i < N; i++) ys.push(6 + (i / N) * 66 + rnd() * 3);
  for (let i = 0; i < N; i++) { const a = rnd() * 6.28, rr = 9 + rnd() * (R - 22); o.position.set(Math.cos(a) * rr, ys[i], Math.sin(a) * rr); o.rotation.set((rnd() - .5) * .5, rnd() * 6.28, (rnd() - .5) * .5); o.updateMatrix(); bed.setMatrixAt(i, o.matrix); }
  bedG.add(bed); g.add(bedG);
  const pile = new THREE.Group(); for (let i = 0; i < 12; i++) { const b = Bx(3, 1.3, 30, mt(0x7d8f3a, 0, .9), (rnd() - .5) * 14, 4 + rnd() * 5, (rnd() - .5) * 10); b.rotation.y = rnd() * 3; pile.add(b); }
  pile.position.set(-78, 0, 48); g.add(pile);
  const plat = Bx(40, 3, 30, mt(0x6b757b, .6, .5), -78, 1.5, 48), meter = G(Bx(8, 13, 3, mt(0x394047), 0, 8, 0), Bx(5, 3, .5, mt(0x2ee6a6, 0, .3, { emissive: 0x14996f }), 0, 11, 1.7));
  meter.position.set(-55, 0, 48); g.add(plat, meter);
  const heap = new THREE.Group(); for (let i = 0; i < 9; i++) heap.add(M(new THREE.DodecahedronGeometry(3 + rnd() * 2), mt(0x1a1a1a, 0, .9), (rnd() - .5) * 20, 6 + rnd() * 3, (rnd() - .5) * 14));
  heap.position.set(-78, 0, 48); g.add(heap);
  const cylG = G(Cy(4, 26, mt(0xcfe6f2, .1, .1, { transparent: true, opacity: .25 }), 0, 13, 0), Cy(3.4, 1, mt(0xb87a2c, 0, .3), 0, 1, 0)); cylG.position.set(62, 0, 24); g.add(cylG);
  const dm = new THREE.SphereGeometry(1.1, 8, 8); for (let i = 0; i < 10; i++) { const a = M(dm, new THREE.MeshBasicMaterial({ color: 0xdddddd })), b = M(dm, new THREE.MeshBasicMaterial({ color: 0xff8a2b })); gd.push(a); rd.push(b); g.add(a, b); }
  const bc = new THREE.Color(0x7d8f3a), cc = new THREE.Color(0x1d1d1d), v3 = new THREE.Vector3();
  return { g, cam: [[115, 88, 215], [0, 48, 0]], orbit: .3, stages: true, up(t, dt) {
    const T = t / SL, s = Math.min(10, Math.floor(T)), tl = T - s, E = ez(tl);
    const lift = s < 3 ? 42 : s == 3 ? 42 * (1 - E) : s < 9 ? 0 : s == 9 ? 42 * Math.min(1, tl * 3) : 42; r.P.cover.position.y = lift;
    r.lat.forEach(l => l.visible = s >= 3 && s < 9); r.cap.visible = s >= 7 && s <= 8; r.cap2.visible = s >= 7;
    pile.visible = s <= 2; pile.position.set(lerp(-78, 0, s == 2 ? E : 0), s == 2 ? 130 * E : 0, lerp(48, 0, s == 2 ? E : 0)); pile.scale.setScalar(s == 2 ? 1 - .5 * E : 1);
    plat.visible = s == 0 || s >= 9; meter.visible = s == 1;
    const L = s < 2 ? 0 : s == 2 ? Math.max(0, (tl - .3) / .7) : 1, C = s < 5 ? 0 : s == 5 ? tl * .45 : s == 6 ? .45 + .55 * tl : 1;
    let k = L * (1 - .5 * C); if (s == 9) k *= 1 - E; if (s >= 10) k = 0;
    bed.count = Math.floor(N * L); bedG.scale.set(1, Math.max(.01, 1 - .5 * C), 1); bedG.position.y = 6 * (1 - bedG.scale.y); bedG.visible = k > .01;
    bedM.color.copy(bc).lerp(cc, C); const f = s == 4 ? E : s == 5 ? 1 : s == 6 ? .85 : s == 7 ? Math.max(0, .85 * (1 - tl * 2)) : 0;
    const gl = s == 4 ? .15 * E : s == 5 ? .3 + .3 * tl : s == 6 ? .6 : s == 7 ? .6 * (1 - tl) : s == 8 ? .25 * (1 - tl) : 0;
    bedM.emissiveIntensity = gl * .16; r.flueM.emissiveIntensity = s == 4 ? .9 * E : (s == 5 || s == 6) ? .9 : s == 7 ? .9 * (1 - tl) : 0;
    r.flame.scale.set(Math.max(.01, f), Math.max(.01, f * (1 + .15 * Math.sin(t * 14))), Math.max(.01, f)); r.light.intensity = 2500 * f;
    heap.visible = s >= 9; heap.scale.setScalar(s == 9 ? Math.max(.01, E) : 1);
    const vv = s < 5 ? 0 : s == 5 ? .4 * tl : s == 6 ? .4 + .5 * tl : s < 9 ? .9 : s == 9 ? .9 * (1 - E) : 0, h = Math.max(.01, 17 * vv / .9); r.vin.scale.y = h; r.vin.position.y = 9 + h / 2;
    const cv = s == 9 ? .45 * E : s >= 10 ? .45 : 0; cylG.children[1].scale.y = Math.max(.01, 22 * cv); cylG.children[1].position.y = 1 + 11 * cv;
    const on1 = s == 5 || s == 6, on2 = s == 6 || (s == 5 && tl > .6);
    gd.forEach((d, i) => { d.visible = on1; if (on1) r.gas.at((t * .08 + i / 10) % 1, d.position); });
    rd.forEach((d, i) => { d.visible = on2; if (on2) r.ret.getPoint((t * .06 + i / 10) % 1, d.position); });
    const sp = s == 4 ? [.25, 0xbdbdbd, .3] : s == 5 ? [1, 0x6a6a6a, .75] : s == 6 ? [.5, 0xb0b0b0, .4] : s == 7 ? [.15, 0xbdbdbd, .25] : [0, 0, 0];
    sm.up(dt, sp[0], sp[1], sp[2], 0, 108 + lift, 0);
    const fr = s < 4 ? 0 : s == 5 ? .25 * tl : s == 4 ? 0 : s == 6 ? .25 + .75 * tl : 1, mins = Math.round(fr * 240);
    return [s + 1 + ' / 11', s < 4 ? '–' : String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'),
      ['None', 'None', 'None', 'None', 'Light', 'Thick white/grey', 'Thin, light', 'Fading', 'None', 'None', 'None'][s], Math.round(vv * 100) + ' %'];
  } }; };

const COND = { Fresh: 0x4caf6a, Moderate: 0xd9c24a, Dried: 0xb5753a };
const MET = [{ k: 'y', name: 'Biochar yield (%)', max: 80, dp: 1 }, { k: 'whc', name: 'Water holding capacity, WHC (%)', max: 45, dp: 1 },
  { k: 'wv', name: 'Wood vinegar volume (mL)', max: 100, dp: 0 }, { k: 'col', name: 'Carbonization colour rating (1–5)', max: 5, dp: 0 }];
const MSEG = 6.5;
rigs.bars = () => { const g = new THREE.Group(), lb = [], bars = [], vl = [];
  g.add(Bx(76, 2, 76, mt(0x20282c, .4, .6), 0, -1, 0));
  RUNS.forEach(r => { const b = Bx(10, 1, 10, mt(COND[r.c], .1, .5), (r.h - 4) * 9, 0, (r.w - 4) * 9); g.add(b); bars.push(b); const l = label('', 0, 0, 0, 'val'); vl.push(l); lb.push(l); });
  [2, 4, 6].forEach(v => { lb.push(label(v + ' h', (v - 4) * 9, 0, 46, 'ax')); lb.push(label(v + ' kg', -46, 0, (v - 4) * 9, 'ax')); });
  lb.push(label('Production time', 0, 0, 62, 'ax2'), label('Feedstock weight', -66, 0, 0, 'ax2'));
  return { g, lb, cam: [[60, 115, 128], [0, 10, 0]], orbit: .35, up(t) {
    const mi = cl(Math.floor((t - 1.5) / MSEG), 0, 3), tm = t - 1.5 - mi * MSEG, f = t < 1.5 ? 0 : ez(seg(tm, 0, 1.4)), m = MET[mi], pm = MET[Math.max(0, mi - 1)];
    RUNS.forEach((r, i) => { const a = mi == 0 ? 0 : r[pm.k] / pm.max, b = r[m.k] / m.max, h = 2 + 38 * lerp(a, b, f); bars[i].scale.y = h; bars[i].position.y = h / 2;
      vl[i].p.set(bars[i].position.x, h + 5, bars[i].position.z); vl[i].el.textContent = t < 1.5 ? '' : fx(f > .5 ? r[m.k] : (mi == 0 ? 0 : r[pm.k]), f > .5 ? m.dp : pm.dp); });
    return mi; } }; };

/* ---------- scene HTML ---------- */
let NS = 7;
const head = (i, t, m) => `<div class="head"><span class="badge">SCENE ${String(i + 1).padStart(2, '0')} / ${String(NS).padStart(2, '0')}</span><h1>${t}</h1><span class="m">${m}</span></div>`;
const row = (at, h) => `<div class="row" data-at="${at}">${h}</div>`;
const stats = a => `<div class="live">${a.map(l => `<div class="stat"><span>${l}</span><b>–</b></div>`).join('')}</div>`;
const intro = i => head(i, 'Project overview', P.uni) + `<div class="grid"><div class="col"><div class="panel rig"><h3>Drum reactor prototype <span class="st">3D model</span></h3><div class="cv"></div>${stats(['Drum capacity', 'Feedstock', 'Field trials', 'Control factors']).replace(/<b>–<\/b>/g, (m, j) => m)}</div></div>
<div class="col"><div class="panel"><h3>Research title</h3><div class="big">${P.title}</div><p class="p">${P.name}<br>${P.prog}<br>${P.faculty}<br>Supervisor: ${P.supervisor}</p></div>
<div class="panel"><h3 class="y">Research objectives</h3>${row(3, '<b>1</b> Design a drum reactor for biochar production')}${row(5, '<b>2</b> Fabricate the proposed reactor design')}${row(7, '<b>3</b> Evaluate the performance of the reactor')}${row(9, '<b>4</b> Determine optimal operating conditions for biochar production')}</div></div></div>`;
const BOM = [['Drum body', 'Mild steel AISI 1020'], ['Chimney', 'Mild steel, 4 × 4 in square'], ['Cover', 'Mild steel AISI 1020'], ['Connection pipe', 'Mild steel AISI 1020'], ['Air inlet', 'Mild steel AISI 1020'], ['Bolt and nut (M8)', 'Stainless steel'], ['Insulation', 'Ceramic fiber 25 mm + galvanised cover'], ['Condensation barrel', 'Mild steel AISI 1020']];
const design = i => head(i, 'Reactor design and assembly', 'Design 3 selected by weighted rating') + `<div class="grid"><div class="col"><div class="panel rig"><h3>Assembly sequence <span class="st">cutaway view</span></h3><div class="cv"></div></div></div>
<div class="col"><div class="panel"><h3>Material selection</h3><table><tr><th>Component</th><th>Material</th></tr>${BOM.map((b, j) => `<tr data-at="${2 + j * 1.8}"><td>${b[0]}</td><td>${b[1]}</td></tr>`).join('')}</table></div>
<div class="panel"><h3 class="y">Dimensions</h3>${[['Drum outer diameter', '570 mm'], ['Drum height', '882.50 mm'], ['Chimney height', '130–150 mm'], ['Air inlet size', '125 × 125 mm'], ['Cover fastening', 'M8 × 1.25 × 45 mm bolt + flange nut']].map((d, j) => row(16 + j * 1.2, `${d[0]}<b>${d[1]}</b>`)).join('')}</div></div></div>`;
const process = i => head(i, 'Operation of the drum reactor', 'Field run at an oil palm plantation · 3D simulation') + `<div class="grid"><div class="col"><div class="panel rig"><h3>Drum reactor simulation <span class="st"></span></h3><div class="cv"></div>${stats(['Stage', 'Run timer', 'Smoke', 'Vinegar level'])}</div></div>
<div class="col"><div class="panel stg"><div class="dots">${STG.map(() => '<i></i>').join('')}</div><div class="big sn"></div><p class="sm sr"></p><ul class="bl"></ul></div>
<div class="panel"><h3 class="y">Experimental parameters (Taguchi L9)</h3>${[['Feedstock weight', '2 · 4 · 6 kg'], ['Production time', '2 · 4 · 6 h'], ['Frond condition', 'Fresh >50% · Moderate 20–50% · Dried <20% moisture']].map(d => `<div class="row">${d[0]}<b>${d[1]}</b></div>`).join('')}</div></div></div>`;
const results = i => head(i, 'Taguchi L9 experimental results', 'Parit Raja, Johor · 9 field trials') + `<div class="grid"><div class="col"><div class="panel rig"><h3 class="mn">–</h3><div class="cv"></div><div class="lg"><span style="--c:#4caf6a">Fresh</span><span style="--c:#d9c24a">Moderate</span><span style="--c:#b5753a">Dried</span></div></div></div>
<div class="col"><div class="panel"><h3>Table 4.3 · measured responses</h3><table class="rt"><tr><th>Exp</th><th>kg</th><th>h</th><th>Condition</th><th>Yield %</th><th>WHC %</th><th>Vinegar mL</th><th>Colour</th></tr>${RUNS.map(r => `<tr><td>${r.n}</td><td>${r.w}</td><td>${r.h}</td><td>${r.c}</td><td>${fx(r.y, 2)}</td><td>${fx(r.whc)}</td><td>${r.wv}</td><td>${r.col}</td></tr>`).join('')}</table></div>
<div class="panel"><h3 class="y">What the data shows</h3><p class="p ins"></p></div></div></div>`;
const INS = ['Yields above 74% (Exp 4, 7 and 8) come from 2-hour runs or heavy 6 kg loads with colour rating 2–3: <b>incomplete carbonization</b>, not better conversion.', 'Peak WHC is <b>42.50%</b> in Exp 5 (4 kg, 4 h, Dried). Fresh-frond runs gave the lowest WHC (19.12–20.00%).', 'Wood vinegar reaches <b>95 mL</b> in Exp 9 (6 kg, 6 h, Moderate). All 2-hour runs gave 0 mL.', 'Colour rating <b>5</b> (uniform black biochar) in Exp 3 and 6, both 6-hour runs. Exp 9 (6 h, 6 kg) was rated 4.'];
const CC = ['#3aa0d8', '#f4c542', '#2ee6a6', '#5a6788'];
const factors = i => head(i, 'Effect of factors and ANOVA', 'Minitab · 95% confidence') + `<div class="grid fz"><div class="col"><div class="panel" style="flex:1"><h3>Factor ranking (Δ of S/N ratio; wood vinegar in mL)</h3><table><tr><th>Response</th><th>A · Weight</th><th>B · Time</th><th>C · Condition</th></tr>${D.DELTA.map((d, j) => `<tr data-at="${1 + j * .7}"><td>${d.r}</td>${d.d.map((v, k) => `<td class="${d.rk[k] == 1 ? 'rk1' : ''}">${v} ${d.u} (#${d.rk[k]})</td>`).join('')}</tr>`).join('')}</table>
<p class="p" data-at="5">Production time ranks first for mass reduction, yield, wood vinegar and colour rating. Frond condition ranks first for WHC.</p></div></div>
<div class="col"><div class="panel" style="flex:1"><h3>ANOVA contribution (%)</h3><div class="lg">${['A · Feedstock weight', 'B · Production time', 'C · Frond condition', 'Pooled error'].map((n, j) => `<span style="--c:${CC[j]}">${n}</span>`).join('')}</div>
${D.ANOVA.map((a, j) => `<div class="cb"><em>${a[0]}</em><div>${a[1].map((v, k) => `<i style="background:${CC[k]}" data-w="${v}"></i>`).join('')}</div></div>`).join('')}<p class="p" data-at="9">Time contributes <b>67.39%</b> to colour rating (P = 0.042, the only effect significant at 95%) and <b>38.05%</b> to mass reduction. Condition contributes <b>56.67%</b> to WHC (P = 0.064).</p></div></div></div>`;
const fig = (src, cap, tag, vid) => `<div class="fig">${vid ? `<video src="media/${src}.mp4" poster="media/${src}.jpg" muted playsinline loop preload="auto"></video>` : `<img src="media/${src}.jpg" alt="${cap}">`}${tag ? `<span class="tag">${tag}</span>` : ''}<figcaption>${cap}</figcaption></div>`;
const field = i => head(i, 'Field operation: actual footage', 'Prototype running in the oil palm plantation') + `<div class="grid eq"><div class="col"><div class="panel rig"><h3>Flame at the chimney <span class="st">video</span></h3>${fig('field_flame', 'Flame rising from the chimney during the run', '', 1)}</div></div>
<div class="col"><div class="panel rig"><h3>Cover and chimney, top view <span class="st">video</span></h3>${fig('field_top', 'Red glow inside the flue, seen from above', '', 1)}</div>
<div class="panel"><h3 class="y">What you can see</h3>${row(2, 'Flame and exhaust leave through the chimney on the cover')}${row(4, 'The cover stays closed while heat shows inside the flue')}</div></div></div>`;
const feed = i => head(i, 'Oil palm fronds: before and after', 'Feedstock and biochar') + `<div class="grid eq"><div class="col"><div class="panel rig"><h3>Before pyrolysis</h3>${fig('frond_before', 'Cut OPF pieces ready to load into the drum', 'BEFORE')}</div></div>
<div class="col"><div class="panel rig"><h3 class="y">After pyrolysis</h3>${fig('frond_after', 'Carbonized fronds: black, keeping the frond shape', 'AFTER')}</div></div></div>`;
const vin = i => head(i, 'Wood vinegar collected', 'From the condensation column') + `<div class="grid eq"><div class="col"><div class="panel rig"><h3>Collected liquid</h3>${fig('vinegar_cup', 'Wood vinegar collected after a run')}</div></div>
<div class="col"><div class="panel rig"><h3 class="y">Measured volume</h3>${fig('vinegar_beaker', 'Measured in a 10 mL beaker')}</div>
<div class="panel">${row(2, 'Air-cooled column: no pump, no electricity')}${row(4, 'Volume recorded in mL after each run, up to <b>95 mL</b> (Exp 9)')}</div></div></div>`;
const sem = i => head(i, 'Microstructure of OPF biochar (SEM)', 'Actual micrographs · ×50 · 15.0 kV') + `<div class="grid eq"><div class="col"><div class="panel rig"><h3>Dried OPF biochar</h3>${fig('sem_dried', 'Dried frond biochar, ×50 (scale bar 1.00 mm)')}${row(2, 'Honeycomb-like vascular bundles, open pores, intact cell walls · WHC <b>31.25%</b> (Exp 3)')}</div></div>
<div class="col"><div class="panel rig"><h3 class="y">Fresh OPF biochar</h3>${fig('sem_fresh', 'Fresh frond biochar, ×50 (scale bar 1.00 mm)')}${row(4, 'Fragmented surface, partly blocked pores, collapsed cell walls · WHC <b>20.00%</b> (Exp 6)')}</div></div></div>`;
const conc = i => head(i, 'Optimum and conclusion', 'UTHM Mechanical Engineering PSM') + `<div class="grid"><div class="col"><div class="panel rig"><h3>Drum reactor prototype</h3><div class="cv"></div></div></div>
<div class="col"><div class="panel"><h3>Best settings by objective (Table 4.10)</h3><table>${D.OPT.map((o, j) => `<tr data-at="${1 + j * .8}"${j == 0 ? ' class="best"' : ''}><td>${o[0]}</td><td>${o[1]}</td></tr>`).join('')}</table>
<p class="p" data-at="5">For soil biochar use <b>4 kg · 4 h · Dried</b> (WHC 42.50%). For wood vinegar use <b>6 kg · 6 h · Moderate</b> (95 mL).</p></div>
<div class="panel"><h3 class="y">Practical findings</h3>${row(7, 'Ceramic blanket sustained carbonization over 4–6 h runs')}${row(9, 'Air-cooled column gave up to <b>95 mL</b> wood vinegar, no pump or power')}${row(11, '6 kg loads packed densely around the flue: incomplete core carbonization in 2 h')}${row(13, 'Limitation: no thermocouple logging, manual fuel feeding')}</div>
<div class="panel" style="text-align:center"><div class="big" data-at="15">Thank you</div><p class="p" data-at="16">${P.name}<br>${P.uni}</p></div></div></div>`;
const S = [{ h: intro, dur: 22, rig: 'hero', a: 1 }, { h: design, dur: 28, rig: 'design' }, { h: process, dur: 50, rig: 'process' }, { h: field, dur: 16 }, { h: feed, dur: 14 }, { h: vin, dur: 14 }, { h: results, dur: 34, rig: 'bars' }, { h: factors, dur: 20 }, { h: sem, dur: 16 }, { h: conc, dur: 22, rig: 'hero' }];
NS = S.length;


/* ---------- narration: first-person voice-over + live captions, [scene-relative second, line] ---------- */
const NAR = [
  [[0.5, "Hi, I'm Saiful. This is my final year project at UTHM."], [6, 'Every year, Malaysian plantations leave huge amounts of oil palm fronds to rot or burn in the open.'], [14, 'So I built a low-cost drum reactor that turns these fronds into biochar and wood vinegar.']],
  [[0.5, 'The reactor starts from a standard two hundred litre mild steel drum.'], [6, 'A twenty-five millimetre ceramic fiber blanket, covered with galvanised steel, keeps the heat inside.'], [13, 'Air enters through the inlet box, and smoke leaves through a square chimney on the cover.'], [20, 'A side column collects wood vinegar, and the whole reactor cost just three hundred and forty-two ringgit.']],
  [[0.5, "Now let's run it at the plantation in Parit Raja."], [5, 'The fronds are cut, weighed and checked for moisture, then loaded around the central flue.'], [13, 'The cover is clamped shut, and the fire is lit through the air inlet.'], [21.5, 'Thick grey smoke means water is leaving the fronds.'], [26, 'As pyrolysis settles, the gas cools in the column and drips out as wood vinegar, while unburnt gas returns to feed the fire.'], [37, 'At the set time, every opening is sealed and the drum cools for at least fifteen minutes.'], [44.5, 'Then the biochar and the wood vinegar are collected and weighed.']],
  [[0.5, 'This is the real reactor running in the field.'], [5, 'Heat glows inside the flue while the cover stays closed and the chimney carries the smoke away.']],
  [[0.5, 'Before the run, the fronds are green and fibrous.'], [5, 'After the run, they turn black but keep their original shape.']],
  [[0.5, 'No pump and no electricity. The air-cooled column alone collected up to ninety-five millilitres of wood vinegar.']],
  [[0.5, 'Nine field runs followed a Taguchi L9 design: three weights, three times and three frond conditions.'], [8.5, 'Now watch water holding capacity. The best value, forty-two point five percent, came from dried fronds.'], [15.5, 'Wood vinegar only appeared in the longer runs, peaking at ninety-five millilitres.'], [22, 'And the six-hour runs gave the darkest, most complete biochar.'], [28, 'So a high yield does not always mean better biochar.']],
  [[0.5, 'Which factor matters most? Production time.'], [4.5, 'It controls mass reduction, wood vinegar and colour, and its effect on colour is statistically significant.'], [13, 'For biochar quality though, frond condition matters most.']],
  [[0.5, 'Under the microscope, dried fronds keep a fine honeycomb of pores that holds water.'], [8, 'Fresh fronds burst into large cavities as steam escapes, so they hold less.']],
  [[0.5, 'For soil biochar, use four kilograms of dried fronds for four hours.'], [6.5, 'For wood vinegar, use six kilograms of moderate fronds for six hours.'], [12, 'A simple, low-cost way for small farmers to turn waste into value.'], [18, 'Thank you for watching.']]];
const SY = window.speechSynthesis; let voice = null, narOn = true, ccOn = true, narKey = '', wasPlaying = false;
function pickVoice() { const v = SY ? SY.getVoices().filter(x => /^en/i.test(x.lang)) : []; if (!v.length) return;
  const pref = [/natural/i, /online/i, /google uk english male/i, /google us english/i, /en-gb/i];
  for (const p of pref) { const f = v.find(x => p.test(x.name) || p.test(x.lang)); if (f) { voice = f; return; } } voice = v[0]; }
if (SY) { pickVoice(); SY.onvoiceschanged = pickVoice; }
function say(text) { if (!SY || !narOn) return; SY.cancel(); const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = voice ? voice.lang : 'en-GB'; u.rate = 1; u.pitch = 1; SY.speak(u); }
function narrate(i, t, playing) { const cues = NAR[i] || []; let k = -1; cues.forEach((c, j) => { if (t >= c[0]) k = j; });
  const cap = $('#cap'), key = i + ':' + k;
  if (key !== narKey) { narKey = key; if (SY) SY.cancel(); if (k >= 0 && playing && t - cues[k][0] < 1.2) say(cues[k][1]); }
  if (playing !== wasPlaying) { wasPlaying = playing; if (!playing && SY) SY.cancel(); }
  const live = k >= 0 && t - cues[k][0] < cues[k][1].split(' ').length / 2.3 + 1.6;
  cap.textContent = live ? cues[k][1] : ''; cap.classList.toggle('on', ccOn && live); }

/* ---------- engine ---------- */
const sc = $('#scenes'), renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scn = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1.5, .1, 1200);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(60, 120, 80);
const grid = new THREE.GridHelper(400, 40, 0x3a4a3c, 0x232d25);
scn.add(new THREE.HemisphereLight(0xd6e6ff, 0x2a241c, 1.3), sun, grid);
S.forEach((s, i) => { const d = document.createElement('div'); d.className = 'scene'; d.innerHTML = s.h(i); sc.appendChild(d); s.el = d;
  if (s.rig) { s.rg = rigs[s.rig](s.a); s.rg.g.visible = false; scn.add(s.rg.g); } });
const total = S.reduce((a, s) => a + s.dur, 0), start = i => S.slice(0, i).reduce((a, s) => a + s.dur, 0);
S.forEach((s, i) => { const x = document.createElement('i'); x.style.cssText = `position:absolute;top:0;bottom:0;left:${start(i) / total * 100}%;width:1px;background:#0b0f0c`; $('#tl').appendChild(x); });
let time = 0, playing = false, cur = -1, last = performance.now(), stg = -1;
function fit() { const cv = $('.cv', S[cur]?.el || document); if (!cv) return; const w = cv.clientWidth, h = cv.clientHeight; if (w && h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
new ResizeObserver(fit).observe($('#app'));
function activate(i) { cur = i; stg = -1; grid.visible = S[i].rig !== 'process'; S.forEach((q, j) => { if (j !== i) $$('video', q.el).forEach(v => v.pause()); }); S.forEach((q, j) => { q.el.classList.toggle('on', j === i); if (q.rg) q.rg.g.visible = j === i; });
  const s = S[i]; if (s.rg) { const cv = $('.cv', s.el); cv.appendChild(renderer.domElement); (s.rg.lb || []).forEach(l => cv.appendChild(l.el)); fit(); } }
const v3 = new THREE.Vector3();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (playing) { time += dt; if (time >= total) { time = total - .01; playing = false; ui(); } }
  let i = 0, a = 0; while (i < S.length - 1 && time >= a + S[i].dur) { a += S[i].dur; i++; }
  const s = S[i], t = time - a; if (i !== cur) activate(i);
  narrate(i, t, playing);
  $$('[data-at]', s.el).forEach(n => n.classList.toggle('on', t >= +n.dataset.at));
  $$('.cb i', s.el).forEach((n, j) => n.style.width = (+n.dataset.w * ez(seg(t, 3 + Math.floor(j / 4) * .8, 6 + Math.floor(j / 4) * .8))).toFixed(1) + '%');
  $$('video', s.el).forEach(v => { v.muted = true; const d = v.duration; if (!d || !isFinite(d)) return; const tg = t % d, df = Math.abs(v.currentTime - tg);
    if (playing) { if (v.paused) v.play().catch(() => {}); if (df > .7 && df < d - .7) v.currentTime = tg; } else { if (!v.paused) v.pause(); if (df > .1) v.currentTime = tg; } });
  if (s.rg) { const r = s.rg, out = r.up(t, dt);
    if (r.stages) { $$('.stat b', s.el).forEach((b, j) => b.textContent = out[j]); const si = Math.min(10, Math.floor(t / SL));
      if (si !== stg) { stg = si; $('.sn', s.el).textContent = STG[si][0]; $('.sr', s.el).textContent = STG[si][1]; $('.bl', s.el).innerHTML = STG[si][2].map(x => `<li>${x}</li>`).join(''); $$('.dots i', s.el).forEach((d, j) => d.classList.toggle('on', j <= si)); } }
    if (s.rig === 'hero') $$('.stat b', s.el).forEach((b, j) => b.textContent = ['200 L', 'Oil palm fronds', '9 (Taguchi L9)', '3'][j] || '');
    if (s.rig === 'bars') { const mi = out, rows = $$('.rt tr', s.el).slice(1), m = MET[mi], mx = Math.max(...RUNS.map(q => q[m.k]));
      $('.mn', s.el).textContent = m.name; $('.ins', s.el).innerHTML = INS[mi]; rows.forEach((tr, j) => { tr.className = RUNS[j][m.k] === mx ? (mi === 0 ? 'warn' : 'best') : ''; });
      $$('.rt th', s.el).forEach((th, j) => th.className = j - 4 === mi ? 'hl' : ''); }
    const [c, l] = r.cam, ang = Math.sin(time * .22) * (r.orbit || 0), cs = Math.cos(ang), sn = Math.sin(ang);
    cam.position.set(l[0] + (c[0] - l[0]) * cs + (c[2] - l[2]) * sn, c[1], l[2] - (c[0] - l[0]) * sn + (c[2] - l[2]) * cs); cam.lookAt(...l);
    const cv = renderer.domElement.parentNode, w = cv.clientWidth, h = cv.clientHeight; cam.updateMatrixWorld();
    (r.lb || []).forEach(q => { v3.copy(q.p).project(cam); const ok = q.show && v3.z < 1; q.el.style.display = ok ? 'block' : 'none'; if (ok) q.el.style.transform = `translate(${(v3.x * .5 + .5) * w}px,${(-v3.y * .5 + .5) * h}px) translate(-50%,-110%)`; });
    renderer.render(scn, cam); }
  $('#fill').style.width = time / total * 100 + '%'; const m = Math.floor(time), tt = Math.floor(total);
  $('#tm').textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} / ${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, '0')}`;
  requestAnimationFrame(frame);
}
/* ---------- controls ---------- */
const ui = () => { $('#play').textContent = playing ? '⏸' : '▶'; };
const seek = x => { time = cl(x, 0, total - .01); }, play = () => { $('#start').classList.add('off'); playing = !playing; ui(); };
const cs = () => { let i = 0, a = 0; while (i < S.length - 1 && time >= a + S[i].dur) { a += S[i].dur; i++; } return i; };
$('#big').onclick = () => { playing = false; play(); }; $('#play').onclick = play;
$('#rst').onclick = () => { seek(0); playing = true; $('#start').classList.add('off'); ui(); };
$('#next').onclick = () => seek(start(Math.min(S.length - 1, cs() + 1)));
$('#prev').onclick = () => { const i = cs(); seek(start(time - start(i) > 2 ? i : Math.max(0, i - 1))); };
$('#tl').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * total); };
$('#nar').onclick = () => { narOn = !narOn; $('#nar').classList.toggle('off', !narOn); if (!narOn && SY) SY.cancel(); };
$('#cc').onclick = () => { ccOn = !ccOn; $('#cc').classList.toggle('off', !ccOn); };
$('#fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('#app').requestFullscreen();
addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); play(); } else if (e.key === 'ArrowRight') $('#next').click(); else if (e.key === 'ArrowLeft') $('#prev').click(); else if (e.key === 'n') $('#nar').click(); else if (e.key === 'c') $('#cc').click(); else if (e.key === 'f' || e.key === 'F') $('#fs').click(); });
window.psm = { seek, play, start, get time() { return time; } };
requestAnimationFrame(frame);
