/* Tentart ERP — Gilotina kursi boshqaruvi (faqat Owner): karta, narx, iPhone SMS sozlamasi, o'quvchilar, to'lovlar.
   Ma'lumot faqat rpc orqali: kurs_admin, kurs_admin_soz, kurs_admin_amal (bazada is_owner() tekshiradi). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const som = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+$)/g, ' ') + ' so\'m';
  const vaqt = (s) => (s ? new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const toast = (ic, t, s) => (typeof notif === 'function' ? notif(ic, t, s) : null);
  const owner = () => { try { return curUser?.rol === 'Owner'; } catch (e) { return false; } };
  const URL_SMS = 'https://erp.tentart.uz/api/kurs-sms';
  let D = null, H = [];

  const maydon = (k, nom, izoh, attr) => `<div style="margin-top:12px"><label class="fl" for="ks-${k}">${nom}</label><div style="display:flex;gap:8px"><input class="fi" id="ks-${k}" value="${esc(D.soz[k])}" ${attr || ''} style="flex:1;min-width:0"><button class="btn btn-a" data-soz="${k}">Saqlash</button></div>${izoh ? `<p class="muted" style="font-size:12px;margin-top:4px">${izoh}</p>` : ''}</div>`;
  const nusxa = (nom, q) => `<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><span class="muted" style="width:64px;flex:none">${nom}</span><code style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(q)}</code><button class="btn btn-g btn-sm" data-nusxa="${esc(q)}">Nusxa</button></div>`;
  const qator = (chap, ong) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #ECE4D4;flex-wrap:wrap"><div style="min-width:0">${chap}</div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${ong}</div></div>`;

  // Kurs sahifasi hisoblagichi: sayt_hisob, oxirgi 7 kun, faqat sonlar
  function hisob() {
    const jami = (h) => H.filter((r) => r.hodisa === h).reduce((a, r) => a + r.soni, 0), kir = jami('kurs_kirish');
    const MN = { instagram: 'Instagram', google: 'Google', telegram: 'Telegram', togridan: 'To\'g\'ridan', boshqa: 'Boshqa' };
    const man = Object.keys(MN).map((m) => [MN[m], H.filter((r) => r.hodisa === 'kurs_kirish' && r.manba === m).reduce((a, r) => a + r.soni, 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    return `<div class="panel" style="margin-top:20px"><div class="panel-h"><h3>Kursga kirganlar, 7 kun</h3></div>
      ${[['kurs_kirish', 'Sahifaga kirdi'], ['kurs_dars1', '1-darsni ochdi'], ['kurs_forma', 'Ro\'yxat oynasini ochdi'], ['kurs_royxat', 'Ro\'yxatdan o\'tdi']].map(([h, nom]) => { const n = jami(h), f = kir ? Math.min(100, Math.round(n / kir * 100)) : 0;
        return `<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:12px"><span>${nom}</span><b>${n}</b></div><div style="height:8px;border-radius:4px;background:#ECE4D4;margin-top:6px"><div style="height:8px;border-radius:4px;background:#C9A96E;width:${f}%"></div></div></div>`; }).join('')}
      <p class="muted" style="font-size:13px">${man.length ? 'Qayerdan: ' + man.map((x) => x[0] + ' ' + x[1]).join(' · ') : 'Hali hech kim sanalmadi. Hisoblagich 2026-12-30 da yoqildi.'}</p></div>`;
  }
  function chiz() {
    const now = Date.now(), faol = D.oquvchi.filter((o) => o.kirish_gacha && new Date(o.kirish_gacha) > now && !o.bloklangan);
    const pul = D.tolov.filter((t) => t.holat === 'tolandi').reduce((a, t) => a + t.summa, 0);
    $('kurs-body').innerHTML = `
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px"><button class="btn btn-a" data-korish="1" style="min-height:48px;font-size:16px">Hamma darsni ko'rish</button><span class="muted">18 dars bepul ochiladi. Faqat sizda bor.</span></div>
    <section class="sg"><div class="sc dark"><div class="sc-l">Faol o'quvchilar</div><div class="sc-v">${faol.length}</div><div class="sc-s">ro'yxatda: ${D.oquvchi.length}</div></div>
      <div class="sc"><div class="sc-l">To'langan</div><div class="sc-v">${som(pul)}</div><div class="sc-s">oxirgi 100 ta hisob ichida</div></div>
      <div class="sc"><div class="sc-l">Sahifa</div><div class="sc-v" style="font-size:20px"><a href="https://www.tentart.uz/kurs" target="_blank" rel="noopener">tentart.uz/kurs ↗</a></div><div class="sc-s">ustalarga shu havola yuboriladi</div></div></section>
    ${hisob()}
    <div class="grid2">
      <div class="panel col1"><div class="panel-h"><h3>To'lov sozlamalari</h3></div>
        ${D.soz.karta ? '' : '<p style="color:#b3262b;font-weight:700">Karta raqami yozilmagan: hozir hech kim to\'lay olmaydi.</p>'}
        ${maydon('karta', 'Karta raqami', 'Faqat to\'lov ochgan o\'quvchiga ko\'rinadi.', 'inputmode="numeric" autocomplete="off" maxlength="19"')}
        ${maydon('karta_egasi', 'Karta egasi', 'Usta to\'g\'ri odamga o\'tkazayotganini ko\'radi.')}
        ${maydon('narx30', '30 kun narxi, so\'m', '', 'inputmode="numeric"')}${maydon('narx90', '90 kun narxi, so\'m', '', 'inputmode="numeric"')}</div>
      <div class="panel col2"><div class="panel-h"><h3>iPhone sozlamasi (bir marta)</h3></div>
        <ol style="padding-left:20px;line-height:1.7">
          <li>iPhone'da <b>Команды (Shortcuts)</b> ilovasi → <b>Автоматизация</b> → <b>+</b> → <b>Сообщение</b>.</li>
          <li>«Содержит» joyiga bankingizning kirim SMS'ida doim bo'ladigan so'zni yozing (masalan <b>UZS</b>). <b>Немедленный запуск</b>ni yoqing.</li>
          <li>Amal qo'shing: <b>Получить содержимое URL</b>. Manzil, usul <b>POST</b>, tana <b>JSON</b>.</li>
          <li>Uchta matn maydoni qo'shing: <b>kalit</b>, <b>matn</b>, <b>kimdan</b>. <b>matn</b> ga «Входные данные команды» (xabar matni), <b>kimdan</b> ga o'sha xabarning «Отправитель»ini tanlang.</li>
        </ol>
        ${nusxa('Manzil', URL_SMS)}${nusxa('kalit', D.soz.sms_kalit)}
        <p class="muted" style="font-size:12px">Kalitni hech kimga bermang. <button class="btn btn-g btn-sm" data-yangi="1">Yangi kalit</button></p>
        ${maydon('sms_kimdan', 'Bank SMS yuboruvchisi', D.soz.sms_kimdan ? 'Faqat shu nomdan kelgan SMS qabul qilinadi.' : '<b style="color:#b3262b">Bo\'sh. Birinchi haqiqiy SMS kelgach, pastdagi ro\'yxatdan nomini yozing: shunda soxta SMS o\'tmaydi.</b>')}
        ${maydon('sms_shart', 'SMS ichida bo\'lishi shart so\'z', 'Ixtiyoriy.')}</div>
    </div>
    <div class="panel" style="margin-top:20px"><div class="panel-h"><h3>Telefondan kelgan SMS'lar</h3></div><p class="muted" style="font-size:12px">Raqamlar 0 bilan yashirilgan.</p>
      ${D.sms.map((m) => qator(`<b>${esc(m.natija)}</b> <span class="muted">${esc(m.kimdan || 'yuboruvchi kelmadi')} · ${vaqt(m.keldi)}</span><div class="muted" style="font-size:12px;overflow-wrap:anywhere">${esc(m.qolip)}</div>`, '')).join('') || '<p class="muted">Hali SMS kelmagan.</p>'}</div>
    <div class="panel" style="margin-top:20px"><div class="panel-h"><h3>To'lovlar</h3></div>
      ${D.tolov.map((t) => qator(`<b>${som(t.summa)}</b> · ${t.kun} kun<div class="muted" style="font-size:13px">${esc(t.ism)} · +${esc(t.telefon)} · ${vaqt(t.yaratildi)}</div>`, t.holat === 'tolandi' ? `<span class="muted">To'landi, ${t.usul === 'sms' ? 'avtomat' : 'qo\'lda'}</span>` : `<button class="btn btn-g btn-sm" data-amal="tolov" data-id="${t.id}" data-nom="${esc(t.ism)}: ${som(t.summa)} kartaga tushganini ko'rdingizmi?">Qo'lda ochish</button>`)).join('') || '<p class="muted">Hali to\'lov yo\'q.</p>'}</div>
    <div class="panel" style="margin-top:20px"><div class="panel-h"><h3>O'quvchilar</h3></div>
      ${D.oquvchi.map((o) => { const f = o.kirish_gacha && new Date(o.kirish_gacha) > now, b = (a, n, s, k) => `<button class="btn btn-g btn-sm" data-amal="${a}" data-id="${o.id}" data-kun="${k || 0}" data-nom="${esc(o.ism)}: ${s}">${n}</button>`;
        return qator(`<b>${esc(o.ism)}</b> · +${esc(o.telefon)}<div class="muted" style="font-size:13px">${o.bloklangan ? 'Yopib qo\'yilgan' : f ? 'Kirish ' + vaqt(o.kirish_gacha) + ' gacha' : 'Kirish yo\'q'} · oxirgi marta ${vaqt(o.oxirgi)}</div>`, b('kun', '+30 kun', '30 kun bepul qo\'shilsinmi?', 30) + (f ? b('yop', 'Tugatish', 'kirish hozir tugatilsinmi?') : '') + b('parol', 'Yangi parol', 'yangi parol berilsinmi?') + b('blok', o.bloklangan ? 'Qayta ochish' : 'Yopish', o.bloklangan ? 'akkaunt ochilsinmi?' : 'akkaunt yopilsinmi?')); }).join('') || '<p class="muted">Hali o\'quvchi yo\'q.</p>'}</div>`;
  }
  async function yukla() {
    const { data, error } = await db.rpc('kurs_admin');
    if (error) { $('kurs-body').innerHTML = `<p class="muted">Yuklanmadi: ${esc(error.message)}</p>`; return; }
    const { data: sh } = await db.from('sayt_hisob').select('hodisa,manba,soni').like('hodisa', 'kurs_%').gte('kun', new Date(Date.now() - 6 * 864e5 + 5 * 36e5).toISOString().slice(0, 10)).limit(500);
    D = data; H = sh || []; chiz();
  }
  async function soz(k, q) {
    const { error } = await db.rpc('kurs_admin_soz', { p_kalit: k, p_qiymat: q });
    if (error) return toast('⚠️', 'Saqlanmadi', error.message);
    toast('✅', 'Saqlandi', ''); yukla();
  }
  $('kurs-body').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.soz) return soz(d.soz, $('ks-' + d.soz).value);
    if (d.nusxa) { try { await navigator.clipboard.writeText(d.nusxa); toast('✅', 'Nusxa olindi', ''); } catch (x) { toast('⚠️', 'Nusxa olinmadi', ''); } return; }
    if (d.korish) {
      b.disabled = true;
      const { data, error } = await db.rpc('kurs_admin_korish', { p_qurilma: 'ERP' });
      if (error || !data) { b.disabled = false; return toast('⚠️', 'Ochilmadi', error ? error.message : ''); }
      // /kurs shu domenda ham bor: kalit havolaga yozilmaydi, brauzer xotirasida qoladi
      try { localStorage.setItem('gk_token', data); } catch (x) { b.disabled = false; return toast('⚠️', 'Brauzer xotirasi yopiq', 'Private rejimdan chiqing'); }
      location.href = '/kurs'; return;
    }
    if (d.yangi) { if (confirm('Yangi kalit olinsinmi? iPhone\'dagi eskisi ishlamay qoladi.')) soz('sms_kalit', ''); return; }
    if (d.amal && confirm(d.nom)) {
      const { data, error } = await db.rpc('kurs_admin_amal', { p_id: Number(d.id), p_amal: d.amal, p_kun: Number(d.kun) || 0 });
      if (error) return toast('⚠️', 'Bajarilmadi', error.message);
      if (d.amal === 'parol') prompt('Yangi parol. Ustaga yuboring:', data);
      yukla();
    }
  });
  window.kursRenderPage = (p) => { if (p === 'kurs' && owner()) { if (!D) $('kurs-body').innerHTML = '<p class="muted">Yuklanmoqda…</p>'; yukla(); } };
})();
