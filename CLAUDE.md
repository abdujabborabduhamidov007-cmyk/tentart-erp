# Tentart ERP — Claude uchun loyiha qoidalari

Egasi: Abdujabbor (Tentart / Proalyum asoschisi). Javoblar **o'zbek tilida**, oddiy tilda, misol bilan.

## Loyiha nima
Build bosqichi yo'q: oddiy statik HTML + JS, Vercel'da. Backend — Supabase (`zheszanbqkcckxwnrycu`).
`main` branchga push → Vercel avtomatik deploy qiladi (jonli sayt darhol o'zgaradi!).

| Fayl | Nima | Manzil |
|---|---|---|
| `erp.html` | Asosiy ERP (zakaz, CRM, moliya, HR, Marketing AI) | erp.tentart.uz `/` |
| `kb.js` | v6: @yordamchiTA_bot bilan umumiy baza (davomat, vazifa, hisobot, sayt portfolio) | erp.html ichida |
| `ph.js` | Xushnud buxgalteriyasi: pul harakati + qoldiq (Excel "ishlar_tartibi" asosida) | erp.html ichida |
| `tz.js` | Tentart zakazlari va BFB bilan hisob | erp.html ichida |
| `rasxod.html` | Rasxod daftari (Abdulloh, Muhammad → Xushnud ko'radi) | `/rasxod` |
| `oila.html` | Oila byudjeti (shaxsiy) | `/oila` |
| `darslik.html` | To'rt imom darsligi (shaxsiy) | `/darslik` |
| `site/index.html` | Mijozlar sayti | tentart.uz |
| `site/kalk.js` | Saytdagi pergola narx kalkulyatori (+ WebGL'siz telefonlar uchun zaxira chizma) | tentart.uz `#kalk` |
| `site/pergola3d.js` + `site/three-r128.min.js` | Kalkulyatorning asosiy 3D ko'rinishi (WebGL, kerak bo'lganda yuklanadi). Ray, ko'ndalang va LED qatorlari soni `pergola.js` (BFB retsepti) bilan BIR XIL bo'lsin: birini o'zgartirsang, `RETSEPT`ni ham o'zgartir. Ustun faqat oldida (oralig'i 4 m gacha), yonda yo'q | tentart.uz `#kalk` |
| `site/kurs.html` + `site/kurs-darslar.bin` | Gilotina kursi (ustalar uchun pullik): tizer va 1-dars ochiq, 2–18-darslar shifrlangan. **Yig'ilgan fayl, qo'lda tahrirlanmaydi** | tentart.uz `/kurs` |
| `kun.js` | "Mening kunim": ishni boshlash/tugatish, vazifa, unutilgan kun so'rovi; Owner/Menejer/Kassir'ga jamoa ko'rinishi | erp.html ichida |
| `crm.js` | "Mijozlar": operator CRM'i (Owner, Operator): bosqichlar ustun (Yangi → Gaplashildi → O'ylayapti → Zamer → KP → Zakaz), mijoz kartasi yonidan ochiladi, har raqamga natija | erp.html ichida |
| `pul.js` | "Pul nazorati" (Owner, Kassir): kim kassasini yopdi, farq va sabab, shubhali summa, Xushnud uchun Excel (.xlsx kutubxonasiz yoziladi). Sanoqning o'zi `rasxod.html` → Kassa | erp.html ichida |
| `kp.js` | "KP" (Owner, Menejer, Zamershik): zamer → o'lcham o'zi tushadi → narx → havola, WhatsApp/Telegram; mijoz ochgani va "Menga ma'qul" ko'rinadi | erp.html ichida |
| `site/kp.html` | Mijoz ochadigan KP, login so'ramaydi. Ichida Kenan nomi, tannarx, mijoz telefoni bo'lmasin | tentart.uz `/kp/<kalit>` |
| `kurs.js` | Kurs boshqaruvi, faqat Owner: karta, narx, o'quvchi, SMS | erp.html ichida |
| `api/kurs-sms.js` | iPhone'dan kelgan bank SMS'i → `kurs_sms_qabul` | `/api/kurs-sms` |
| `api/claude.js` | Vercel funksiya: Claude API proksi (`ANTHROPIC_API_KEY` env'da) | `/api/claude` |
| `vercel.json` | Yo'naltirishlar (rewrites) va headerlar | — |

## Biznes qoidalari (buzma)
- Rollar: Owner, Menejer, Zamershik, Usta, Kassir. **Ustalar va operator narxlarni ko'rmaydi** — faqat zakaz ma'lumoti.
- Mijozlar sayti (tentart.uz) narx ko'rsatmaydi — **istisno: pergola kalkulyatori** (`site/kalk.js`, egasi 2026-11-29 so'radi): faqat montajsiz narx, Abdujabbor tasdiqlagan jadval + $5/m² (2026-12-31), o'lcham kichik 0,5 m pog'onadan narx oladi. Telefon: +998 97 920-00-01.
- Buxgalteriya: "Asosiy" = pergola, "Qo'shimcha" = oyna. Xushnudning Excel tuzilmasiga mos bo'lsin.
- "ERP'ga qo'sh" (mijoz/KP) = jonli "Zamer voronkasi" kanbani (Zamer → KP tayyor → Zakaz), eski zakazlar ro'yxati emas.

## Xavfsizlik
- Supabase anon key brauzerda ochiq — **yagona himoya RLS**. Yangi jadval qo'shsang, RLS'ni yoqib, rolga qarab policy yoz. RLS'siz jadval = hammaga ochiq.
- Repo **public**. Hech qachon service_role key, parol, token yozma.
- `api/claude.js` himoyalangan: faqat bizning saytlardan, faqat tizimga kirgan va `profiles`da bor xodim tokeni bilan, faqat ruxsat etilgan modellar. Yangi sahifadan `/api/claude` chaqirsang, `Authorization: Bearer <session.access_token>` yubor (erp.html'da `aiHeaders()` bor).
- `profiles`: barcha xodimlar o'qiy oladi, yozish/o'zgartirish/o'chirish faqat Owner'ga (`public.is_owner()` funksiyasi, migratsiya `profiles_only_owner_can_write`). Rol qiymatlari: Owner, Menejer, Zamershik, Usta, Kassir, Operator (bosh harf bilan).
- Supabase'da ochiq ro'yxatdan o'tish (signup) o'chiq bo'lishi kerak.
- **Narx bazada yashirilgan** (migratsiya `narx_usta_operatordan_yashirish`, 2026-12-16): `public.narx_koradi()` = Owner/Menejer/Kassir/Zamershik. `public.zakazlar`, `korxona.zakazlar`, `xarajatlar`, `xodimlar`, `lidlar`, `komissiyalar`, `almashtirishlar` faqat shularga ochiq. Usta/Operator narxsiz view'lardan o'qiydi: `zakazlar_ish`, `kb_zakazlar_ish` (egasi huquqi bilan ishlaydigan view — ATAYLAB, ichida `men_rol() is not null`; Supabase "security definer view" ogohlantirishi shu). Ular statusni faqat `rpc('zakaz_status_ozgartir')` orqali o'zgartiradi (bitta qadam oldinga, "To'landi" emas). Yangi narxli ustun qo'shsang — bu view'larga qo'shma yoki NULL qil.

- **Sayt hisoblagichi** (migratsiya `sayt_hisoblagich`, 2026-12-29): `sayt_hisob` = kunlik jami sonlar (kun, hodisa, manba), faqat Owner/Menejer o'qiydi; sayt `rpc('sayt_sanoq')` orqali qo'shadi (anon'ga ATAYLAB ochiq, faqat ruxsat etilgan so'zlar). Shaxsiy ma'lumot qo'shma. Sinovda `tentart.uz/?sinov=1` och, sanalmaydi. Kurs sahifasi (2026-12-30): `kurs_kirish`, `kurs_dars1`, `kurs_forma`, `kurs_royxat`; ERP → Gilotina kursi'da ko'rinadi.

- **Gilotina kursi** (migratsiya `kurs_platformasi`, 2026-12-29): o'quvchilar xodimlardan ALOHIDA (`kurs_oquvchi`, Supabase auth emas). `kurs_*` jadvallari RLS yoqilgan, policy ATAYLAB yo'q, faqat `kurs_*` funksiyalari orqali. Darslar kaliti `kurs_dars`da: repoga, chatga yozma. SMS kaliti `kurs_sozlama`da, Owner almashtiradi. Yordamchi `kurs_i_*` funksiyalarni anon/authenticated'ga ochma.

- **Mening kunim** (migratsiya `mening_kunim`, 2026-12-31): `ish_kuni` RLS yoqilgan, policy ATAYLAB yo'q, faqat `kun_*` funksiyalari orqali. Vaqtni server qo'yadi (Asia/Tashkent). Kun yopilganda botning `reports` va `davomat_manba` (manba 'ozi') jadvaliga ham yoziladi. 2027-02-01 gacha sinov: yakuniy davomat hali botda. `kun_i_*` yordamchilarni authenticated'ga ochma.

- **Mijozlar (CRM)** (migratsiya `operator_crm`, 2026-12-31): `crm_aloqa` policy ATAYLAB yo'q, faqat `crm_*` funksiyalari. Kalit = telefonning oxirgi 9 raqami. Natija botning `lid_kuzatuv` va `public.leads.operator_contacted` maydoniga ham yoziladi. Zamer kelishilsa `korxona.zakazlar`ga `xabar_yuborildi=false` tushadi, bot (`temur_nazorat.erp_zamerlar`) zamerchiga xabar beradi. Operatorning mijozga aloqasi yo'q raqamlari (guruh 'boshqa') rahbarga ko'rsatilmaydi: shunday qolsin. Suhbat yozuvi (`crm_yozuv`): Operator hammasini, Owner faqat mijoz ekani aniq raqamlarni (`crm_i_mijoz`) eshitadi. Eski "CRM — lidlar" sahifasi yashirilgan. Doska `rpc('crm_doska')` (migratsiya `crm_doska`, 2027-01-01): bitta mijoz bitta ustunda, narx va KP izohi faqat Owner'ga; tugaganiga 30 kun o'tgan zakaz ko'rinmaydi. `crm_royxat` eski sahifa uchun qoldirilgan.

- **Kassa yopish** (migratsiyalar `kassa_yopish`, `kassa_sanoqlar_excel`, 2027-01-02): `kassa_yopish`, `pul_tuzatish` policy ATAYLAB yo'q (bot `kassa_yopish`ni o'qiydi, faqat `farq_xabar`ni yozadi), faqat `kassa_*` va `pul_shubha` funksiyalari. Birinchi sanoq = toza boshlanish, undan oldingi sanali yozuv hisobga kirmaydi. Kun 04:00 da almashadi. Farq ≥1 000 so'm yoki ≥$1 bo'lsa sabab majburiy; ≥100 000 so'm yoki ≥$10 bo'lsa bot (`kassa_nazorat.farq`) egasiga yozadi. `kassa_i_*`, `pul_i_*` yordamchilarni authenticated'ga ochma.

- **KP havolasi** (migratsiya `kp_havola`, 2027-01-01): `korxona.kp_taklif`, anon/authenticated'ga policy ATAYLAB yo'q, faqat `kp_*` funksiyalari. `kp_ochish` va `kp_rozi` anon'ga ATAYLAB ochiq, himoyasi 16 belgili tasodifiy kalit. KP saqlansa `korxona.zakazlar` narx/status/kp_at o'zi yangilanadi; tuzatilganda havola o'zgarmaydi, narx o'zgarsa mijozning roziligi bekor bo'ladi. Rozilikni bot (`zamerchi_nazorat.kp_rozilik`) egasiga va zamerchiga yozadi. Sinovda havolaga `?ozim=1` qo'sh, sanalmaydi.

## Ish tartibi (Boris Cherny usuli)
1. **Avval o'qi, keyin yoz.** Kerakli joyni `grep` bilan top (`erp.html` 3500+ qator — butun faylni o'qima).
2. **Katta o'zgarishda avval reja.** 3+ fayl yoki DB sxemasi o'zgarsa — qisqa reja yoz, tasdiq ol, keyin kod.
3. **O'zing tekshir.** Har o'zgarishdan keyin: `node scripts/tekshir.mjs` (barcha skript sintaksisi). Xato bo'lsa — tuzat, keyin push.
   Ko'rinishni o'zgartirsang — brauzerda ochib, skrinshot bilan tekshir.
4. **Kichik commit, o'zbekcha xabar**: `Rasxod: obyekt filtri qo'shildi`.
5. Push = jonli deploy. Pul/hisob kodiga tegsang, push'dan oldin nima o'zgarishini 2 qatorda ayt.

## Uslub
- Mavjud uslubni saqla: vanilla JS. `kb.js`, `ph.js`, `tz.js`, `rasxod.html`da `$()` va `esc()` yordamchilari bor — foydalanuvchi matnini `innerHTML`ga qo'yishdan oldin doim `esc()` qil (XSS'dan himoya). `erp.html`da `esc()` yo'q — u yerda yangi kod yozsang, xuddi shunday yordamchi qo'sh.
- Yangi kutubxona/framework qo'shma, build bosqichi qo'shma.
- Interfeys matnlari o'zbekcha (lotin).
