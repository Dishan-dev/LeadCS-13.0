// @ts-check
/** Checks a registration and hands it to the Google Sheet (google/Code.gs). The sheet's address stays on the server. */
import { checkAnswers, cleanSource } from '../shared/form.js';

export const maxDuration = 60;

const MESSAGES = {
  INVALID: [400, 'Please check what you entered.'],
  ALREADY_REGISTERED: [409, 'This email address or WhatsApp number is already registered.'],
  CLOSED: [503, 'Registration is not open yet. Please come back soon.'],
  UNAVAILABLE: [502, 'Something went wrong on our side. Your answers are still here, so please try again in a moment.'],
};
/** @param {keyof typeof MESSAGES} error @param {object} [more] */
const refuse = (error, more) => Response.json({ error, message: MESSAGES[error][1], ...more }, { status: Number(MESSAGES[error][0]) });

/** @param {Request} request */
export async function POST(request) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const origin = request.headers.get('origin') ?? '';
  // only this site's own form may send
  if (!URL.canParse(origin) || new URL(origin).host !== host) return refuse('INVALID');
  const body = await request.text();
  /** @type {any} */
  let b = null;
  try {
    b = body.length < 20000 && JSON.parse(body);
  } catch {}
  const { errors, value: a } = checkAnswers(b?.answers);
  if (Object.keys(errors).length) return refuse('INVALID', { fields: errors });

  const { SHEET_URL } = process.env;
  if (!SHEET_URL) {
    console.error('SHEET_URL is not set');
    return refuse('CLOSED');
  }
  try {
    const res = await fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({
        ...a, boFunctions: a.boFunctions.join(', '),
        source: cleanSource(b.source) || 'direct', formId: /^[0-9a-f-]{36}$/.test(b.submission) ? b.submission : '',
      }),
      signal: AbortSignal.timeout(45000),
    });
    const { number, error } = await res.json();
    if (error === 'ALREADY_REGISTERED') return refuse('ALREADY_REGISTERED');
    if (!number) throw new Error(error ?? 'no number');
    return Response.json({ number });
  } catch (e) {
    console.error('sheet:', /** @type {Error} */ (e).message);
    return refuse('UNAVAILABLE');
  }
}
