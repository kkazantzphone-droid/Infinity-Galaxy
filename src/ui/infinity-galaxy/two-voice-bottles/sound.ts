import { useEffect, useRef, useState } from 'react';
import type { Note } from './pitches';

export function useBottleSound() {
  const audio = useRef<AudioContext | null>(null);
  const [enabled, enable] = useState(false);
  useEffect(
    () => () => {
      const c = audio.current;
      audio.current = null;
      if (c && c.state !== 'closed') void c.close().catch(() => {});
    },
    [],
  );
  async function toggle() {
    const current = audio.current;
    if (current) {
      audio.current = null;
      enable(false);
      await current.close().catch(() => {});
      return;
    }
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      await ctx.resume();
      if (audio.current === ctx) enable(true);
    } catch {
      if (ctx && audio.current === ctx) {
        audio.current = null;
        enable(false);
        void ctx.close().catch(() => {});
      }
    }
  }
  function play(note: Note) {
    const c = audio.current;
    if (c?.state !== 'running') return;
    const blowing = note.voice === 'whistle',
      now = c.currentTime;
    const o = c.createOscillator(),
      envelope = c.createGain();
    o.type = blowing ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(note.hz, now);
    envelope.gain.setValueAtTime(0.0005, now);
    envelope.gain.exponentialRampToValueAtTime(
      blowing ? 0.065 : 0.075,
      now + (blowing ? 0.065 : 0.009),
    );
    envelope.gain.exponentialRampToValueAtTime(
      blowing ? 0.052 : 0.018,
      now + 0.2,
    );
    envelope.gain.exponentialRampToValueAtTime(
      0.0005,
      now + (blowing ? 0.43 : 0.69),
    );
    o.connect(envelope);
    envelope.connect(c.destination);
    o.onended = () => {
      o.disconnect();
      envelope.disconnect();
    };
    o.start(now);
    o.stop(now + 0.71);
  }
  return { enabled, toggle, play };
}
