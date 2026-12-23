import { useLayoutEffect, useRef } from 'react';

// One same-URL entry for the visible stack. A sheet can turn into a report
// dialog without leaving an extra entry behind or changing the route index.
const overlays = new Set();
let syncTimer;
function syncHistory() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    if (overlays.size && !history.state?.njuOverlay) {
      history.pushState({ ...history.state, njuOverlay: true }, '');
    } else if (!overlays.size && history.state?.njuOverlay) {
      history.back();
    }
  }, 0);
}

export function dismissOverlayOnBack() {
  const top = [...overlays].at(-1)?.current;
  if (!top || history.state?.njuOverlay) return false;
  if (!top.pending) top.close?.();
  syncHistory();
  return true;
}

export default function useOverlayBack(open, close, pending = false) {
  const overlay = useRef(null);
  overlay.current = { close, pending };
  useLayoutEffect(() => {
    if (!open) return;
    overlays.add(overlay);
    syncHistory();
    return () => {
      overlays.delete(overlay);
      syncHistory();
    };
  }, [open]);
}
