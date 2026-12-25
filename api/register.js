// @ts-check
/** Checks a registration and submits it to the OC's Tally form, the way Tally's own page does. */
import { checkAnswers } from '../shared/form.js';
import { FORM_ID, toTally } from '../shared/tally.js';

export const maxDuration = 30;

const MESSAGES = {
  INVALID: [400, 'Please check what you entered.'],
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
  const { errors, value } = checkAnswers(b?.answers);
  if (Object.keys(errors).length) return refuse('INVALID', { fields: errors });

  try {
    const res = await fetch(`${process.env.TALLY_API || 'https://tally.so/api'}/forms/${FORM_ID}/respond`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'tally-version': '2025-01-15' },
      body: JSON.stringify({
        // the same for a form that is sent again after a lost connection
        sessionUuid: /^[0-9a-f-]{36}$/.test(b.submission) ? b.submission : crypto.randomUUID(),
        respondentUuid: crypto.randomUUID(),
        responses: toTally(value),
        captchas: {},
        isCompleted: true,
      }),
      signal: AbortSignal.timeout(20000),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
    const { submissionId } = JSON.parse(text);
    if (!submissionId) throw new Error('no submission id');
    // found again in Tally by its Submission ID, which starts with the same letters
    return Response.json({ number: `CS13-${String(submissionId).slice(0, 6)}` });
  } catch (e) {
    console.error('tally:', /** @type {Error} */ (e).message);
    return refuse('UNAVAILABLE');
  }
}
