'use strict';
// Certificates are rows in a Notion database (one row = one student's Journey certificate).
// GET /api/certificate?code=Z-1234 returns only the public fields of a published row.
if (typeof window !== 'undefined') throw new Error('Server-only module');
const NOTION_VERSION = '2022-06-28';
const MAX_PDF = 15 * 1024 * 1024;
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Codes in Notion are stored as plain numbers ("294"); the website shows them as "Z-294".
function normalizeCode(value) {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  return /^Z-[A-Z0-9]{2,12}$/.test(code) ? code : null;
}
const plain = arr => (Array.isArray(arr) ? arr.map(x => x.plain_text || '').join('') : '').trim();
// Read a text-like property by the first name that exists (lets the table grow without breaking the site).
const text = (p, ...names) => {
  for (const name of names) {
    const v = p[name]; if (!v) continue;
    const out = v.title ? plain(v.title) : v.rich_text ? plain(v.rich_text) : v.select ? v.select.name : v.type === 'number' && v.number != null ? String(v.number) : '';
    if (out) return out;
  }
  return '';
};
// Full https links, or images shipped with the site ("/assets/projects/m0-bag.jpg").
const safeUrl = u => (typeof u === 'string' && (/^https:\/\//i.test(u) || /^\/assets\/[\w./-]+$/.test(u)) && !u.includes('..') ? u : null);
const splitList = s => String(s || '').split(/[,،\n؛;]|\s+-\s+|•/).map(x => x.trim()).filter(Boolean).slice(0, 30);
const fileUrl = prop => {
  const f = prop && Array.isArray(prop.files) ? prop.files[0] : null;
  return f ? safeUrl((f.file && f.file.url) || (f.external && f.external.url)) : null;
};
const fileName = prop => {
  const f = prop && Array.isArray(prop.files) ? prop.files[0] : null;
  return f && typeof f.name === 'string' ? f.name : '';
};
const isPdf = (name, url) => /\.pdf$/i.test(name || '') || /\.pdf($|[?#])/i.test(url || '');

// Matches the "Student Profiles · Batch 1" table: Name, Code, Certificate ID, Certificate PDF,
// Title (لقب), Skills acquired, M0–M3 project (the Journey has four Missions, 0 to 3). Optional extras: Name EN, Title EN, Title reason, Issued, Journey.
function readCertificate(page) {
  const p = page.properties || {};
  const journey = text(p, 'Journey') || 'Journey 01';
  const issuedRaw = p.Issued && p.Issued.date && p.Issued.date.start;
  const issued = issuedRaw ? new Date(issuedRaw.slice(0, 10) + 'T12:00:00Z') : null;
  const skills = splitList(text(p, 'Skills acquired', 'Skills'));
  // English skills follow the Arabic order; split on commas only (English text has no Arabic separators).
  const skillsEn = String(text(p, 'Skills EN') || '').split(/[,،\n;]/).map(x => x.trim()).filter(Boolean).slice(0, 30);
  // A Mission only shows when the student has an Arabic project for it.
  const projects = [0, 1, 2, 3].map(i => {
    const raw = text(p, `M${i} project`); if (!raw) return null;
    const [title, role, image] = raw.split('|').map(x => x.trim());
    const [titleEn, roleEn] = String(text(p, `M${i} project EN`) || '').split('|').map(x => x.trim());
    // A file uploaded to the "M{i} image" column (an image or a PDF) wins; a link after the second | is the fallback.
    const col = p[`M${i} image`];
    const src = fileUrl(col) || safeUrl(image);
    const pdf = !!src && isPdf(fileName(col), src);
    return { mission: i, title: title.slice(0, 90), role: (role || '').slice(0, 80), titleEn: (titleEn || '').slice(0, 120), roleEn: (roleEn || '').slice(0, 80), image: pdf ? null : src, pdfSrc: pdf ? src : null };
  }).filter(Boolean);
  const name = text(p, 'Name');
  const code = text(p, 'Code');
  return {
    code: code ? 'Z-' + code.replace(/^Z-/i, '') : '',
    certificateId: text(p, 'Certificate ID'),
    name,
    nameEn: text(p, 'Name EN') || name,
    journey,
    journeyUpper: journey.toUpperCase(),
    title: text(p, 'Title (لقب)', 'Title'),
    titleEn: text(p, 'Title EN'),
    titleEnUpper: text(p, 'Title EN').toUpperCase(),
    titleReason: text(p, 'Title reason'),
    topSkills: skills.slice(0, 3),
    skills: skills.slice(3),
    topSkillsEn: skillsEn.slice(0, 3),
    skillsEn: skillsEn.slice(3),
    issuedLabel: issued ? `${AR_MONTHS[issued.getUTCMonth()]} ${issued.getUTCFullYear()}` : '',
    issuedEn: issued ? `${EN_MONTHS[issued.getUTCMonth()]} ${issued.getUTCFullYear()}` : '',
    pdf: fileUrl(p['Certificate PDF']) || safeUrl(p.PDF && p.PDF.url),
    image: safeUrl(p.Image && p.Image.url),
    projects,
  };
}

// Mission 0 (the free first session) lives in the "Mission 0 | Students" table. A student gets a
// certificate there once «حضر» is ticked: English name from the /confirm form, their title (اللقب)
// and the project they sent (an image or PDF in «مشروع Mission 0», or a link in «رابط المشروع»).
const MISSION0_DB = '42c9d1ebed018196a338d79b545e5263';
const MISSION0_ISSUED = '2026-12-11';
function readMission0(page) {
  const p = page.properties || {};
  const name = text(p, 'الطالب');
  const nameEn = text(p, 'الاسم في الشهادة') || name;
  const title = text(p, 'اللقب');
  const col = p['مشروع Mission 0'];
  const src = fileUrl(col) || safeUrl(p['رابط المشروع'] && p['رابط المشروع'].url);
  const pdf = !!src && isPdf(fileName(col), src);
  const issued = new Date(MISSION0_ISSUED + 'T12:00:00Z');
  return {
    kind: 'mission0',
    code: text(p, 'الكود').toUpperCase(),
    certificateId: '',
    name, nameEn,
    journey: 'Mission 0', journeyUpper: 'MISSION 0',
    title, titleEn: '', titleEnUpper: title,
    titleReason: text(p, 'سبب اللقب'),
    topSkills: [], skills: [], topSkillsEn: [], skillsEn: [],
    issuedLabel: `${AR_MONTHS[issued.getUTCMonth()]} ${issued.getUTCFullYear()}`,
    issuedEn: `${EN_MONTHS[issued.getUTCMonth()]} ${issued.getUTCFullYear()}`,
    pdf: null, image: null,
    projects: src ? [{ mission: 0, title: 'الـ Storyboard بتاعك', role: '', titleEn: '', roleEn: '', image: pdf ? null : src, pdfSrc: pdf ? src : null }] : [],
  };
}

function createHandler({ token, database, mission0 = MISSION0_DB, fetchImpl = fetch }) {
  const send = (res, status, body) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(JSON.stringify(body));
  };
  // Streams the student's certificate PDF from Notion through this site, so the page can
  // render it (no cross-site download) and the link never expires.
  async function streamPdf(res, src, filename, download) {
    if (!src) return send(res, 404, { ok: false, error: 'no_pdf' });
    const r = await fetchImpl(src, { signal: AbortSignal.timeout(15000) });
    const len = Number(r.headers && r.headers.get && r.headers.get('content-length'));
    if (!r.ok || (len && len > MAX_PDF)) return send(res, 502, { ok: false, error: 'upstream' });
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_PDF || buf.subarray(0, 5).toString('latin1') !== '%PDF-') return send(res, 502, { ok: false, error: 'not_pdf' });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(buf);
  }
  async function heldMissions() {
    const r = await fetchImpl(`https://api.notion.com/v1/databases/${database}/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
      body: JSON.stringify({ page_size: 100 }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return null;
    const rows = (await r.json()).results || [];
    return [0, 1, 2, 3].filter(i => rows.some(row => text(row.properties || {}, `M${i} project`)));
  }
  return async (req, res) => {
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return send(res, 405, { ok: false }); }
    const url = new URL(req.url, 'http://local');
    const code = normalizeCode(url.searchParams.get('code'));
    if (!code) return send(res, 400, { ok: false, error: 'bad_code' });
    if (!token) return send(res, 503, { ok: false, error: 'not_configured' });
    try {
      // Journey codes are numbers ("Z-294"); Mission 0 codes have letters ("Z-DETP7").
      if (!/^Z-\d+$/.test(code) || !database) return await fromMission0(code, url, res);
      // Which Missions this batch has already run (any student has a project for it), so the
      // profile can tell "waiting for you" apart from "coming soon". Runs alongside the lookup.
      const held = url.searchParams.get('file') ? null : heldMissions().catch(() => null);
      const r = await fetchImpl(`https://api.notion.com/v1/databases/${database}/query`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
        // The table stores "294"; accept either form in case some rows were typed as "Z-294".
        body: JSON.stringify({ page_size: 1, filter: { or: [{ property: 'Code', rich_text: { equals: code.slice(2) } }, { property: 'Code', rich_text: { equals: code } }] } }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) return send(res, 502, { ok: false, error: 'upstream' });
      const data = await r.json();
      const page = data.results && data.results[0];
      if (!page) return await fromMission0(code, url, res);
      const certificate = readCertificate(page);
      return await respond(certificate, code, url, res, held);
    } catch {
      return send(res, 502, { ok: false, error: 'upstream' });
    }
  };
  async function fromMission0(code, url, res) {
    if (!mission0) return send(res, 404, { ok: false, error: 'not_found' });
    const r = await fetchImpl(`https://api.notion.com/v1/databases/${mission0}/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
      body: JSON.stringify({ page_size: 100 }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return send(res, 502, { ok: false, error: 'upstream' });
    const rows = (await r.json()).results || [];
    // Codes are stored as typed ("Z-detp7"); compare without case.
    const row = rows.find(x => !x.archived && text(x.properties || {}, 'الكود').toUpperCase() === code);
    if (!row) return send(res, 404, { ok: false, error: 'not_found' });
    const att = row.properties && row.properties['حضر'];
    if (!(att && att.checkbox)) return send(res, 404, { ok: false, error: 'not_ready' });
    return respond(readMission0(row), code, url, res, null);
  }
  async function respond(certificate, code, url, res, held) {
      const file = url.searchParams.get('file');
      const download = url.searchParams.get('download') === '1';
      if (file === 'pdf') return streamPdf(res, certificate.pdf, `Zola-Certificate-${code}.pdf`, download);
      const m = /^m([0-4])$/.exec(file || '');
      if (m) {
        const project = certificate.projects.find(x => x.mission === Number(m[1]));
        return streamPdf(res, project && project.pdfSrc, `Zola-Project-M${m[1]}-${code}.pdf`, download);
      }
      // Notion file links expire after an hour, so the page gets stable same-site links instead.
      const base = `/api/certificate?code=${encodeURIComponent(code)}&file=`;
      if (certificate.pdf) certificate.pdf = base + 'pdf';
      for (const p of certificate.projects) {
        if (p.pdfSrc) p.pdf = p.pdfSrc.startsWith('/assets/') ? p.pdfSrc : base + 'm' + p.mission;
        delete p.pdfSrc;
      }
      const heldList = held && await held;
      if (heldList) certificate.held = heldList;
      return send(res, 200, { ok: true, certificate });
  }
}
const fromEnv = () => ({ token: process.env.NOTION_TOKEN, database: process.env.NOTION_CERTS_DB, mission0: process.env.NOTION_STUDENTS_DB || MISSION0_DB });
module.exports = { normalizeCode, readCertificate, readMission0, createHandler, fromEnv };
