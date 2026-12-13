/* pergola.js — Pergola retsepti (bichim + aksessuar) va ERP kalkulyatori. Narx jadvali kodda emas, bazada. */
/* Tentart · Pergola retsepti (BFB 6413 tizimi, "Ishlab chiqarishsiz va montajsiz")
 * O'lchamdan bichim (profil kesimlari) va aksessuar sonini chiqaradi.
 * Manba: BFB OrderControl'dagi 9 ta haqiqiy konstruksiya (PRG-26098 … PRG-26132)
 * va pergola-rules javoblari (2026-12-14). Narx: BFB m² jadvali (0,5 m pog'ona, pastga yaxlitlanadi).
 *
 * Kirish (mm):  W — kenglik, E — chiqish, posts — ustunlar soni, H — ustun balandligi,
 *               dl/dr — tarnov chapda/o'ngda (sm), lamps — ko'ndalangdagi lampalar (har lampali ko'ndalangda),
 *               edge — lampaning ko'ndalang chetidan masofasi (sm), led — LED bormi
 */
(function (root) {
  const LAMP_W = 200;            // bitta lampa egallaydigan joy, mm
  const PITCH_MAX = 500;         // ko'ndalanglar orasidagi eng katta qadam, mm

  // relslar soni: kenglikka qarab (BFB qoidasi, 2026-12)
  function railsFor(W) {
    if (W <= 3500) return 2;
    if (W <= 6500) return 3;
    if (W <= 9000) return 4;
    if (W <= 12000) return 5;
    return null;                 // 12 m dan keng — bitta tizim bo'lmaydi
  }
  // kichik ko'ndalanglar soni: toq son, qadam ≤ 50 sm; qadam = (E − 200) / (n + 1)
  function smallFor(E) {
    let n = 3;
    while ((E - 200) / (n + 1) > PITCH_MAX) n += 2;
    return n;
  }
  const r3 = x => Math.round(x * 1000) / 1000;
  const m = mm => r3(mm / 1000);   // mm -> m

  function calc(o) {
    const W = +o.W, E = +o.E, posts = +o.posts || 0, H = +o.H || 0;
    const dl = (o.dl ?? 3) * 10, dr = (o.dr ?? 3) * 10;
    const R = o.rails || railsFor(W);
    const n = o.small || smallFor(E);
    const Wk = W - 30;                       // ko'ndalang uzunligi
    const L = (n + 1) / 2;                   // lampali ko'ndalanglar (har ikkinchisi)
    const k = o.lamps || 6;                  // ko'ndalangdagi lampalar
    const edge = (o.edge ?? 50) * 10;
    const led = o.led !== false;
    const step = r3((E - 200) / (n + 1) / 10);          // sm
    const drainLen = (o.drainLen || W) + dl + dr;       // 2 tizimda: W1+W2+60
    const gap = k > 1 ? (Wk - 2 * edge - LAMP_W * k) / (k - 1) + LAMP_W : 0; // lampalar markazi orasidagi
    const p = {};                                       // natija: kod -> {nomi, soni, uzunlik?, birlik}
    const add = (code, name, qty, len, unit = 'dona') => { if (qty) p[code] = { name, qty: r3(qty), len: len != null ? m(len) : null, unit }; };

    // PROFIL (bichim)
    add('6413', 'Ray 71x150', R, E - 200);
    add('5935', 'Tarnov 158x125', o.noDrain ? 0 : 1, drainLen);
    add('37025', 'Korob 30x150', R - 1, Math.round((W - 71 * R) / (R - 1)));
    add('5312', 'Motor trubasi', 1, W - 15);
    add('5410', 'Kat. koʻndalang', 2, Wk);
    add('37033', 'Kich. koʻndalang', n, Wk);
    add('6565', 'Ustun 100x100', posts, H - 40);
    // ko'ndalang shtapigi: lampasiz ko'ndalanglarga to'liq, lampalilarga bo'laklab
    const shtFull = (n - L) * Wk, shtPieces = led ? L * ((k - 1) * (gap - LAMP_W) + 2 * edge) : L * Wk;
    add('37034', 'Koʻndalang shtapigi (jami)', 1, shtFull + shtPieces, 'm');
    // MOTOR
    add('BFB-140', 'BFB MOTOR 140 NT', 1);
    add(o.pult || 'DD7700H', o.pultName || 'Pult BFB 1 kan.', 1);
    // YORITISH
    if (led) {
      add('PRG-108', 'LED chiroq (kompl.)', L * k, null, 'kompl.');
      add('PRG-113', 'Quvvat bloki', 1);
      add('MZ-803', 'Yoritish pulti', 1);
      add('PRG-116', 'Qizil kabel', 1, L * (Wk - LAMP_W * k), 'm');
      add('PRG-115', 'Qora kabel', 1, L * (Wk - LAMP_W * k), 'm');
      add('UZKABEL', 'Kabel 2/0,75', 1, E + 1600 + (posts ? 100 * posts : (dl + dr > 0 ? 200 : 0)), 'm');
    }
    add('PRG-105', 'Tishli tasma', 1, R * 2 * E, 'm');
    // PILIK
    add('PRG-103', 'Kabel piligi', 1, 2 * E + 200, 'm');
    add('PRG-102', 'Ray piligi', 1, 2 * (R - 1) * (E - 150), 'm');
    add('PRG-100', 'Koʻndalang piligi', 1, (n + 2) * (W + 100), 'm');
    add('PRG-104', 'Tarnov piligi', 1, drainLen, 'm');
    // MATO
    p['BLOCKOUT'] = { name: 'Branda', qty: r3((E + 500) / 1000 * W / 1000), len: null, unit: 'm²', size: `${m(E + 500)} × ${m(W)} m` };
    // METALL
    add('PRG-53', '6413 ray ulash plastinasi (teshiksiz)', 1);
    add('PRG-52', '6413 ray ulash plastinasi (teshikli)', 2 * R - 1);
    add('PRG-49', '6413 ray osma plastinasi', R);
    add('PRG-50', 'Ray mahkamlash plastinasi', R);
    add('PRG-55', '5935 tarnov yon zaglushkasi Oʻ/Ch', o.noDrain ? 0 : 2);
    add('PRG-69', 'Korob burchagi', 2 * (R - 1));
    add('PRG-82', '6413 ray zaglushkasi', R);
    add('PRG-83', '6565 ustun kosachasi', posts);
    add('PRG-60', '6565 ustun yuqori plastinasi', posts);
    add('PRG-54', '5935 tarnov va ray burchagi', 2 * R);
    // PLASTIK
    add('PRG-79', 'Old taranglagich', R);
    add('PRG-11', 'Kich. koʻndalang qopqogʻi', 2 * n);
    add('PRG-10', 'Kat. koʻndalang qopqogʻi', 4);
    add('PRG-14', 'Kat. koʻndalang tiqini', 2 * R);
    add('PRG-01', 'Orqa korpus (kompl.)', R, null, 'kompl.');
    add('PRG-02', 'Orqa tishli gʻildirak', R);
    add('PRG-03', 'Stoper', R);
    add('PRG-04', 'Oldingi taranglash ponasi (kompl.)', R, null, 'kompl.');
    add('PRG-05', 'Kichik podshipnik korpusi (kompl.)', R, null, 'kompl.');
    add('PRG-15', 'Tishli tasma mahkamlagichi', R);
    add('PRG-16', 'Katta rolik', R);
    add('PRG-17', 'Kichik rolik', n * R);
    add('PRG-08', 'Motor qopqogʻi', 1);
    add('PRG-151', 'Motor toretsi PVX orqa', 1);
    add('PRG-09', 'PVX tarnov voronkasi', o.noDrain ? 0 : (posts || (o.twoSys ? 1 : 0)));
    add('PRG-117', 'Kat. podshipnik', 2 * R);
    add('PRG-119', 'Kich. podshipnik', 2 * R);
    add('PRG-12', 'Branda taranglash plastigi', 2 * n + 4);
    // AKSESSUAR
    add('PRG-26', 'Motor toretsi univ. old', 1);
    add('PRG-51', 'Motor mahkamlash plastinasi', 1);
    // MAHKAMLASH
    add('PRG-145', 'Bolt 19', 2 * R);
    add('PRG-143', 'Bolt 13', 3 * R);
    add('PRG-144', 'Vint 10', 2 * R);
    add('PRG-149', 'Gayka 19', 2 * R);
    add('PRG-147', 'Gayka 13', R * (n + 2) + 4);
    add('PRG-146', 'Gayka 10', 2 * R);
    add('PRG-140', 'Bolt salaska', 16 * R - 4 + 4 * posts);
    add('PRG-148', 'Gayka salaska', 16 * R - 4 + 4 * posts);
    add('PRG-157', 'Parmali samorez', 0.25 * (R - 1), null, 'kg');
    add('PRG-150', 'Yarim doira shurup', 5 * R);
    add('PRG-153', 'Kallakli samorez', 0.25 * (R - 1), null, 'kg');
    add('PRG-152', 'Samorez taranglagich', 2 * n + 4);
    add('PRG-156', 'Samorez medved', 4 * posts);
    add('PRG-154', 'Kosacha uchun samorez', 4 * posts);
    add('PRG-142', 'Motor bolti', 2);
    add('PRG-155', 'Shayba', 2 * R);
    // ULAGICHLAR: profil omborda 7,5 m dan uzun bo'lmaydi
    if (drainLen > 7500 && !o.noDrain) add('6536', '5935 tarnov ulagichi', 1, 300);
    if (W - 15 > 7500) add('37100', 'Motor quvuri ulagichi', 1, 300);
    if (Wk > 7500) { add('5478', 'Kat. koʻndalang ulagichi', 2, 300); add('5477', 'Kich. koʻndalang ulagichi', n, 300); }

    const warn = [];
    if (!R) warn.push('Kenglik 12 m dan katta — 2 tizimga boʻling');
    if (posts >= 2 && (W - 300) / (posts - 1) < 2000) warn.push(`Ustunlar orasi ${Math.round((W - 300) / (posts - 1))} mm — 2000 dan kam`);
    return { R, n, L, k, step, area: r3(W * E / 1e6), parts: p, warn };
  }

  // BFB m² narx jadvali (Ishlab chiqarishsiz va montajsiz), $/m²; satr = chiqish, ustun = kenglik
  // Montajsiz ishlab chiqarish = +10 $, Ishlab chiqarish va montaj = +25 $ (jadval bo'yicha tekshirilgan)
  // Jadval Supabase'da: bfb_narx_jadval (id='pergola_6413'), RLS — faqat Owner va Menejer o'qiydi
  function m2Price(grid, Wm, Em, work = 'plain') {
    const fl = (v, arr) => { let r = arr[0]; for (const a of arr) if (v + 1e-9 >= a) r = a; return r; };
    const w = fl(Wm, grid.w), e = fl(Em, grid.e);
    const base = grid.p[grid.e.indexOf(e)][grid.w.indexOf(w)];
    return base + ({ plain: 0, make: 10, mount: 25 }[work] || 0);
  }
  const api = { calc, railsFor, smallFor, m2Price };
  if (typeof module !== 'undefined') module.exports = api; else root.PergolaRetsept = api;
})(this);

