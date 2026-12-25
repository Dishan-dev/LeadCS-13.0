import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { BACK_OFFICE, EMPTY, EXCITEMENT, FACULTIES, FRONT_OFFICE, GENDERS, MERCH_PACK, NEWBIE, ROLES, UNIVERSITIES, YEARS, checkAnswers, type Answers, type Field, type Option } from '../../../shared/form.js';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';
import { LINTEL, TABLET } from './carve';
import DelegateCard from './DelegateCard';
import { Chamber, GoldLeaf, Problem, Sign } from './parts';
import River from './River';
import { openAt, stepsFor, type StepId } from './steps.js';
import Tablet from './Tablet';

const DONE = 'lead.registered';
const DRAFT = 'lead.draft';
type Draft = { answers: Answers; submission: string };
const NEWBIE_SIGNS = { Yes: ['walker'], No: ['person', 'person', 'person'] } as const;
/** How long the gold takes to run into the name, and how long the stone then takes to become the card. */
const POUR = 2600;
const TURN = 1700;
/** form: the questions. pour: gold runs into the name. turn: the stone becomes the card while the river fades. card: only the card's page is left. */
type Stage = 'form' | 'pour' | 'turn' | 'card';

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
  const [stage, setStage] = useState<Stage>(result ? 'card' : 'form');
  const done = (r: Result | null) => {
    try {
      if (r) localStorage.setItem(DONE, JSON.stringify(r));
      else localStorage.removeItem(DONE);
    } catch {
      /* private browsing: the card is only shown now */
    }
    window.scrollTo(0, 0);
    setStage(!r ? 'form' : prefersReducedMotion() ? 'card' : 'pour');
    setResult(r);
  };
  useEffect(() => {
    if (stage !== 'pour' && stage !== 'turn') return;
    const timer = setTimeout(() => setStage(stage === 'pour' ? 'turn' : 'card'), stage === 'pour' ? POUR : TURN);
    return () => clearTimeout(timer);
  }, [stage]);
  return (
    <>
      {stage !== 'card' && <Voyage key="voyage" result={result} leaving={stage === 'turn'} onDone={done} />}
      {/* there from the pour on, unseen, so the card is drawn by the time it is needed */}
      {result && stage !== 'form' && <Welcome key="welcome" result={result} stage={stage} onAgain={() => done(null)} />}
    </>
  );
}

const beside = window.matchMedia('(min-width: 1000px)');
/** Is there room for the tall tablet beside the questions? If not, a lintel stands under the name. Only one of the two is fetched. */
const useBeside = () => useSyncExternalStore((tell) => (beside.addEventListener('change', tell), () => beside.removeEventListener('change', tell)), () => beside.matches);

/** One question at a time over the evening river, and a stone the visitor's name is cut into. */
function Voyage({ result, leaving, onDone }: { result: Result | null; leaving: boolean; onDone: (r: Result) => void }) {
  const [draft, setDraft] = useState(openDraft);
  const { answers: a } = draft;
  const [at, setAt] = useState<StepId>(() => openAt(a, checkAnswers(a).errors, history.state?.step));
  const steps = stepsFor(a);
  const place = Math.max(0, steps.findIndex((s) => s.id === at));
  const way = place / (steps.length - 1);
  const roomy = useBeside();
  return (
    <Chamber title="Register" className={`nile ${result ? 'nile--done' : ''} ${leaving ? 'nile--leaving' : ''}`}>
      <River way={way} lit={result ? 1 : 0.06 + way * 0.44} />
      <div className="embark">
        <main id="main" className="asking">
          {result ? (
            <div className="scene" role="status">
              <h2 className="title">Your name is <Gold>set in gold</Gold></h2>
              {!roomy && <Tablet name={result.name} stone={LINTEL} gold />}
            </div>
          ) : (
            <Form draft={draft} setDraft={setDraft} at={steps[place].id} roomy={roomy} setAt={setAt} onDone={onDone} />
          )}
        </main>
        {roomy && <Tablet name={result?.name ?? a.name} stone={TABLET} lit={Math.max(place, a.name.trim() ? 1 : 0)} signs={steps.length} gold={Boolean(result)} />}
      </div>
    </Chamber>
  );
}

