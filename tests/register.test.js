// @ts-check
/** The form's rules, the server's checks and what is sent to Tally, with a pretend Tally. Run: npm test */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { POST } from '../api/register.js';
import { BACK_OFFICE, EMPTY, EXCITEMENT, FACULTIES, FRONT_OFFICE, GENDERS, MERCH_PACK, NEWBIE, ROLES, UNIVERSITIES, YEARS, checkAnswers, normalizePhone } from '../shared/form.js';
import { QUESTIONS } from '../shared/tally.js';
import { STEPS, openAt, stepsFor } from '../src/leadcs/platform/steps.js';

/** What the pretend Tally has received. @type {any[]} */
let sent = [];
let broken = false;
const tally = createServer(async (req, res) => {
  let contents = '';
  for await (const c of req) contents += c;
  if (broken) return void res.writeHead(500).end('<html>Error</html>');
  sent.push({ url: req.url, ...JSON.parse(contents) });
  res.end(JSON.stringify({ submissionId: 'aB3dE6xyz', respondentId: 'r' }));
});
before(async () => {
  await new Promise((done) => tally.listen(0, '127.0.0.1', () => done(null)));
  process.env.TALLY_API = `http://127.0.0.1:${/** @type {any} */ (tally.address()).port}/api`;
});
after(() => tally.close());
beforeEach(() => {
  sent = [];
  broken = false;
});

const RECORDED = {
  '3aab6d22-c30d-4649-9c9b-a6987876e053': 'Test Person',
  'fa4bad8b-8697-4e44-8979-827f7ceb0821': '0771234567',
  '1a605b1b-d951-4262-9d98-207cc7126315': 'test@example.com',
  'fe3bac51-ff10-457b-bd05-8a0925f3cd9b': ['65ac7f7d-c228-43e1-b0bf-305557ce6112'],
  'c0d7e9eb-534a-48e9-a8c8-56aa73dde286': ['c380cbf3-ebba-481b-9409-c8cce9e5b89f'],
  'cb38f759-37dd-45d3-8766-5f2b0be9899d': ['20724b4d-e8da-4731-bf87-d0d2293ba5c2'],
  'b06aa62e-7563-4878-a3be-0e7cbf1def0a': ['adbfd021-90cc-4431-a8af-433a51549990'],
  '28fc1499-1b06-417b-a52f-c6d42e69b12d': ['64568a24-7076-47a2-97b2-6fb8f0c6da8f'],
  '479a8d9d-f9d6-457e-9e56-59f4f985f347': ['af98fc34-b866-4778-989f-4d54f8676a6d'],
  'eca0ebaa-3444-486c-9fd9-55d1d69167ed': ['17a3c981-2631-4684-997b-fe93ccd2b33c'],
  'c2402074-5b16-48e9-9711-fe46052a4c89': ['1647c836-93c5-4daf-b573-bf1852359454', 'e7c6d53d-cf11-4123-9be8-eaeed936c240'],
  'a9770252-b5f6-45b2-8cf4-1c7cde70a3fe': ['6d30859f-b647-4fb4-8fbb-5d67a1129555'],
  '634f0eab-9d22-4f9a-97a6-08c85ad92bd8': ['7333f1d1-0aec-4df9-b679-4869d9a95069'],
  'e7950181-a445-45a2-8637-28cffc01e826': ['e437d790-8718-4344-8556-765d92e37c5d'],
  '144820bb-0829-4d33-aada-066216deb38d': 'To meet people',
  '8cb9b04a-a4e0-4b63-8c73-56f284dc30a6': 'No',
};

