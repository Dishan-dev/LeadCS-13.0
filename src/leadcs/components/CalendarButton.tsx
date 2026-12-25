import { CalendarPlus } from 'lucide-react';
import { SITE } from '../data';

/** An iPad says that it is a Mac, but no Mac has a touch screen. */
const agent = navigator.userAgent;
const apple = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
const android = /Android/.test(agent);

/** The same as in public/leadcs-13.ics: two whole days, the end is the morning after. */
const google = `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: 'TEMPLATE',
  text: `${SITE.name} ${SITE.edition}`,
  dates: '20270213/20270215',
  details: 'Check-in at 8:00 AM on February 13. Pack swimwear, clothes to move in and an outfit for the theme party.',
})}`;

/** The link that this phone understands, or null on a computer. */
export const CALENDAR: { href: string; target?: string; rel?: string } | null = apple
  ? { href: '/leadcs-13.ics' }
  : android
    ? { href: google, target: '_blank', rel: 'noopener' }
    : null;

/**
 * Puts the two days into the calendar of the phone: an iPhone opens the file with its own "Add to Calendar", Android
 * opens Google Calendar with everything filled in. A computer gets no button, as a file is of no use there.
 */
export default function CalendarButton() {
  if (!CALENDAR) return null;
  return (
    <a {...CALENDAR} className="stone-btn">
      <CalendarPlus size={18} aria-hidden="true" />
      Put it in my calendar
    </a>
  );
}