/* ===== ERP: "Narxlar → Pergola kalk." bo'limi =====
 * Narx jadvali bazadan olinadi (RLS: Owner/Menejer). Boshqa rollar faqat bichim va aksessuarlarni ko'radi.
 */
(function () {
  const PROFIL = ['6413', '5935', '37025', '5312', '5410', '37033', '37034', '6565', '6536', '37100', '5478', '5477', 'BLOCKOUT'];
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = (x, d = 2) => (+x).toLocaleString('ru-RU', { maximumFractionDigits: d }).replace(/ /g, ' ');
  let grid = null, gridTried = false, tab = 'bichim', last = null;

  async function loadGrid() {
    if (gridTried) return; gridTried = true;
    try {
      const { data } = await db.from('bfb_narx_jadval').select('data').eq('id', 'pergola_6413').maybeSingle();
      grid = data ? data.data : null;
    } catch (e) { grid = null; }
  }
  const v = id => +($(id)?.value || 0);

  function run() {
    if (!$('pk-W')) return;
    const two = $('pk-tz').value === '2', W = v('pk-W'), E = v('pk-E');
    const o = { W, E, posts: v('pk-posts'), H: v('pk-H'), dl: v('pk-dl'), dr: v('pk-dr'), led: $('pk-led').value === '1', lamps: v('pk-lamps') };
    if (two) { o.drainLen = 2 * W + 60; o.twoSys = true; }
    if (!W || !E) return;
    const r = PergolaRetsept.calc(o), sys = two ? 2 : 1, area = r.area * sys;
    let html = '';
    if (grid) {
      const m2 = PergolaRetsept.m2Price(grid, W / 1000, E / 1000, $('pk-work').value);
      const bfb = Math.round(area * m2), mont = area * v('pk-mont'), total = Math.round((bfb + mont) * (1 + v('pk-mk') / 100));
      const rate = (typeof getRate === 'function') ? getRate() : 12500;
      html = [['$' + f(m2), 'BFB, 1 m²'], [f(area) + ' m²', 'Maydon'], ['$' + f(bfb, 0), 'BFB tannarxi'], ['$' + f(total, 0), 'Mijozga narx'], [f(Math.round(total * rate / 1000) * 1000, 0), "so'mda"]]
        .map(([a, b]) => `<div class="pk-k"><b>${a}</b><span>${b}</span></div>`).join('');
    } else {
      html = `<div class="pk-k"><b>${f(area)} m²</b><span>Maydon</span></div><div class="pk-k" style="grid-column:span 3"><span>Narx faqat Owner va Menejerga koʻrinadi</span></div>`;
    }
    $('pk-price').innerHTML = html;
    const w = [...r.warn]; if (W > 12000) w.push('12 m dan keng — 2 tizimga boʻling'); if (E > 8500) w.push('Chiqish 8,5 m dan katta — jadvaldan tashqari');
    $('pk-warn').innerHTML = w.map(x => `<div class="pk-w">⚠ ${esc(x)}</div>`).join('');
    $('pk-chips').innerHTML = [`Rels: ${r.R}`, `Kichik koʻndalang: ${r.n}`, `Qadam: ${f(r.step, 1)} sm`, `Lampali koʻndalang: ${o.led ? r.L : 0}`].map(x => `<span>${x}</span>`).join('');
    last = { r, sys, two }; draw();
  }

  function draw() {
    if (!last) return;
    const { r, sys, two } = last;
    const rows = Object.entries(r.parts).filter(([c]) => tab === 'bichim' ? PROFIL.includes(c) : !PROFIL.includes(c))
      .sort((a, b) => tab === 'bichim' ? PROFIL.indexOf(a[0]) - PROFIL.indexOf(b[0]) : 0);
    const shared = c => two && ['5935', '6536', 'PRG-55', 'PRG-104'].includes(c);
    $('pk-list').innerHTML = `<table class="tbl"><thead><tr><th></th><th>Nomi</th><th>Artikul</th><th style="text-align:right">${two ? '1 tizimga' : 'Soni'}</th><th style="text-align:right">Jami</th></tr></thead><tbody>${rows.map(([c, p]) => {
      const per = p.size ? p.size + ' = ' + f(p.qty, 3) + ' m²' : p.unit === 'm' ? f(p.len, 3) + ' m' : p.len != null ? `${f(p.qty)} × ${f(p.len, 3)} m` : `${f(p.qty)} ${p.unit}`;
      const k = shared(c) ? 1 : sys;
      const tot = p.size ? f(p.qty * k, 3) + ' m²' : p.unit === 'm' ? f(p.len * k, 3) + ' m' : `${f(p.qty * k)} ${p.unit}`;
      return `<tr><td class="pk-im"><img src="/img/prg/${encodeURIComponent(c)}.webp" alt="" loading="lazy" onerror="this.remove()"></td><td>${esc(p.name)}</td><td>${esc(c)}</td><td style="text-align:right;white-space:nowrap">${per}</td><td style="text-align:right;white-space:nowrap">${tot}</td></tr>`;
    }).join('')}</tbody></table>`;
  }

  function mount() {
    const box = $('narx-pkalk');
    if (!box || box.dataset.ready) return;
    box.dataset.ready = '1';
    const inp = (id, label, val, extra = '') => `<div><label class="fl" for="${id}">${label}</label><input class="fi" id="${id}" type="number" value="${val}" ${extra}></div>`;
    box.innerHTML = `
<style>
.pk-grid{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:16px}
@media(max-width:860px){.pk-grid{grid-template-columns:minmax(0,1fr)}}
.pk-form{padding:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px}.pk-form .full{grid-column:1/-1}
.pk-price{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;background:#1A1A1A;color:#F5F0E8;border-radius:var(--r2);padding:14px}
.pk-k b{display:block;font-size:24px;color:var(--gold);line-height:1.1}.pk-k span{font-size:12px;color:#cfc6b6}
.pk-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.pk-chips span{background:var(--bg3);border:1px solid var(--border);border-radius:20px;padding:3px 10px;font-size:12px}
.pk-w{color:#b3261e;font-weight:600;font-size:13px;margin-top:8px}
.pk-im{width:56px;padding:4px!important}.pk-im img{width:48px;height:48px;object-fit:contain;background:#fff;border-radius:6px;display:block}
</style>
<div class="pk-grid">
 <div class="tw"><div class="th-bar"><div class="th-title">Pergola kalkulyatori · BFB 6413</div></div>
  <div class="pk-form">
   <div class="full"><label class="fl" for="pk-tz">Tizim</label><select class="fi" id="pk-tz"><option value="1">1 tizim</option><option value="2">2 tizim, yagona (umumiy tarnov)</option></select></div>
   ${inp('pk-W', 'Kenglik, mm', 6000)}${inp('pk-E', 'Chiqish, mm', 4500)}
   ${inp('pk-posts', 'Ustunlar (1 tizimga)', 2, 'min="0"')}${inp('pk-H', 'Ustun balandligi, mm', 2800)}
   ${inp('pk-dl', 'Tarnov chapda, sm', 3)}${inp('pk-dr', 'Tarnov oʻngda, sm', 3)}
   <div><label class="fl" for="pk-led">LED</label><select class="fi" id="pk-led"><option value="1">Bor</option><option value="0">Yoʻq</option></select></div>
   ${inp('pk-lamps', 'Lampa (1 koʻndalangda)', 8, 'min="2"')}
   <div class="full pk-own"><label class="fl" for="pk-work">Ish turi (BFB jadvali)</label><select class="fi" id="pk-work"><option value="plain">Ishlab chiqarishsiz va montajsiz</option><option value="make">Montajsiz ishlab chiqarish (+10 $/m²)</option><option value="mount">Ishlab chiqarish va montaj (+25 $/m²)</option></select></div>
   <div class="pk-own">${inp('pk-mk', 'Ustama, %', 30).replace(/^<div>|<\/div>$/g, '')}</div><div class="pk-own">${inp('pk-mont', 'Montaj, $/m²', 0).replace(/^<div>|<\/div>$/g, '')}</div>
   <div class="full" style="font-size:12px;color:var(--text3)">BFB narxi: oʻlcham 0,5 m pogʻonaga pastga yaxlitlanib jadvaldan olinadi. Retsept BFB'dagi 9 ta buyurtma bilan tekshirilgan.</div>
  </div></div>
 <div>
  <div class="pk-price" id="pk-price"></div><div id="pk-warn"></div><div class="pk-chips" id="pk-chips"></div>
  <div class="tabs" id="pk-tabs"><div class="tab on" data-t="bichim">Bichim (sex)</div><div class="tab" data-t="aks">Aksessuarlar</div></div>
  <div class="tw" style="overflow-x:auto" id="pk-list"></div>
 </div>
</div>`;
    box.querySelectorAll('input,select').forEach(e => e.addEventListener('input', run));
    box.querySelectorAll('#pk-tabs .tab').forEach(t => t.addEventListener('click', () => {
      tab = t.dataset.t; box.querySelectorAll('#pk-tabs .tab').forEach(x => x.classList.toggle('on', x === t)); draw();
    }));
    loadGrid().then(() => { if (!grid) box.querySelectorAll('.pk-own').forEach(e => e.style.display = 'none'); run(); });
  }
  window.pergolaKalkMount = mount;
})();
