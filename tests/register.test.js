// @ts-check
/** The form's rules, the server's checks and the sheet's script, with a pretend Google Sheet. Run: npm test */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { POST } from '../api/register.js';
import { checkAnswers, normalizePhone } from '../shared/form.js';

/** What the sheet holds. An apostrophe in front marks text and is not part of the value, as in Google Sheets. @type {any[][]} */
let rows = [];
let broken = false;
const shown = (/** @type {any} */ v) => (typeof v === 'string' ? v.replace(/^'/, '') : String(v));
const sheet = {
  getLastRow: () => rows.length,
  appendRow: (/** @type {any[]} */ r) => rows.push([...r]),
  getDataRange: () => ({ getDisplayValues: () => rows.map((r) => r.map(shown)) }),
};
/** @type {Record<string, string>} */
let memory = {};
const script = createContext({
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (/** @type {string} */ k) => memory[k] ?? null, setProperty: (/** @type {string} */ k, /** @type {string} */ v) => void (memory[k] = v) }) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }) },
  ContentService: { MimeType: { JSON: '' }, createTextOutput: (/** @type {string} */ t) => ({ setMimeType: () => t }) },
});
runInContext(readFileSync(new URL('../google/Code.gs', import.meta.url), 'utf8'), script);

const google = createServer(async (req, res) => {
  let contents = '';
  for await (const c of req) contents += c;
  res.end(broken ? '<html>Error</html>' : /** @type {any} */ (script).doPost({ postData: { contents } }));
});
before(async () => {
  await new Promise((done) => google.listen(0, '127.0.0.1', () => done(null)));
  process.env.SHEET_URL = `http://127.0.0.1:${/** @type {any} */ (google.address()).port}/exec`;
});
after(() => google.close());
beforeEach(() => {
  rows = [];
  memory = {};
  broken = false;
});

let n = 0;
const answers = (over = {}) => ({
  name: 'Test Person', gender: 'Female', phone: `077${1000000 + ++n}`, email: `p${n}@example.com`, university: 'SLTC', year: 'Year 1', faculty: 'IT', newbie: 'Yes',
  merch: 'Yes', excitement: '0', expectations: 'To learn', clarify: 'No', ...over,
});
const send = async (/** @type {any} */ body, origin = 'https://lead.test') => {
  const res = await POST(new Request('https://lead.test/api/register', { method: 'POST', headers: { host: 'lead.test', origin }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
  return { status: res.status, ...(await res.json()) };
};
const row = (i = 1) => Object.fromEntries(rows[0].map((/** @type {string} */ c, /** @type {number} */ k) => [c, shown(rows[i][k])]));

test('phone numbers end up in one form', () => {
  for (const v of ['0771234567', '771234567', '+94771234567', '94 77 123 4567', '0094771234567', '+94 (0)77-123-4567']) assert.equal(normalizePhone(v), '+94771234567', v);
  assert.equal(normalizePhone('+44 7911 123456'), '+447911123456');
  for (const v of ['', '12345', '07712345', '077123456789', 'call me', '+94 77 123 45']) assert.equal(normalizePhone(v), null, v);
});

const role = { newbie: 'No', foFunction: 'iGV', foRole: 'Member', boFunctions: ['TM', 'BD'], boRole: '' };

test('required, optional and conditional answers', () => {
  assert.deepEqual(Object.keys(checkAnswers({}).errors).sort(), ['clarify', 'email', 'excitement', 'expectations', 'faculty', 'gender', 'merch', 'name', 'newbie', 'phone', 'university', 'year']);
  assert.deepEqual(checkAnswers(answers()).errors, {});
  // only those who are not newbies are asked for their role, and the back office is optional
  assert.deepEqual(Object.keys(checkAnswers(answers({ newbie: 'No' })).errors), ['foFunction', 'foRole']);
  assert.deepEqual(checkAnswers(answers(role)).errors, {});
  const { foFunction, boFunctions } = checkAnswers(answers({ ...role, newbie: 'Yes' })).value;
  assert.deepEqual([foFunction, boFunctions], ['', []]);
});

test('a registration becomes a row, one column for each question', async () => {
  const r = await send({ answers: answers({ ...role, name: '  නිමල්   පෙරේරා ', clarify: 'Is there\nparking?' }), source: 'Instagram', submission: '11111111-2222-3333-4444-555555555555' });
  assert.deepEqual(r, { status: 200, number: 'CS13-0001' });
  assert.equal(rows[0].length, rows[1].length);
  assert.deepEqual(rows[0].slice(0, 3), ['Submission ID', 'Submitted at', 'Can we know your name?']);
  const { 'Submitted at': _, ...rest } = row();
  assert.deepEqual(rest, {
    'Submission ID': '11111111-2222-3333-4444-555555555555', 'Can we know your name?': 'නිමල් පෙරේරා', 'Which gender do you belong to?': 'Female',
    'Can we get your WhatsApp contact ?': `+9477${1000000 + n}`, 'Can we get your Email?': `p${n}@example.com`, University: 'SLTC', 'Current Year of Study': 'Year 1', Faculty: 'IT',
    'Are you a Newbie?': 'No', 'Front Office Function': 'iGV', 'Front Office Role': 'Member', 'Back Office Function': 'BD, TM', 'Back Office Role': '',
    'Would you be interested in purchasing a merch pack?': 'Yes', 'How excited are you to join Lead CS 13.0?': '0', 'What are your expectations from this conference?': 'To learn',
    'Do you have anything to be clarified?': 'Is there\nparking?', 'Delegate number': 'CS13-0001', Source: 'instagram', Payment: 'Not yet', Notes: '',
  });
});

test('nobody registers twice, however the number or address is written', async () => {
  const a = answers();
  await send({ answers: a });
  assert.equal((await send({ answers: answers({ phone: `+94 ${a.phone.slice(1)}` }) })).error, 'ALREADY_REGISTERED');
  assert.equal((await send({ answers: answers({ email: ` ${a.email.toUpperCase()} ` }) })).error, 'ALREADY_REGISTERED');
  assert.equal(rows.length, 2);
});

test('a form that is sent twice answers twice but adds one row', async () => {
  const body = { answers: answers(), submission: crypto.randomUUID() };
  assert.equal((await send(body)).number, 'CS13-0001');
  assert.equal((await send(body)).number, 'CS13-0001');
  assert.equal(rows.length, 2);
});

test('a number is never given again after its row is deleted', async () => {
  await send({ answers: answers() });
  rows.pop();
  assert.equal((await send({ answers: answers() })).number, 'CS13-0002');
});

test('what a visitor types never becomes a formula', async () => {
  await send({ answers: answers({ expectations: '=IMPORTXML("http://evil.test")', name: '=Name' }) });
  for (const cell of rows[1]) if (typeof cell === 'string') assert.doesNotMatch(cell, /^[=+@-]/);
});

test('the server checks everything again', async () => {
  const r = await send({ answers: { name: 'X' } });
  assert.equal(r.status, 400);
  assert.ok(r.fields.email && r.fields.merch);
  for (const body of ['', 'null', '[]', '{']) assert.equal((await send(body)).status, 400);
  assert.equal((await send({ answers: answers() }, 'https://evil.test')).status, 400);
  assert.equal(rows.length, 0);
});

test('when the sheet cannot be reached, the visitor is told and nothing pretends to have worked', async () => {
  broken = true;
  assert.equal((await send({ answers: answers() })).status, 502);
  const { SHEET_URL } = process.env;
  delete process.env.SHEET_URL;
  assert.equal((await send({ answers: answers() })).status, 503);
  process.env.SHEET_URL = SHEET_URL;
});
