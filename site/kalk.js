/* Tentart — pergola narx kalkulyatori (montajsiz) va jonli 3D ko'rinish.
   3D: asosiysi site/pergola3d.js (WebGL, kerak bo'lganda yuklanadi); shu fayldagi canvas chizma — WebGL bo'lmagan telefonlar uchun zaxira.
   Konstruksiya matoli pergola bo'yicha: stoyka 6565 (100×100), yon ray 6413 (71×150),
   old suv tarnovi 5935 (158×125), mato profili 5410 (~50 sm oraliq), mato PVC 850 g/m².
   Ranglar: karkas RAL 7016 (antratsit), mato va 5410 profillar RAL 1013 (oq-sut). Kutubxonasiz, oddiy canvas. */
(function () {
  'use strict';
  const root = document.getElementById('kalk');
  if (!root) return;

  // ---- Narx jadvali: "Изготовление без монтаж", $ / m². Qator = chiqishi (devordan oldinga), ustun = oldi (kengligi).
  // Jadvaldagi narxga +$5 qo'shiladi. null = bitta modulda chiqmaydi.
  const USTUN = [3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5];            // oldi
  const QATOR = [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];   // chiqishi
  const N = null;
  const JADVAL = [
    [305, 285, 280, 265, 260, 250, 235, 230, 225, 225, 220, 215],
    [260, 245, 240, 235, 230, 225, 210, 210, 205, 200, 195, 190],
    [235, 230, 225, 210, 195, 190, 185, 185, 185, 180, 175, 175],
    [220, 205, 200, 195, 185, 180, 175, 175, 170, 165, 160, 160],
    [200, 195, 195, 190, 175, 165, 160, 160, 160, 155, 150, 150],
    [190, 185, 180, 175, 165, 160, 155, 155, 150, 150, 145, 140],
    [180, 175, 170, 165, 160, 155, 150, 145, 145, 140, 140, 135],
    [175, 170, 165, 160, 155, 150, 145, 145, 145, 135, 135, 130],
    [170, 165, 160, 155, 140, 140, 135, 135, 135, 130, 130, N],
    [165, 160, 155, 150, 140, 135, 135, 135, 135, 130, N, N],
    [155, 150, 150, 145, 140, 135, 130, 130, 130, N, N, N],
    [150, 145, 145, 140, 135, 130, 125, 125, N, N, N, N],
    [150, 145, 145, 140, 130, 125, 120, N, N, N, N, N],
    [145, 140, 145, 135, 130, 125, N, N, N, N, N, N],
    [145, 145, 145, 135, 130, 125, N, N, N, N, N, N],
  ];
  const USTAMA = 5;

  // O'lcham kichik pog'onadan narx oladi: 6,7 → 6,5; 6,4 → 6. Jadvaldan kichik bo'lsa — eng kichik pog'ona.
  const pog = (v, list) => { const cm = Math.round(v * 100); let i = -1; list.forEach((x, k) => { if (Math.round(x * 100) <= cm) i = k; }); return Math.max(0, i); };
  function narx(oldi, chiqish) {
    if (!(oldi > 0) || !(chiqish > 0)) return { xato: "O'lchamni kiriting" };
    if (oldi > 8.5 || chiqish > 9) return { katta: true };
    const u = pog(oldi, USTUN), q = pog(chiqish, QATOR), m2 = JADVAL[q][u];
    if (m2 == null) return { katta: true, u, q };
    const maydon = Math.round(oldi * chiqish * 100) / 100;
    return { u, q, m2: m2 + USTAMA, maydon, jami: Math.round((m2 + USTAMA) * maydon) };
  }

  // ---- UI
  const $ = (s) => root.querySelector(s);
  const fM = (v) => (Math.round(v * 100) / 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 }).replace(/ /g, ' ');
  const fU = (v) => '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const num = (s) => parseFloat(String(s).replace(',', '.').replace(/[^\d.]/g, ''));
  const S = { oldi: 5, chiqish: 4, led: true, ochiq: true };
  // Animatsiya holati (joriy qiymatlar maqsadga silliq yaqinlashadi): build — kirish animatsiyasi, open — mato ochiqligi, led — chiroq.
  const A = { build: 0, open: 0, led: 0, intro: false };

  function sync(from) {
    ['oldi', 'chiqish'].forEach((k) => {
      const t = $(`#k-${k}`), r = $(`#k-${k}-r`);
      if (from === t) { const v = num(t.value); if (v > 0) { S[k] = Math.min(12, v); r.value = Math.min(+r.max, Math.max(+r.min, S[k])); } }
      else if (from === r) { S[k] = +r.value; t.value = fM(S[k]); }
    });
    hisob(); draw();
  }
  function hisob() {
    const r = narx(S.oldi, S.chiqish), out = $('#k-natija');
    if (r.xato) { out.innerHTML = `<p class="k-note">${r.xato}</p>`; return; }
    if (r.katta) {
      out.innerHTML = `<p class="k-big">Katta o'lcham</p><p class="k-note">${fM(S.oldi)} × ${fM(S.chiqish)} m bitta modulga sig'maydi — pergolani 2 ta modulga bo'lib hisoblaymiz. Zamerga yoziling, aniq narxni menejer aytadi.</p>`;
      return;
    }
    out.innerHTML = `
      <div class="k-row"><span>1 m² narxi</span><b>${fU(r.m2)}</b></div>
      <div class="k-row"><span>Maydon</span><b>${fM(S.oldi)} × ${fM(S.chiqish)} = ${fM(r.maydon)} m²</b></div>
      <div class="k-sum"><span>Montajsiz narx</span><b>${fU(r.jami)}</b></div>
      <p class="k-note">Ishlab chiqarish narxi (alyuminiy profillar, PVC mato, motor). Montaj, yetkazib berish va qo'shimchalar zamerdan keyin aniq hisoblanadi. Narx ${fM(USTUN[r.u])} × ${fM(QATOR[r.q])} m pog'onasi bo'yicha.</p>`;
  }
  root.addEventListener('input', (e) => { if (e.target.matches('#k-oldi,#k-chiqish,#k-oldi-r,#k-chiqish-r')) sync(e.target); });
  const btnO = $('#k-ochiq'), btnL = $('#k-led');
  const btnUI = () => {
    btnO.textContent = S.ochiq ? 'Yopish' : 'Ochish'; btnO.setAttribute('aria-pressed', S.ochiq);
    btnL.textContent = S.led ? "LED o'chirish" : 'LED yoqish'; btnL.setAttribute('aria-pressed', S.led);
  };
  btnO.addEventListener('click', () => { S.ochiq = !S.ochiq; A.intro = false; A.build = 1; btnUI(); kick(); });
  btnL.addEventListener('click', () => { S.led = !S.led; A.intro = false; A.build = 1; btnUI(); kick(); });
  btnUI();
  const btnI = $('#k-ich');
  btnI.addEventListener('click', () => { C.ich = !C.ich; C.auto = false; C.yaw = C.ich ? 0.3 : -0.62; C.pitch = C.ich ? 0 : 0.27; btnI.textContent = C.ich ? "Tashqaridan ko'rish" : "Ichkaridan ko'rish"; btnI.setAttribute('aria-pressed', C.ich); kick(); });
  $('#k-zamer').addEventListener('click', () => {
    const r = narx(S.oldi, S.chiqish), t = document.getElementById('zf-turi'), iz = document.getElementById('zf-izoh');
    if (t) t.value = 'Pergola';
    if (iz) iz.value = `Pergola ${fM(S.oldi)} × ${fM(S.chiqish)} m` + (r.jami ? ` · kalkulyator: ${fU(r.jami)} (montajsiz)` : '');
  });

  // ---- 3D: oddiy perspektiva + rassom algoritmi (yuzlarni uzoqdan yaqinga chizish)
  const cv = $('#k-cv'), ctx = cv.getContext('2d');
  const C = { yaw: -0.62, pitch: 0.27, auto: true, ich: false };
  let G3 = null; // WebGL ko'rinish tayyor bo'lsa — shu chizadi
  const RAL7016 = [56, 62, 66], RAL1013 = [234, 230, 202], WALL = [226, 220, 210];
  const L = norm([0.45, 0.85, 0.35]);
  function norm(v) { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // 8 burchakdan quti (a: pastki 4 ta, b: ustki 4 ta, tartib bir xil)
  function hexa(F, p, col, opt) {
    const [a0, a1, a2, a3, b0, b1, b2, b3] = p;
    [[a0, a3, a2, a1], [b0, b1, b2, b3], [a0, a1, b1, b0], [a1, a2, b2, b1], [a2, a3, b3, b2], [a3, a0, b0, b3]].forEach((q) => F.push({ q, col, ...opt }));
  }
  const box = (F, x0, y0, z0, x1, y1, z1, col, opt) => hexa(F, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col, opt);

  const cl = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
  function scene() {
    const W = Math.max(1, Math.min(12, S.oldi)), D = Math.max(1, Math.min(12, S.chiqish));
    const hF0 = 2.55, hB = 2.55 + Math.min(0.45, D * 0.06); // old pastki balandlik va devor tomoni (qiyalik suv uchun)
    // Kirish animatsiyasi: stoykalar o'sadi → karkas tushadi → mato ochiladi → LED yonadi
    const kP = ease(cl(A.build / 0.32)), kF = ease(cl((A.build - 0.26) / 0.28)), lift = (1 - kF) * 1.6;
    const hF = hF0 * kP;
    const F = [];
    // Stoykalar 100×100 (6565). Qoida (Abdujabbor): stoykalar orasi 4 m gacha bo'ladi, 4 m dan oshsa oraliqqa stoyka qo'shiladi.
    const ORALIQ = 4, nx = Math.max(1, Math.ceil(W / ORALIQ - 1e-9)), nz = Math.max(1, Math.ceil(D / ORALIQ - 1e-9));
    for (let i = 0; i <= nx; i++) { const x = ((W - 0.1) * i) / nx; box(F, x, 0, D - 0.1, x + 0.1, hF, D, RAL7016); }   // old tomon
    for (let j = 1; j < nz; j++) {                                                                                         // yon tomonlar (chiqishi 4 m dan oshsa)
      const z = (D * j) / nz - 0.05, yb = hB + 0.12 + (hF + 0.125 - hB - 0.12) * (z / D) - 0.15;
      [0, W - 0.1].forEach((x) => box(F, x, 0, z, x + 0.1, yb * kP, z + 0.1, RAL7016));
    }
    if (kF <= 0.001) return { F, W, D, hB };
    // Old suv tarnovi 158×125 (5935)
    box(F, -0.02, hF0 + lift, D - 0.158, W + 0.02, hF0 + 0.125 + lift, D + 0.01, RAL7016);
    // Devor profili (motor shu yerda — mato shu tomonga yig'iladi)
    box(F, 0, hB - 0.02 + lift, 0, W, hB + 0.12 + lift, 0.1, RAL7016);
    const yTop = (z) => hB + 0.12 + (hF0 + 0.125 - hB - 0.12) * (z / D) + lift;
    // Yon raylar 71×150 (6413), qiya
    [0, W - 0.071].forEach((x) => hexa(F, [[x, yTop(0) - 0.15, 0], [x + 0.071, yTop(0) - 0.15, 0], [x + 0.071, yTop(D - 0.158) - 0.15, D - 0.158], [x, yTop(D - 0.158) - 0.15, D - 0.158],
      [x, yTop(0), 0], [x + 0.071, yTop(0), 0], [x + 0.071, yTop(D - 0.158), D - 0.158], [x, yTop(D - 0.158), D - 0.158]], RAL7016));
    // Mato: 5410 profillar ~50 sm oraliqda, orasida mato salqi to'lqin. Yopilganda profillar devor tomonga yig'iladi.
    const n = Math.max(2, Math.round((D - 0.25) / 0.5)), z0 = 0.12, z1 = D - 0.17, x0 = 0.071, x1 = W - 0.071;
    const full = (z1 - z0) / n, stack = 0.06, gap = stack + (full - stack) * A.open, sag = 0.07 + 0.05 * (1 - A.open);
    for (let i = 0; i <= n; i++) {
      const z = z0 + gap * i, y = yTop(z) - 0.03;
      box(F, x0, y - 0.045, z - 0.025, x1, y, z + 0.025, RAL1013, { led: i > 0 && i < n });
      if (i < n) {
        const zn = z0 + gap * (i + 1), zm = (z + zn) / 2, yn = yTop(zn) - 0.03, ym = (y + yn) / 2 - sag;
        F.push({ q: [[x0, y, z + 0.025], [x1, y, z + 0.025], [x1, ym, zm], [x0, ym, zm]], col: RAL1013, cloth: 1, two: 1 });
        F.push({ q: [[x0, ym, zm], [x1, ym, zm], [x1, yn, zn - 0.025], [x0, yn, zn - 0.025]], col: RAL1013, cloth: 1, two: 1 });
      }
    }
    return { F, W, D, hB };
  }

  let VW = 0, VH = 0, DPR = 1;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect(); VW = r.width; VH = r.height;
    if (G3) G3.olcham(); else { cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); } draw();
  }
  function draw() {
    if (!VW) return;
    if (G3) { G3.chiz(); return; }
    const { F, W, D, hB } = scene();
    const tgt = [W / 2, 1.15, D / 2 + 0.3], R = Math.max(W, D, 3) * 1.65 + 2.6;
    const cy = Math.cos(C.yaw), sy = Math.sin(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
    const eye = [tgt[0] + R * sy * cp, tgt[1] + R * sp, tgt[2] + R * cy * cp];
    const fw = norm(sub(tgt, eye)), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw);
    const f = Math.min(VW * 0.9, VH * 1.25);
    const cam = (p) => { const d = sub(p, eye); return [dot(d, rt), dot(d, up), dot(d, fw)]; };
    const pr = (c) => [VW / 2 + (c[0] / c[2]) * f, VH * 0.54 - (c[1] / c[2]) * f];
    const nl = A.led, mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * nl)), rgb = (c) => `rgb(${c})`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, rgb(mix([239, 233, 222], [42, 39, 35]))); g.addColorStop(1, rgb(mix([221, 213, 198], [26, 25, 22])));
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    const poly = (pts, fill, stroke) => { const P = pts.map((p) => pr(cam(p))); ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
    // Pol (plitka 1×1 m) va devor
    const ex = 1.4;
    poly([[-ex, 0, 0], [W + ex, 0, 0], [W + ex, 0, D + ex], [-ex, 0, D + ex]], rgb(mix([230, 223, 210], [51, 48, 43])));
    ctx.lineWidth = 1;
    for (let x = Math.ceil(-ex); x <= W + ex; x++) poly([[x, 0, 0], [x, 0, D + ex]], null, nl > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)');
    for (let z = 0; z <= D + ex; z++) poly([[-ex, 0, z], [W + ex, 0, z]], null, nl > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)');
    const wl = mix(WALL, [70, 66, 60]);
    poly([[-ex, 0, 0], [W + ex, 0, 0], [W + ex, hB + 0.9, 0], [-ex, hB + 0.9, 0]], `rgb(${wl})`);
    // Yuzlar
    const faces = [];
    F.forEach((fc) => {
      const C3 = fc.q.map(cam);
      if (C3.some((c) => c[2] < 0.2)) return;
      let nrm = norm(cross(sub(fc.q[2], fc.q[0]), sub(fc.q[1], fc.q[0]))); // hexa yuzlari ichkariga o'ralgan — teskari ko'paytma tashqi normal beradi
      const toEye = sub(eye, fc.q[0]);
      if (dot(nrm, toEye) < 0) { if (!fc.two) return; nrm = nrm.map((x) => -x); }
      const lam = Math.max(0, dot(nrm, L)), k = fc.cloth ? 0.62 + 0.38 * lam : 0.45 + 0.55 * lam;
      let col = fc.col.map((v) => Math.round(v * k));
      if (nl > 0 && fc.cloth) col = col.map((v, i) => Math.round(v + (v * 0.55 + [255, 214, 120][i] * 0.28 - v) * nl));
      faces.push({ P: C3.map(pr), z: C3.reduce((a, c) => a + c[2], 0) / 4, col, led: fc.led, q: fc.q });
    });
    faces.sort((a, b) => b.z - a.z);
    faces.forEach((fc) => {
      ctx.beginPath(); fc.P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      ctx.fillStyle = `rgb(${fc.col})`; ctx.fill(); ctx.strokeStyle = `rgba(0,0,0,.08)`; ctx.lineWidth = 0.6; ctx.stroke();
    });
    // LED: 5410 profillar ostidagi iliq chiziq
    if (nl > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = nl;
      faces.filter((f) => f.led).forEach((f) => {
        const ys = f.q.map((p) => p[1]), yMin = Math.min(...ys);
        const bot = f.q.filter((p) => Math.abs(p[1] - yMin) < 1e-6); if (bot.length < 2) return;
        const a = pr(cam(bot[0])), b = pr(cam(bot[bot.length - 1]));
        ctx.strokeStyle = 'rgba(255,214,120,.35)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,236,170,.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
      });
      ctx.restore();
    }
    // O'lcham chiziqlari (pol ustida)
    const dim = (p0, p1, txt) => {
      const a = pr(cam(p0)), b = pr(cam(p1)); ctx.strokeStyle = '#C9A96E'; ctx.fillStyle = '#C9A96E'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
      [a, b].forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, 7); ctx.fill(); });
      ctx.font = '700 13px Manrope, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(26,26,26,.85)'; ctx.fillRect(m[0] - w / 2, m[1] - 12, w, 24); ctx.fillStyle = '#F5F0E8'; ctx.fillText(txt, m[0], m[1]);
    };
    dim([0, 0.01, D + 0.45], [W, 0.01, D + 0.45], `Oldi ${Math.round(S.oldi * 100)} sm`);
    dim([W + 0.45, 0.01, 0], [W + 0.45, 0.01, D], `Chiqishi ${Math.round(S.chiqish * 100)} sm`);
  }

  // Aylantirish: sichqoncha / barmoq
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: C.yaw, pitch: C.pitch }; C.auto = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    C.yaw = Math.max(-1.35, Math.min(1.35, drag.yaw - (e.clientX - drag.x) * 0.008));
    C.pitch = Math.max(C.ich ? -0.6 : -0.05, Math.min(1.05, drag.pitch + (e.clientY - drag.y) * 0.006)); draw();
  });
  ['pointerup', 'pointercancel'].forEach((ev) => cv.addEventListener(ev, () => { drag = null; }));
  // Ko'rinishga kirganda sekin aylanadi, foydalanuvchi tegsa to'xtaydi
  let vis = false, t0 = 0;
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: 0.2 }).observe(cv);
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Kirish animatsiyasi bir marta: bo'lim ko'rinishga kirganda (yoki sayt ochilganda tepada bo'lsa)
  let introT = 0, last = 0, moving = true;
  function kick() { moving = true; }
  function startIntro() { if (A.intro || A.build >= 1) return; A.intro = true; introT = 0; A.open = 0; A.led = 0; }
  window.__kalkIntro = () => { A.build = 0; A.intro = false; startIntro(); kick(); };
  function tick(t) {
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
    let ch = false;
    if (A.intro) {
      introT += dt; const p = cl(introT / 4.2);
      A.build = p; A.open = ease(cl((p - 0.5) / 0.32)) * (S.ochiq ? 1 : 0); A.led = cl((p - 0.84) / 0.16) * (S.led ? 1 : 0);
      ch = true; if (p >= 1) A.intro = false;
    } else if (A.build >= 1) {
      const step = (k, tgt, sp) => { const d = tgt - A[k]; if (Math.abs(d) > 0.002) { A[k] += Math.sign(d) * Math.min(Math.abs(d), dt * sp); ch = true; } else if (A[k] !== tgt) { A[k] = tgt; ch = true; } };
      step('open', S.ochiq ? 1 : 0, 0.55); step('led', S.led ? 1 : 0, 1.6);
    }
    if (vis && C.auto && !reduce) { if (!t0) t0 = t; C.yaw = -0.62 + Math.sin((t - t0) / 5200) * 0.36; ch = true; }
    if (ch || moving) { draw(); moving = false; }
    requestAnimationFrame(tick);
  }
  if (reduce) { A.build = 1; A.open = 1; A.led = 1; }
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { if (es[0].isIntersecting) startIntro(); }, { threshold: 0.35 }).observe(cv);
  else { A.build = 1; A.open = 1; A.led = 1; }
  requestAnimationFrame(tick);
  // WebGL 3D: bo'limga yaqinlashganda yuklanadi (sahifa ochilishini sekinlatmaydi). Ishlamasa — zaxira chizma qoladi.
  const yukla = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let boshlandi = false;
  function gl() {
    if (boshlandi) return; boshlandi = true;
    yukla('/site/three-r128.min.js').then(() => yukla('/site/pergola3d.js')).then(() => {
      const c = document.createElement('canvas'); c.className = 'k-gl'; c.setAttribute('aria-hidden', 'true'); cv.after(c);
      try {
        const g = window.Pergola3D(c, S, A, C); g.olcham(); g.chiz();
        c.addEventListener('webglcontextlost', () => { G3 = null; c.remove(); root.querySelectorAll('.k-olcham').forEach((x) => x.remove()); btnI.hidden = true; C.ich = false; resize(); });
        G3 = g; window.__k3d = g; btnI.hidden = false; kick();
      } catch (e) { c.remove(); root.querySelectorAll('.k-olcham').forEach((x) => x.remove()); }
    }).catch(() => {});
  }
  if ('IntersectionObserver' in window) { const o = new IntersectionObserver((es) => { if (es[0].isIntersecting) { o.disconnect(); gl(); } }, { rootMargin: '500px' }), boshla = () => setTimeout(() => o.observe(cv), 300); if (document.readyState === 'complete') boshla(); else addEventListener('load', boshla); } else gl();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv.parentNode); else addEventListener('resize', resize);
  resize(); hisob();
  window.__tentartNarx = narx; // tekshiruv uchun
})();
