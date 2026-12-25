import { useSyncExternalStore } from 'react';
import { MERCH } from '../data';

/** One line of the bag: a piece in one size. `size` is empty for pieces that come in one size. */
export type Pick = { model: string; size: string; count: number };

const KEY = 'leadcs-bag';
export const MOST = 9;

/** Only what is still sold, in sizes it still comes in. */
const clean = (list: unknown): Pick[] =>
  Array.isArray(list)
    ? list.filter((p): p is Pick => {
        const item = MERCH.find((m) => m.model === p?.model);
        return Boolean(item) && (item!.sizes.length ? item!.sizes.includes(p.size) : p.size === '') && Number.isInteger(p.count) && p.count > 0 && p.count <= MOST;
      })
    : [];

const read = () => {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return [];
  }
};

let bag: Pick[] = read();
const hear = new Set<() => void>();
const set = (next: Pick[]) => {
  bag = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(bag));
  } catch {
    // private windows: the bag lasts as long as the page
  }
  hear.forEach((f) => f());
};

export const useBag = () =>
  useSyncExternalStore(
    (f) => {
      hear.add(f);
      // the same shop in another tab
      const other = (e: StorageEvent) => {
        if (e.key !== KEY) return;
        bag = read();
        f();
      };
      window.addEventListener('storage', other);
      return () => {
        hear.delete(f);
        window.removeEventListener('storage', other);
      };
    },
    () => bag,
  );

const same = (p: Pick, model: string, size: string) => p.model === model && p.size === size;

export const addToBag = (model: string, size: string, count = 1) => {
  const had = bag.find((p) => same(p, model, size));
  set(had ? bag.map((p) => (p === had ? { ...p, count: Math.min(MOST, p.count + count) } : p)) : [...bag, { model, size, count }]);
};
/** 0 takes it out. */
export const setCount = (model: string, size: string, count: number) => set(count < 1 ? bag.filter((p) => !same(p, model, size)) : bag.map((p) => (same(p, model, size) ? { ...p, count: Math.min(MOST, count) } : p)));
/** Another size of the same piece; joins the line that already has that size. */
export const setSize = (model: string, from: string, to: string) => {
  const line = bag.find((p) => same(p, model, from));
  if (!line || from === to) return;
  const into = bag.find((p) => same(p, model, to));
  set(into ? bag.filter((p) => p !== line).map((p) => (p === into ? { ...p, count: Math.min(MOST, p.count + line.count) } : p)) : bag.map((p) => (p === line ? { ...p, size: to } : p)));
};
