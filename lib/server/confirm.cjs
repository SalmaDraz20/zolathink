'use strict';
// /confirm: a Mission 0 student finds their booking by WhatsApp number, fills the details we need
// for the certificate, and gets their code. Everything lives in the Notion table
// "Mission 0 | Students" (NOTION_STUDENTS_DB).
if (typeof window !== 'undefined') throw new Error('Server-only module');
const crypto = require('node:crypto');

const NOTION_VERSION = '2022-06-28';
const DEFAULT_DB = '42c9d1ebed018196a338d79b545e5263';
// Last moment to confirm: Tuesday 8 December 2026, 11:59 pm Cairo time.
const DEADLINE = Date.parse('2026-12-10T23:59:59+02:00');
const SESSION = { day: 'الجمعة 11 ديسمبر', time: '6 مساءً بتوقيت مصر' };
const MAX_BODY = 16 * 1024;
const LATIN_NAME = /^[A-Za-z][A-Za-z .'-]*$/;

const GRADES = ['سادسة ابتدائي', 'أولى إعدادي', 'تانية إعدادي', 'تالتة إعدادي', 'أولى ثانوي'];
const SCHOOLS = ['حكومي عربي', 'تجريبي لغات', 'خاص عربي', 'خاص لغات', 'دولي'];
const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الدقهلية', 'الشرقية', 'الغربية', 'المنوفية', 'البحيرة',
  'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط',
  'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح', 'شمال سيناء', 'جنوب سيناء',
  'السعودية', 'خارج مصر',
];

class ConfirmError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

// ---- phone numbers ----------------------------------------------------------
const toLatin = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const digits = s => toLatin(s).replace(/\D/g, '');
// Two numbers match when their last 9 digits match, so 010…, +2010… and 002010… are the same.
function phoneKey(s) {
  const d = digits(s);
  return d.length >= 9 && d.length <= 15 ? d.slice(-9) : '';
}
// How a parent number is stored: Egyptian mobiles as +20…, Saudi mobiles as +966…, anything else as +<digits>.
function formatPhone(s) {
  let d = digits(s);
  if (d.startsWith('00')) d = d.slice(2);
  if (/^01\d{9}$/.test(d)) return '+2' + d;
  if (/^1\d{9}$/.test(d)) return '+20' + d;
  if (/^20 ?1\d{9}$/.test(d)) return '+' + d;
  if (/^05\d{8}$/.test(d)) return '+966' + d.slice(1);   // Saudi mobile written locally
  if (/^5\d{8}$/.test(d)) return '+966' + d;
  return d.length >= 10 && d.length <= 15 ? '+' + d : '';
}

// ---- Notion -----------------------------------------------------------------
const plain = arr => (Array.isArray(arr) ? arr.map(x => x.plain_text || '').join('') : '');
const text = v => [{ type: 'text', text: { content: String(v).slice(0, 2000) } }];
const bare = id => String(id || '').replace(/-/g, '').toLowerCase();

function read(page) {
  const p = page.properties || {};
  const rt = k => (p[k] ? plain(p[k].rich_text || p[k].title).trim() : '');
  const sel = k => (p[k] && p[k].select ? p[k].select.name : '');
  return {
    id: page.id,
    name: rt('الطالب'),
    code: rt('الكود'),
    studentPhone: (p['رقم الطالب'] && p['رقم الطالب'].phone_number) || '',
    parentPhone: (p['رقم ولي الأمر'] && p['رقم ولي الأمر'].phone_number) || '',
    certName: rt('الاسم في الشهادة'),
    grade: sel('الصف الدراسي'),
    governorate: rt('المحافظة'),
    school: sel('نوع المدرسة'),
    confirmed: !!(p['أكّد بالفورم'] && p['أكّد بالفورم'].checkbox),
  };
}

