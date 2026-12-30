/* Tentart — saytdagi pergolaning haqiqiy 3D (WebGL) ko'rinishi. three.js r128 (site/three-r128.min.js) bilan, kalk.js chaqiradi.
   Tuzilish ERP kalkulyatori (pergola.js) bilan BIR XIL qoidada: raylar soni, ko'ndalanglar soni (toq, qadam <= 50 sm),
   LED har ikkinchi ko'ndalangda, 20 sm li alohida chiroqlar. pergola.js'da qoida o'zgarsa, RETSEPT'ni ham yangilang.
   O'lchamlar metrda. x: oldi, y: balandlik, z: devordan oldinga. */
(function () {
  'use strict';
  const RETSEPT = (W, D) => {
    const R = W <= 3.5 ? 2 : W <= 6.5 ? 3 : W <= 9 ? 4 : 5;
    let n = 3; while ((D - 0.2) / (n + 1) > 0.5) n += 2;
    return { R, n, L: (n + 1) / 2, k: Math.max(2, Math.round((W - 1) / 0.72) + 1) };
  };
  window.Pergola3D = function (cv, S, A, C) {
    const T = THREE, R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 120);
    const lin = (h) => new T.Color(h).convertSRGBToLinear();

    // ---- To'qimalar (kod bilan chiziladi, rasm yuklanmaydi)
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const tex = (w, h, f, srgb) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (srgb) t.encoding = T.sRGBEncoding; return t; };
    const dogh = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
    const pol = tex(1024, 1024, (g, w, h) => { // granit plitka 60x60 sm, 4x4
      const q = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 138 + rnd() * 26; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(i * q, j * q, q, q); }
      dogh(g, w, h, 26000, 0.13); g.strokeStyle = 'rgba(70,66,58,.75)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, h); g.moveTo(0, i * q); g.lineTo(w, i * q); g.stroke(); }
    }, true);
    const suvoq = tex(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); dogh(g, w, h, 30000, 0.22); });
    const toqima = tex(64, 64, (g) => { g.fillStyle = '#909090'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#a8a8a8' : '#787878'; g.fillRect(i * 8, j * 8, 7, 7); } });
    const nur = tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.42)'); q.addColorStop(0.6, 'rgba(255,255,255,.09)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

    // ---- Muhit yorug'ligi: metallda osmon va yer aks etsin
    const muhit = (() => {
      const e = new T.Scene(), add = (g, c, k, p) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
      e.add(new T.Mesh(new T.SphereGeometry(30, 24, 12), new T.MeshBasicMaterial({ color: lin(0xb9c6d2), side: T.BackSide })));
      add(new T.PlaneGeometry(60, 60), 0x8d8474, 0.7, [0, -9, 0.01]); add(new T.PlaneGeometry(22, 9), 0xffffff, 3.2, [10, 15, 12]); add(new T.PlaneGeometry(8, 14), 0xfff4e2, 2, [-20, 6, 6]); add(new T.PlaneGeometry(30, 8), 0x3b4148, 1, [0, 2, -20]);
      const p = new T.PMREMGenerator(R), t = p.fromScene(e, 0.03).texture; p.dispose(); return t;
    })();
    sc.environment = muhit;

    const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: lin(c) }, o));
    const m = {
      kar: M(0x383e42, { metalness: 0.35, roughness: 0.42 }), och: M(0xeae6ca, { metalness: 0.12, roughness: 0.48 }), qop: M(0xd9cfb0, { roughness: 0.6 }),
      mato: M(0xe3ddc2, { roughness: 0.62, side: T.DoubleSide, bumpMap: toqima, bumpScale: 0.0008 }), lamp: M(0xffffff, { roughness: 0.35 }),
      quv: M(0x8f969c, { metalness: 0.7, roughness: 0.35 }), qora: M(0x24282b, { metalness: 0.3, roughness: 0.55 }),
      divan: M(0x5b4a3c, { roughness: 0.9 }), yostiq: M(0xe9e2d3, { roughness: 0.95 }),
      devor: M(0xcfc2ab, { roughness: 0.95, bumpMap: suvoq, bumpScale: 0.006, fog: false }), sokol: M(0x9a9285, { roughness: 0.9, fog: false }), yer: M(0xffffff, { roughness: 0.78, map: pol }),
      oyna: M(0x1c262c, { metalness: 0.2, roughness: 0.06 }),
    };
    const glow = new T.MeshBasicMaterial({ map: nur, color: lin(0xffc873), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    const polNur = glow.clone();

    const osmon = new T.HemisphereLight(0xdfeaf5, 0xb7a98f, 0.35), quyosh = new T.DirectionalLight(0xfff0d8, 2.6);
    quyosh.castShadow = true; quyosh.shadow.mapSize.set(2048, 2048); quyosh.shadow.bias = -0.0012; quyosh.shadow.normalBias = 0.02; quyosh.shadow.radius = 3;
    const iliq = [0, 1, 2, 3].map(() => new T.PointLight(0xffbe73, 0, 8, 2)); sc.add(osmon, quyosh, quyosh.target, ...iliq);

    // ---- Kesimlar (mm, katalog shakli bo'yicha)
    const sh = (p) => { const s = new T.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0] / 1000, q[1] / 1000) : s.moveTo(q[0] / 1000, q[1] / 1000))); s.closePath(); return s; };
    const mir = (o) => o.concat(o.map((q) => [-q[0], q[1]]).reverse()); // o'ng tomon (pastdan tepaga) + ko'zgusi
    const pah = (s, L) => { const g = new T.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 10 }); return g; };
    // Ray 71x150: yonlarida 3 juft o'yiq
    const oy = (y) => [[35.5, y - 4.5], [31, y - 4.5], [31, y - 7], [26, y - 7], [26, y + 7], [31, y + 7], [31, y + 4.5], [35.5, y + 4.5]];
    const K_RAY = sh(mir([[0, 0], [32.5, 0], [35.5, 3], ...oy(24), ...oy(68), ...oy(112), [35.5, 147], [32.5, 150], [0, 150]]));
    // Kichik va katta ko'ndalang: tepasi keng, pasti yumaloq
    const K_KICH = sh(mir([[0, -58], [9, -57], [15, -53], [17, -47], [17, -34], [20, -20], [25, -8], [25, -2], [23, 0], [0, 0]]));
    const K_KATTA = sh(mir([[0, -48], [30, -47], [36, -43], [38, -36], [39, -24], [46, -8], [46, -2], [44, 0], [0, 0]]));
    // Tarnov 158x125: ichki lab past, tashqi devori baland va sal qavariq
    const K_TAR = sh([[-79, 0], [79, 0], [81.5, 30], [82.5, 62], [81.5, 95], [79, 125], [52, 125], [52, 84], [48, 78], [48, 6], [-75, 6], [-75, 82], [-79, 82]]);
    const K_YON = (() => { const s = new T.Shape(); s.moveTo(-0.08, -0.001); s.lineTo(0.08, -0.001); s.quadraticCurveTo(0.086, 0.062, 0.08, 0.127); s.lineTo(0.05, 0.127); s.quadraticCurveTo(0.0, 0.09, -0.08, 0.085); s.closePath(); return s; })();
    const K_UST = (() => { const s = new T.Shape(), a = 0.05, r = 0.004; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return s; })();
    // Ray tumshug'i (yon ko'rinishi): oldi pastdan yumaloq
    const K_TUM = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.075, 0); s.absarc(0.075, 0.075, 0.075, -Math.PI / 2, 0, false); s.lineTo(0.15, 0.146); s.lineTo(0.146, 0.15); s.lineTo(0, 0.15); s.closePath(); return s; })();

    // ---- Yig'ish
    let G = null, key = '', q = {};
    const LIFT = 1.4;
    function yasash() {
      const W = Math.max(1.5, Math.min(12, S.oldi)), D = Math.max(1.5, Math.min(12, S.chiqish)), k = `${W}|${D}`;
      if (k === key) return false; key = k;
      if (G) { sc.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
      G = new T.Group(); sc.add(G);
      const r = RETSEPT(W, D), H = 2.55, tar = D - 0.23, hB = H + 0.15 + Math.min(0.5, D * 0.075), hF = H + 0.128; // rayning pastki qirrasi: devorda va tarnov ustida
      const bur = Math.atan2(hB - hF, tar), yR = (z) => hB + (hF - hB) * (z / tar), ust = [], tom = new T.Group(); G.add(tom);
      const put = (g, mt, p, par, sd) => { const o = new T.Mesh(g, mt); o.position.set(...p); o.castShadow = sd !== 0; o.receiveShadow = true; (par || G).add(o); return o; };

      // Ustunlar: orasi 4 m gacha; oldida tarnov ostida
      const ustun = (x, z, h) => { const u = new T.Group(); u.position.set(x, 0, z); G.add(u); const g = pah(K_UST, h); g.rotateX(-Math.PI / 2); const o = put(g, m.kar, [0, 0, 0], u); ust.push(o);
        put(new T.BoxGeometry(0.11, 0.11, 0.11), m.kar, [0, 0.055, 0], u); const c = put(new T.CylinderGeometry(0.038, 0.038, 0.03, 24), m.kar, [0, 0.055, 0.068], u); c.rotation.x = Math.PI / 2; };
      const nx = Math.max(1, Math.ceil(W / 4 - 1e-9)), nz = Math.max(1, Math.ceil(D / 4 - 1e-9));
      for (let i = 0; i <= nx; i++) ustun(0.05 + ((W - 0.1) * i) / nx, tar, H);
      for (let j = 1; j < nz; j++) [-0.052, W + 0.052].forEach((x) => { const z = (D * j) / nz; ustun(x, z, yR(z) + 0.1); }); // yonda: ko'ndalang yo'lini to'smasligi uchun ray tashqarisida

      // Tarnov: chap-o'ngdan 3 sm chiqadi, yon qopqoqlari bilan
      const tg = pah(K_TAR, W + 0.06); tg.rotateY(-Math.PI / 2); const t0 = put(tg, m.kar, [W + 0.03, H, tar], tom);
      [-0.033, W + 0.03].forEach((x) => { const g = pah(K_YON, 0.003); g.rotateY(-Math.PI / 2); put(g, m.kar, [x + 0.003, H, tar], tom); });
      t0.name = 'tarnov';
      // Raylar, tumshuq, ulash plastinasi, orqa osma, raylar orasidagi korob
      const Lr = (D - 0.2) / Math.cos(bur), rg = pah(K_RAY, Lr), ng = pah(K_TUM, 0.071); ng.rotateY(-Math.PI / 2);
      const rx = []; for (let i = 0; i < r.R; i++) rx.push(0.0355 + ((W - 0.071) * i) / (r.R - 1));
      rx.forEach((x) => {
        const g = new T.Group(); g.position.set(x, yR(0.05), 0.05); g.rotation.x = bur; tom.add(g);
        put(rg, m.kar, [0, 0, 0], g).receiveShadow = false; put(ng, m.kar, [0.0355, 0, Lr], g);
        put(new T.BoxGeometry(0.075, 0.006, 0.006), m.qora, [0, 0.147, Lr], g, 0);
        put(new T.BoxGeometry(0.083, 0.17, 0.09), m.kar, [0, 0.082, 0.02], g);
        [-0.0385, 0.0385].forEach((s) => put(new T.BoxGeometry(0.006, 0.1, 0.09), m.kar, [s, 0.03, tar - 0.05], g));
      });
      const kw = (W - 0.071 * r.R) / (r.R - 1);
      for (let i = 0; i < r.R - 1; i++) put(new T.BoxGeometry(kw, 0.15, 0.03), m.kar, [(rx[i] + rx[i + 1]) / 2, yR(0.05) + 0.074, 0.06], tom);
      // Motor trubasi
      const mt = put(new T.CylinderGeometry(0.035, 0.035, W - 0.1, 20), m.quv, [W / 2, yR(0.09) - 0.045, 0.085], tom); mt.rotation.z = Math.PI / 2;

      // Ko'ndalanglar: 2 ta katta (chetda) + n ta kichik, uchlarida och qopqoq
      const N = r.n + 2, Wk = W - 0.03, bars = [];
      const kg = (K, L) => { const g = pah(K, L); g.rotateY(Math.PI / 2); g.translate(-L / 2, 0, 0); return g; };
      const gk = kg(K_KICH, Wk), gK = kg(K_KATTA, Wk), ck = kg(K_KICH, 0.006), cK = kg(K_KATTA, 0.006); [ck, cK].forEach((g) => g.scale(1, 1.05, 1.08));
      const lampG = new T.CylinderGeometry(0.011, 0.011, 0.2, 14, 1, false); lampG.rotateZ(Math.PI / 2);
      const nurG = new T.PlaneGeometry(0.62, 0.46); nurG.rotateX(Math.PI / 2);
      const chet = 0.5 * Math.min(1, W / 3), lx = []; for (let i = 0; i < r.k; i++) lx.push(-Wk / 2 + chet + 0.1 + ((Wk - 2 * chet - 0.2) * i) / (r.k - 1));
      for (let i = 0; i < N; i++) {
        const kat = i === 0 || i === N - 1, b = new T.Group(); tom.add(b); bars.push(b); b.position.x = W / 2;
        put(kat ? gK : gk, m.och, [0, 0, 0], b); [-1, 1].forEach((s) => put(kat ? cK : ck, m.qop, [s * (Wk / 2 + 0.003), 0.001, 0], b, 0));
        if (!kat && i % 2 === 1) [[lampG, m.lamp, -0.059], [nurG, glow, -0.066]].forEach(([g, mt, y]) => { const o = new T.InstancedMesh(g, mt, lx.length), x4 = new T.Matrix4(); lx.forEach((x, j) => o.setMatrixAt(j, x4.makeTranslation(x, y, 0))); if (mt === glow) o.renderOrder = 3; o.frustumCulled = false; b.add(o); });
      }
      // Mato: bitta yaxlit bo'lak, ko'ndalanglar orasida bo'laklangan to'r
      const SG = 8, P = (N - 1) * SG + 1, NX = 2, geo = new T.BufferGeometry(), pos = new Float32Array(P * NX * 3), uv = new Float32Array(P * NX * 2), ix = [];
      for (let i = 0; i < P; i++) for (let j = 0; j < NX; j++) { uv[(i * NX + j) * 2] = (j * W) / 0.05; uv[(i * NX + j) * 2 + 1] = ((i / (P - 1)) * D) / 0.05; }
      for (let i = 0; i < P - 1; i++) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(ix);
      const mato = put(geo, m.mato, [0, 0, 0], tom); mato.frustumCulled = false;

      // Atrof: devor, eshik-deraza, pol
      const ex = 34, wy = hB + 1.5, pz = D + 26; pol.repeat.set((W + 2 * ex) / 2.4, pz / 2.4);
      const f = put(new T.PlaneGeometry(W + 2 * ex, pz), m.yer, [W / 2, 0, pz / 2], G, 0); f.rotation.x = -Math.PI / 2;
      suvoq.repeat.set((W + 2 * ex) / 1.6, wy / 1.6); put(new T.BoxGeometry(W + 2 * ex, wy, 0.25), m.devor, [W / 2, wy / 2, -0.125]);
      put(new T.BoxGeometry(W + 2 * ex, 0.32, 0.03), m.sokol, [W / 2, 0.16, 0.012]); put(new T.BoxGeometry(W + 2 * ex + 0.1, 0.1, 0.4), m.sokol, [W / 2, wy + 0.05, -0.1], G, 0);
      const rom = (x, y, w, h, t) => { put(new T.BoxGeometry(w, h, 0.02), m.oyna, [x, y + h / 2, 0.035], G, 0); const b = 0.06; [[0, 0, w + b, b], [0, h, w + b, b]].forEach((a) => put(new T.BoxGeometry(a[2], a[3], 0.07), m.qora, [x + a[0], y + a[1], 0.05])); for (let i = 0; i <= t; i++) put(new T.BoxGeometry(b, h, 0.07), m.qora, [x - w / 2 + (w * i) / t, y + h / 2, 0.05]); };
      const ew = Math.min(2.4, W * 0.5); rom(W >= 4.5 ? W * 0.36 : W / 2, 0.03, ew, 2.2, 2); if (W >= 4.5) rom(W * 0.8, 0.9, Math.min(1.5, W * 0.24), 1.33, 2);
      // Mebel: o'lchamni his qilish uchun (divan 2,0 m, stol 1,1 m)
      const yum = (w, h, d, r) => { const a = new T.Shape(), x = w / 2 - r, y = d / 2 - r; a.moveTo(-x, -d / 2); a.lineTo(x, -d / 2); a.quadraticCurveTo(w / 2, -d / 2, w / 2, -y); a.lineTo(w / 2, y); a.quadraticCurveTo(w / 2, d / 2, x, d / 2); a.lineTo(-x, d / 2); a.quadraticCurveTo(-w / 2, d / 2, -w / 2, y); a.lineTo(-w / 2, -y); a.quadraticCurveTo(-w / 2, -d / 2, -x, -d / 2); const g = new T.ExtrudeGeometry(a, { depth: h - 0.04, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0); return g; };
      if (W >= 2.6 && D >= 2.6) { const mb = new T.Group(); mb.position.set(W * 0.5, 0, D * 0.4); G.add(mb); const dv = Math.min(2, W - 1.4);
        put(yum(dv, 0.3, 0.8, 0.05), m.divan, [0, 0.08, 0], mb); put(yum(dv, 0.42, 0.16, 0.05), m.divan, [0, 0.36, -0.33], mb); [-1, 1].forEach((s) => { put(yum(0.16, 0.24, 0.8, 0.05), m.divan, [s * (dv / 2 - 0.07), 0.36, 0], mb); put(yum(dv / 2 - 0.18, 0.13, 0.6, 0.05), m.yostiq, [s * (dv / 4 - 0.075), 0.37, 0.06], mb); const y = put(yum(0.46, 0.13, 0.4, 0.06), m.yostiq, [s * dv * 0.22, 0.52, -0.2], mb); y.rotation.x = 1.25; });
        put(yum(1.1, 0.045, 0.6, 0.04), m.qora, [0, 0.36, 1.0], mb); [[-0.45, 0.8], [0.45, 0.8], [-0.45, 1.2], [0.45, 1.2]].forEach((p) => put(new T.BoxGeometry(0.035, 0.36, 0.035), m.qora, [p[0], 0.18, p[1]], mb)); }
      const pn = new T.Mesh(new T.PlaneGeometry(W * 1.5, D * 1.6), polNur); pn.rotation.x = -Math.PI / 2; pn.position.set(W / 2, 0.006, D / 2); G.add(pn);
      // O'lcham chiziqlari
      const oltin = new T.MeshBasicMaterial({ color: lin(0xc9a96e), toneMapped: false }), chz = (a, b) => { const v = new T.Vector3().subVectors(b, a), o = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, v.length(), 8), oltin); o.position.copy(a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); G.add(o); [a, b].forEach((p) => { const s = new T.Mesh(new T.SphereGeometry(0.03, 14, 10), oltin); s.position.copy(p); G.add(s); }); };
      const V = (x, y, z) => new T.Vector3(x, y, z), o1 = [V(0, 0.02, D + 0.5), V(W, 0.02, D + 0.5)], o2 = [V(W + 0.55, 0.02, 0), V(W + 0.55, 0.02, D)]; chz(...o1); chz(...o2);

      const s = Math.max(W, D) * 0.75 + 1.6; Object.assign(quyosh.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 40 }); quyosh.shadow.camera.updateProjectionMatrix();
      quyosh.target.position.set(W / 2, 1, D / 2); quyosh.position.set(W / 2 + 6.5, 11.5, D / 2 + 8);
      iliq.forEach((l, i) => l.position.set(W * (i % 2 ? 0.74 : 0.26), H - 0.75, D * (i < 2 ? 0.34 : 0.72)));
      q = { W, D, H, hB, r, tar, bur, yR, ust, tom, bars, pos, geo, N, SG, P, wy, o1, o2, full: (tar - 0.16) / (N - 1) };
      return true;
    }

    // Ochilish: ko'ndalanglar devor tomonga yig'iladi, mato uzunligi o'zgarmaydi — orasida osilib buklanadi
    function mato() {
      const st = 0.062, gap = st + (q.full - st) * A.open, uz = q.full * 1.0025, { W, N, SG, pos, yR } = q; let p = 0;
      const put = (z, y) => { pos[p++] = 0.012; pos[p++] = y; pos[p++] = z; pos[p++] = W - 0.012; pos[p++] = y; pos[p++] = z; };
      for (let i = 0; i < N; i++) {
        const z = 0.16 + gap * i, b = q.bars[i]; b.position.set(W / 2, yR(z) - 0.006, z); b.rotation.x = q.bur;
        if (i === N - 1) { put(z, yR(z) - 0.004); break; }
        const zn = z + gap, h = Math.sqrt(Math.max(0, uz * uz - gap * gap)) / 2, v = Math.min(1, h / (gap * 0.9)); // v: 0 — taranglangan yoy, 1 — V buklam
        for (let j = 0; j < SG; j++) { const t = j / SG, a = 1 - Math.abs(2 * t - 1), yoy = 4 * t * (1 - t) * Math.min(h, 0.018 + h * 0.8), vb = a * h; put(z + (zn - z) * t, yR(z) + (yR(zn) - yR(z)) * t - 0.004 - (yoy * (1 - v) + vb * v)); }
      }
      q.geo.attributes.position.needsUpdate = true; q.geo.computeVertexNormals();
    }

    const cl = (v) => Math.max(0, Math.min(1, v)), ea = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
    // Osmon: ufqdan tepaga gradient. Tuman rangi = ufq rangi (r128 tumanni oxirida, ekran rangida qo'shadi)
    const UFQ = [new T.Color(0xe9ebe6), new T.Color(0x6b6f86)], TEPA = [new T.Color(0x8fb4d6), new T.Color(0x1d2842)], og = new T.SphereGeometry(60, 24, 24), oc = new Float32Array(og.attributes.position.count * 3), c1 = new T.Color(), c2 = new T.Color();
    og.setAttribute('color', new T.BufferAttribute(oc, 3)); const osm = new T.Mesh(og, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })); osm.renderOrder = -1; osm.frustumCulled = false; sc.add(osm); sc.fog = new T.Fog(0xffffff, 14, 48);
    let onl = -1; const osmonRang = (k) => { if (Math.abs(k - onl) < 0.004) return; onl = k; c1.copy(UFQ[0]).lerp(UFQ[1], k); c2.copy(TEPA[0]).lerp(TEPA[1], k); sc.fog.color.copy(c1); const y = og.attributes.position; for (let i = 0; i < y.count; i++) { const t = Math.pow(Math.max(0, Math.min(1, y.getY(i) / 34)), 0.7), c = c1.clone().lerp(c2, t).convertSRGBToLinear(); oc.set([c.r, c.g, c.b], i * 3); } og.attributes.color.needsUpdate = true; };
    const bel = ['', ''].map(() => { const d = document.createElement('span'); d.className = 'k-olcham'; cv.parentNode.appendChild(d); return d; });
    let vw = 0, vh = 0, ox = '';
    const eye = new T.Vector3(), tgt = new T.Vector3(), v3 = new T.Vector3();
    function chiz() {
      if (!vw) return;
      const yangi = yasash(), { W, D } = q, kP = ea(cl(A.build / 0.32)), kF = ea(cl((A.build - 0.26) / 0.28)), nl = A.led;
      const hol = [key, kP.toFixed(3), kF.toFixed(3), A.open.toFixed(3)].join();
      if (yangi || hol !== ox) { ox = hol; q.ust.forEach((u) => (u.scale.y = Math.max(0.001, kP))); q.tom.visible = kF > 0.001; q.tom.position.y = (1 - kF) * LIFT; mato(); R.shadowMap.needsUpdate = true; }
      // Kunduz / kech
      quyosh.intensity = 2.35 - 2.2 * nl; osmon.intensity = 0.3 - 0.06 * nl; R.toneMappingExposure = 0.74 + 0.14 * nl;
      Object.values(m).forEach((x) => (x.envMapIntensity = 0.8 - 0.52 * nl));
      m.lamp.emissive.copy(lin(0xffdf9e)).multiplyScalar(5 * nl); m.mato.emissive.copy(lin(0xe9cf98)).multiplyScalar(0.05 * (1 - nl) + 0.05 * nl);
      glow.opacity = 0.8 * nl; polNur.opacity = 0.05 * nl; iliq.forEach((l) => (l.intensity = 0.5 * nl * Math.min(1.6, (W * D) / 20)));
      osmonRang(nl);
      // Kamera
      const as = vw / vh;
      if (C.ich) { cam.fov = as < 1 ? 74 : 62; tgt.set(W / 2 - Math.sin(C.yaw) * W * 0.3, q.H - 0.28 - C.pitch * 1.5, D * 0.2); eye.set(W / 2 + Math.sin(C.yaw) * W * 0.44, 1.45, D * 0.9); }
      else { cam.fov = 32; const hb = q.hB, ry = Math.cos(C.yaw) * W + Math.abs(Math.sin(C.yaw)) * D + 1.5, need = Math.max(ry / as, hb + 1.1 + D * (0.12 + C.pitch * 0.9)), d = need / 2 / Math.tan((cam.fov * Math.PI) / 360) + D * 0.22; tgt.set(W / 2, hb * 0.5, D * 0.5); const c = Math.cos(C.pitch); eye.set(tgt.x + d * Math.sin(C.yaw) * c, Math.max(0.5, tgt.y + d * Math.sin(C.pitch)), tgt.z + d * Math.cos(C.yaw) * c); }
      sc.fog.near = eye.distanceTo(tgt) + Math.max(W, D) * 0.6; sc.fog.far = sc.fog.near + 13;
      cam.aspect = as; cam.position.copy(eye); cam.lookAt(tgt); cam.updateProjectionMatrix(); R.render(sc, cam);
      [[q.o1, `Oldi ${Math.round(S.oldi * 100)} sm`], [q.o2, `Chiqishi ${Math.round(S.chiqish * 100)} sm`]].forEach(([o, t], i) => {
        v3.addVectors(o[0], o[1]).multiplyScalar(0.5).project(cam); const x = ((v3.x + 1) / 2) * vw, y = Math.min(vh - 44, ((1 - v3.y) / 2) * vh + 22), b = bel[i], kor = !C.ich && v3.z < 1;
        b.style.opacity = kor ? 1 : 0; if (b.textContent !== t) b.textContent = t; b.style.transform = `translate(${Math.max(62, Math.min(vw - 66, x))}px,${y}px) translate(-50%,-50%)`;
      });
    }
    return {
      chiz, retsept: () => RETSEPT(S.oldi, S.chiqish), info: () => R.info.render,
      olcham() { const r = cv.parentNode.getBoundingClientRect(); vw = r.width; vh = r.height; R.setPixelRatio(Math.min(vw < 600 ? 1.75 : 2, window.devicePixelRatio || 1)); R.setSize(vw, vh, false); },
    };
  };
})();
