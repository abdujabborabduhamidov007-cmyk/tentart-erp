/* Tentart ERP — "Mijozlar": operator CRM'i. Lid va qo'ng'iroqlar bitta ro'yxatda, har raqamga natija.
   Ma'lumot faqat rpc orqali: crm_royxat, crm_natija, crm_tarix, crm_yozuv (bazada Owner/Operator tekshiriladi).
   Operatorning shaxsiy raqamlari ("boshqa") rahbarga berilmaydi, faqat soni. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (ic, t, s) => (typeof notif === 'function' ? notif(ic, t, s) : null);
  const TZ = { timeZone: 'Asia/Tashkent' };
  const vaqt = (s) => (s ? new Date(s).toLocaleString('ru-RU', { ...TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '') : '');
  const kun = (s) => { const [, m, d] = String(s).slice(0, 10).split('-'); return d + '.' + m; };
  const qosh = (b, n) => { const d = new Date(b + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const daq = (n) => Math.floor((n || 0) / 60) + ':' + String((n || 0) % 60).padStart(2, '0');
  const NAT = { z: ['Zamer kelishildi', 't-k'], o: ['O\'ylab ko\'radi', 't-o'], j: ['Javob bermadi', 't-i'], r: ['Rad etdi', 't-x'], x: ['Mijoz emas', 't-i'] };
  const GUR = { qayta: ['Bugun qayta qo\'ng\'iroq', 'Va\'da qilingan kun keldi'], yangi: ['Telefon qoldirganlar', 'Hali natija yozilmagan'], qongiroq: ['Qo\'ng\'iroq bo\'lgan, natija yo\'q', 'Oxirgi 7 kun'], boshqa: ['Boshqa raqamlar', 'Mijozga o\'xshamaydi. Buni faqat siz ko\'rasiz.'] };
  const SABAB = ['Qimmat', 'Boshqadan oldi', 'Hozir kerak emas', 'Hududimiz emas', 'Shunchaki so\'radi', 'Boshqa'];
  const MAH = ['Pergola', 'Gilotina', 'Markiza', 'Surma eshik', 'Loft eshik', 'Qishki bog\'', 'Boshqa'];
  const ZST = { zamer: 'Zamer', kp_tayyor: 'KP tayyor', zakaz: 'Zakaz', rad_etildi: 'Rad etildi' };
  let D = null, och = null, tur = '', tarix = null, limit = 15, band = false, boshqaOch = false, qolda = false;

  const css = document.createElement('style');
  css.textContent = `
  #page-mijoz .panel{padding:20px;margin-bottom:16px;gap:12px}
  #page-mijoz .crm-son{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}
  #page-mijoz .crm-son>div{background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:14px}
  #page-mijoz .crm-son b{display:block;font-size:26px;line-height:1.1;font-variant-numeric:tabular-nums}
  #page-mijoz .crm-son span{font-size:13px;color:var(--text2)}
  #page-mijoz .crm-k{border-top:1px solid var(--border);padding:14px 0}
  #page-mijoz .crm-b{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
  #page-mijoz .crm-b>div{min-width:0;overflow-wrap:anywhere}
  #page-mijoz .crm-tel{display:inline-flex;align-items:center;min-height:44px;font-size:18px;font-weight:700;color:var(--ink);text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--gold);font-variant-numeric:tabular-nums}
  #page-mijoz .crm-nom{background:none;border:none;padding:0;min-height:44px;font-size:16px;font-weight:700;color:var(--ink);text-align:left;text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--gold)}
  #page-mijoz .crm-n{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
  #page-mijoz .crm-n button{min-height:52px;border-radius:12px;border:1px solid var(--border2);background:#fff;font-size:15px;font-weight:700;padding:6px}
  #page-mijoz .crm-n .kat{grid-column:1/-1;background:var(--ink);color:#F5F0E8;border-color:var(--ink)}
  #page-mijoz .crm-n [aria-pressed=true]{background:var(--gold);color:var(--ink);border-color:var(--gold)}
  #page-mijoz button:focus-visible,#page-mijoz a:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}
  #page-mijoz .fi{font-size:16px;min-width:0}
  #page-mijoz .crm-2>div{min-width:0}
  #page-mijoz .panel-h{flex-wrap:nowrap}
  #page-mijoz .panel-h h3{font-size:23px;line-height:1.15}
  #page-mijoz .crm-f{display:flex;flex-direction:column;gap:12px;margin-top:14px}
  #page-mijoz .crm-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #page-mijoz .crm-ch{display:flex;flex-wrap:wrap;gap:8px}
  #page-mijoz .crm-ch button{min-height:44px;padding:0 14px;border-radius:99px;border:1px solid var(--border2);background:#fff;font-size:14px;font-weight:600}
  #page-mijoz .crm-ch [aria-pressed=true]{background:var(--ink);color:#F5F0E8}
  #page-mijoz .crm-eshit{min-height:44px;margin:6px 0}
  #page-mijoz audio{width:100%;height:44px;margin:6px 0;display:block}
  #page-mijoz .crm-t{font-size:14px;color:var(--text2);line-height:1.5}
  #page-mijoz .t-k{background:#DDEBE1;color:var(--green)}#page-mijoz .t-o{background:#F3E2C4;color:#6B3F0A}#page-mijoz .t-x{background:#F4E1DC;color:var(--danger)}#page-mijoz .t-i{background:var(--bg4);color:var(--text2)}`;
  document.head.appendChild(css);

  function forma(x) {
    let h = `<div class="crm-n" role="group" aria-label="Natija">
      <button class="kat" data-n="z" aria-pressed="${tur === 'z'}">Zamer kelishildi</button>
      <button data-n="o" aria-pressed="${tur === 'o'}">O'ylab ko'radi</button><button data-n="j" aria-pressed="false">Javob bermadi</button>
      <button data-n="r" aria-pressed="${tur === 'r'}">Rad etdi</button><button data-n="x" aria-pressed="false">Mijoz emas</button></div>`;
    if (tur === 'z') h += `<form class="crm-f" data-f="z"><div><label class="fl" for="cf-ism">Mijoz ismi</label><input class="fi" id="cf-ism" maxlength="120" value="${esc(x.manba === 'instagram' ? '' : x.ism)}" placeholder="${esc(x.ism || 'Ismi')}"></div>
      <div><label class="fl" for="cf-man">Manzil</label><input class="fi" id="cf-man" maxlength="200" value="${esc(x.tuman)}" placeholder="Tuman, mo'ljal"></div>
      <div><label class="fl" for="cf-mah">Mahsulot</label><select class="fi" id="cf-mah">${MAH.map((m) => `<option${String(x.mahsulot || '').startsWith(m) ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
      <div class="crm-2"><div><label class="fl" for="cf-k">Zamer kuni</label><input class="fi" type="date" id="cf-k" min="${D.bugun}" value="${qosh(D.bugun, 1)}"></div><div><label class="fl" for="cf-s">Soati</label><input class="fi" type="time" id="cf-s" value="10:00"></div></div>
      <div><label class="fl" for="cf-iz">Izoh (ixtiyoriy)</label><input class="fi" id="cf-iz" maxlength="500" placeholder="Masalan: 2-qavat, o'lcham 6×4"></div>
      <button type="submit" class="bp" style="min-height:54px">Zamerga yozish</button></form>`;
    if (tur === 'o') h += `<form class="crm-f" data-f="o"><div><span class="fl">Qachon qayta qo'ng'iroq?</span><div class="crm-ch">${[[1, 'Ertaga'], [3, '3 kun'], [7, '1 hafta'], [30, '1 oy']].map(([n, l]) => `<button type="button" data-kq="${n}">${l}</button>`).join('')}</div></div>
      <div><label class="fl" for="cf-k">Sana</label><input class="fi" type="date" id="cf-k" min="${D.bugun}" value="${qosh(D.bugun, 1)}"></div>
      <div><label class="fl" for="cf-iz">Nima dedi?</label><input class="fi" id="cf-iz" maxlength="500" placeholder="Masalan: bahorda qilamiz dedi"></div><button type="submit" class="bp">Saqlash</button></form>`;
    if (tur === 'r') h += `<div class="crm-f"><span class="fl">Sababi</span><div class="crm-ch">${SABAB.map((s) => `<button type="button" data-rad="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
    if (tarix) {
      const T = [];
      (tarix.zakaz || []).forEach((z) => T.push(`<div>Voronka #${Number(z.id)} · ${esc(z.turi)} · ${esc(ZST[z.status] || z.status)}</div>`));
      (tarix.natija || []).forEach((n) => T.push(`<div>${vaqt(n.at)} · <b>${esc(NAT[n.natija]?.[0])}</b>${n.izoh ? ' · ' + esc(n.izoh) : ''} · ${esc(n.kim)}</div>`));
      (tarix.qong || []).slice(0, 6).forEach((q) => T.push(`<div>${vaqt(q.at)} · ${q.yon === 0 ? 'kiruvchi' : 'chiquvchi'} · ${q.javob ? daq(q.sek) : 'javobsiz'}${q.xulosa ? '<br>' + esc(q.xulosa) : ''}${q.yoz ? `<div><button class="btn btn-g crm-eshit" data-yoz="${esc(q.id)}">▶ Suhbatni eshitish</button></div>` : q.javob && q.yon === 0 ? '<br><i>Yozuvi yo\'q</i>' : ''}</div>`));
      h += `<div class="crm-t" style="margin-top:14px"><b>Tarix</b>${T.join('') || '<div>Hali yozuv yo\'q.</div>'}</div>`;
    }
    return h;
  }

  function karta(x) {
    const a = och === x.t9, bor = x.qvaqt;
    const q = bor ? `${x.yon === 0 ? (x.javob ? 'U qo\'ng\'iroq qildi' : 'Javobsiz qoldi') : (x.javob ? 'Siz qo\'ng\'iroq qildingiz' : 'Siz qildingiz, olmadi')} · ${vaqt(x.qvaqt)}${x.javob ? ' · ' + daq(x.sek) : ''}${x.soni > 1 ? ' · jami ' + Number(x.soni) + ' marta' : ''}` : '';
    const tel = String(x.tel || '').replace(/[^\d+]/g, '');
    return `<div class="crm-k"><div class="crm-b"><div><b>${esc(x.ism || 'Ismi noma\'lum')}</b>${x.manba === 'instagram' ? ' <span class="tag t-i">INSTAGRAM</span>' : ''}${x.yon === 0 && x.javob === false ? ' <span class="tag t-x">JAVOBSIZ</span>' : ''}
      <div><a class="crm-tel" href="tel:${esc(tel)}">${esc(x.tel)}</a></div>
      <div class="crm-t">${[x.mahsulot, x.tuman, x.olcham ? x.olcham + ' m²' : ''].filter(Boolean).map(esc).join(' · ')}${x.manba === 'instagram' ? (x.mahsulot ? '<br>' : '') + 'Yozgan: ' + vaqt(x.vaqt) : ''}${q ? (x.mahsulot || x.tuman || x.olcham || x.manba === 'instagram' ? '<br>' : '') + q : ''}
      ${x.keyingi && x.guruh === 'qayta' ? `<br>Va'da: ${kun(x.keyingi)}${x.izoh ? ' · ' + esc(x.izoh) : ''}` : ''}${x.urinish ? `<br>${Number(x.urinish)} marta natija yozilgan` : ''}${x.xulosa ? '<br>Suhbat: ' + esc(x.xulosa) : ''}</div></div>
      ${x.guruh === 'boshqa' ? `<div style="display:flex;flex-direction:column;gap:8px;flex:none"><button class="btn btn-g" data-mx="${esc(x.tel)}">Mijoz emas</button><button class="btn btn-g" data-och="${x.t9}">Mijoz</button></div>` : `<button class="btn ${a ? 'btn-g' : 'btn-a'}" style="min-height:44px;flex:none" data-och="${x.t9}" aria-expanded="${a}">${a ? 'Yopish' : 'Natija'}</button>`}</div>${a ? forma(x) : ''}</div>`;
  }

  function chiz() {
    const R = D.royxat, G = (g) => R.filter((x) => x.guruh === g), kut = R.filter((x) => x.guruh !== 'boshqa').length, b = D.bugungi, ega = D.rol === 'Owner';
    let h = '<div style="max-width:760px;margin:0 auto">';
    h += `<div class="crm-son"><div><b>${kut}</b><span>natija kutyapti</span></div><div><b>${b.jami}</b><span>bugun yozildi</span></div><div><b>${b.z}</b><span>bugun zamer</span></div></div>
      <p class="crm-t" style="margin-bottom:14px">Bugun ${D.qong.jami} ta qo'ng'iroq, ${D.qong.daq} daqiqa${D.qong.javobsiz ? ', <b style="color:var(--danger)">' + D.qong.javobsiz + ' tasi javobsiz</b>' : ''}. Shu oyda ${D.oy.odam} mijoz, ${D.oy.z} zamer, ${D.oy.r} rad.</p>`;
    if (qolda) h += `<form class="panel" data-f="yangi"><h3 style="font-size:26px">Yangi mijoz</h3><div><label class="fl" for="cq-t">Telefon</label><input class="fi" id="cq-t" inputmode="tel" placeholder="+998 90 123 45 67" maxlength="20"></div><div><label class="fl" for="cq-i">Ismi</label><input class="fi" id="cq-i" maxlength="120"></div><button type="submit" class="bp">Davom etish</button><button type="button" class="btn btn-g" data-a="qyop">Bekor</button></form>`;
    else h += '<button class="btn btn-g" data-a="qolda" style="width:100%;min-height:48px;margin-bottom:16px">+ Ro\'yxatda yo\'q mijozni yozish</button>';
    if (och && !R.some((x) => x.t9 === och) && QOLDA) h += `<div class="panel">${karta({ ...QOLDA, guruh: 'yangi' })}</div>`;
    ['qayta', 'yangi', 'qongiroq'].forEach((g) => {
      const L = G(g); if (!L.length) return;
      const n = g === 'qayta' ? L.length : limit;
      h += `<section class="panel"><div class="panel-h"><div><h3>${GUR[g][0]}</h3><div class="muted" style="font-size:14px">${GUR[g][1]}</div></div><b style="font-size:20px">${L.length}</b></div><div>${L.filter((x, i) => i < n || x.t9 === och).map(karta).join('')}</div>${L.length > n ? '<button class="btn btn-g" data-a="kop">Yana ko\'rsatish</button>' : ''}</section>`;
    });
    if (!kut) h += '<div class="empty"><div class="empty-t">Hammasiga natija yozilgan</div><p>Yangi lid yoki qo\'ng\'iroq kelsa, shu yerda chiqadi.</p></div>';
    const B = G('boshqa');
    if (B.length) h += `<section class="panel"><div class="panel-h"><div><h3>${GUR.boshqa[0]}</h3><div class="muted" style="font-size:14px">${GUR.boshqa[1]}</div></div><button class="btn btn-g" data-a="bosh" aria-expanded="${boshqaOch}">${boshqaOch ? 'Yopish' : B.length + ' ta'}</button></div>${boshqaOch ? '<div>' + B.map((x) => karta(x)).join('') + '</div>' : ''}</section>`;
    else if (ega && D.boshqa) h += `<p class="crm-t" style="margin-bottom:16px">Yana ${D.boshqa} ta raqam mijozga o'xshamaydi. Ularni faqat operator ko'radi.</p>`;
    if (D.oxirgi.length) h += `<section class="panel"><h3>Oxirgi natijalar</h3><div>${D.oxirgi.map((n) => `<div class="crm-k"><div class="crm-b"><div><button class="crm-nom" data-kor="${esc(n.t9)}">${esc(n.ism || n.tel)}</button><div class="crm-t">${vaqt(n.at)} · ${esc(n.kim)}${n.izoh ? '<br>' + esc(n.izoh) : ''}${n.keyingi ? '<br>Qayta: ' + kun(n.keyingi) : ''}</div></div><span class="tag ${NAT[n.natija][1]}">${esc(NAT[n.natija][0]).toUpperCase()}</span></div></div>`).join('')}</div></section>`;
    $('mijoz-body').innerHTML = h + '</div>';
  }
  let QOLDA = null;
  const topil = () => D.royxat.find((x) => x.t9 === och) || QOLDA;

  async function yukla() {
    const { data, error } = await db.rpc('crm_royxat');
    if (error) { $('mijoz-body').innerHTML = `<div class="empty"><div class="empty-t">Yuklanmadi</div><p>${esc(error.message)}</p><button class="btn btn-a" data-a="qayta" style="margin-top:14px">Qayta urinish</button></div>`; return; }
    D = data; chiz();
    const n = $('nb-m'); if (n) n.textContent = D.royxat.filter((x) => x.guruh !== 'boshqa').length;
  }
  async function saqla(x, n, q) {
    if (band || !x) return; band = true;
    try {
      const { data, error } = await db.rpc('crm_natija', { p_tel: x.tel, p_natija: n, p_ism: x.ism || null, p_mahsulot: x.mahsulot || null, ...q });
      if (error) throw error;
      toast('✅', NAT[n][0], n !== 'z' ? '' : data === 'bor' ? 'Bu mijoz voronkada allaqachon bor' : 'Voronkaga tushdi');
      och = null; tur = ''; tarix = null; QOLDA = null;
      await yukla();
      if (n === 'z' && window.kbReload) kbReload();
    } catch (e) { toast('⚠️', 'Saqlanmadi', /fetch|network/i.test(e.message || '') ? 'Internet yo\'q. Ulangach qayta bosing.' : e.message); } finally { band = false; }
  }
  async function ochish(t9, tel) {
    och = t9; tur = ''; tarix = null; chiz();
    const { data } = await db.rpc('crm_tarix', { p_tel: tel });
    if (och === t9 && data && !tur) { tarix = data; chiz(); } else if (och === t9) tarix = data;
  }

  async function eshit(b, id) {
    b.disabled = true; b.textContent = 'Ochilyapti…';
    const { data, error } = await db.rpc('crm_yozuv', { p_id: id });
    if (error || !/^https:\/\/[a-z0-9-]+\.moizvonki\.ru\//.test(data || '')) { b.disabled = false; b.textContent = '▶ Suhbatni eshitish'; return toast('⚠️', 'Yozuv ochilmadi', error ? error.message : ''); }
    document.querySelectorAll('#page-mijoz audio').forEach((x) => x.pause());
    const a = document.createElement('audio'); a.controls = true; a.src = data;
    a.addEventListener('error', () => { a.replaceWith(Object.assign(document.createElement('div'), { textContent: 'Yozuv yuklanmadi. Keyinroq urinib ko\'ring.' })); });
    b.replaceWith(a); a.play().catch(() => { /* foydalanuvchi o'zi bosadi */ });
  }

  function bog() {
    const el = $('mijoz-body');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.a === 'qayta') return yukla();
      if (d.a === 'kop') { limit += 30; return chiz(); }
      if (d.a === 'bosh') { boshqaOch = !boshqaOch; return chiz(); }
      if (d.a === 'qolda' || d.a === 'qyop') { qolda = d.a === 'qolda'; chiz(); $('cq-t')?.focus(); return; }
      if (d.yoz) return eshit(b, d.yoz);
      if (d.kor) {
        const n = D.oxirgi.find((o) => o.t9 === d.kor); if (!n) return;
        if (!D.royxat.some((r) => r.t9 === n.t9)) QOLDA = { t9: n.t9, tel: n.tel, ism: n.ism || '', manba: 'qolda' };
        ochish(n.t9, n.tel); el.querySelector('[data-och="' + n.t9 + '"]')?.scrollIntoView({ block: 'center' }); return;
      }
      if (d.mx) { b.disabled = true; return saqla({ tel: d.mx }, 'x', {}).then(() => { b.disabled = false; }); }
      if (d.och) { if (och === d.och) { och = null; tur = ''; return chiz(); }
        const x = D.royxat.find((r) => r.t9 === d.och) || QOLDA; if (x.guruh === 'boshqa') x.guruh = 'qongiroq'; return ochish(d.och, x.tel); }
      if (d.n) { if (d.n === 'j' || d.n === 'x') return saqla(topil(), d.n, {}); tur = tur === d.n ? '' : d.n; return chiz(); }
      if (d.kq) { $('cf-k').value = qosh(D.bugun, Number(d.kq)); el.querySelectorAll('[data-kq]').forEach((k) => k.setAttribute('aria-pressed', k === b)); return; }
      if (d.rad) return saqla(topil(), 'r', { p_izoh: d.rad });
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.target.dataset.f, v = (i) => $(i)?.value.trim() || null;
      if (f === 'yangi') {
        const t = v('cq-t') || '', r = t.replace(/\D/g, ''); if (r.length < 9) return toast('⚠️', 'Raqam to\'liq emas', 'Masalan: 90 123 45 67');
        const t9 = r.slice(-9); qolda = false; QOLDA = { t9, tel: r.length === 9 ? '+998' + r : '+' + r, ism: v('cq-i') || '', manba: 'qolda' };
        return ochish(t9, QOLDA.tel);
      }
      const x = topil();
      if (f === 'z') {
        if (!v('cf-ism')) return toast('⚠️', 'Mijoz ismini yozing', '');
        if (!v('cf-man')) return toast('⚠️', 'Manzilni yozing', '');
        if (!v('cf-k') || !v('cf-s')) return toast('⚠️', 'Kun va soatni belgilang', '');
        return saqla(x, 'z', { p_ism: v('cf-ism'), p_manzil: v('cf-man'), p_mahsulot: v('cf-mah'), p_zamer: v('cf-k') + 'T' + v('cf-s') + ':00', p_izoh: v('cf-iz') });
      }
      if (f === 'o') return saqla(x, 'o', { p_keyingi: v('cf-k'), p_izoh: v('cf-iz') });
    });
    // yangi qo'ng'iroq o'zi chiqadi: sahifa ochiq va hech narsa yozilmayotgan bo'lsa, har 30 soniyada
    setInterval(() => { if (!document.hidden && $('page-mijoz').classList.contains('on') && !och && !qolda && !band) yukla(); }, 30000);
    // qo'ng'iroqdan qaytganda yangilanadi (forma ochiq bo'lsa tegmaydi)
    document.addEventListener('visibilitychange', () => { if (!document.hidden && $('page-mijoz').classList.contains('on') && !och && !qolda) yukla(); });
  }
  let bor = false;
  window.crmRenderPage = function (p) { if (p !== 'mijoz') return; if (!bor) { bor = true; bog(); } yukla(); };
})();