function createConfirm({ token, db = DEFAULT_DB, secret, ntfyTopic, fetchImpl = globalThis.fetch, now = Date.now }) {
  if (!token) throw new ConfirmError(503, 'not_configured');
  const key = crypto.createHash('sha256').update('zola-confirm:' + (secret || token)).digest();
  const notion = async (path, method, body) => {
    const r = await fetchImpl('https://api.notion.com/v1' + path, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw new ConfirmError(502, 'notion');
    return r.json();
  };
  // A ref is the student's Notion page id, signed so nobody can ask for someone else's page.
  const sign = id => {
    const b = bare(id);
    return b + '.' + crypto.createHmac('sha256', key).update(b).digest('base64url').slice(0, 24);
  };
  const unsign = ref => {
    const [b, mac] = String(ref || '').split('.');
    if (!/^[0-9a-f]{32}$/.test(b || '') || !mac) throw new ConfirmError(400, 'bad_ref');
    const want = crypto.createHmac('sha256', key).update(b).digest('base64url').slice(0, 24);
    if (mac.length !== want.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(want))) throw new ConfirmError(400, 'bad_ref');
    return b;
  };
  const open = () => now() <= DEADLINE;

  async function all() {
    const rows = []; let cursor;
    for (let i = 0; i < 10; i++) {
      const out = await notion(`/databases/${bare(db)}/query`, 'POST', { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) });
      rows.push(...(out.results || []).map(read));
      if (!out.has_more) break;
      cursor = out.next_cursor;
    }
    return rows;
  }
  async function page(ref) {
    const id = unsign(ref);
    const pg = await notion(`/pages/${id}`, 'GET');
    if (pg.archived || bare(pg.parent && pg.parent.database_id) !== bare(db)) throw new ConfirmError(404, 'not_found');
    return read(pg);
  }
  const view = (s, withCode) => ({
    ref: sign(s.id), name: s.name,
    // Prefill the certificate name only when it is already in English (some bookings were typed in English).
    certName: [s.certName, s.name].find(n => n && LATIN_NAME.test(n)) || '', grade: GRADES.includes(s.grade) ? s.grade : '',
    governorate: s.governorate, school: s.school, parentPhone: s.parentPhone, confirmed: s.confirmed,
    ...(withCode && s.confirmed ? { code: s.code } : {}),
  });

  async function lookup(phone) {
    if (!open()) throw new ConfirmError(410, 'closed');
    const k = phoneKey(phone);
    if (!k) throw new ConfirmError(400, 'bad_phone');
    const found = (await all()).filter(s => s.code && (phoneKey(s.studentPhone) === k || phoneKey(s.parentPhone) === k));
    return found.map(s => ({ ref: sign(s.id), name: s.name, grade: s.grade, confirmed: s.confirmed }));
  }
  async function get(ref) {
    if (!open()) throw new ConfirmError(410, 'closed');
    return view(await page(ref), true);
  }
  async function save(ref, input) {
    if (!open()) throw new ConfirmError(410, 'closed');
    const s = await page(ref);
    const bad = [];
    // The certificate is printed in English, so the name is asked in English.
    const certName = String(input.certName || '').replace(/\s+/g, ' ').trim();
    const grade = String(input.grade || ''), school = String(input.school || ''), governorate = String(input.governorate || '');
    const parent = formatPhone(input.parentPhone);
    if (certName.split(' ').length < 3 || certName.length > 80 || !LATIN_NAME.test(certName)) bad.push('certName');
    if (!GRADES.includes(grade)) bad.push('grade');
    if (!GOVERNORATES.includes(governorate)) bad.push('governorate');
    if (!SCHOOLS.includes(school)) bad.push('school');
    if (!parent) bad.push('parentPhone');
    if (input.consent !== true) bad.push('consent');
    if (bad.length) { const e = new ConfirmError(422, 'invalid'); e.fields = bad; throw e; }
    await notion(`/pages/${bare(s.id)}`, 'PATCH', { properties: {
      'الاسم في الشهادة': { rich_text: text(certName) },
      'الصف الدراسي': { select: { name: grade } },
      'المحافظة': { rich_text: text(governorate) },
      'نوع المدرسة': { select: { name: school } },
      'رقم ولي الأمر': { phone_number: parent },
      'أكّد بالفورم': { checkbox: true },
      'وقت التأكيد': { date: { start: new Date(now()).toISOString() } },
    } });
    await notify({ ...s, certName, grade, governorate, school });
    return { ...view({ ...s, certName, grade, governorate, school, parentPhone: parent, confirmed: true }, true), session: SESSION };
  }

  // Push to Salma's phone through ntfy.sh. Never lets a failed push break a confirmation.
  async function notify(st) {
    if (!ntfyTopic) return;
    try {
      let tally = '';
      try {
        const q = await notion(`/databases/${bare(db)}/query`, 'POST', { page_size: 100, filter: { property: 'أكّد بالفورم', checkbox: { equals: true } } });
        tally = ` · ${q.results.length} أكدوا لحد دلوقتي`;
      } catch {}
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 3000);
      await fetchImpl('https://ntfy.sh/', {
        method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: ntfyTopic,
          title: `${st.confirmed ? '✏️ عدّل بياناته' : '✅ أكد حضوره'}: ${st.name}`,
          message: `${st.certName}\n${st.grade} · ${st.governorate} · ${st.school}${tally}`,
          tags: ['tada'],
        }),
      }).finally(() => clearTimeout(t));
    } catch {}
  }
  return { lookup, get, save, sign, unsign };
}

