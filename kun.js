/* Tentart ERP — "Mening kunim": ishni boshlash/tugatish, vazifa, unutilgan kunni so'rash; rahbarga jamoa ko'rinishi.
   Ma'lumot faqat rpc orqali (kun_*). Vaqtni server qo'yadi, telefon soati ishlatilmaydi. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (ic, t, s) => (typeof notif === 'function' ? notif(ic, t, s) : null);
  const TZ = { timeZone: 'Asia/Tashkent' };
  const soat = (s) => (s ? new Date(s).toLocaleTimeString('ru-RU', { ...TZ, hour: '2-digit', minute: '2-digit' }) : '—');
  const kunNom = (s) => { const [, m, d] = String(s).split('-'); return d + '.' + m; };
  const kechaD = (b) => { const d = new Date(b + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  const davom = (a, b) => { const m = Math.max(0, Math.round((new Date(b || Date.now()) - new Date(a)) / 60000)); return Math.floor(m / 60) + ' soat ' + (m % 60) + ' daq'; };
  const HOLAT = { davom: 'Davom etyapti', tugadi: 'Tugadi', toxtadi: 'To\'xtab qoldi' };
  const KLIT = 'tentart_kun_qoralama';
  let D = null, sana = null, band = false, oyna = '';

  const css = document.createElement('style');
  css.textContent = `
  #page-kun .kun-bosh{background:var(--ink);color:#F5F0E8;border-radius:var(--r);padding:24px;margin-bottom:16px}
  #page-kun .kun-bosh h2{font-size:34px;line-height:1.1;margin:4px 0 6px}
  #page-kun .kun-bosh p{color:#C9C0B0;font-size:15px;line-height:1.5}
  #page-kun .kun-katta{width:100%;min-height:64px;margin-top:18px;border:none;border-radius:14px;background:var(--gold);color:var(--ink);font-size:19px;font-weight:800}
  #page-kun .kun-katta:disabled{opacity:.6}
  #page-kun .kun-katta:focus-visible,#page-kun button:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}
  #page-kun .kun-link{background:none;border:none;color:inherit;text-decoration:underline;text-underline-offset:3px;font-size:14px;min-height:44px;padding:0;margin-top:8px}
  #page-kun .panel{margin-bottom:16px;padding:20px}
  #page-kun .kun-q{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--border)}
  #page-kun .kun-q:first-child{border-top:none}
  #page-kun .kun-q>div{min-width:0;overflow-wrap:anywhere}
  #page-kun .kun-hol{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  #page-kun .kun-hol label{display:flex;align-items:center;justify-content:center;text-align:center;min-height:48px;border:1px solid var(--border2);border-radius:var(--r2);background:#fff;font-size:14px;font-weight:600;cursor:pointer;padding:6px}
  #page-kun .kun-hol input{position:absolute;opacity:0;pointer-events:none}
  #page-kun .kun-hol label:has(input:checked){background:var(--ink);color:#F5F0E8;border-color:var(--ink)}
  #page-kun .kun-hol label:has(input:focus-visible){outline:3px solid var(--accent2)}
  #page-kun #kun-f{scroll-margin-top:84px}
  #page-kun textarea.fi{padding:12px 14px;min-height:88px;resize:vertical}
  #page-kun .fi{font-size:16px}
  #page-kun .kun-14{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
  #page-kun .kun-14 div{border-radius:10px;padding:8px 2px;text-align:center;font-size:12px;background:var(--bg3);color:var(--text2)}
  #page-kun .kun-14 .k{background:var(--green);color:#fff}#page-kun .kun-14 .o{background:#F3E2C4;color:#6B3F0A}
  #page-kun .tag{display:inline-block}
  #page-kun .t-k{background:#DDEBE1;color:var(--green)}#page-kun .t-o{background:#F3E2C4;color:#6B3F0A}#page-kun .t-x{background:#F4E1DC;color:var(--danger)}#page-kun .t-i{background:var(--bg4);color:var(--text2)}
  #page-kun .kun-tan{display:flex;flex-wrap:wrap;gap:8px}
  #page-kun .kun-tan label{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid var(--border2);border-radius:99px;background:#fff;font-size:14px;cursor:pointer}
  #page-kun .kun-tan input{width:18px;height:18px;accent-color:var(--ink)}`;
  document.head.appendChild(css);

  const yopiq = (k) => !!k && (!!k.tugatdi || k.tasdiq === 'ha');
  const qoralama = () => { try { return JSON.parse(localStorage.getItem(KLIT) || '{}'); } catch (e) { return {}; } };

  // Rolga qarab: bugun ERP'da nima qolgan (hozircha faqat eslatma, kunni to'xtatmaydi)
  function belgi() {
    const b = D.belgi; if (!b) return '';
    const kun = (s) => (s ? kunNom(s) : 'hali yo\'q');
    const R = {
      Operator: ['Telefon qoldirgan, hali bog\'lanilmagan', b.n + ' ta', b.n === 0, 'voronka', 'Voronka'],
      Zamershik: ['Zamer bosqichida · KP javobini kutyapti', b.n + ' · ' + b.kp, b.n === 0, 'voronka', 'Voronka'],
      Menejer: ['Bugungi prixod-rasxod yozuvi (oxirgisi: ' + kun(b.oxirgi) + ')', b.n + ' ta', b.n > 0, '/rasxod', 'Daftar'],
      Kassir: ['Bugungi pul harakati (oxirgisi: ' + kun(b.oxirgi) + ')', b.n + ' ta', b.n > 0, 'ph', 'Ochish'],
    }[D.rol];
    if (!R) return '';
    return `<div class="panel"><div class="kun-q"><div><b>${esc(R[1])}</b> <span class="tag ${R[2] ? 't-k' : 't-o'}">${R[2] ? 'JOYIDA' : 'QARANG'}</span><div class="muted" style="font-size:14px;margin-top:4px">${esc(R[0])}</div></div><button class="btn btn-g" data-ot="${esc(R[3])}">${esc(R[4])}</button></div></div>`;
  }

  function mening() {
    const k = D.kun, ke = D.kecha, usta = D.rol === 'Usta';
    // tundan keyin (05:00 gacha) kechagi ochiq kun yopiladi
    const tun = Number(new Date().toLocaleString('en-US', { ...TZ, hour: 'numeric', hourCycle: 'h23' })) < 5;
    const A = tun && ke && ke.boshladi && !ke.tugatdi && !ke.tasdiq && !(k && k.boshladi) ? ke : k;
    let h = '<section class="kun-bosh">';
    if (A && A.tugatdi) h += `<p>Bugungi kun yopildi</p><h2>${soat(A.boshladi)} – ${soat(A.tugatdi)}</h2><p>${davom(A.boshladi, A.tugatdi)}${A.obyekt ? ' · ' + esc(A.obyekt) : ''}</p>`;
    else if (A && A.boshladi) h += `<p>${A === ke ? 'Kechagi ish davom etyapti' : 'Ish boshlangan'}</p><h2>${soat(A.boshladi)} dan beri</h2><p>${davom(A.boshladi)} bo'ldi. Ketishdan oldin kunni yoping.</p>
        ${oyna === 'tugat' ? '' : '<button class="kun-katta" data-a="ochiq">Ishni tugatdim</button>'}`;
    else if (k && k.tasdiq === 'ha') h += '<p>Bugungi kun</p><h2>Rahbar tasdiqladi</h2><p>Kuningiz hisobga olindi.</p>';
    else h += `<p>${esc(kunNom(D.bugun))}</p><h2>Ish kuni hali boshlanmagan</h2><p>Ishga kelgan zahoti bosing. Vaqt o'zi yoziladi.</p>
        <button class="kun-katta" data-a="boshla">Ishni boshladim</button>`;
    h += '</section>';

    if (oyna === 'tugat' && A && A.boshladi && !A.tugatdi) {
      const q = qoralama();
      h += `<form class="panel qf" id="kun-f"><h3 style="font-size:26px">Bugun nima qildingiz?</h3>
        <div><label class="fl" for="kf-ob">Obyekt${usta ? '' : ' (ixtiyoriy)'}</label><input class="fi" id="kf-ob" list="kf-dl" maxlength="120" autocomplete="off" value="${esc(q.ob)}" placeholder="Tanlang yoki yozing"><datalist id="kf-dl">${D.obyekt.map((o) => `<option value="${esc(o)}">`).join('')}</datalist></div>
        ${usta ? `<div><span class="fl">Ish holati</span><div class="kun-hol" role="radiogroup" aria-label="Ish holati">${Object.keys(HOLAT).map((x) => `<label><input type="radio" name="kf-h" value="${x}"${q.h === x ? ' checked' : ''}>${esc(HOLAT[x])}</label>`).join('')}</div></div>` : ''}
        <div><label class="fl" for="kf-ish">Qilingan ish</label><textarea class="fi" id="kf-ish" maxlength="1000" placeholder="${usta ? 'Masalan: 2 ta ray qo\'yildi' : 'Masalan: 6 ta mijozga qo\'ng\'iroq, 1 ta zamer'}">${esc(q.ish)}</textarea></div>
        ${usta ? `<div><label class="fl" for="kf-kv">Necha m² (bo'lsa)</label><input class="fi" id="kf-kv" inputmode="decimal" value="${esc(q.kv)}"></div>` : ''}
        <div><label class="fl" for="kf-mu">Muammo (bo'lsa)</label><input class="fi" id="kf-mu" maxlength="500" value="${esc(q.mu)}" placeholder="Masalan: profil yetmadi"></div>
        <button type="submit" class="bp" style="min-height:56px;font-size:17px">Kunni yopish</button><button type="button" class="btn btn-g" data-a="yop">Orqaga</button></form>`;
    }

    // unutilgan kun
    const S = [];
    if (!yopiq(k) && !(A === k && k && k.boshladi)) S.push([D.bugun, k, 'Bugun']);
    if (!yopiq(ke) && !(A === ke)) S.push([kechaD(D.bugun), ke, 'Kecha']);
    const sor = S.map(([s, r, nom]) => {
      if (r && r.tasdiq === 'yoq') return `<div class="kun-q"><div>${nom}: rahbar tasdiqlamadi</div><span class="tag t-x">YO'Q</span></div>`;
      if (r && r.sorov) return `<div class="kun-q"><div>${nom}: so'rov yuborildi<div class="muted" style="font-size:14px">${esc(r.sorov)}</div></div><span class="tag t-o">KUTILYAPTI</span></div>`;
      if (nom === 'Bugun' && !(r && r.boshladi)) return '';
      if (oyna === 'sora' + s) return `<form class="qf" data-sora="${s}" style="padding:12px 0"><label class="fl" for="kf-sab">${nom} (${kunNom(s)}) nega yopilmadi?</label><input class="fi" id="kf-sab" maxlength="300" placeholder="Masalan: telefon o'chib qoldi" required><button type="submit" class="btn btn-a" style="min-height:48px">Rahbarga yuborish</button></form>`;
      return `<div class="kun-q"><div>${nom} (${kunNom(s)}) ${r && r.boshladi ? 'yopilmay qolgan' : 'yozilmagan'}<div class="muted" style="font-size:14px">Ishlagan bo'lsangiz, rahbardan tasdiq so'rang.</div></div><button class="btn btn-g" data-sorov="${s}">So'rash</button></div>`;
    }).join('');
    if (sor) h += `<div class="panel" style="gap:0">${sor}</div>`;

    h += belgi();
    h += `<div class="panel" style="gap:8px"><div class="panel-h"><h3>Vazifalarim</h3><span class="muted">${D.vazifa.length} ta ochiq</span></div><div>${D.vazifa.length ? D.vazifa.map((v) => `<div class="kun-q"><div style="white-space:pre-line">${esc(v.matn)}${v.muddat ? `<div class="muted" style="font-size:14px">Muddat: ${esc(v.muddat)}</div>` : ''}</div><button class="btn btn-a" data-bajar="${Number(v.id)}">Bajardim</button></div>`).join('') : '<div class="muted">Ochiq vazifa yo\'q.</div>'}</div></div>`;

    const T = {}; D.tarix.forEach((r) => { T[r.sana] = r; });
    let ds = '', s = D.bugun; const kunlar = [];
    for (let i = 0; i < 14; i++) { kunlar.unshift(s); s = kechaD(s); }
    ds = kunlar.map((x) => { const r = T[x], y = yopiq(r); return `<div class="${y ? 'k' : r ? 'o' : ''}" aria-label="${kunNom(x)}: ${y ? 'yopilgan' : r ? 'ochiq' : 'yozilmagan'}">${kunNom(x)}<br>${y ? '✓' : r ? '…' : '–'}</div>`; }).join('');
    h += `<div class="panel"><div class="panel-h"><h3>Oxirgi 14 kun</h3><span class="muted">${D.tarix.filter(yopiq).length} kun yopilgan</span></div><div class="kun-14">${ds}</div></div>`;
    return h;
  }

  function jamoa() {
    const J = D.jamoa || [], ega = D.rol === 'Owner', ber = J.filter((x) => x.rahbar);
    const kel = J.filter((x) => x.boshladi || x.tasdiq === 'ha').length, yop = J.filter(yopiq).length;
    let h = '';
    if ((D.sorovlar || []).length) h += `<div class="panel" style="gap:0;border-color:var(--gold)"><h3 style="font-size:26px">Tasdiq kutyapti</h3>${D.sorovlar.map((q) => `<div class="kun-q" style="flex-wrap:wrap"><div><b>${esc(q.ism)}</b> · ${kunNom(q.sana)}${q.boshladi ? ' · ' + soat(q.boshladi) + ' da boshlagan' : ''}<div class="muted">${esc(q.sorov)}</div></div><div style="display:flex;gap:8px"><button class="btn btn-a" data-tas="1" data-kim="${esc(q.id)}" data-s="${esc(q.sana)}">Ishlagan</button><button class="btn btn-danger" data-tas="0" data-kim="${esc(q.id)}" data-s="${esc(q.sana)}">Yo'q</button></div></div>`).join('')}</div>`;
    let bolim = '';
    h += `<div class="panel" style="gap:12px"><div class="panel-h"><div><h3>Jamoa kuni</h3><div class="muted">${kel} / ${J.length} boshladi · ${yop} yopdi</div></div><div><label class="fl" for="kun-s">Sana</label><input class="fi" type="date" id="kun-s" max="${esc(D.bugun)}" value="${esc(D.sana)}"></div></div><div>${J.length ? J.map((x) => {
      const b = x.bolim !== bolim ? `<div style="font-size:12px;font-weight:800;letter-spacing:.08em;color:var(--accent2);padding:16px 0 4px;text-transform:uppercase">${esc(bolim = x.bolim)}</div>` : '';
      const t = yopiq(x) ? ['t-k', 'YOPDI'] : x.sorov && !x.tasdiq ? ['t-o', 'SO\'ROV'] : x.boshladi ? ['t-o', D.sana === D.bugun ? 'ISHDA' : 'YOPMAGAN'] : ['t-x', 'YO\'Q'];
      return b + `<div class="kun-q" style="align-items:flex-start"><div><b>${esc(x.ism)}</b> <span class="muted" style="font-size:14px">${x.boshladi ? soat(x.boshladi) + ' – ' + (x.tugatdi ? soat(x.tugatdi) : '…') : ''}</span>
        ${x.ish ? `<div style="font-size:14px">${esc([x.obyekt, HOLAT[x.holat], x.kv ? x.kv + ' m²' : ''].filter(Boolean).join(' · '))}${x.obyekt || x.holat ? '<br>' : ''}${esc(x.ish)}</div>` : ''}${x.muammo ? `<div style="font-size:14px;color:var(--danger)">Muammo: ${esc(x.muammo)}</div>` : ''}
        <div class="muted" style="font-size:13px">Shu oyda ${Number(x.oy)} kun${Number(x.ochiq) ? ' · ' + Number(x.ochiq) + ' ta ochiq vazifa' : ''}</div></div><span class="tag ${t[0]}">${t[1]}</span></div>`;
    }).join('') : '<div class="muted">Xodim topilmadi.</div>'}</div></div>`;
    if (ber.length) h += `<form class="panel qf" id="kun-v"><h3 style="font-size:26px">Vazifa berish</h3><div><span class="fl">Kimga</span><div class="kun-tan">${ber.map((x) => `<label><input type="checkbox" name="kv-k" value="${esc(x.id)}">${esc(x.ism)}</label>`).join('')}</div></div>
      <div><label class="fl" for="kv-m">Vazifa</label><textarea class="fi" id="kv-m" maxlength="1000"></textarea></div><div><label class="fl" for="kv-d">Muddat (ixtiyoriy)</label><input class="fi" type="date" id="kv-d" min="${esc(D.bugun)}"></div><button type="submit" class="bp">Berish</button></form>`;
    return ega ? h : `<h2 style="font-size:30px;margin:28px 0 14px">Jamoam</h2>` + h;
  }

  function chiz() { $('kun-body').innerHTML = '<div style="max-width:760px;margin:0 auto">' + (D.rol === 'Owner' ? '' : mening()) + (D.jamoa ? jamoa() : '') + '</div>'; }

  async function yukla() {
    const { data, error } = await db.rpc('kun_mening', { p_sana: sana });
    if (error) { $('kun-body').innerHTML = `<div class="empty"><div class="empty-t">Yuklanmadi</div><p>${esc(error.message)}</p><button class="btn btn-a" data-a="qayta" style="margin-top:14px">Qayta urinish</button></div>`; return; }
    D = data; chiz();
  }
  async function amal(fn, arg, ok) {
    if (band) return false; band = true;
    try {
      const { error } = await db.rpc(fn, arg);
      if (error) throw error;
      toast('✅', ok, ''); return true;
    } catch (e) {
      toast('⚠️', 'Saqlanmadi', /fetch|network/i.test(e.message || '') ? 'Internet yo\'q. Ulangach qayta bosing.' : e.message); return false;
    } finally { band = false; }
  }
  const saqlaQ = () => { try { localStorage.setItem(KLIT, JSON.stringify({ ob: $('kf-ob')?.value, ish: $('kf-ish')?.value, kv: $('kf-kv')?.value, mu: $('kf-mu')?.value, h: document.querySelector('[name=kf-h]:checked')?.value })); } catch (e) { /* xotira yopiq */ } };

  function bog() {
    const el = $('kun-body');
    el.addEventListener('input', (e) => { if (e.target.closest('#kun-f')) saqlaQ(); });
    el.addEventListener('change', (e) => { if (e.target.id === 'kun-s' && e.target.value) { sana = e.target.value === D.bugun ? null : e.target.value; yukla(); } });
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b || b.type === 'submit' && b.form) return;
      const d = b.dataset;
      if (d.a === 'qayta') return yukla();
      if (d.a === 'ochiq') { oyna = 'tugat'; chiz(); $('kun-f')?.scrollIntoView({ block: 'start' }); return; }
      if (d.a === 'yop') { oyna = ''; return chiz(); }
      if (d.sorov) { oyna = 'sora' + d.sorov; chiz(); $('kf-sab')?.focus(); return; }
      if (d.ot) { if (d.ot[0] === '/') location.href = d.ot; else goPage(d.ot); return; }
      b.disabled = true;
      let ok = false;
      if (d.a === 'boshla') ok = await amal('kun_boshla', {}, 'Ish boshlandi');
      else if (d.bajar) ok = await amal('kun_vazifa_bajardim', { p_id: Number(d.bajar) }, 'Vazifa bajarildi');
      else if (d.tas) ok = await amal('kun_tasdiq', { p_kim: d.kim, p_sana: d.s, p_ha: d.tas === '1' }, d.tas === '1' ? 'Kun yozildi' : 'Rad etildi');
      b.disabled = false;
      if (ok) yukla();
    });
    el.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target, b = f.querySelector('[type=submit]'); let ok = false;
      if (f.id === 'kun-f') {
        const usta = D.rol === 'Usta', ob = $('kf-ob').value.trim(), ish = $('kf-ish').value.trim(), h = document.querySelector('[name=kf-h]:checked')?.value || null;
        const kvs = ($('kf-kv')?.value || '').replace(',', '.').trim(), kv = kvs ? Number(kvs) : null;
        if (usta && !ob) return toast('⚠️', 'Obyektni yozing', '');
        if (usta && !h) return toast('⚠️', 'Ish holatini tanlang', '');
        if (!ish) return toast('⚠️', 'Nima qilganingizni yozing', '');
        if (kv !== null && !(kv >= 0 && kv < 10000)) return toast('⚠️', 'm² raqam bo\'lsin', '');
        b.disabled = true;
        ok = await amal('kun_tugat', { p_ish: ish, p_obyekt: ob, p_holat: h, p_kv: kv, p_muammo: $('kf-mu').value }, 'Kun yopildi');
        if (ok) { try { localStorage.removeItem(KLIT); } catch (x) { /* */ } }
      } else if (f.id === 'kun-v') {
        const k = [...f.querySelectorAll('[name=kv-k]:checked')].map((x) => x.value), m = $('kv-m').value.trim();
        if (!k.length) return toast('⚠️', 'Kimga ekanini tanlang', '');
        if (!m) return toast('⚠️', 'Vazifani yozing', '');
        b.disabled = true;
        ok = await amal('kun_vazifa_ber', { p_matn: m, p_kimga: k, p_muddat: $('kv-d').value || null }, 'Vazifa berildi');
      } else if (f.dataset.sora) { b.disabled = true; ok = await amal('kun_sora', { p_sana: f.dataset.sora, p_sabab: $('kf-sab').value }, 'So\'rov yuborildi'); }
      b.disabled = false;
      if (ok) { oyna = ''; yukla(); }
    });
    // telefonda qaytib ochilganda yangilanadi (yozayotgan bo'lsa tegmaydi)
    document.addEventListener('visibilitychange', () => { if (!document.hidden && $('page-kun').classList.contains('on') && !oyna && !$('kv-m')?.value) yukla(); });
  }
  let bor = false;
  window.kunRenderPage = function (p) { if (p !== 'kun') return; if (!bor) { bor = true; bog(); } yukla(); };
})();
