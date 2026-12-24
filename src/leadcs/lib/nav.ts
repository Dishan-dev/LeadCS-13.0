import { NAV, type NavItem, type PageId } from '../data';

/** The footer (#contact) is on every page, so Contact always scrolls in place. */
const ON_EVERY_PAGE = new Set<string>(['contact']);

/** Where a nav item points from the given page. */
export function navHref(item: NavItem, current: PageId): string {
  if (item.id === 'home') return current === 'home' ? '#home' : '/#home';
  if ('page' in item) return item.page;
  if (current === 'home' || ON_EVERY_PAGE.has(item.section)) return `#${item.section}`;
  return `/#${item.section}`;
}

/** True when clicking the item should smooth-scroll on this page instead of loading another one. */
export function scrollsInPlace(item: NavItem, current: PageId): boolean {
  if ('page' in item) return item.id === 'home' && current === 'home';
  return current === 'home' || ON_EVERY_PAGE.has(item.section);
}

/** Homepage sections a visitor can deep-link to from another page (/#venue etc.). */
export const DEEP_LINK_SECTIONS: string[] = ['home', ...NAV.flatMap((n) => ('section' in n ? [n.section as string] : [])), 'about', 'showcase'];

/** The homepage section named in the URL hash, if it is one we can jump straight to. */
export function deepLinkTarget(): HTMLElement | null {
  if (typeof window === 'undefined') return null;
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id || !DEEP_LINK_SECTIONS.includes(id)) return null;
  return document.getElementById(id);
}
