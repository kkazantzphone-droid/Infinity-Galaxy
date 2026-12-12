import { useSyncExternalStore } from 'react';

const motionAllowed = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observeMotion(fn: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)'),
    host = document.querySelector('.infinity-galaxy[data-motion]'),
    observer = new MutationObserver(fn);
  query.addEventListener('change', fn);
  if (host)
    observer.observe(host, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
  return () => {
    query.removeEventListener('change', fn);
    observer.disconnect();
  };
}

export function useStoryMotion() {
  return useSyncExternalStore(observeMotion, motionAllowed);
}
