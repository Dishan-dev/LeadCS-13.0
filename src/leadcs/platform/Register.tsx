import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BACK_OFFICE, EMPTY, EXCITEMENT, FACULTIES, FRONT_OFFICE, GENDERS, MERCH_PACK, NEWBIE, ROLES, SECTIONS, UNIVERSITIES, YEARS, checkAnswers, type Answers, type Field, type Option } from '../../../shared/form.js';
import DelegateCard from './DelegateCard';
import { Chamber, Maat, Problem, Sign } from './parts';
import { forgetSource, getSource } from './source';

const DONE = 'lead.registered';
const DRAFT = 'lead.draft';
type Draft = { answers: Answers; submission: string };
const NEWBIE_SIGNS = { Yes: ['walker'], No: ['person', 'person', 'person'] } as const;

/** The draft lives only in this browser tab, so a stranger on a shared computer does not find it. */
function openDraft(): Draft {
  const fresh = { answers: EMPTY, submission: crypto.randomUUID() };
  try {
    const kept = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null');
    return kept ? { ...fresh, ...kept, answers: { ...EMPTY, ...kept.answers } } : fresh;
  } catch {
    return fresh;
  }
}

type Result = { name: string; number: string };
type Failure = { error: string; message: string; fields?: Partial<Record<Field, string>> };

/** Remembered on this device only, so the card can be opened again. */
function openResult(): Result | null {
  try {
    return JSON.parse(localStorage.getItem(DONE) ?? 'null');
  } catch {
    return null;
  }
}

export default function Register() {
  const [result, setResult] = useState(openResult);
  const done = (r: Result | null) => {
    try {
      if (r) localStorage.setItem(DONE, JSON.stringify(r));
      else localStorage.removeItem(DONE);
    } catch {
      /* private browsing: the card is only shown now */
    }
    window.scrollTo(0, 0);
    setResult(r);
  };
  if (result) return <Welcome result={result} onAgain={() => done(null)} />;
  return (
    <Chamber title="Register" aside={<Maat />}>
      <Form onDone={done} />
    </Chamber>
  );
}

