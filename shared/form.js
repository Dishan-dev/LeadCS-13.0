// @ts-check
/** The registration form's questions and rules. Used by the page and, again, by the server. */

/** @typedef {{ value: string, label: string }} Option */

/** @param {string[]} labels @returns {Option[]} */
const same = (labels) => labels.map((label) => ({ value: label, label }));

/* The questions, options and rules are those of the OC's Tally form (tally.so/r/YjGEo0). */
export const GENDERS = same(['Male', 'Female']);
export const UNIVERSITIES = same(['University of Moratuwa', 'Kothalawala Defence University', 'Horizon', 'SLTC']);
export const YEARS = same(['Expecting Entrance', 'Year 1', 'Year 2', 'Year 3', 'Year 4']);
export const FACULTIES = same(['Engineering', 'IT', 'Business', 'Architecture', 'Medical', 'ITUM', 'Other']);
export const NEWBIE = same(['Yes', 'No']);
export const FRONT_OFFICE = same(['iGV', 'iGT', 'oGV', 'oGT']);
export const BACK_OFFICE = same(['BD', 'PR and IM', 'MKT', 'FNL', 'TM', 'EM']);
export const ROLES = same(['Manager', 'Specialist', 'Team Leader', 'Member']);
export const MERCH_PACK = same(['Yes', 'No', "Haven't decided yet"]);
export const EXCITEMENT = same(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);

export const EMPTY = {
  name: '', gender: '', phone: '', email: '', university: '', year: '', faculty: '', newbie: '',
  foFunction: '', foRole: '', boFunctions: /** @type {string[]} */ ([]), boRole: '',
  merch: '', excitement: '', expectations: '', clarify: '',
};
/** @typedef {typeof EMPTY} Answers */
/** @typedef {keyof Answers} Field */

/** Which questions belong to which section. Newbies have no role yet, so they skip the second. */
export const SECTIONS = /** @type {{ title: string, fields: Field[], skip?: (a: Answers) => boolean }[]} */ ([
  { title: 'Your details', fields: ['name', 'gender', 'phone', 'email', 'university', 'year', 'faculty', 'newbie'] },
  { title: 'Your role', fields: ['foFunction', 'foRole', 'boFunctions', 'boRole'], skip: (a) => a.newbie === 'Yes' },
  { title: 'Your expectations', fields: ['merch', 'excitement', 'expectations', 'clarify'] },
]);

/** Tidy spacing, drop control characters. Joiners stay: Sinhala needs them. @param {unknown} v */
export const tidy = (v) => (typeof v === 'string' ? v.normalize('NFC').replace(/\s+/gu, ' ').replace(/\p{Cc}/gu, '').trim() : '');

/** @param {unknown} v */
export const tidyEmail = (v) => tidy(v).toLowerCase();

/** @param {string} v */
export const isEmail = (v) => v.length <= 254 && /^[^\s@"(),:;<>[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(v);

/**
 * One way to write a phone number: +94771234567. Numbers without a country code are read as Sri Lankan.
 * @param {unknown} v @returns {string | null}
 */
export function normalizePhone(v) {
  const raw = tidy(v);
  if (!raw || /[^\d\s()+.-]/.test(raw)) return null;
  let digits = raw.replace(/\D/g, '');
  if (raw.startsWith('+')) digits = digits.replace(/^940/, '94'); // +94 077...
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (/^0\d{9}$/.test(digits)) digits = `94${digits.slice(1)}`;
  else if (/^7\d{8}$/.test(digits)) digits = `94${digits}`;
  else if (!/^94\d{9}$/.test(digits)) return null;
  if (digits.startsWith('94') && !/^94[1-9]\d{8}$/.test(digits)) return null;
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
}

/** @param {Option[]} options @param {unknown} v */
const among = (options, v) => options.some((o) => o.value === v);

/**
 * Checks and tidies the answers. Unknown fields are dropped.
 * @param {any} input
 * @returns {{ errors: Partial<Record<Field, string>>, value: Answers }}
 */
export function checkAnswers(input) {
  const a = input && typeof input === 'object' ? input : {};
  /** @type {Partial<Record<Field, string>>} */
  const errors = {};
  const list = (/** @type {unknown} */ v, /** @type {Option[]} */ options) =>
    Array.isArray(v) ? options.map((o) => o.value).filter((o) => v.includes(o)) : [];

  const long = (/** @type {unknown} */ v) => (typeof v === 'string' ? v.normalize('NFC').replace(/[^\P{Cc}\n]/gu, '').trim() : '');
  const one = (/** @type {unknown} */ v) => String(v ?? '');

  const value = {
    ...EMPTY,
    name: tidy(a.name),
    gender: one(a.gender),
    phone: normalizePhone(a.phone) ?? '',
    email: tidyEmail(a.email),
    university: one(a.university),
    year: one(a.year),
    faculty: one(a.faculty),
    newbie: one(a.newbie),
    merch: one(a.merch),
    excitement: one(a.excitement),
    expectations: long(a.expectations),
    clarify: long(a.clarify),
  };
  if (value.newbie === 'No') {
    value.foFunction = one(a.foFunction);
    value.foRole = one(a.foRole);
    value.boFunctions = list(a.boFunctions, BACK_OFFICE);
    value.boRole = among(ROLES, a.boRole) ? a.boRole : '';
    if (!among(FRONT_OFFICE, value.foFunction)) errors.foFunction = 'Please choose your front office function.';
    if (!among(ROLES, value.foRole)) errors.foRole = 'Please choose your front office role.';
  }

  if (value.name.length < 2 || !/\p{L}/u.test(value.name)) errors.name = 'Please enter your name.';
  else if (value.name.length > 80) errors.name = 'Please keep your name under 80 characters.';
  if (!among(GENDERS, value.gender)) errors.gender = 'Please choose one.';
  if (!value.phone) errors.phone = tidy(a.phone) ? 'Please check this number. For numbers outside Sri Lanka, start with + and the country code.' : 'Please enter your WhatsApp number.';
  if (!isEmail(value.email)) errors.email = value.email ? 'Please check this email address.' : 'Please enter your email address.';
  if (!among(UNIVERSITIES, value.university)) errors.university = 'Please choose your university.';
  if (!among(YEARS, value.year)) errors.year = 'Please choose your year of study.';
  if (!among(FACULTIES, value.faculty)) errors.faculty = 'Please choose your faculty.';
  if (!among(NEWBIE, value.newbie)) errors.newbie = 'Please choose one.';
  if (!among(MERCH_PACK, value.merch)) errors.merch = 'Please choose one.';
  if (!among(EXCITEMENT, value.excitement)) errors.excitement = 'Please choose a number.';
  if (!value.expectations) errors.expectations = 'Please tell us what you expect.';
  else if (value.expectations.length > 1000) errors.expectations = 'Please keep this under 1,000 characters.';
  if (!value.clarify) errors.clarify = 'Please write your question, or "No".';
  else if (value.clarify.length > 1000) errors.clarify = 'Please keep this under 1,000 characters.';
  return { errors, value };
}

/** @param {unknown} v */
export const cleanSource = (v) => (typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{0,39}$/i.test(v) ? v.toLowerCase() : '');
