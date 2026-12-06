'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createConfirm, createHandler, phoneKey, formatPhone, DEADLINE } = require('../lib/server/confirm.cjs');

const DB = '42c9d1ebed018196a338d79b545e5263';
const rt = s => [{ plain_text: s }];
function row(id, name, code, student, parent, extra = {}) {
  return { id, archived: false, parent: { database_id: DB }, properties: {
    'الطالب': { title: rt(name) }, 'الكود': { rich_text: rt(code) },
    'رقم الطالب': { phone_number: student }, 'رقم ولي الأمر': { phone_number: parent },
    'الاسم في الشهادة': { rich_text: [] }, 'الاسم بالإنجليزي': { rich_text: [] }, 'المحافظة': { rich_text: [] },
    'الصف الدراسي': { select: null }, 'نوع المدرسة': { select: null }, 'أكّد بالفورم': { checkbox: false }, ...extra,
  } };
}
const ROWS = [
  row('11111111111111111111111111111111', 'يوسف محمد', 'Z-detp7', '+201011281554', null),
  row('22222222222222222222222222222222', 'رهف محمد', 'Z-abcde', '+201099999999', '+201011281554'),
  row('33333333333333333333333333333333', 'حبيبة', 'Z-fne27', '+966598369897', null),
];
function fakeFetch(log = []) {
  return async (url, opts = {}) => {
    log.push({ url, method: opts.method, body: opts.body && JSON.parse(opts.body) });
    if (url.endsWith('/query')) return { ok: true, json: async () => ({ results: ROWS, has_more: false }) };
    const id = url.split('/pages/')[1];
    const r = ROWS.find(x => x.id === id);
    if (!r) return { ok: false, json: async () => ({}) };
    return { ok: true, json: async () => r };
  };
}
const before = () => DEADLINE - 1000;

test('phone numbers match whatever way they are written', () => {
  assert.equal(phoneKey('01011281554'), phoneKey('+201011281554'));
  assert.equal(phoneKey('٠١٠١١٢٨١٥٥٤'), phoneKey('002010 1128 1554'));
  assert.equal(phoneKey('0598369897'), phoneKey('+966598369897'));
  assert.equal(phoneKey('123'), '');
  assert.equal(formatPhone('010 1234 5678'), '+201012345678');
  assert.equal(formatPhone('+201012345678'), '+201012345678');
  assert.equal(formatPhone('12'), '');
});

test('lookup finds students by their own or their parent number, siblings included', async () => {
  const c = createConfirm({ token: 't', secret: 's', fetchImpl: fakeFetch(), now: before });
  const found = await c.lookup('010 1128 1554');
  assert.deepEqual(found.map(s => s.name), ['يوسف محمد', 'رهف محمد']);
  assert.ok(found.every(s => !('code' in s)));
  assert.equal((await c.lookup('0598369897'))[0].name, 'حبيبة');
  assert.deepEqual(await c.lookup('01000000000'), []);
});

test('refs are signed: a guessed page id is refused', async () => {
  const c = createConfirm({ token: 't', secret: 's', fetchImpl: fakeFetch(), now: before });
  await assert.rejects(c.get('11111111111111111111111111111111.forged'), e => e.code === 'bad_ref');
  const other = createConfirm({ token: 't', secret: 'other', fetchImpl: fakeFetch(), now: before });
  await assert.rejects(c.get(other.sign('11111111111111111111111111111111')), e => e.code === 'bad_ref');
  const s = await c.get(c.sign('11111111111111111111111111111111'));
  assert.equal(s.name, 'يوسف محمد');
  assert.equal(s.code, undefined, 'the code is only shown after confirming');
});