function Form({ onDone }: { onDone: (r: Result) => void }) {
  const [draft, setDraft] = useState(openDraft);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const { answers: a } = draft;
  /** The sections this visitor gets to see. */
  const shown = SECTIONS.map((_, i) => i).filter((i) => !SECTIONS[i].skip?.(a));
  const last = step === SECTIONS.length - 1;

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(draft));
    } catch {
      /* the form still works, it just forgets on reload */
    }
  }, [draft]);

  // the browser's own back button goes back one section, not out of the form
  useEffect(() => {
    history.replaceState({ step: 0 }, '');
    const back = (e: PopStateEvent) => {
      moved.current = true;
      setErrors({});
      setStep(e.state?.step ?? 0);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const set = <K extends Field>(field: K, value: Answers[K]) => {
    setDraft((d) => ({ ...d, answers: { ...d.answers, [field]: value } }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const go = (to: number) => {
    moved.current = true;
    history.pushState({ step: to }, '');
    setStep(to);
  };
  const showFirst = () => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const next = () => {
    const found = checkAnswers(a).errors;
    const here = Object.fromEntries(SECTIONS[step].fields.filter((f) => found[f]).map((f) => [f, found[f]]));
    setErrors(here);
    if (Object.keys(here).length) return showFirst();
    const after = shown.find((i) => i > step);
    if (after !== undefined) go(after);
    else void send();
  };

  /** Takes the visitor to the first section with something to correct. */
  const correct = (found: Partial<Record<Field, string>>) => {
    const at = SECTIONS.findIndex((s) => s.fields.some((f) => found[f]));
    if (at >= 0 && at !== step) go(at);
    setErrors(found);
    showFirst();
  };

  const send = async () => {
    const { errors: found, value } = checkAnswers(a);
    if (Object.keys(found).length) return correct(found);
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ answers: value, submission: draft.submission, source: getSource() }),
      }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (res?.ok && data?.number) {
        sessionStorage.removeItem(DRAFT);
        forgetSource();
        return onDone({ name: value.name, number: data.number });
      }
      if (data?.fields) correct(data.fields);
      else
        setFailure(
          data?.message
            ? data
            : { error: 'OFFLINE', message: res ? 'Something went wrong on our side. Please try again in a moment.' : 'We could not reach the server. Check your connection and try again.' }
        );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const text = (field: 'name' | 'phone' | 'email', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div className="question">
      <label htmlFor={field}>{label}</label>
      <input id={field} name={field} value={a[field]} onChange={(e) => set(field, e.target.value)} className="niche" aria-required="true" aria-invalid={Boolean(errors[field])} aria-describedby={`${field}-note`} {...props} />
      <Note id={field} error={errors[field]} hint={hint} />
    </div>
  );
  const select = (field: 'university' | 'year' | 'faculty', label: string, options: Option[]) => (
    <div className="question">
      <label htmlFor={field}>{label}</label>
      <select id={field} value={a[field]} onChange={(e) => set(field, e.target.value)} className="niche" aria-required="true" aria-invalid={Boolean(errors[field])} aria-describedby={`${field}-note`}>
        <option value="" disabled>Choose one</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Note id={field} error={errors[field]} />
    </div>
  );
  const single = (field: 'gender' | 'foFunction' | 'foRole' | 'boRole' | 'merch', label: string, options: Option[], hint?: string) => (
    <Group field={field} label={label} hint={hint} error={errors[field]}>
      {options.map((o) => (
        <label key={o.value} className="choice">
          <input type="radio" name={field} value={o.value} checked={a[field] === o.value} onChange={() => set(field, o.value)} aria-invalid={Boolean(errors[field])} />
          <span className="choice__sun" aria-hidden="true" />
          <span>{o.label}</span>
        </label>
      ))}
    </Group>
  );
  const several = (field: 'boFunctions', label: string, options: Option[], hint?: string) => (
    <Group field={field} label={label} hint={hint} error={errors[field]}>
      {options.map((o) => (
        <label key={o.value} className="choice">
          <input
            type="checkbox"
            name={field}
            checked={a[field].includes(o.value)}
            aria-invalid={Boolean(errors[field])}
            onChange={(e) => {
              const others = a[field].filter((v) => v !== o.value);
              set(field, e.target.checked ? [...others, o.value] : others);
            }}
          />
          <span className="choice__chip" aria-hidden="true" />
          <span>{o.label}</span>
        </label>
      ))}
    </Group>
  );
  const long = (field: 'expectations' | 'clarify', label: string, hint?: string) => (
    <div className="question">
      <label htmlFor={field}>{label}</label>
      <textarea id={field} rows={4} maxLength={1000} value={a[field]} onChange={(e) => set(field, e.target.value)} className="niche" aria-required="true" aria-invalid={Boolean(errors[field])} aria-describedby={`${field}-note`} />
      <Note id={field} error={errors[field]} hint={hint} />
    </div>
  );

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      {step === 0 && (
        <div className="opening">
          <h1>Your journey begins here.</h1>
          <p>Two days of leadership, new friendships and adventure on 13 &amp; 14 February 2027.</p>
          <p>Registering is free and takes only a few minutes. Your participation will be confirmed once your payment is verified. We'll notify you when payments open.</p>
        </div>
      )}

      <ol className="passage" aria-label="Progress" style={{ gridTemplateColumns: `repeat(${shown.length}, 1fr)` }}>
        {shown.map((i) => (
          <li key={i} aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined}>
            <span>{SECTIONS[i].title}</span>
          </li>
        ))}
      </ol>
      <h2 ref={heading} tabIndex={-1} className="section-title">
        <span className="sr-only">Section {shown.indexOf(step) + 1} of {shown.length}: </span>
        {SECTIONS[step].title}
      </h2>

      <div className="questions" key={step}>
        {step === 0 && (
          <>
            {text('name', 'Can we know your name?', { autoComplete: 'name', autoCapitalize: 'words', maxLength: 80 })}
            {single('gender', 'Which gender do you belong to?', GENDERS)}
            {text('phone', 'Can we get your WhatsApp contact?', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '077 123 4567', maxLength: 24 }, 'Outside Sri Lanka? Start with + and your country code.')}
            {text('email', 'Can we get your email?', { type: 'email', autoComplete: 'email', inputMode: 'email', autoCapitalize: 'none', maxLength: 254 }, 'We will send payment and conference updates here.')}
            {select('university', 'University', UNIVERSITIES)}
            {select('year', 'Current year of study', YEARS)}
            {select('faculty', 'Faculty', FACULTIES)}
            <Group field="newbie" label="Are you a newbie?" error={errors.newbie}>
              <div className="steles steles--two">
                {NEWBIE.map((o) => (
                  <label key={o.value} className="stele">
                    <input type="radio" name="newbie" value={o.value} checked={a.newbie === o.value} onChange={() => set('newbie', o.value)} aria-invalid={Boolean(errors.newbie)} />
                    <span className="stele__signs" aria-hidden="true">{NEWBIE_SIGNS[o.value as keyof typeof NEWBIE_SIGNS].map((s, i) => <Sign key={i} name={s} />)}</span>
                    <span className="stele__label">{o.label}</span>
                  </label>
                ))}
              </div>
            </Group>
          </>
        )}
        {step === 1 && (
          <>
            {single('foFunction', 'Front office function', FRONT_OFFICE)}
            {single('foRole', 'Front office role', ROLES)}
            {several('boFunctions', 'Back office function', BACK_OFFICE, 'Optional. Choose any that apply.')}
            {single('boRole', 'Back office role', ROLES, 'Optional')}
          </>
        )}
        {last && (
          <>
            {single('merch', 'Would you be interested in purchasing a merch pack?', MERCH_PACK)}
            <Group field="excitement" label="How excited are you to join LEAD CS 13.0?" error={errors.excitement}>
              <div className="scale">
                {EXCITEMENT.map((o) => (
                  <label key={o.value}>
                    <input type="radio" name="excitement" value={o.value} checked={a.excitement === o.value} onChange={() => set('excitement', o.value)} aria-invalid={Boolean(errors.excitement)} />
                    <span>{o.label}</span>
                  </label>
                ))}
              </div>
            </Group>
            {long('expectations', 'What are your expectations from this conference?')}
            {long('clarify', 'Do you have anything to be clarified?', 'If not, just write "No".')}
            <div className="consent">
              <p>By registering, you agree to receive relevant LEAD CS 13.0 registration, payment and conference updates through WhatsApp and email.</p>
              <Privacy />
            </div>
          </>
        )}
      </div>

      {failure && (
        <Problem>
          {failure.message}
          {failure.error === 'ALREADY_REGISTERED' && <> To change something, please <a href="/#contact">contact us</a>.</>}
        </Problem>
      )}
      <div className="actions">
        <button type="submit" className="gold" disabled={busy}>{!last ? 'Continue' : busy ? 'Opening the gate' : 'Begin My Journey'}</button>
        {step > 0 && <button type="button" className="quiet" disabled={busy} onClick={() => history.back()}>Back</button>}
      </div>
    </form>
  );
}

