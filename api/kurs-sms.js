// Gilotina kursi: telefondan kelgan bank SMS'ini bazaga uzatadi.
// Himoya: maxfiy kalit so'rov ichida keladi va bazada tekshiriladi (kurs_sms_qabul). Bu yerda sir saqlanmaydi.
const SURL = process.env.SUPABASE_URL || 'https://zheszanbqkcckxwnrycu.supabase.co';
// anon key ochiq kalit (brauzerda ham bor) — maxfiy emas
const SKEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpoZXN6YW5icWtjY2t4d25yeWN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0OTQ3MzksImV4cCI6MjA5MzA3MDczOX0.uzQVIB8gwJ_MnX3-i45d_CwCuhhI3rtS98642kdeKvc';

// Ikki xil tana qabul qilinadi:
// 1) JSON {kalit, matn, kimdan};  2) oddiy matn: 1-qator kalit, 2-qator yuboruvchi, qolgani SMS matni.
async function oqi(req) {
  let b;
  try { b = req.body; } catch { b = undefined; }
  if (b === undefined || b === null || b === '') {
    const q = []; let n = 0;
    try { for await (const c of req) { n += c.length; if (n > 20000) return null; q.push(Buffer.from(c)); } } catch { return null; }
    b = Buffer.concat(q);
  }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b !== 'string') return b;
  const t = b.replace(/^\uFEFF/, '').trimStart();
  if (t.startsWith('{')) { try { return JSON.parse(t); } catch { return null; } }
  const [kalit, kimdan = '', ...matn] = t.split(/\r\n|[\r\n\u2028\u2029]/);
  return kalit ? { kalit, kimdan, matn: matn.join('\n') } : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, natija: 'POST kerak' });
  const b = await oqi(req);
  if (!b || typeof b.kalit !== 'string') return res.status(400).json({ ok: false, natija: 'kalit yo\'q' });
  try {
    const r = await fetch(`${SURL}/rest/v1/rpc/kurs_sms_qabul`, {
      method: 'POST',
      headers: { apikey: SKEY, Authorization: `Bearer ${SKEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_kalit: b.kalit.trim(), p_matn: String(b.matn ?? '').slice(0, 1000), p_kimdan: String(b.kimdan ?? '').slice(0, 60) }),
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ ok: false, natija: 'baza xatosi' });
    return res.status(j.ok ? 200 : 403).json(j);
  } catch {
    return res.status(502).json({ ok: false, natija: 'baza ochilmadi' });
  }
}
