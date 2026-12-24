import { AGENDA, type AgendaDay } from '../data';
import { EYEBROW, TITLE } from './walk';

/** What one day holds. Used beside its river pavilion and in the plain section below. */
export function Day({ day }: { day: AgendaDay }) {
  const soon = <p className="mt-1 text-[16px] text-papyrus/90">Revealing soon</p>;
  return (
    <>
      <p className={EYEBROW}>{day.date}</p>
      <h2 className={`mt-3 short:mt-1 ${TITLE}`}>{day.day}</h2>
      <div className="mt-5 grid grid-cols-2 gap-6 border-t border-papyrus/30 pt-4 short:mt-3 short:pt-3">
        <div>
          <h3 className="font-monument text-[15px] font-semibold text-gold">Agenda</h3>
          {day.sessions.length ? (
            <ul className="mt-1 space-y-1 text-[15px]">
              {day.sessions.map((s) => (
                <li key={s.time + s.title}>
                  <span className="tabular text-papyrus/75">{s.time}</span> {s.title}
                </li>
              ))}
            </ul>
          ) : (
            soon
          )}
        </div>
        <div>
          <h3 className="font-monument text-[15px] font-semibold text-gold">Speakers</h3>
          {day.speakers.length ? (
            <ul className="mt-1 space-y-1 text-[15px]">
              {day.speakers.map((s) => (
                <li key={s.name}>
                  {s.name}
                  {s.role && <span className="text-papyrus/75">, {s.role}</span>}
                </li>
              ))}
            </ul>
          ) : (
            soon
          )}
        </div>
      </div>
    </>
  );
}

/** Both days as an ordinary section, for visitors who do not get the 3D river. */
export default function Agenda() {
  return (
    <section aria-label="Agenda" className="bg-night px-5 py-24 text-papyrus md:px-10">
      <div className="mx-auto grid max-w-[1200px] gap-16 md:grid-cols-2">
        {AGENDA.map((d) => (
          <div key={d.day}>
            <Day day={d} />
          </div>
        ))}
      </div>
    </section>
  );
}