const Note = ({ id, error, hint }: { id: string; error?: string; hint?: string }) => (
  <p id={`${id}-note`} className={error ? 'wrong' : 'hint'}>{error || hint}</p>
);

const Group = ({ field, label, hint, error, children }: { field: string; label: string; hint?: string; error?: string; children: ReactNode }) => (
  <fieldset className="question" aria-describedby={`${field}-note`}>
    <legend>{label}</legend>
    <Note id={field} error={error} hint={hint} />
    {children}
  </fieldset>
);

/** What happens to the answers, in plain words. */
function Privacy() {
  return (
    <details className="privacy">
      <summary>How we use your information</summary>
      <ul>
        <li>LEAD CS 13.0 is organized by AIESEC in University of Moratuwa. Only authorized members of its Organizing Committee can see your answers.</li>
        <li>We use them to run the conference: to contact you, plan the two days, and help you take part.</li>
        <li>We do not sell your information or use it for advertising. It is kept in a private Google Sheet.</li>
        <li>You can ask us to correct or delete your information at any time.</li>
      </ul>
    </details>
  );
}

/** The stone card rises out of the sand. */
function Welcome({ result, onAgain }: { result: Result; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const message = `I have registered for LEAD CS 13.0, 13 & 14 February 2027. Two days of leadership, adventure and unforgettable memories. Come with me: ${location.origin}/register?source=friend`;
  return (
    <Chamber title="Your journey has begun">
      <div className="welcome">
        <div className="welcome__card"><DelegateCard name={result.name} number={result.number} /></div>
        <div className="welcome__words">
          <h1 ref={heading} tabIndex={-1}>Your journey has begun.</h1>
          <p>You're registered for LEAD CS 13.0! Your delegate number is <b>{result.number}</b>. We'll notify you when payments open.</p>
          <p className="hint">Registering does not confirm your place yet. Your place is confirmed once your payment has been verified.</p>
          <div className="actions">
            <a className="gold" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Invite Your Friends</a>
            <a className="outline" href="/">Back to the kingdom</a>
          </div>
          <button type="button" className="quiet welcome__again" onClick={onAgain}>Register someone else on this device</button>
        </div>
      </div>
    </Chamber>
  );
}
