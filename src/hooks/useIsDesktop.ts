"use client";

import { useSyncExternalStore } from 'react';

const QUERY = '(min-width: 1024px)'; // el mismo corte que `lg:` en Tailwind

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

/** null mientras no se sabe (servidor y primer render); después true o false. */
export function useIsDesktop(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, () => window.matchMedia(QUERY).matches, () => null);
}
