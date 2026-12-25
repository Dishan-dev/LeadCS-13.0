/**
 * Whoever comes to the home page from the About, Gallery, Team, Merch or Register page is inside already: the gate and the corridor are left
 * out for them. The other pages leave a note for it, which is good for one visit, so a refresh starts at the gate again.
 */
const KEY = 'leadcs-inside';
const elsewhere = /about|team|gallery|merch|register/.test(window.location.pathname);

export const fromInside = (() => {
  try {
    if (elsewhere) sessionStorage.setItem(KEY, '1');
    const note = !elsewhere && sessionStorage.getItem(KEY) !== null;
    if (note) sessionStorage.removeItem(KEY);
    return note;
  } catch {
    return false; // storage is switched off
  }
})();
