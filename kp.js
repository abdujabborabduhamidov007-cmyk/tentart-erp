/* Tentart ERP — "KP": zamerdan mijozga havolagacha. Zamershik, Menejer, Owner.
   Ma'lumot faqat rpc orqali: kp_royxat, kp_saqla (bazada rol tekshiriladi). Mijoz tentart.uz/kp/<kalit> ni ochadi. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (ic, t, s) => (typeof notif === 'function' ? notif(ic, t, s) : null);
  const TZ = { timeZone: 'Asia/Tashkent' };
  const vaqt = (s) => new Date(s).toLocaleString('ru-RU', { ...TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  const som = (n) => Math.round(n || 0).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
  const son = (s) => Number(String(s ?? '').replace(/\s/g, '').replace(',', '.')) || 0;
  const MAH = ['Pergola', 'Gilotina', 'Markiza', 'Surma eshik', 'Loft eshik', 'Qishki bog\'', 'Boshqa'];
  const TOLOV = ['50% oldindan, 50% o\'rnatgandan keyin', 'Kelishilgan holda'];
  const MANZIL = 'https://tentart.uz/kp/';
  let D = null, F = null, tayyor = null, band = false;

  const css = document.createElement('style');
  css.textContent = `
  #page-kp .kw{max-width:760px}
  #page-kp button:focus-visible,#page-kp a:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}
  #page-kp h2{font-family:var(--sans);font-size:18px;font-weight:800;margin:26px 0 4px}
  #page-kp h2:first-child{margin-top:0}
  #page-kp .fi{font-size:16px;min-width:0;width:100%;min-height:48px}
  #page-kp .kq{display:flex;align-items:center;gap:14px;padding:16px 0;border-bottom:1px solid var(--border)}
  #page-kp .kq>div{flex:1;min-width:0;overflow-wrap:anywhere;font-size:14px;line-height:1.5;color:var(--text2)}
  #page-kp .kq b{display:block;color:var(--ink);font-size:16px}
  #page-kp .kq .qizil{color:var(--danger);font-weight:700}
  #page-kp .kq .yash{color:var(--green);font-weight:700}
  #page-kp .kt{min-height:46px;padding:0 18px;border-radius:12px;border:1px solid var(--border2);background:#fff;font-size:15px;font-weight:700;flex:none;color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
  #page-kp .kt.ol{background:var(--gold);border-color:var(--gold)}
  #page-kp .kt.qo{background:var(--ink);border-color:var(--ink);color:#F5F0E8}
  #page-kp .kt.ya{background:var(--green);border-color:var(--green);color:#fff}
  #page-kp .bos1{padding:16px 0;color:var(--text2);font-size:15px}
  #page-kp .kh{display:flex;align-items:flex-start;gap:14px;margin-bottom:18px}
  #page-kp .kh h2{margin:0;font-size:22px}
  #page-kp .bot-o{font-size:14px;color:var(--text2);white-space:pre-line;margin-bottom:16px;padding-left:12px;border-left:3px solid var(--gold)}
  #page-kp .kb{background:#fff;border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:12px}
  #page-kp .kb-1{display:grid;grid-template-columns:1fr 44px;gap:10px;margin-bottom:10px}
  #page-kp .kb-1 button{border:1px solid var(--border2);border-radius:12px;background:none;font-size:20px;color:var(--text2)}
  #page-kp .kb-2{display:grid;grid-template-columns:1fr 1fr .7fr;gap:10px;margin-bottom:10px}
  #page-kp .kb-3{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #page-kp .kb-3>div,#page-kp .kb-2>div{min-width:0}
  #page-kp .rs{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 4px}
  #page-kp .rs figure{position:relative;width:104px;height:78px;margin:0}
  #page-kp .rs img{width:100%;height:100%;object-fit:cover;border-radius:10px;display:block}
  #page-kp .rs button{position:absolute;top:-8px;right:-8px;width:32px;height:32px;border-radius:99px;border:none;background:var(--ink);color:#fff;font-size:16px}
  #page-kp .rs label{width:104px;height:78px;border:1px dashed var(--border2);border-radius:10px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;font-weight:700;cursor:pointer}
  #page-kp .rs input{position:absolute;opacity:0;width:1px;height:1px}
  #page-kp .rs label:focus-within{outline:3px solid var(--accent2)}
  #page-kp .kj{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--border2);padding:14px 0 calc(14px + env(safe-area-inset-bottom));margin-top:20px;display:flex;align-items:center;gap:14px;z-index:4}
  #page-kp .kj>div{flex:1;font-size:13px;color:var(--text2)}
  #page-kp .kj b{display:block;font-size:20px;color:var(--ink);font-variant-numeric:tabular-nums}
  #page-kp .kj .kt{min-height:52px}
  #page-kp .hav{font-size:17px;font-weight:700;padding:16px;background:#fff;border:1px solid var(--border);border-radius:12px;margin:14px 0;overflow-wrap:anywhere}
  #page-kp .hx{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #page-kp .hx .kt{min-height:54px}
  #page-kp .xm{width:100%;min-height:230px;line-height:1.5}
  @media(max-width:600px){#page-kp .kq .kt{padding:0 14px}}`;
  document.head.appendChild(css);

  // Zamerchi botga yozgan o'lchamdan qatorlar: "9.80x3.73", "5320x3080", "3x2.10*4"
  function olchamdan(m, turi) {
    const L = []; let nom = turi === 'Oyna' ? 'Gilotina' : MAH.includes(turi) ? turi : 'Boshqa';
    String(m || '').split('\n').forEach((q) => {
      const h = MAH.find((x) => q.toLowerCase().trim().startsWith(x.toLowerCase())); if (h) nom = h;
      const re = /(\d+(?:[.,]\d+)?)\s*[x×х*]\s*(\d+(?:[.,]\d+)?)(?:\s*[*]\s*(\d+))?/gi; let k;
      while ((k = re.exec(q))) { const o = [k[1], k[2]].map((v) => { const n = Number(v.replace(',', '.')); return String(n > 100 ? n / 1000 : n); }); L.push({ nom, eni: o[0], boyi: o[1], soni: k[3] || '1', izoh: '', narx: '' }); }
    });
    return L.length ? L : [{ nom, eni: '', boyi: '', soni: '1', izoh: '', narx: '' }];
  }
  const qoldi = (m) => { const s = (new Date(m) - Date.now()) / 36e5; return s < 0 ? `<span class="qizil">KP ${Math.ceil(-s) > 47 ? Math.round(-s / 24) + ' kun' : Math.ceil(-s) + ' soat'} kechikdi</span>` : `<span class="${s < 3 ? 'qizil' : ''}">KP uchun ${Math.max(1, Math.floor(s))} soat qoldi</span>`; };
  const jami = () => F.band.reduce((n, b) => n + son(b.narx), 0);

  function royxat() {
    const Z = D.kutadi, K = D.berilgan;
    return `<div class="kw"><h2>KP kutmoqda: ${Z.length}</h2>${Z.map((z) => `<div class="kq"><div><b>${esc(z.ism)}</b>${[z.turi, z.manzil].filter(Boolean).map(esc).join(', ')}<br>${z.muddat ? qoldi(z.muddat) : (z.zamer ? 'Zamer: ' + z.zamer.slice(8, 10) + '.' + z.zamer.slice(5, 7) : 'Hali o\'lchanmagan')}</div><button class="kt${z.muddat ? ' ol' : ''}" data-yarat="${Number(z.id)}">KP yaratish</button></div>`).join('') || '<p class="bos1">Hammasiga KP berilgan.</p>'}
      <h2>Berilgan KP: ${K.length}</h2>${K.map((z) => `<div class="kq"><div><b>${esc(z.ism)}</b>${som(z.narx)} so'm<br>${z.rozi ? '<span class="yash">Mijoz "Menga ma\'qul" bosdi</span>' : z.kalit ? (z.ochdi ? `Mijoz ochdi: ${vaqt(z.ochdi)}${z.soni > 1 ? `, ${Number(z.soni)} marta` : ''}` : '<span class="qizil">Mijoz hali ochmagan</span>') : 'Havolasiz, eski usulda berilgan'}</div><button class="kt" data-${z.kalit ? 'kor' : 'yarat'}="${Number(z.id)}">${z.kalit ? 'Ochish' : 'Havola qilish'}</button></div>`).join('')}</div>`;
  }
  function shakl() {
    const z = F.z;
    return `<div class="kw"><div class="kh"><button class="kt" data-a="orqa" aria-label="Orqaga">←</button><div><h2>${esc(z.ism)}</h2><span class="muted">${[z.turi, z.manzil].filter(Boolean).map(esc).join(', ')}</span></div></div>
      ${z.olcham ? `<div class="bot-o">Zamerdagi o'lcham:\n${esc(z.olcham)}</div>` : ''}
      ${F.band.map((b, i) => `<div class="kb"><div class="kb-1"><select class="fi" data-b="${i}.nom" aria-label="Mahsulot">${MAH.map((m) => `<option${m === b.nom ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select><button data-och="${i}" aria-label="O'chirish"${F.band.length < 2 ? ' disabled style="opacity:.3"' : ''}>×</button></div>
        <div class="kb-2"><div><label class="fl" for="k${i}e">Eni, m</label><input class="fi" id="k${i}e" inputmode="decimal" data-b="${i}.eni" value="${esc(b.eni)}"></div><div><label class="fl" for="k${i}b">Bo'yi, m</label><input class="fi" id="k${i}b" inputmode="decimal" data-b="${i}.boyi" value="${esc(b.boyi)}"></div><div><label class="fl" for="k${i}s">Soni</label><input class="fi" id="k${i}s" inputmode="numeric" data-b="${i}.soni" value="${esc(b.soni)}"></div></div>
        <div class="kb-3"><div><label class="fl" for="k${i}i">Rangi, izoh</label><input class="fi" id="k${i}i" data-b="${i}.izoh" maxlength="200" placeholder="RAL 7016" value="${esc(b.izoh)}"></div><div><label class="fl" for="k${i}n">Narxi, so'm</label><input class="fi" id="k${i}n" inputmode="numeric" data-b="${i}.narx" value="${b.narx ? som(son(b.narx)) : ''}"></div></div></div>`).join('')}
      <button class="kt" data-a="band">+ Mahsulot qo'shish</button>
      <h2>Rasm yoki 3D ko'rinish</h2><p class="muted" style="font-size:14px">Bo'lmasa, shu mahsulotdan tayyor ishimiz rasmi chiqadi.</p>
      <div class="rs">${F.rasm.map((r, i) => `<figure><img src="${esc(r)}" alt=""><button data-rasm="${i}" aria-label="Rasmni olib tashlash">×</button></figure>`).join('')}${F.rasm.length < 4 ? '<label>+ Rasm<input type="file" id="kp-fayl" accept="image/*" multiple></label>' : ''}</div>
      <h2>Shartlar</h2><div class="kb-3" style="margin-top:8px"><div><label class="fl" for="kp-mud">Tayyor bo'lish muddati</label><input class="fi" id="kp-mud" data-s="muddat" maxlength="120" placeholder="Masalan: 20 kun" value="${esc(F.muddat)}"></div><div><label class="fl" for="kp-tol">To'lov tartibi</label><input class="fi" id="kp-tol" data-s="tolov" maxlength="160" value="${esc(F.tolov)}"></div></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${TOLOV.map((t, i) => `<button class="kt" style="font-size:14px;min-height:44px" data-tl="${i}">${esc(i ? 'Kelishilgan holda' : '50 / 50')}</button>`).join('')}</div>
      <div class="kj"><div>Jami<b id="kp-jami">${som(jami())} so'm</b></div><button class="kt qo" data-a="saqla">Havola tayyorlash</button></div></div>`;
  }
  const xabar = (t) => `Assalomu alaykum, ${t.ism}! Zamer uchun rahmat. Loyihangiz bo'yicha taklifimiz tayyor, shu havolada ko'rasiz:\n${MANZIL}${t.kalit}\n\nSavolingiz bo'lsa, yozing yoki qo'ng'iroq qiling.`;
  function natija() {
    const t = tayyor, x = encodeURIComponent(xabar(t)), tel = String(t.tel || '').replace(/\D/g, '');
    return `<div class="kw"><div class="kh"><button class="kt" data-a="orqa" aria-label="Orqaga">←</button><div><h2>${esc(t.ism)}: KP tayyor</h2><span class="muted">${som(t.narx)} so'm</span></div></div>
      <div class="hav">${esc(MANZIL.replace('https://', '') + t.kalit)}</div>
      <label class="fl" for="kp-xab">Mijozga xabar</label><textarea class="fi xm" id="kp-xab" readonly>${esc(xabar(t))}</textarea>
      <div class="hx" style="margin-top:12px"><a class="kt ya" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${x}">WhatsApp</a><a class="kt qo" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(MANZIL + t.kalit)}&text=${encodeURIComponent(xabar(t).replace(MANZIL + t.kalit, '').replace(/\n+/g, ' '))}">Telegram</a><button class="kt" data-a="nusxa">Nusxa olish</button><a class="kt" target="_blank" rel="noopener" href="${esc(MANZIL + t.kalit)}?ozim=1">Mijoz ko'zi bilan</a></div>
      <button class="kt" style="margin-top:10px;width:100%" data-yarat="${Number(t.id)}">Tuzatish</button></div>`;
  }
  function chiz() { $('kp-body').innerHTML = tayyor ? natija() : F ? shakl() : royxat(); }

  async function yukla() {
    const { data, error } = await db.rpc('kp_royxat');
    if (error) { $('kp-body').innerHTML = `<div class="empty"><div class="empty-t">Yuklanmadi</div><p>${esc(error.message)}</p><button class="btn btn-a" data-a="qayta" style="margin-top:14px">Qayta urinish</button></div>`; return; }
    D = data; if (!F && !tayyor) chiz();
  }
  function kichik(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob((b) => (b ? ok(b) : no(new Error('Rasm ochilmadi'))), 'image/jpeg', 0.84); }; i.onerror = () => no(new Error('Rasm ochilmadi')); i.src = u; }); }
  async function rasmlar(fs) {
    for (const f of [...fs].slice(0, 4 - F.rasm.length)) {
      try { const b = await kichik(f), nom = `kp/${crypto.randomUUID()}.jpg`; const { error } = await db.storage.from('zakaz-files').upload(nom, b, { contentType: 'image/jpeg' }); if (error) throw error; F.rasm.push(db.storage.from('zakaz-files').getPublicUrl(nom).data.publicUrl); } catch (e) { toast('⚠️', 'Rasm yuklanmadi', e.message || ''); }
    }
    chiz();
  }
  async function saqla() {
    if (band) return;
    if (F.band.some((b) => !son(b.eni) || !son(b.boyi))) return toast('⚠️', 'O\'lchamni yozing', 'Har mahsulotning eni va bo\'yi kerak');
    if (!jami()) return toast('⚠️', 'Narxni yozing', '');
    band = true;
    const { data, error } = await db.rpc('kp_saqla', { p_zakaz: F.z.id, p_data: { band: F.band.map((b) => ({ nom: b.nom, eni: son(b.eni), boyi: son(b.boyi), soni: Math.max(1, son(b.soni)), izoh: b.izoh.trim(), narx: son(b.narx) })), rasm: F.rasm, muddat: F.muddat.trim(), tolov: F.tolov.trim() } });
    band = false;
    if (error) return toast('⚠️', 'Saqlanmadi', error.message);
    tayyor = { id: F.z.id, ism: F.z.ism, tel: F.z.tel, narx: jami(), kalit: data }; F = null; chiz(); window.scrollTo(0, 0); yukla();
  }
  function bog() {
    const el = $('kp-body'); if (el.dataset.b) return; el.dataset.b = 1;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.yarat || d.kor) {
        const z = [...D.kutadi, ...D.berilgan].find((x) => x.id === Number(d.yarat || d.kor)); if (!z) return;
        if (d.kor) { tayyor = z; F = null; } else { tayyor = null; const k = z.data; F = { z, band: k ? k.band.map((x) => ({ ...x, izoh: x.izoh || '' })) : olchamdan(z.olcham, z.turi).map((x, i, L) => (L.length === 1 && z.narx ? { ...x, narx: String(z.narx) } : x)), rasm: k?.rasm || [], muddat: k?.muddat || '', tolov: k ? k.tolov || '' : TOLOV[0] }; }
        chiz(); return window.scrollTo(0, 0);
      }
      if (d.och) { F.band.splice(Number(d.och), 1); return chiz(); }
      if (d.rasm) { F.rasm.splice(Number(d.rasm), 1); return chiz(); }
      if (d.a === 'band') { F.band.push({ ...F.band[F.band.length - 1], eni: '', boyi: '', soni: '1', narx: '' }); return chiz(); }
      if (d.tl) { F.tolov = TOLOV[d.tl]; $('kp-tol').value = F.tolov; return; }
      if (d.a === 'orqa') { F = null; tayyor = null; return chiz(); }
      if (d.a === 'saqla') return saqla();
      if (d.a === 'nusxa') return navigator.clipboard.writeText(xabar(tayyor)).then(() => toast('✅', 'Nusxa olindi', ''), () => $('kp-xab').select());
      if (d.a === 'qayta') return yukla();
    });
    el.addEventListener('input', (e) => { const d = e.target.dataset; if (d.s) F[d.s] = e.target.value; if (d.b) { const [i, k] = d.b.split('.'); F.band[i][k] = e.target.value; if (k === 'narx') $('kp-jami').textContent = som(jami()) + ' so\'m'; } });
    el.addEventListener('change', (e) => { if (e.target.id === 'kp-fayl') return rasmlar(e.target.files); const d = e.target.dataset; if (d.b && d.b.endsWith('.narx') && e.target.value) e.target.value = som(son(e.target.value)); });
  }
  window.kpRenderPage = function (p) { if (p !== 'kp') return; bog(); yukla(); };
})();
