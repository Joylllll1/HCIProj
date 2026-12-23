import { useEffect } from 'react';
import usePhoneLayout from './usePhoneLayout';

export default function usePhoneViewport() {
  const phone = usePhoneLayout();
  useEffect(() => {
    if (!phone) return;
    const root = document.documentElement;
    const viewport = window.visualViewport;
    root.classList.add('phone-layout');
    let frame;
    let timer;
    let pendingField = null;

    const cancelReveal = () => {
      clearTimeout(timer);
      pendingField = null;
    };
    const resetOverlay = () => {
      root.classList.remove('keyboard-open');
      root.style.removeProperty('--visible-height');
      root.style.removeProperty('--visible-top');
    };
    const reveal = () => {
      const field = pendingField;
      pendingField = null;
      if (!field || field !== document.activeElement || !viewport || Math.abs(viewport.scale - 1) > 0.01 || window.innerHeight - viewport.height < 100) return;
      const group = field.closest('.response-input, .quick-compose');
      const bounds = group && group.offsetHeight <= viewport.height - 84 ? group : field;
      const { top, bottom, height } = bounds.getBoundingClientRect();
      const start = viewport.offsetTop + 72;
      const end = viewport.offsetTop + viewport.height - 12;
      const delta = top < start ? top - start : Math.max(0, bottom - end);
      if (height <= end - start && Math.abs(delta) >= 1) window.scrollBy(0, delta);
    };
    const syncOverlay = () => {
      if (root.classList.contains('keyboard-open')) {
        root.style.setProperty('--visible-top', `${viewport.offsetTop}px`);
      }
    };
    const update = () => {
      const field = document.activeElement;
      clearTimeout(timer);
      // Browser chrome and overscroll can resize the visual viewport mid-swipe.
      // Keep navigation and document geometry independent of those measurements.
      const editing = field?.matches('textarea, input:not([type=radio], [type=checkbox], [type=file])');
      root.classList.toggle('phone-editing', Boolean(editing));
      if (!editing || !viewport) {
        resetOverlay();
        return;
      }
      if (field.closest('.ai-slide-panel, .modal-overlay') && Math.abs(viewport.scale - 1) <= 0.01
        && window.innerHeight - viewport.height >= 100) {
        root.classList.add('keyboard-open');
        root.style.setProperty('--visible-height', `${viewport.height}px`);
        syncOverlay();
      } else {
        resetOverlay();
      }
      // Only reveal once after the keyboard settles. Scrolling never re-arms it.
      if (pendingField === field) timer = setTimeout(reveal, 180);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const onFocus = ({ target }) => {
      cancelReveal();
      if (!target.closest('.ai-slide-panel, .modal-overlay, .topbar')) pendingField = target;
      schedule();
    };
    const onBlur = () => {
      cancelReveal();
      schedule();
    };
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', syncOverlay);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    document.addEventListener('touchmove', cancelReveal, { passive: true, capture: true });
    document.addEventListener('wheel', cancelReveal, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      cancelReveal();
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', syncOverlay);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
      document.removeEventListener('touchmove', cancelReveal, true);
      document.removeEventListener('wheel', cancelReveal, true);
      root.classList.remove('phone-layout', 'phone-editing');
      resetOverlay();
    };
  }, [phone]);
}
