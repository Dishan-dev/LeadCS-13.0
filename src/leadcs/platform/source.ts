import { cleanSource } from '../../../shared/form.js';

/**
 * Remembers which link first brought someone here (?source=instagram) until they register, for at most 30 days.
 * Kept on their own device; it is only sent along with the registration form.
 */
const KEY = 'lead.source';
const DAYS = 30;

const read = (key: string, days: number) => {
  try {
    const { value, at } = JSON.parse(localStorage.getItem(key) ?? '{}');
    return typeof value === 'string' && Date.now() - at < days * 864e5 ? value : '';
  } catch {
    return '';
  }
};
const write = (key: string, value: string) => {
  try {
    if (value) localStorage.setItem(key, JSON.stringify({ value, at: Date.now() }));
    else localStorage.removeItem(key);
  } catch {
    /* private browsing: the link still works, it is just not remembered */
  }
};

export function rememberSource() {
  const query = new URLSearchParams(location.search);
  const found = cleanSource(query.get('source') ?? query.get('utm_source'));
  if (found && !getSource()) write(KEY, found);
}
export const getSource = () => read(KEY, DAYS);
export const forgetSource = () => write(KEY, '');