let n = 0;
const answers = (over = {}) => ({
  name: 'Test Person', gender: 'Female', phone: `077${1000000 + ++n}`, email: `p${n}@example.com`, university: 'SLTC', year: 'Year 1', faculty: 'IT', newbie: 'Yes',
  merch: 'Yes', excitement: '0', expectations: 'To learn', clarify: 'No', ...over,
});
const send = async (/** @type {any} */ body, origin = 'https://lead.test') => {
  const res = await POST(new Request('https://lead.test/api/register', { method: 'POST', headers: { host: 'lead.test', origin }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
  return { status: res.status, ...(await res.json()) };
};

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

test('every question and option has its place in Tally', () => {
  assert.deepEqual(Object.keys(QUESTIONS).sort(), Object.keys(EMPTY).sort());
  const choices = { gender: GENDERS, university: UNIVERSITIES, year: YEARS, faculty: FACULTIES, newbie: NEWBIE, foFunction: FRONT_OFFICE, foRole: ROLES, boFunctions: BACK_OFFICE, boRole: ROLES, merch: MERCH_PACK, excitement: EXCITEMENT };
  for (const [field, { options }] of Object.entries(QUESTIONS)) assert.deepEqual(Object.keys(options ?? {}).sort(), (/** @type {any} */ (choices)[field] ?? []).map((/** @type {any} */ o) => o.value).sort(), field);
});

test('the page asks every question once, and newbies skip their role', () => {
  assert.deepEqual(STEPS.flatMap((s) => [...s.fields]).sort(), Object.keys(EMPTY).sort());
  const ids = (/** @type {any} */ a) => stepsFor(a).map((s) => s.id);
  assert.equal(ids(EMPTY).length, 13);
  assert.equal(ids(answers({ newbie: 'No' })).length, 13);
  assert.ok(!ids(answers()).some((id) => id === 'front' || id === 'back'));
  assert.equal(ids(answers()).length, 11);
});

test('a reload opens the step it was left at, never past an open question', () => {
  const at = (/** @type {any} */ a, /** @type {unknown} */ left) => openAt(a, checkAnswers(a).errors, left);
  assert.equal(at(EMPTY, undefined), 'name');
  assert.equal(at(EMPTY, 'clarify'), 'name');
  assert.equal(at(answers(), 'merch'), 'merch');
  assert.equal(at(answers({ faculty: '' }), 'merch'), 'faculty');
  // a step this visitor no longer has
  assert.equal(at(answers(), 'front'), 'name');
});

test('sends exactly what the Tally page sends', async () => {
  const submission = '11111111-2222-3333-4444-555555555555';
  const a = { name: 'Test Person', phone: '077 123 4567', email: 'Test@example.com', gender: 'Male', university: 'University of Moratuwa', year: 'Year 1', faculty: 'IT', newbie: 'No', foFunction: 'iGV', foRole: 'Member', boFunctions: ['TM', 'PR and IM'], boRole: 'Specialist', merch: 'Yes', excitement: '10', expectations: 'To meet people', clarify: 'No' };
  assert.deepEqual(await send({ answers: a, submission }), { status: 200, number: 'CS13-aB3dE6' });
  const { respondentUuid, ...rest } = sent[0];
  assert.match(respondentUuid, /^[0-9a-f-]{36}$/);
  // recorded from Tally's page; only the phone number is written in full
  assert.deepEqual(rest, { url: '/api/forms/YjGEo0/respond', sessionUuid: submission, captchas: {}, isCompleted: true, responses: { ...RECORDED, 'fa4bad8b-8697-4e44-8979-827f7ceb0821': '+94771234567' } });
});

test('newbies are not asked for a role, and none is sent', async () => {
  await send({ answers: answers({ ...role, newbie: 'Yes' }) });
  assert.equal(Object.keys(sent[0].responses).length, 12);
});

test('the server checks everything again', async () => {
  const r = await send({ answers: { name: 'X' } });
  assert.equal(r.status, 400);
  assert.ok(r.fields.email && r.fields.merch);
  for (const body of ['', 'null', '[]', '{']) assert.equal((await send(body)).status, 400);
  assert.equal((await send({ answers: answers() }, 'https://evil.test')).status, 400);
  assert.equal(sent.length, 0);
});

test('when Tally cannot be reached, the visitor is told and nothing pretends to have worked', async () => {
  broken = true;
  assert.equal((await send({ answers: answers() })).status, 502);
});