test('save validates, writes the six answers + confirmed + time, and returns the code', async () => {
  const log = [];
  const c = createConfirm({ token: 't', secret: 's', fetchImpl: fakeFetch(log), now: before });
  const ref = c.sign('11111111111111111111111111111111');
  await assert.rejects(c.save(ref, { certName: 'يوسف', grade: 'x', consent: false }), e => e.code === 'invalid' && e.fields.includes('certName') && e.fields.includes('consent'));
  await assert.rejects(c.save(ref, { certName: 'يوسف محمد دراز', grade: 'تانية إعدادي', governorate: 'الإسكندرية', school: 'تجريبي لغات', parentPhone: '01012345678', consent: true }), e => e.fields.includes('certName'));
  const out = await c.save(ref, { certName: 'Youssef  Mohamed Draz', grade: 'تانية إعدادي', governorate: 'الإسكندرية', school: 'تجريبي لغات', parentPhone: '01012345678', consent: true });
  assert.equal(out.code, 'Z-detp7');
  const patch = log.find(l => l.method === 'PATCH').body.properties;
  assert.equal(patch['الاسم في الشهادة'].rich_text[0].text.content, 'Youssef Mohamed Draz');
  assert.equal(patch['رقم ولي الأمر'].phone_number, '+201012345678');
  assert.equal(patch['أكّد بالفورم'].checkbox, true);
  assert.ok(patch['وقت التأكيد'].date.start);
  assert.equal(patch['الصف الدراسي'].select.name, 'تانية إعدادي');
});

test('after the deadline everything is closed', async () => {
  const c = createConfirm({ token: 't', secret: 's', fetchImpl: fakeFetch(), now: () => DEADLINE + 1 });
  await assert.rejects(c.lookup('01011281554'), e => e.code === 'closed' && e.status === 410);
});

test('the endpoint only takes same-site JSON posts', async () => {
  const h = createHandler({ env: { NOTION_TOKEN: 't', CONFIRM_SECRET: 's' }, fetchImpl: fakeFetch(), now: before });
  const call = async (req) => { const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = JSON.parse(b); } }; await h({ headers: { host: 'x.test', 'content-type': 'application/json' }, ...req }, res); return res; };
  assert.equal((await call({ method: 'GET' })).statusCode, 405);
  assert.equal((await call({ method: 'POST', headers: { host: 'x.test', 'content-type': 'application/json', origin: 'https://evil.test' }, body: { action: 'lookup', phone: '01011281554' } })).statusCode, 403);
  const ok = await call({ method: 'POST', body: { action: 'lookup', phone: '01011281554' } });
  assert.equal(ok.body.students.length, 2);
});

test('Saudi parent numbers are stored with +966 however they are typed', () => {
  const { formatPhone } = require('../lib/server/confirm.cjs');
  for (const n of ['0512345678', '512345678', '+966512345678', '00966 51 234 5678', '٠٥١٢٣٤٥٦٧٨']) assert.equal(formatPhone(n), '+966512345678');
  assert.equal(formatPhone('01012345678'), '+201012345678');
});

test('a confirmation pushes a notification when NTFY_TOPIC is set, and a failed push never breaks it', async () => {
  const input = { certName: 'Youssef Mohamed Draz', grade: 'تانية إعدادي', governorate: 'الإسكندرية', school: 'تجريبي لغات', parentPhone: '01012345678', consent: true };
  const log = [];
  const c = createConfirm({ token: 't', secret: 's', ntfyTopic: 'zola-test', fetchImpl: fakeFetch(log), now: before });
  await c.save(c.sign('11111111111111111111111111111111'), input);
  const push = log.find(l => l.url === 'https://ntfy.sh/');
  assert.equal(push.body.topic, 'zola-test');
  assert.match(push.body.title, /يوسف محمد/);
  assert.match(push.body.message, /Youssef Mohamed Draz/);

  const broken = fakeFetch();
  const c2 = createConfirm({ token: 't', secret: 's', ntfyTopic: 'zola-test', now: before,
    fetchImpl: (url, o) => (url === 'https://ntfy.sh/' ? Promise.reject(new Error('down')) : broken(url, o)) });
  const out = await c2.save(c2.sign('11111111111111111111111111111111'), input);
  assert.equal(out.code, 'Z-detp7');

  const quiet = []; const c3 = createConfirm({ token: 't', secret: 's', fetchImpl: fakeFetch(quiet), now: before });
  await c3.save(c3.sign('11111111111111111111111111111111'), input);
  assert.ok(!quiet.some(l => l.url === 'https://ntfy.sh/'));
});
