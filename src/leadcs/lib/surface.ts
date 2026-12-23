/**
 * Light / dark surface detection for fixed UI (navbar, scroll bar).
 * Mark sections with data-nav-tone="light" | "dark"; the innermost marked
 * element under the given viewport y wins.
 */
export type Tone = 'light' | 'dark';

export function toneAt(y: number): Tone | null {
  const marked = document.querySelectorAll<HTMLElement>('[data-nav-tone]');
  let found: Tone | null = null;
  marked.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top <= y && r.bottom > y && el.offsetParent !== null) found = el.dataset.navTone as Tone;
  });
  return found;
}
