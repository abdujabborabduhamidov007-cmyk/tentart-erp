/* Tentart ERP — "Pul nazorati" (Owner, Kassir): kim kassasini yopdi, farq, shubhali summa, Xushnud uchun Excel.
   Sanoqning o'zi /rasxod ("Kassa") da. Ma'lumot faqat rpc orqali: kassa_nazorat, kassa_tasdiq, kassa_sanoqlar, pul_shubha. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (ic, t, s) => (typeof notif === 'function' ? notif(ic, t, s) : null);
  const fmt = (n) => Math.round(Math.abs(+n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fV = (n, v) => (+n < 0 ? '−' : '') + (v === 'usd' ? '$' + fmt(Math.trunc(n)) + (Math.abs(n) % 1 > 0.004 ? '.' + (Math.abs(n) % 1).toFixed(2).slice(2) : '') : fmt(n) + " so'm");
  const OY = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
  const kunN = (s) => { const [y, m, d] = s.split('-'); return `${+d}-${OY[+m - 1]}${D && y !== D.kun.slice(0, 4) ? ' ' + y : ''}`; };
  const soat = (s) => new Date(s).toLocaleTimeString('ru-RU', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' });
  const oldin = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const H = ['naqd', 'karta', 'usd'], HN = { naqd: 'naqd', karta: 'kartada', usd: 'dollar' };
  const farqlar = (f) => (f ? H.filter((h) => Math.abs(+f[h]) >= (h === 'usd' ? 1 : 1000)) : []);
  const farqM = (f) => farqlar(f).map((h) => `${HN[h]}: ${fV(Math.abs(+f[h]), h)} ${+f[h] < 0 ? 'kam' : 'ortiq'}`).join(', ');
  let D = null, xato = '', savolId = null, oxirgi = {}, ex = { a: '', b: '' };

  const css = document.createElement('style');
  css.textContent = `
  #page-pul .pw{max-width:820px}
  #page-pul h2{font-family:var(--sans);font-size:18px;font-weight:800;margin:28px 0 4px}#page-pul h2:first-child{margin-top:0}
  #page-pul a{color:var(--accent2);font-weight:700}
  #page-pul .iz{color:var(--text2);font-size:14px;line-height:1.5}
  #page-pul .q{display:flex;align-items:center;gap:14px;padding:14px 0;border-bottom:1px solid var(--border)}
  #page-pul .q>div{flex:1;min-width:0;overflow-wrap:anywhere;font-size:14px;line-height:1.5;color:var(--text2)}#page-pul .q b{display:block;color:var(--ink);font-size:16px}
  #page-pul .qz{color:var(--danger);font-weight:700}#page-pul .ys{color:var(--green);font-weight:700}
  #page-pul .tg{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  #page-pul .kt{min-height:46px;padding:0 16px;border-radius:12px;border:1px solid var(--border2);background:#fff;font-size:15px;font-weight:700;color:var(--ink);flex:none}
  #page-pul .kt.ol{background:var(--gold);border-color:var(--gold)}#page-pul .kt.qo{background:var(--ink);border-color:var(--ink);color:#F5F0E8}
  #page-pul button:focus-visible,#page-pul input:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}
  #page-pul .ki{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px}
  #page-pul .ki span{text-align:center;border-radius:10px;padding:7px 2px;font-size:12px;background:var(--bg3);color:var(--text2);line-height:1.35}#page-pul .ki b{display:block;font-size:12px}
  #page-pul .ki .m{background:#DCE9DF;color:var(--green)}#page-pul .ki .f{background:#F3E0C2;color:#7A450A}#page-pul .ki .y{background:#F3DEDA;color:var(--danger)}
  #page-pul .ka{background:#fff;border:1px solid var(--border);border-radius:16px;padding:16px;margin-top:12px}
  #page-pul .ka h3{font-family:var(--sans);font-size:17px;font-weight:800;margin:0}
  #page-pul .su{font-weight:800;white-space:nowrap;font-size:16px;flex:none}
  #page-pul .sn{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}#page-pul .sn label{font-size:13px;font-weight:700;color:var(--text2)}#page-pul .sn input,#page-pul textarea{width:100%;min-height:48px;font-size:16px;border:1px solid var(--border2);border-radius:12px;padding:10px 12px;background:#fff;margin-top:4px;font-family:inherit}
  @media(max-width:560px){#page-pul .q.us{flex-wrap:wrap}#page-pul .q.us .tg{width:100%;margin:0}#page-pul .q.us .kt{flex:1}}`;
  document.head.appendChild(css);

  async function yukla(jim) {
    const el = $('pul-body'); if (!D && !jim) el.innerHTML = '<div class="muted">Yuklanmoqda…</div>';
    const { data, error } = await db.rpc('kassa_nazorat');
    xato = error ? error.message : ''; if (data) D = data;
    if (D && !ex.a) { ex.b = D.kun; ex.a = D.kun.slice(0, 8) + '01'; }
    chiz();
  }

  function kunHolat(p, s) {
    const k = p.kunlar.find((x) => x.sana === s);
    if (k) return [k.birinchi || !farqlar(k.farq).length ? 'm' : 'f', k.birinchi ? 'boshi' : farqlar(k.farq).length ? 'farq' : 'mos'];
    if (!p.boshladi || s < p.boshladi) return ['', '–'];
    return s === D.kun ? ['', 'bugun'] : ['y', "yo'q"];
  }
  function kunQator(k) {
    const f = farqlar(k.farq);
    const ol = k.birinchi ? 'Birinchi sanoq. Hisob shundan boshlandi' : f.length ? `<span class="qz">${esc(farqM(k.farq))}</span>` : '<span class="ys">Mos</span>';
    return `<div class="q us"><div><b>${kunN(k.sana)} · ${soat(k.at)}</b>${ol}${k.sabab ? `<br>Sabab: ${esc(k.sabab)}` : ''}<br>${k.yozuv} ta yozuv · sanoqda ${H.filter((h) => +k.sanoq[h]).map((h) => `${HN[h]} ${fV(k.sanoq[h], h)}`).join(', ') || '0'}${k.savol ? `<br><span class="qz">Siz so'radingiz: ${esc(k.savol)}</span>` : ''}</div>
      ${k.tasdiq ? '<span class="ys">✓ Tasdiqlangan</span>' : savolId === k.id ? '' : `<div class="tg" style="margin:0;flex:none"><button class="kt ol" data-a="tasdiq" data-i="${k.id}">Tasdiqlash</button><button class="kt" data-a="savol" data-i="${k.id}">Savol</button></div>`}</div>
      ${savolId === k.id ? `<div style="padding:12px 0"><textarea id="pul-sv" rows="2" aria-label="Savol" placeholder="masalan: 50 000 taksi qaysi obyektga?"></textarea><div class="tg"><button class="kt qo" data-a="savolber" data-i="${k.id}">Yuborish</button><button class="kt" data-a="savolyoq">Bekor</button></div></div>` : ''}`;
  }
  function shubQ(s) {
    const qz = { uzs: ["So'mga o'tkazish", `Dollar deb yozilgan, lekin so'm hamyonidan o'tgan`], usd: ["Dollarga o'tkazish", `So'm deb yozilgan, lekin dollar hamyonidan o'tgan`], katta: ["So'mga o'tkazish", "Dollar hamyoni, juda katta summa. Haqiqiy bo'lishi mumkin"] }[s.taklif];
    const ht = (k) => { const [a, b] = String(k || '').split('_'); return !a ? '' : a[0].toUpperCase() + a.slice(1) + (b ? { uzs: " so'm", usd: ' dollar', karta: ' karta' }[b] || '' : ''); };
    return `<div class="q us"><div><b>${kunN(s.sana)} · ${esc({ prixod: 'kirim', rasxod: 'chiqim', hisob: 'almashtirish', ichki: "o'tkazma" }[s.turi] || s.turi)} · <span class="qz" style="white-space:nowrap">${fV(s.summa, s.valyuta)}</span></b>${esc([s.zakaz, s.vid, [ht(s.kimdan), ht(s.kimga) || s.oluvchi].filter(Boolean).join(' → ')].filter(Boolean).join(' · '))}<br>${qz[1]}</div>
      <div class="tg" style="margin:0;flex:none"><button class="kt ${s.taklif === 'katta' ? '' : 'ol'}" data-a="shub" data-i="${s.id}" data-m="${s.taklif === 'usd' ? 'usd' : 'uzs'}">${qz[0]}</button><button class="kt ${s.taklif === 'katta' ? 'ol' : ''}" data-a="shub" data-i="${s.id}" data-m="togri">To'g'ri</button></div></div>`;
  }
  function chiz() {
    const el = $('pul-body'); if (!el) return;
    if (!D) { el.innerHTML = `<div class="pw"><div class="iz qz">${esc(xato || 'Yuklanmadi')}</div><div class="tg"><button class="kt qo" data-a="qayta">Qayta urinish</button></div></div>`; return; }
    const kunlar = [...Array(7)].map((_, i) => oldin(D.kun, 6 - i));
    const QN = { keyin: 'Kech yozilgan', obyekt: 'Obyekti yo\'q', takror: 'Takror yozuv' };
    el.innerHTML = `<div class="pw">${xato ? `<div class="iz qz">${esc(xato)}</div>` : ''}
      <h2>Kim kassasini yopdi</h2>
      ${D.kishi.map((p) => { const h = p.hozir.hamyon; return `<div class="ka"><h3>${esc(p.ism)}</h3>
        <div class="iz">${h ? `Hozir bo'lishi kerak: ${H.map((x) => `<b style="white-space:nowrap">${fV(h[x].kerak, x)}</b> ${x === 'usd' ? '' : HN[x]}`).join(', ')}` : 'Hali birinchi sanoqni yozmagan. <a href="/rasxod">Rasxod daftari</a>, «Kassa» bo\'limida yozadi.'}</div>
        <div class="ki">${kunlar.map((s) => { const [c, t] = kunHolat(p, s); return `<span class="${c}"><b>${+s.slice(8)}</b>${t}</span>`; }).join('')}</div>
        ${p.kunlar.filter((k) => !k.tasdiq).map(kunQator).join('')}
        ${p.kunlar.some((k) => k.tasdiq) ? `<div class="iz" style="margin-top:10px"><span class="ys">✓</span> ${p.kunlar.filter((k) => k.tasdiq).length} kun tasdiqlangan</div>` : ''}</div>`; }).join('') || '<div class="iz">Menejer topilmadi</div>'}
      <h2>Shubhali summalar</h2>
      ${D.shubha.length ? `<div class="iz">Valyutasi hamyoniga to'g'ri kelmaydi yoki summa juda katta.</div>${D.shubha.map(shubQ).join('')}` : '<div class="iz"><span class="ys">✓</span> Shubhali summa yo\'q</div>'}
      ${oxirgi.id ? `<div class="tg"><button class="kt" data-a="shub" data-i="${oxirgi.id}" data-m="qaytar">Oxirgi qarorni qaytarish</button></div>` : ''}
      ${D.qarang.length ? `<h2>Ko'rib chiqing</h2><div class="iz">Oxirgi 14 kunda yozilgan, hali tasdiqlanmagan. To'g'ri bo'lsa, hech narsa qilish shart emas.</div>${D.qarang.slice(0, 20).map((q) => `<div class="q"><div><b>${esc(QN[q.nega])} · ${esc(q.ism)}</b>${kunN(q.sana)} · ${esc(q.izoh || '')}</div><span class="su">${q.tur === 'chiqim' ? '−' : '+'}${fV(q.summa, q.valyuta)}</span></div>`).join('')}` : ''}
      <h2>Excel</h2><div class="iz">Pul harakati va kassa sanoqlari bitta faylda, ikki varaqda.</div>
      <div class="sn"><label>Qaysi kundan<input type="date" id="pul-a" value="${ex.a}"></label><label>Qaysi kungacha<input type="date" id="pul-b" value="${ex.b}"></label></div>
      <div class="tg"><button class="kt" data-a="davr" data-m="0">Bugun</button><button class="kt" data-a="davr" data-m="6">7 kun</button><button class="kt" data-a="davr" data-m="oy">Shu oy</button></div>
      <div class="tg"><button class="kt qo" data-a="excel" style="flex:1;min-height:54px">Excel yuklash</button></div></div>`;
  }

  // ---------- .xlsx: kutubxonasiz, oddiy ZIP (siqilmagan) ----------
  const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }; })();
  function zip(fayl) {
    const E = new TextEncoder(), q = [], m = []; let off = 0;
    const le = (...x) => { const o = []; for (const [v, n] of x) for (let i = 0; i < n; i++) o.push((v >>> (8 * i)) & 255); return new Uint8Array(o); };
    for (const [nom, matn] of fayl) {
      const n = E.encode(nom), d = E.encode(matn), c = CRC(d), um = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5C21, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
      const b = le([0x04034b50, 4], ...um); q.push(b, n, d);
      m.push(le([0x02014b50, 4], [20, 2], ...um, [0, 2], [0, 2], [0, 2], [0, 4], [off, 4]), n); off += b.length + n.length + d.length;
    }
    const ml = m.reduce((a, x) => a + x.length, 0);
    return new Blob([...q, ...m, le([0x06054b50, 4], [0, 2], [0, 2], [fayl.length, 2], [fayl.length, 2], [ml, 4], [off, 4], [0, 2])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const xe = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ustun = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
  // ustunlar: [nom, kenglik, tur: 't' matn | 'n' son | 'd' sana]
  function varaq(us, qat) {
    const kat = (r, i, v, t) => { const a = ustun(i) + r; if (v === null || v === undefined || v === '') return ''; if (t === 'n') return `<c r="${a}" s="2"><v>${+v}</v></c>`; if (t === 'd') return `<c r="${a}" s="1"><v>${Math.round(Date.parse(v + 'T00:00:00Z') / 864e5) + 25569}</v></c>`; return `<c r="${a}" t="inlineStr"${t === 'h' ? ' s="3"' : ''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`; };
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${us.map((u, i) => `<col min="${i + 1}" max="${i + 1}" width="${u[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${us.map((u, i) => kat(1, i, u[0], 'h')).join('')}</row>${qat.map((q, j) => `<row r="${j + 2}">${q.map((v, i) => kat(j + 2, i, v, us[i][2])).join('')}</row>`).join('')}</sheetData>${qat.length ? `<autoFilter ref="A1:${ustun(us.length - 1)}${qat.length + 1}"/>` : ''}</worksheet>`;
  }
  function xlsx(var_) {
    const B = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', N = 'http://schemas.openxmlformats.org/', O = N + 'officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    return zip([['[Content_Types].xml', `${B}<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${var_.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${B}<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${B}<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${O}"><sheets>${var_.map((v, i) => `<sheet name="${xe(v[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${B}<Relationships xmlns="${N}package/2006/relationships">${var_.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${O}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${O}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${B}<styleSheet xmlns="${N}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFE8DA"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="4" applyNumberFormat="1"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`],
      ...var_.map((v, i) => [`xl/worksheets/sheet${i + 1}.xml`, varaq(v[1], v[2])])]);
  }
  async function excel(b) {
    const a1 = $('pul-a').value, b1 = $('pul-b').value; if (!a1 || !b1 || a1 > b1) return toast('⚠️', 'Sanani tekshiring', '');
    ex = { a: a1, b: b1 }; b.disabled = true; b.textContent = 'Tayyorlanmoqda…';
    try {
      const { data: hm, error: e0 } = await db.from('hamyonlar').select('kod,nom'); if (e0) throw e0;
      const nm = Object.fromEntries((hm || []).map((x) => [x.kod, x.nom])), R = [];
      for (let i = 0; ; i += 1000) { const { data, error } = await db.from('pul_harakati').select('*').gte('sana', a1).lte('sana', b1).order('sana').order('id').range(i, i + 999); if (error) throw error; R.push(...data); if (data.length < 1000) break; }
      const TN = { prixod: 'Prixod', rasxod: 'Rasxod', ichki: "Ichki o'tkazma", hisob: 'Valyuta / hisob', eski_prixod: 'Eski prixod', eski_rasxod: 'Eski rasxod' }, YN = { asosiy: 'Asosiy', qoshimcha: "Qo'shimcha" };
      const s1 = R.map((r) => [r.sana, nm[r.kimdan] || r.kimdan, nm[r.kimga] || r.kimga || r.oluvchi, TN[r.turi] || r.turi, YN[r.yonalish] || r.yonalish, r.zakaz, r.vid, r.izoh, r.valyuta === 'usd' ? null : r.summa, r.valyuta === 'usd' ? r.summa : null, r.kurs, r.summa_usd, r.manba]);
      const { data: sn, error: e2 } = await db.rpc('kassa_sanoqlar', { p_a: a1, p_b: b1 }); if (e2) throw e2;
      const s2 = []; (sn || []).forEach((k) => H.forEach((h) => s2.push([k.sana, k.ism, { naqd: "Naqd so'm", karta: 'Karta', usd: 'Dollar' }[h], k.kerak ? k.kerak[h] : null, k.sanoq[h], k.farq ? k.farq[h] : null, k.birinchi ? 'Birinchi sanoq' : k.sabab, k.tasdiq ? 'Tasdiqlangan' : 'Kutilmoqda'])));
      const bl = xlsx([['Pul harakati', [['Sana', 12, 'd'], ['Kimdan', 20], ['Kimga', 20], ['Turi', 16], ["Yo'nalish", 12], ['Zakaz', 28], ['Vid', 16], ['Izoh', 34], ["So'm", 16, 'n'], ['Dollar', 12, 'n'], ['Kurs', 11, 'n'], ['$ hisobida', 13, 'n'], ['Manba', 9]], s1],
        ['Kassa sanoqlari', [['Sana', 12, 'd'], ['Kim', 14], ['Hamyon', 13], ["Bo'lishi kerak", 16, 'n'], ['Sanalgan', 16, 'n'], ['Farq', 14, 'n'], ['Sabab', 34], ['Holat', 15]], s2]]);
      const l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = `Tentart_pul_${a1}_${b1}.xlsx`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 6e4);
      toast('✅', 'Excel tayyor', `${s1.length} ta yozuv`);
    } catch (e) { toast('⚠️', 'Excel chiqmadi', e.message); }
    b.disabled = false; b.textContent = 'Excel yuklash';
  }

  let bogl = false;
  function bog() {
    if (bogl) return; bogl = true;
    $('pul-body').addEventListener('change', (e) => { if (e.target.id === 'pul-a') ex.a = e.target.value; if (e.target.id === 'pul-b') ex.b = e.target.value; });
    $('pul-body').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i, m = b.dataset.m;
      if (a === 'qayta') return yukla();
      if (a === 'savol') { savolId = i; chiz(); $('pul-sv').focus(); return; }
      if (a === 'savolyoq') { savolId = null; return chiz(); }
      if (a === 'davr') { ex.b = D.kun; ex.a = m === 'oy' ? D.kun.slice(0, 8) + '01' : oldin(D.kun, +m); $('pul-a').value = ex.a; $('pul-b').value = ex.b; return; }
      if (a === 'excel') return excel(b);
      let r, ok;
      if (a === 'savolber') { const t = $('pul-sv').value.trim(); if (t.length < 3) return toast('⚠️', 'Savolni yozing', ''); b.disabled = true; r = await db.rpc('kassa_tasdiq', { p_id: i, p_savol: t }); ok = ['💬', 'Savol yuborildi', "Daftarida ko'radi"]; if (!r.error) savolId = null; }
      if (a === 'tasdiq') { b.disabled = true; r = await db.rpc('kassa_tasdiq', { p_id: i }); ok = ['✅', 'Tasdiqlandi', `${r.data || 0} ta yozuv bilan`]; }
      if (a === 'shub') { b.disabled = true; r = await db.rpc('pul_shubha', { p_id: i, p_amal: m }); ok = ['✅', m === 'qaytar' ? 'Qaytarildi' : m === 'togri' ? "To'g'ri deb belgilandi" : "Valyuta o'zgartirildi", '']; if (!r.error) oxirgi = m === 'qaytar' ? {} : { id: i }; }
      if (!r) return;
      if (r.error) { b.disabled = false; return toast('⚠️', "Bo'lmadi", r.error.message); }
      toast(...ok); yukla(true);
    });
  }
  window.pulRenderPage = function (p) { if (p !== 'pul') return; bog(); yukla(); };
})();
