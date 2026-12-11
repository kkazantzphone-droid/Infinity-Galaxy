import { useEffect, useRef, useState } from 'react';
import type { Bird } from './joinery';
const notes = { gold: [659.25, 523.25], blue: [392, 493.88, 587.33] };
export function useBirdsong() {
  const ctx = useRef<AudioContext | null>(null),
    [sound, setSound] = useState(false);
  useEffect(
    () => () => {
      const c = ctx.current;
      ctx.current = null;
      if (c && c.state !== 'closed') void c.close().catch(() => {});
    },
    [],
  );
  function toggle() {
    if (ctx.current) {
      const c = ctx.current;
      ctx.current = null;
      void c.close().catch(() => {});
      setSound(false);
      return;
    }
    try {
      const c = new AudioContext();
      ctx.current = c;
      void c
        .resume()
        .then(() => {
          if (ctx.current === c) setSound(true);
        })
        .catch(() => {
          if (ctx.current === c) {
            ctx.current = null;
            setSound(false);
          }
          void c.close().catch(() => {});
        });
    } catch {
      setSound(false);
    }
  }
  function chirp(b: Bird) {
    const c = ctx.current;
    if (c?.state !== 'running') return;
    notes[b].forEach((frequency, i) => {
      const t = c.currentTime + i * 0.14,
        o = c.createOscillator(),
        g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(frequency * 1.04, t);
      o.frequency.exponentialRampToValueAtTime(frequency, t + 0.11);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.065, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g);
      g.connect(c.destination);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
      o.start(t);
      o.stop(t + 0.14);
    });
  }
  return { sound, toggle, chirp };
}
