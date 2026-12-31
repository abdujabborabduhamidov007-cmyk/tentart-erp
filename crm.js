/* Tentart ERP — "Mijozlar": operator CRM'i. Bosqichlar ustun bo'lib turadi, mijoz kartasi yonidan ochiladi.
   Ma'lumot faqat rpc orqali: crm_doska, crm_natija, crm_tarix, crm_yozuv (bazada Owner/Operator tekshiriladi).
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
  const SABAB = ['Qimmat', 'Boshqadan oldi', 'Hozir kerak emas', 'Hududimiz emas', 'Shunchaki so\'radi', 'Boshqa'];
  const MAH = ['Pergola', 'Gilotina', 'Markiza', 'Surma eshik', 'Loft eshik', 'Qishki bog\'', 'Boshqa'];
  const ZST = { zamer: 'Zamer', kp_tayyor: 'KP tayyor', zakaz: 'Zakaz', rad_etildi: 'Rad etildi' };
  let D = null, och = null, tur = '', tarix = null, band = false, qolda = false;

  const css = document.createElement('style');
  css.textContent = `
  #page-mijoz{--ch:calc(100dvh - 76px)}
  #page-mijoz button:focus-visible,#page-mijoz a:focus-visible,#page-mijoz .k:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}
  #page-mijoz .fi{font-size:16px;min-width:0}
  #page-mijoz .cbar{display:flex;align-items:center;gap:10px;margin-bottom:14px}
  #page-mijoz .cbar .fi{flex:1;max-width:340px;min-height:44px}
  #page-mijoz .cbar .qosh{min-height:44px;padding:0 18px;border:none;border-radius:12px;background:var(--gold);color:var(--ink);font-weight:800;font-size:15px;white-space:nowrap}
  #page-mijoz .cstat{margin-left:auto;display:flex;gap:18px;font-size:13px;color:var(--text2);white-space:nowrap}
  #page-mijoz .cstat b{color:var(--ink);font-size:16px;font-variant-numeric:tabular-nums}
  #page-mijoz .cstat .qizil,#page-mijoz .cstat .qizil b{color:var(--danger)}
  #page-mijoz .cbtn{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--border2);background:var(--bg2);font-size:14px;font-weight:600;white-space:nowrap}
  #page-mijoz .cbtn[aria-pressed=true]{background:var(--ink);color:#F5F0E8}
  #page-mijoz .dos{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(166px,1fr);gap:10px;overflow-x:auto;height:calc(var(--ch) - 150px);min-height:420px}
  #page-mijoz .us{display:flex;flex-direction:column;min-height:0;min-width:0}
  #page-mijoz .us-b{padding:0 2px 10px;border-bottom:3px solid var(--us);margin-bottom:8px}
  #page-mijoz .us-b h3{font-family:var(--sans);font-size:14px;font-weight:800}
  #page-mijoz .us-b span{font-size:13px;color:var(--text2);font-variant-numeric:tabular-nums}
  #page-mijoz .us-l{overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:6px;padding-bottom:20px}
  #page-mijoz .k{display:block;width:100%;text-align:left;border:1px solid var(--border);border-radius:10px;background:#fff;padding:10px 12px;font-size:13px;line-height:1.4;color:var(--text2);overflow-wrap:anywhere}
  #page-mijoz .k:hover{border-color:var(--gold)}
  #page-mijoz .k[aria-current=true]{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
  #page-mijoz .k-1{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
  #page-mijoz .k-1 b{color:var(--ink);font-size:15px;min-width:0}
  #page-mijoz .k-1 time{font-size:12px;flex:none;font-variant-numeric:tabular-nums}
  #page-mijoz .k .qizil{color:var(--danger);font-weight:700}
  #page-mijoz .k .pul{color:var(--ink);font-weight:700;font-variant-numeric:tabular-nums}
  #page-mijoz .us-bo{font-size:13px;color:var(--text3);padding:14px 4px}
  #page-mijoz .tabs{display:none}
  #page-mijoz .parda{position:fixed;inset:0;background:rgba(26,26,26,.35);z-index:240;border:none;width:100%}
  #page-mijoz .yon{position:fixed;top:0;right:0;bottom:0;width:min(480px,100vw);background:var(--bg2);z-index:250;display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(26,26,26,.18)}
  #page-mijoz .y-b{display:flex;align-items:flex-start;gap:12px;padding:20px 20px 14px;border-bottom:1px solid var(--border)}
  #page-mijoz .y-b>div{flex:1;min-width:0;overflow-wrap:anywhere}
  #page-mijoz .y-b h2{font-family:var(--sans);font-size:21px;font-weight:800;line-height:1.2}
  #page-mijoz .y-x{width:44px;height:44px;border:1px solid var(--border2);border-radius:12px;background:#fff;font-size:22px;line-height:1;flex:none}
  #page-mijoz .y-t{flex:1;overflow-y:auto;padding:16px 20px}
  #page-mijoz .bos{display:flex;gap:4px;margin-top:12px}
  #page-mijoz .bos i{flex:1;height:5px;border-radius:9px;background:var(--bg5)}
  #page-mijoz .mal{display:grid;grid-template-columns:104px 1fr;gap:8px 12px;font-size:15px;margin-bottom:20px}
  #page-mijoz .mal dt{color:var(--text2);font-size:14px}
  #page-mijoz .mal dd{overflow-wrap:anywhere}
  #page-mijoz .len{list-style:none;border-top:1px solid var(--border)}
  #page-mijoz .len li{padding:12px 0;border-bottom:1px solid var(--border);font-size:14px;line-height:1.5;overflow-wrap:anywhere}
  #page-mijoz .len time{color:var(--text2);font-size:13px;margin-right:8px;font-variant-numeric:tabular-nums}
  #page-mijoz .y-p{border-top:1px solid var(--border);padding:12px 20px calc(12px + env(safe-area-inset-bottom));background:#fff}
  #page-mijoz .y-q{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:12px;background:var(--green);color:#fff;font-weight:800;font-size:17px;text-decoration:none;margin-bottom:8px;font-variant-numeric:tabular-nums}
  #page-mijoz .y-n{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
  #page-mijoz .y-n button{min-height:48px;border-radius:12px;border:1px solid var(--border2);background:#fff;font-size:14px;font-weight:700;padding:4px;grid-column:span 2}
  #page-mijoz .y-n .kat{background:var(--ink);color:#F5F0E8;border-color:var(--ink)}
  #page-mijoz .y-n button.y2{grid-column:span 3}
  #page-mijoz .y-n [aria-pressed=true]{background:var(--gold);color:var(--ink);border-color:var(--gold)}
  #page-mijoz .crm-eshit{min-height:44px;margin:6px 0}
  #page-mijoz audio{width:100%;height:44px;margin:6px 0;display:block}
  #page-mijoz .crm-f{display:flex;flex-direction:column;gap:12px;margin-bottom:20px}
  #page-mijoz .crm-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #page-mijoz .crm-2>div{min-width:0}
  #page-mijoz .crm-ch{display:flex;flex-wrap:wrap;gap:8px}
  #page-mijoz .crm-ch button{min-height:44px;padding:0 14px;border-radius:99px;border:1px solid var(--border2);background:#fff;font-size:14px;font-weight:600}
  #page-mijoz .crm-ch [aria-pressed=true]{background:var(--ink);color:#F5F0E8}
  @media(max-width:900px){
    #page-mijoz .cbar{flex-wrap:wrap;margin-bottom:10px}
    #page-mijoz .cbar .fi{max-width:none;flex:1 1 0}
    #page-mijoz .cbar .cbtn{order:6;flex:1}
    #page-mijoz .cstat{order:5;width:100%;margin:0;justify-content:space-between;gap:8px}
    #page-mijoz .tabs{display:flex;gap:18px;overflow-x:auto;margin:0 -16px 10px;padding:0 16px;position:sticky;top:64px;background:var(--bg);z-index:5;scrollbar-width:none}
    #page-mijoz .tabs button{flex:none;min-height:48px;border:none;background:none;border-bottom:3px solid transparent;font-size:15px;font-weight:700;color:var(--text2)}
    #page-mijoz .tabs [aria-selected=true]{color:var(--ink);border-color:var(--us)}
    #page-mijoz .tabs b{font-variant-numeric:tabular-nums;margin-left:4px}
    #page-mijoz .dos{display:block;height:auto;min-height:0}
    #page-mijoz .us{display:none}#page-mijoz .us.on{display:block}
    #page-mijoz .us-b{display:none}
    #page-mijoz .us-l{overflow:visible;gap:0}
    #page-mijoz .k{border-width:0 0 1px;border-radius:0;background:none;padding:13px 0;font-size:14px}
    #page-mijoz .k-1 b{font-size:16px}
    #page-mijoz .yon{width:100vw}
  }`;
  document.head.appendChild(css);

  function forma(x) {
    let h = '';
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
    return h;
  }

  // Ustunlar: amoCRM'dagidek. Bitta mijoz bitta ustunda turadi.
  const USTUN = [['yangi', 'Yangi', '#7A9CC6'], ['aloqa', 'Gaplashildi', '#C9A96E'], ['oylayapti', 'O\'ylayapti', '#D98E4A'], ['zamer', 'Zamer', '#8D78B8'], ['kp', 'KP berildi', '#4F8F6B'], ['zakaz', 'Zakaz', '#2F6B45']];
  let qidir = '', tab = 'yangi', korin = 'dos', QOLDA = null;
  const pul = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + ' mlrd' : n >= 1e6 ? Math.round(n / 1e6) + ' mln' : String(n || 0));
  const topil = () => D.kartalar.find((x) => x.t9 === och) || QOLDA;
  const mos = (x) => { if (!qidir) return true; const q = qidir.toLowerCase(), r = q.replace(/\D/g, ''); return [x.ism, x.tuman, x.mahsulot].some((v) => String(v || '').toLowerCase().includes(q)) || (r.length > 2 && String(x.tel || '').replace(/\D/g, '').includes(r)); };
  const qong = (x) => (x.qvaqt == null ? '' : x.yon === 0 ? (x.javob ? 'U qo\'ng\'iroq qildi, ' + daq(x.sek) : 'Qo\'ng\'irog\'i javobsiz qoldi') : x.javob ? 'Gaplashildi, ' + daq(x.sek) : 'Qo\'ng\'iroqni olmadi');

  const qisqa = (t) => { const m = String(t || '').replace(/\D/g, '').match(/^998(\d\d)(\d{3})(\d\d)(\d\d)$/); return m ? `${m[1]} ${m[2]}-${m[3]}-${m[4]}` : String(t || ''); };
  function karta(x) {
    const voron = ['zamer', 'kp', 'zakaz'].includes(x.bosqich), v = voron ? x.vaqt : x.qvaqt || x.vaqt, kech = x.keyingi && x.keyingi <= D.bugun;
    const javobsiz = x.yon === 0 && !x.javob && x.bosqich !== 'rad' && Date.now() - new Date(x.qvaqt) < 7 * 864e5;
    const past = javobsiz ? '<span class="qizil">Javobsiz qo\'ng\'iroq</span>' : kech ? '<span class="qizil">Bugun qo\'ng\'iroq qiling</span>'
      : x.bosqich === 'zamer' ? (x.zamer ? `<span class="${x.zamer < D.bugun ? 'qizil' : 'pul'}">Zamer: ${kun(x.zamer)}</span>` : '<span class="qizil">Kuni belgilanmagan</span>')
        : x.narx ? `<span class="pul">${pul(x.narx)} so'm</span>` : voron ? '' : esc(x.izoh || qong(x)).slice(0, 90);
    return `<button class="k" data-och="${esc(x.t9)}" aria-current="${och === x.t9}"><span class="k-1"><b>${esc(x.ism || qisqa(x.tel))}</b><time>${kun(x.keyingi || (v ? new Date(v).toLocaleDateString('sv-SE', TZ) : D.bugun))}</time></span>${[x.mahsulot, x.tuman].filter(Boolean).map(esc).join(', ') || (x.ism ? esc(qisqa(x.tel)) : 'Ismi noma\'lum')}${past ? '<br>' + past : ''}</button>`;
  }
  const royxat = (L, bo) => (L.length ? L.map(karta).join('') : `<p class="us-bo">${qidir ? 'Topilmadi' : bo}</p>`);
  const BOSH = { yangi: 'Hammasiga javob berilgan', aloqa: 'Natijasiz suhbat yo\'q', oylayapti: 'Hozircha hech kim', zamer: 'Zamer kutayotgan yo\'q', kp: 'KP yo\'q', zakaz: 'Zakaz yo\'q' };

  function yon() {
    if (qolda) return `<button class="parda" data-a="qyop" aria-label="Yopish"></button><aside class="yon" role="dialog" aria-label="Yangi mijoz"><div class="y-b"><div><h2>Yangi mijoz</h2></div><button class="y-x" data-a="qyop" aria-label="Yopish">×</button></div><div class="y-t"><form class="crm-f" data-f="yangi"><div><label class="fl" for="cq-t">Telefon</label><input class="fi" id="cq-t" inputmode="tel" placeholder="+998 90 123 45 67" maxlength="20"></div><div><label class="fl" for="cq-i">Ismi</label><input class="fi" id="cq-i" maxlength="120"></div><button type="submit" class="bp">Davom etish</button></form></div></aside>`;
    const x = och && topil(); if (!x) return '';
    const i = USTUN.findIndex((u) => u[0] === x.bosqich), tel = String(x.tel || '').replace(/[^\d+]/g, ''), voron = ['zamer', 'kp', 'zakaz'].includes(x.bosqich);
    const M = [['Mahsulot', x.mahsulot], ['Manzil', x.tuman], ['O\'lcham', x.olcham && x.olcham + ' m²'], ['Narx', x.narx && Number(x.narx).toLocaleString('ru-RU') + ' so\'m'], ['Qayerdan', { instagram: 'Instagram', telefon: 'Qo\'ng\'iroq', qolda: 'Qo\'lda yozilgan' }[x.manba] || x.manba], ['Zamer kuni', x.zamer && kun(x.zamer)], ['Qayta aloqa', x.keyingi && kun(x.keyingi)], ['Izoh', x.izoh]].filter((m) => m[1]);
    const T = [];
    if (tarix) {
      (tarix.zakaz || []).forEach((z) => T.push([z.sana, `<b>${esc(ZST[z.status] || z.status)}</b> · ${esc(z.turi)} · №${Number(z.id)}`, kun(z.sana)]));
      (tarix.natija || []).forEach((n) => T.push([n.at, `<b>${esc(NAT[n.natija]?.[0])}</b>${n.izoh ? '. ' + esc(n.izoh) : ''} (${esc(n.kim)})`]));
      (tarix.qong || []).forEach((q) => T.push([q.at, `${q.yon === 0 ? 'Mijoz qo\'ng\'iroq qildi' : 'Biz qo\'ng\'iroq qildik'}, ${q.javob ? daq(q.sek) : '<span style="color:var(--danger)">javobsiz</span>'}${q.xulosa ? '<br>' + esc(q.xulosa) : ''}${q.yoz ? `<br><button class="btn btn-g crm-eshit" data-yoz="${esc(q.id)}">▶ Suhbatni eshitish</button>` : ''}`]));
      T.sort((a, b) => new Date(b[0]) - new Date(a[0]));
    }
    const tug = [['z', 'Zamer', 'kat'], ['o', 'O\'ylayapti', ''], ['j', 'Olmadi', ''], ['r', 'Rad etdi', 'y2'], ['x', 'Mijoz emas', 'y2']];
    return `<button class="parda" data-a="yopil" aria-label="Yopish"></button><aside class="yon" role="dialog" aria-label="${esc(x.ism || x.tel || 'Mijoz')}"><div class="y-b"><div><h2>${esc(x.ism || 'Ismi noma\'lum')}</h2><div class="muted" style="font-size:14px;margin-top:4px">${esc(i < 0 ? 'Yangi mijoz' : USTUN[i][1])}</div><div class="bos" aria-hidden="true">${USTUN.map((u, n) => `<i${n <= i ? ` style="background:${USTUN[i][2]}"` : ''}></i>`).join('')}</div></div><button class="y-x" data-a="yopil" aria-label="Yopish">×</button></div>
      <div class="y-t">${forma(x)}<dl class="mal">${M.map((m) => `<dt>${esc(m[0])}</dt><dd>${esc(m[1])}</dd>`).join('')}</dl><ul class="len">${tarix ? T.map((t) => `<li><time>${t[2] || vaqt(t[0])}</time>${t[1]}</li>`).join('') || '<li>Hali yozuv yo\'q.</li>' : '<li>Yuklanmoqda…</li>'}</ul></div>
      <div class="y-p">${tel ? `<a class="y-q" href="tel:${esc(tel)}">${esc(x.tel)}</a>` : '<p class="us-bo">Telefon raqami yozilmagan</p>'}${voron ? '<button class="cbtn" style="width:100%;min-height:48px" data-a="voron">Zamer voronkasida ochish</button>' : `<div class="y-n" role="group" aria-label="Suhbat natijasi">${tug.map((t) => `<button class="${t[2]}" data-n="${t[0]}" aria-pressed="${tur === t[0]}">${t[1]}</button>`).join('')}</div>`}</div></aside>`;
  }

  function chiz() {
    const K = D.kartalar, G = (g) => K.filter((x) => x.bosqich === g && mos(x)), b = D.bugungi, ega = D.rol === 'Owner', el = $('mijoz-body');
    const sk = {}; el.querySelectorAll('.us-l').forEach((u) => { sk[u.dataset.u] = u.scrollTop; }); const yt = el.querySelector('.y-t')?.scrollTop, dl = el.querySelector('.dos')?.scrollLeft;
    const rad = K.filter((x) => x.bosqich === 'rad'), bosh = K.filter((x) => x.bosqich === 'boshqa');
    let h = `<div class="cbar"><input class="fi" id="crm-q" type="search" placeholder="Ism yoki telefon" aria-label="Mijoz qidirish" value="${esc(qidir)}"><button class="qosh" data-a="qolda">+ Mijoz</button>
      ${rad.length ? `<button class="cbtn" data-kr="rad" aria-pressed="${korin === 'rad'}">Rad etganlar ${rad.length}</button>` : ''}${bosh.length ? `<button class="cbtn" data-kr="boshqa" aria-pressed="${korin === 'boshqa'}">Boshqa raqamlar ${bosh.length}</button>` : ''}
      <div class="cstat"><span>Bugun: <b>${D.qong.jami}</b> qo'ng'iroq</span><span class="${D.qong.javobsiz ? 'qizil' : ''}"><b>${D.qong.javobsiz}</b> javobsiz</span><span><b>${b.z}</b> zamer</span></div></div>`;
    if (korin !== 'dos') h += `<div style="max-width:640px">${korin === 'boshqa' ? '<p class="us-bo">Mijozga o\'xshamagan raqamlar. Buni faqat siz ko\'rasiz.</p>' : ''}<div class="us-l" style="overflow:visible">${royxat((korin === 'rad' ? rad : bosh).filter(mos), 'Bo\'sh')}</div></div>`;
    else {
      h += `<div class="tabs" role="tablist">${USTUN.map((u) => `<button role="tab" aria-selected="${tab === u[0]}" style="--us:${u[2]}" data-tab="${u[0]}">${u[1]}<b>${G(u[0]).length}</b></button>`).join('')}</div>`;
      h += `<div class="dos">${USTUN.map((u) => { const L = G(u[0]), s = L.reduce((n, x) => n + (Number(x.narx) || 0), 0); return `<section class="us${tab === u[0] ? ' on' : ''}" style="--us:${u[2]}"><div class="us-b"><h3>${u[1]}</h3><span>${L.length} ta${s && ega ? ' · ' + pul(s) : ''}</span></div><div class="us-l" data-u="${u[0]}">${royxat(L, BOSH[u[0]])}</div></section>`; }).join('')}</div>`;
    }
    el.innerHTML = h + yon();
    el.querySelectorAll('.us-l').forEach((u) => { if (sk[u.dataset.u]) u.scrollTop = sk[u.dataset.u]; });
    if (yt && el.querySelector('.y-t')) el.querySelector('.y-t').scrollTop = tur ? 0 : yt;
    if (dl && el.querySelector('.dos')) el.querySelector('.dos').scrollLeft = dl;
  }

  async function yukla() {
    const { data, error } = await db.rpc('crm_doska');
    if (error) { $('mijoz-body').innerHTML = `<div class="empty"><div class="empty-t">Yuklanmadi</div><p>${esc(error.message)}</p><button class="btn btn-a" data-a="qayta" style="margin-top:14px">Qayta urinish</button></div>`; return; }
    D = data; chiz();
    const n = $('nb-m'); if (n) n.textContent = D.kartalar.filter((x) => ['yangi', 'aloqa', 'oylayapti'].includes(x.bosqich) && (!x.keyingi || x.keyingi <= D.bugun)).length;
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
    const res = String(tel || '').replace(/\D/g, '').length >= 9 ? await db.rpc('crm_tarix', { p_tel: tel }) : { data: {} };
    if (res.error) toast('⚠️', 'Tarix yuklanmadi', res.error.message);
    const data = res.data || {};
    if (och === t9 && !tur) { tarix = data; chiz(); } else if (och === t9) tarix = data;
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
      if (d.a === 'yopil') { och = null; tur = ''; tarix = null; QOLDA = null; return chiz(); }
      if (d.a === 'voron') return goPage('voronka');
      if (d.tab) { tab = d.tab; return chiz(); }
      if (d.kr) { korin = korin === d.kr ? 'dos' : d.kr; return chiz(); }
      if (d.a === 'qolda' || d.a === 'qyop') { qolda = d.a === 'qolda'; chiz(); $('cq-t')?.focus(); return; }
      if (d.yoz) return eshit(b, d.yoz);
      if (d.och) { const x = D.kartalar.find((k) => k.t9 === d.och); return x && ochish(x.t9, x.tel); }
      if (d.n) { if (d.n === 'j' || d.n === 'x') return saqla(topil(), d.n, {}); tur = tur === d.n ? '' : d.n; return chiz(); }
      if (d.kq) { $('cf-k').value = qosh(D.bugun, Number(d.kq)); el.querySelectorAll('[data-kq]').forEach((k) => k.setAttribute('aria-pressed', k === b)); return; }
      if (d.rad) return saqla(topil(), 'r', { p_izoh: d.rad });
    });
    el.addEventListener('input', (e) => { if (e.target.id !== 'crm-q') return; qidir = e.target.value.trim(); const p = e.target.selectionStart; chiz(); const q = $('crm-q'); q.focus(); try { q.setSelectionRange(p, p); } catch (x) { /* */ } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (och || qolda) && $('page-mijoz').classList.contains('on')) { och = null; qolda = false; tur = ''; QOLDA = null; chiz(); } });
    el.addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.target.dataset.f, v = (i) => $(i)?.value.trim() || null;
      if (f === 'yangi') {
        const t = v('cq-t') || '', r = t.replace(/\D/g, ''); if (r.length < 9) return toast('⚠️', 'Raqam to\'liq emas', 'Masalan: 90 123 45 67');
        const t9 = r.slice(-9); qolda = false; const bor1 = D.kartalar.find((k) => k.t9 === t9); if (bor1) return ochish(t9, bor1.tel); QOLDA = { t9, tel: r.length === 9 ? '+998' + r : '+' + r, ism: v('cq-i') || '', manba: 'qolda' };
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
    setInterval(() => { if (!document.hidden && $('page-mijoz').classList.contains('on') && !och && !qolda && !qidir && !band) yukla(); }, 30000);
    // qo'ng'iroqdan qaytganda yangilanadi (forma ochiq bo'lsa tegmaydi)
    document.addEventListener('visibilitychange', () => { if (!document.hidden && $('page-mijoz').classList.contains('on') && !och && !qolda && !qidir) yukla(); });
  }
  let bor = false;
  window.crmRenderPage = function (p) { if (p !== 'mijoz') return; if (!bor) { bor = true; bog(); } yukla(); };
})();