// ---- HTTP ---------------------------------------------------------------------
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(JSON.stringify(body));
}
async function readJson(req) {
  const length = req.headers['content-length'];
  if (length !== undefined && (!/^\d+$/.test(String(length)) || Number(length) > MAX_BODY)) throw new ConfirmError(413, 'too_large');
  if (req.body !== undefined) {
    const b = req.body;
    if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
    try { return JSON.parse(Buffer.isBuffer(b) ? b.toString('utf8') : String(b || '{}')); } catch { throw new ConfirmError(400, 'bad_json'); }
  }
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw new ConfirmError(413, 'too_large'); chunks.push(Buffer.from(c)); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw new ConfirmError(400, 'bad_json'); }
}

function createHandler({ env = process.env, fetchImpl, now = Date.now } = {}) {
  let service;
  const hits = new Map();
  const ipOf = req => String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  return async (req, res) => {
    try {
      if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); throw new ConfirmError(405, 'method'); }
      if (String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json') throw new ConfirmError(415, 'bad_request');
      if (req.headers['sec-fetch-site'] === 'cross-site') throw new ConfirmError(403, 'forbidden');
      if (req.headers.origin) {
        let o; try { o = new URL(req.headers.origin); } catch { throw new ConfirmError(403, 'forbidden'); }
        if (o.host !== req.headers.host) throw new ConfirmError(403, 'forbidden');
      }
      // Gentle rate limit: 30 requests per 10 minutes per address (lookups enumerate names).
      const t = now(), ip = ipOf(req);
      for (const [k, v] of hits) if (v.until < t) hits.delete(k);
      const h = hits.get(ip) || { n: 0, until: t + 10 * 60000 };
      if (++h.n > 30) throw new ConfirmError(429, 'rate');
      hits.set(ip, h);

      const body = await readJson(req);
      service = service || createConfirm({ token: env.NOTION_TOKEN, db: env.NOTION_STUDENTS_DB || DEFAULT_DB, secret: env.CONFIRM_SECRET, ntfyTopic: env.NTFY_TOPIC, fetchImpl, now });
      if (body.action === 'lookup') return send(res, 200, { ok: true, students: await service.lookup(body.phone) });
      if (body.action === 'get') return send(res, 200, { ok: true, student: await service.get(body.ref), session: SESSION });
      if (body.action === 'save') return send(res, 200, { ok: true, student: await service.save(body.ref, body), session: SESSION });
      throw new ConfirmError(400, 'bad_request');
    } catch (e) {
      if (e instanceof ConfirmError) return send(res, e.status, { ok: false, error: e.code, ...(e.fields ? { fields: e.fields } : {}) });
      return send(res, 500, { ok: false, error: 'server' });
    }
  };
}

module.exports = { createConfirm, createHandler, phoneKey, formatPhone, GRADES, SCHOOLS, GOVERNORATES, DEADLINE, SESSION, ConfirmError };
