import { useEffect, useRef } from 'react';
import { coverPage, getLenis } from '../lib/motion';

/** While something lies over the page: the page stands still, Escape closes it, and the focus returns to where it was. Give the ref to the Close button. */
export function useOverlay(open: boolean, onClose: () => void) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    getLenis()?.stop();
    // the page behind can neither be reached nor scrolled, so the keyboard only meets what lies over it
    const page = document.getElementById('root')!;
    page.inert = true;
    document.documentElement.style.overflow = 'hidden';
    const uncover = coverPage();
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      uncover();
      page.inert = false;
      document.documentElement.style.overflow = '';
      getLenis()?.start();
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  return closeBtn;
}
