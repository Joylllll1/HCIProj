import { useSyncExternalStore } from 'react';

const phone = window.matchMedia?.('(max-width: 680px), (max-width: 960px) and (pointer: coarse)');
const subscribe = (notify) => {
  phone?.addEventListener?.('change', notify);
  return () => phone?.removeEventListener?.('change', notify);
};
const isPhone = () => Boolean(phone?.matches);

export default function usePhoneLayout() {
  return useSyncExternalStore(subscribe, isPhone);
}

export function scrollBehavior() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'instant' : 'smooth';
}