type FormProps = { draft: Draft; setDraft: Dispatch<SetStateAction<Draft>>; at: StepId; roomy: boolean; setAt: (id: StepId) => void; onDone: (r: Result) => void };

function Form({ draft, setDraft, at, roomy, setAt, onDone }: FormProps) {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const moving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(draft);
  latest.current = draft;
  const { answers: a } = draft;
  const steps = stepsFor(a);
  const place = steps.findIndex((s) => s.id === at);
  const last = place === steps.length - 1;

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(draft));
    } catch {
      /* the form still works, it just forgets on reload */
    }
  }, [draft]);

  // the browser's own back button goes back one question, not out of the form; a reload stays where it was
  useEffect(() => {
    history.replaceState({ deep: history.state?.deep ?? 0, step: at }, '');
    const back = (e: PopStateEvent) => {
      moved.current = true;
      setErrors({});
      setFailure(null);
      const { answers } = latest.current;
      setAt(openAt(answers, checkAnswers(answers).errors, e.state?.step));
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setAt]);
  useEffect(() => {
    if (moved.current) window.scrollTo(0, 0);
    // with a mouse and keyboard the line is ready to be written on; on a phone the keyboard waits to be asked
    const line = isFinePointer() && form.current?.querySelector<HTMLElement>('.line');
    if (line || moved.current) (line || heading.current)?.focus({ preventScroll: true });
    // the picture of the golden card, so that it is there when the gold has run in
    if (last) new Image().src = '/assets/card/queen.webp';
    return () => clearTimeout(moving.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const set = <K extends Field>(field: K, value: Answers[K]) => {
    setDraft((d) => ({ ...d, answers: { ...d.answers, [field]: value } }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const go = (to: StepId) => {
    moved.current = true;
    history.pushState({ step: to, deep: (history.state?.deep ?? 0) + 1 }, '');
    setAt(to);
  };
  const goBack = () => {
    if (history.state?.deep) return history.back();
    // opened in the middle, with nothing of the form behind it
    moved.current = true;
    history.replaceState({ step: steps[place - 1].id, deep: 0 }, '');
    setErrors({});
    setAt(steps[place - 1].id);
  };
  const showFirst = () => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const next = () => {
    clearTimeout(moving.current);
    const found = checkAnswers(a).errors;
    const here = Object.fromEntries(steps[place].fields.filter((f) => found[f]).map((f) => [f, found[f]]));
    setErrors(here);
    if (Object.keys(here).length) return showFirst();
    if (last) void send();
    else go(steps[place + 1].id);
  };
  const nextNow = useRef(next);
  nextNow.current = next;
  /** One tap answers and moves on. Not with the arrow keys, which pass over every answer on their way. */
  const tapped = (e: React.MouseEvent) => {
    if (e.detail === 0) return;
    clearTimeout(moving.current);
    moving.current = setTimeout(() => nextNow.current(), 480);
  };

  /** Takes the visitor to the first question with something to correct. */
  const correct = (found: Partial<Record<Field, string>>) => {
    const to = steps.find((s) => s.fields.some((f) => found[f]));
    if (to && to.id !== at) go(to.id);
    setErrors(found);
    // after the step has changed and taken the keyboard along
    setTimeout(showFirst, 60);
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
        body: JSON.stringify({ answers: value, submission: draft.submission }),
      }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (res?.ok && data?.number) {
        sessionStorage.removeItem(DRAFT);
        // whoever registers next on this device starts at the first question
        history.replaceState(null, '');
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

  /* ---------- the ways to answer ---------- */

  const text = (field: 'name' | 'phone' | 'email', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div className="written">
      <label htmlFor={field}>{label}</label>
      <div className="written__line">
        <input id={field} name={field} value={a[field]} onChange={(e) => set(field, e.target.value)} className="line" aria-required="true" aria-invalid={Boolean(errors[field])} aria-describedby={`${field}-note`} {...props} />
      </div>
      <Note id={field} error={errors[field]} hint={hint} />
    </div>
  );
  /** Enter goes on here too; Shift and Enter starts a new line. A phone's Enter key always starts a new line. */
  const long = (field: 'expectations' | 'clarify', label: string, hint?: string) => (
    <div className="written">
      <label htmlFor={field}>{label}</label>
      <div className="written__line">
        <textarea
          id={field}
          rows={2}
          maxLength={1000}
          value={a[field]}
          onChange={(e) => set(field, e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !isFinePointer()) return;
            e.preventDefault();
            next();
          }}
          className="line line--long"
          aria-required="true"
          aria-invalid={Boolean(errors[field])}
          aria-describedby={`${field}-note`}
        />
      </div>
      <Note id={field} error={errors[field]} hint={hint} />
    </div>
  );
  type Single = 'gender' | 'university' | 'year' | 'faculty' | 'newbie' | 'foFunction' | 'foRole' | 'boRole' | 'merch' | 'excitement';
  /** `alone`: the only question of its step, so the heading names it and one tap moves on. */
  const radio = (field: Single, o: Option, alone: boolean) => (
    <input
      type="radio"
      name={field}
      value={o.value}
      checked={a[field] === o.value}
      onChange={() => set(field, o.value)}
      onClick={(e) => {
        if (alone) tapped(e);
        // the one role that is optional can be taken back
        else if (field === 'boRole' && a.boRole === o.value) set(field, '');
      }}
      aria-invalid={Boolean(errors[field])}
    />
  );
  const single = (field: Single, options: Option[], { legend, look = '' }: { legend?: string; look?: string } = {}) => (
    <Group field={field} legend={legend} error={errors[field]}>
      <div className={`cartouches ${look}`}>
        {options.map((o) => <Cartouche key={o.value} label={o.label}>{radio(field, o, !legend)}</Cartouche>)}
      </div>
    </Group>
  );

  /** The question in large letters, a line beneath it, and how it is answered. */
  const scenes: Record<StepId, () => { asked: ReactNode; long?: boolean; more?: ReactNode; answer: ReactNode }> = {
    name: () => ({
      asked: <>Your journey <Gold>begins here</Gold></>,
      more: "Two days of leadership, new friendships and adventure on 13 & 14 February 2027. Registering is free. Your participation will be confirmed once your payment is verified, and we'll notify you when payments open.",
      answer: (
        <>
          {text('name', 'Can we know your name?', { autoComplete: 'name', autoCapitalize: 'words', enterKeyHint: 'next', maxLength: 80, placeholder: 'Your full name' })}
          {!roomy && <Tablet name={a.name} stone={LINTEL} />}
        </>
      ),
    }),
    gender: () => ({ asked: <>Which gender <Gold>do you belong to?</Gold></>, answer: single('gender', GENDERS) }),
    reach: () => ({
      asked: <>Where can we <Gold>reach you?</Gold></>,
      answer: (
        <>
          {text('phone', 'Can we get your WhatsApp contact?', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', enterKeyHint: 'next', placeholder: '077 123 4567', maxLength: 24 })}
          {text('email', 'Can we get your email?', { type: 'email', autoComplete: 'email', inputMode: 'email', enterKeyHint: 'next', autoCapitalize: 'none', placeholder: 'you@example.com', maxLength: 254 })}
        </>
      ),
    }),
    university: () => ({ asked: <>Which is your <Gold>university?</Gold></>, answer: single('university', UNIVERSITIES, { look: 'cartouches--long' }) }),
    year: () => ({ asked: <>Your current <Gold>year of study?</Gold></>, answer: single('year', YEARS) }),
    faculty: () => ({ asked: <>Which is your <Gold>faculty?</Gold></>, answer: single('faculty', FACULTIES) }),
    newbie: () => ({
      asked: <>Are you a newbie <Gold>to AIESEC?</Gold></>,
      answer: (
        <Group field="newbie" error={errors.newbie}>
          <div className="steles">
            {NEWBIE.map((o) => (
              <label key={o.value} className="stele">
                {radio('newbie', o, true)}
                <span className="stele__signs" aria-hidden="true">{NEWBIE_SIGNS[o.value as keyof typeof NEWBIE_SIGNS].map((s, i) => <Sign key={i} name={s} />)}</span>
                <span className="stele__label">{o.label}</span>
              </label>
            ))}
          </div>
        </Group>
      ),
    }),
    front: () => ({
      asked: <>Your place in the <Gold>front office</Gold></>,
      answer: (
        <>
          {single('foFunction', FRONT_OFFICE, { legend: 'Front office function', look: 'cartouches--four' })}
          {single('foRole', ROLES, { legend: 'Front office role', look: 'cartouches--four' })}
        </>
      ),
    }),
    back: () => ({
      asked: <>Your place in the <Gold>back office</Gold></>,
      more: 'Optional. If you have none, simply continue.',
      answer: (
        <>
          <Group field="boFunctions" legend="Back office function, any that apply" error={errors.boFunctions}>
            <div className="cartouches cartouches--three">
              {BACK_OFFICE.map((o) => (
                <Cartouche key={o.value} label={o.label}>
                  <input
                    type="checkbox"
                    name="boFunctions"
                    checked={a.boFunctions.includes(o.value)}
                    onChange={(e) => {
                      const others = a.boFunctions.filter((v) => v !== o.value);
                      set('boFunctions', e.target.checked ? [...others, o.value] : others);
                    }}
                  />
                </Cartouche>
              ))}
            </div>
          </Group>
          {single('boRole', ROLES, { legend: 'Back office role', look: 'cartouches--four' })}
        </>
      ),
    }),
    merch: () => ({ long: true, asked: <>Would you be interested in <Gold>purchasing a merch pack?</Gold></>, answer: single('merch', MERCH_PACK, { look: 'cartouches--long' }) }),
    excitement: () => ({
      long: true,
      asked: <>How excited are you to <Gold>join LEAD CS 13.0?</Gold></>,
      more: 'From 0, not at all, to 10, cannot wait.',
      answer: (
        <Group field="excitement" error={errors.excitement}>
          <div className="suns">
            {EXCITEMENT.map((o) => (
              <label key={o.value}>
                {radio('excitement', o, true)}
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </Group>
      ),
    }),
    expectations: () => ({
      asked: <>What are your <Gold>expectations?</Gold></>,
      answer: long('expectations', 'What are your expectations from this conference?'),
    }),
    clarify: () => ({
      asked: <>Anything <Gold>to be clarified?</Gold></>,
      answer: (
        <>
          {long('clarify', 'Do you have anything to be clarified?', 'If not, just write "No".')}
          <div className="consent">
            <p>By registering, you agree to receive relevant LEAD CS 13.0 registration, payment and conference updates through WhatsApp and email.</p>
            <Privacy />
          </div>
        </>
      ),
    }),
  };
  const { asked, long: wordy, more, answer } = scenes[at]();
  const Heading = place === 0 ? 'h1' : 'h2';

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <div className="course" role="progressbar" aria-label="Questions" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={place + 1} style={{ '--way': place / (steps.length - 1) } as React.CSSProperties}>
        <span className="course__line" aria-hidden="true" />
        <span aria-hidden="true">{place + 1} of {steps.length}</span>
      </div>
      <div className="scene" key={at}>
        <Heading ref={heading} id="asked" tabIndex={-1} className={`title ${wordy ? 'title--long' : ''}`}>{asked}</Heading>
        {more && <p className="scene__more">{more}</p>}
        <div className="scene__answer">{answer}</div>
      </div>
      {failure && <Problem>{failure.message}</Problem>}
      <div className="actions">
        <button type="submit" className="hero-gold" disabled={busy}><GoldLeaf>{!last ? 'Continue' : busy ? 'Registering…' : 'Register'}</GoldLeaf></button>
        {place > 0 && <button type="button" className="quiet" disabled={busy} onClick={goBack}>Back</button>}
      </div>
    </form>
  );
}

const Gold = ({ children }: { children: ReactNode }) => <span className="metal-gold">{children}</span>;

const Note = ({ id, error, hint }: { id: string; error?: string; hint?: string }) => (
  <p id={`${id}-note`} className={error ? 'wrong' : 'hint'}>{error || hint}</p>
);

/** Choices that belong together. Without a legend the heading of the step names them. */
const Group = ({ field, legend, error, children }: { field: string; legend?: string; error?: string; children: ReactNode }) => (
  <fieldset className="group" aria-labelledby={legend ? undefined : 'asked'} aria-describedby={`${field}-note`}>
    {legend && <legend>{legend}</legend>}
    {children}
    <Note id={field} error={error} />
  </fieldset>
);

/** The oval that kings' names were written in: black and gold, and all gold once chosen. */
const Cartouche = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="cartouche">
    {children}
    <span className="cartouche__body" aria-hidden="true" />
    <span className="cartouche__label">{label}</span>
  </label>
);

/** What happens to the answers, in plain words. */
function Privacy() {
  return (
    <details className="privacy">
      <summary>How we use your information</summary>
      <ul>
        <li>LEAD CS 13.0 is organized by AIESEC in University of Moratuwa. Only authorized members of its Organizing Committee can see your answers.</li>
        <li>We use them to run the conference: to contact you, plan the two days, and help you take part.</li>
        <li>We do not sell your information or use it for advertising. It is kept in our registration form on Tally.</li>
        <li>You can ask us to correct or delete your information at any time.</li>
      </ul>
    </details>
  );
}

/** The card's page. In the turn the card sets out from where the stone stood, and the wall comes up in place of the river. */
function Welcome({ result, stage, onAgain }: { result: Result; stage: Stage; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const waiting = stage === 'pour';
  /** It came out of the stone, so it does not need an entrance of its own. */
  const [fromStone] = useState(waiting);
  useEffect(() => {
    if (!waiting) heading.current?.focus({ preventScroll: true });
  }, [waiting]);
  useLayoutEffect(() => {
    if (stage !== 'turn') return;
    window.scrollTo(0, 0);
    const stone = document.querySelector('.tablet__stone')?.getBoundingClientRect();
    const card = document.querySelector<HTMLElement>('.prize__card');
    if (!stone || !card) return;
    const box = card.parentElement!.getBoundingClientRect();
    const h = card.offsetHeight;
    const from = `${stone.x + stone.width / 2 - box.x - box.width / 2}px ${stone.y + stone.height / 2 - box.y - h / 2}px`;
    const size = Math.min(1.2, Math.max(stone.width / box.width, stone.height / h) || 1);
    card.animate([{ translate: from, scale: String(size) }, { translate: from, scale: String(size), offset: 0.12 }, { translate: '0 0', scale: '1' }], { duration: TURN - 200, easing: 'cubic-bezier(0.5, 0, 0.1, 1)' });
  }, [stage]);
  const message = `I have registered for LEAD CS 13.0, 13 & 14 February 2027. Two days of leadership, adventure and unforgettable memories. Come with me: ${location.origin}/register`;
  return (
    <Chamber title={waiting ? 'Register' : 'Your journey has begun'} className={`chamber ${waiting ? 'chamber--waiting' : stage === 'turn' ? 'chamber--arriving' : fromStone ? 'chamber--arrived' : ''}`} hidden={waiting}>
      <main id={waiting ? undefined : 'main'} className="chamber__main">
        <div className="welcome">
          <div className="welcome__card"><DelegateCard name={result.name} /></div>
          <div className="welcome__words">
            <p className="welcome__signs" aria-hidden="true">𓇋𓂋𓏏𓋴𓈖𓋹</p>
            <h1 ref={heading} tabIndex={-1} className="title">Your journey <Gold>has begun</Gold></h1>
            <p>You're registered for LEAD CS 13.0! Your registration code is <b>{result.number}</b>. We'll notify you when payments open.</p>
            <p className="hint">Registering does not confirm your place yet. Your place is confirmed once your payment has been verified.</p>
            <div className="actions">
              <a className="gold" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Invite Your Friends</a>
              <a className="outline" href="/">Back to the kingdom</a>
            </div>
            <button type="button" className="quiet welcome__again" onClick={onAgain}>Register someone else on this device</button>
          </div>
        </div>
      </main>
    </Chamber>
  );
}
