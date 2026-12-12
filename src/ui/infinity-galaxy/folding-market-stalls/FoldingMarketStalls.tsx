import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { stallCopy } from './copy';
import { Market, type Tool } from './Market';
import { wares } from './art';
import {
  fresh,
  clamp,
  tilt,
  choose,
  hook,
  pointAt,
  fasten,
  load,
  unhook,
  diagonal,
  height,
  type Side,
  type Stall,
  type Size,
} from './frame';
import './stall.css';
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  left: 'M28 16H5m9-9-9 9 9 9',
  right: 'M4 16h23m-9-9 9 9-9 9',
  small: 'm6 22 13-9 3 4-13 9z',
  middle: 'm4 23 19-14 3 4L7 27z',
  large: 'm2 24 25-18 3 4L5 28z',
  side: 'M4 24h24L15 7ZM3 12l6-6 7 4',
  hook: 'M5 8v12a6 6 0 0 0 12 0v-3m-2-2 2 3 4-2',
  pin: 'm5 26 19-18m-5-2 8-3 2 8m-7 12h7',
  unhook: 'm6 6 20 20M6 26 26 6',
  cloth: 'M4 8h24l-3 11q-3 6-6 0-3 6-6 0-3 6-6 0Z',
  colour: 'm6 9 21 3-3 13-21-3z',
  load: 'M4 16h24l-3 11H7Zm6-1q6-19 12 0',
  keep: 'M4 16l8 9L28 7',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
};
type Key = keyof typeof icons;
type Words = ReturnType<typeof stallCopy>;
type Finger = {
  id: number;
  k: Tool;
  inv: DOMMatrix;
  p: DOMPoint;
  start: Stall;
  live: Stall;
  dist: number;
};
const hints = [
  'start',
  'pick',
  'short',
  'fixed',
  'soft',
  'open',
  'visit',
] as const;
function Control({
  k,
  c,
  press,
  disabled = false,
  selected,
}: {
  k: Key;
  c: Words;
  press: () => void;
  disabled?: boolean;
  selected?: boolean | undefined;
}) {
  return (
    <StoryButton
      data-stall-action={k}
      disabled={disabled}
      aria-pressed={selected}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={icons[k]} />
      </svg>
      {c[k]}
    </StoryButton>
  );
}
export function FoldingMarketStalls({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = stallCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Finger | null>(null);
  const [book, save] = useState<Stall[]>([]),
    [index, select] = useState<Side>(0),
    [s, set] = useState(() => fresh(0)),
    [hint, say] = useState<(typeof hints)[number]>('start');
  const done = book.length === 2,
    stage = done ? index : book.length === 0 ? 0 : 1,
    ready = s.locked && s.tested && s.draped;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-stall-picture]' : '[data-stall-action="left"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  function pin(value: Stall, aim: boolean) {
    const aimed = aim ? pointAt(value, diagonal(value).b) : value,
      next = fasten(aimed);
    set(next);
    say(next.locked ? 'fixed' : 'short');
  }
  function action(k: Key) {
    if (k === 'home') {
      onHome();
      return;
    }
    if (k === 'again') {
      save([]);
      select(0);
      set(fresh(0));
      say('start');
      return;
    }
    if (k === 'keep') {
      if (!ready || done) return;
      const next = [...book, s];
      save(next);
      if (next.length === 1) {
        set(fresh(1));
        say('start');
      } else {
        const first = next[0];
        if (first) set(first);
        select(0);
        say('visit');
      }
      return;
    }
    if (k === 'load') {
      set(load(s));
      say(s.locked ? (s.draped ? 'open' : 'fixed') : 'soft');
      return;
    }
    if (k === 'cloth') {
      if (s.locked) {
        set({ ...s, draped: !s.draped });
        say(s.tested ? 'open' : 'fixed');
      }
      return;
    }
    if (k === 'colour') {
      set({ ...s, awning: s.awning ? 0 : 1 });
      return;
    }
    if (k === 'unhook') {
      set(unhook(s));
      say('pick');
      return;
    }
    if (k === 'pin') {
      pin(s, true);
      return;
    }
    if (k === 'hook') {
      set(hook(s));
      say('pick');
      return;
    }
    if (k === 'side') {
      set(choose(s, s.size, s.side ? 0 : 1));
      say('pick');
      return;
    }
    if (k === 'left' || k === 'right') {
      set(tilt(s, (Math.round(s.theta / 8) + (k === 'left' ? -1 : 1)) * 8));
      say(s.locked ? 'fixed' : 'pick');
      return;
    }
    const which: Size = k === 'small' ? 0 : k === 'large' ? 2 : 1;
    set(choose(s, which));
    say('pick');
  }
  function down(k: Tool) {
    return (e: PointerEvent<SVGGElement>) => {
      if (e.button !== 0 || hand.current) return;
      const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
      if (!m) return;
      const inv = m.inverse();
      hand.current = {
        id: e.pointerId,
        k,
        inv,
        p: new DOMPoint(e.clientX, e.clientY).matrixTransform(inv),
        start: s,
        live: s,
        dist: 0,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inv),
      dx = p.x - h.p.x,
      dy = p.y - h.p.y;
    h.dist = Math.max(h.dist, Math.hypot(dx, dy));
    if (h.dist < 4) return;
    if (h.k === 'joint') {
      const sin = Math.sin((h.start.theta * Math.PI) / 180) + dx / height;
      h.live = tilt(h.start, (Math.asin(clamp(sin, -1, 1)) * 180) / Math.PI);
      set(h.live);
    }
    if (h.k === 'tip') {
      h.live = pointAt(h.start, p);
      set(h.live);
    }
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    if (h.k === 'joint') {
      if (h.dist < 6)
        set(tilt(s, s.theta >= 24 ? -24 : (Math.round(s.theta / 8) + 1) * 8));
      say('pick');
    } else if (h.k === 'tip') pin(h.live, h.dist < 6);
    else if (h.k === 'peg' || h.k === 'rack') action('hook');
    else if (h.k === 'basket') action('load');
    else if (h.k === 'roll') action('cloth');
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      set(h.start);
    }
  }
  const control = (k: Key, disabled = false, selected?: boolean) => (
    <Control
      key={k}
      c={c}
      k={k}
      disabled={disabled}
      selected={selected}
      press={() => action(k)}
    />
  );
  return (
    <section
      className="tiril-stall"
      ref={root}
      data-stall-story=""
      data-stall-stage={done ? 2 : stage}
      data-stall-market={stage}
      data-stall-theta={s.theta}
      data-stall-size={s.size}
      data-stall-side={s.side}
      data-stall-aim={s.aim}
      data-stall-hooked={s.hooked}
      data-stall-locked={s.locked}
      data-stall-loads={s.loads}
      data-stall-tested={s.tested}
      data-stall-draped={s.draped}
    >
      <header>
        <h2>{done ? c.end : c.title}</h2>
        {control('home')}
      </header>
      {done && (
        <div className="tiril-tools">
          {book.map((item, n) => (
            <StoryButton
              key={n}
              data-stall-picture={n}
              aria-pressed={index === n}
              press={() => {
                select(n === 0 ? 0 : 1);
                set(item);
                say('visit');
              }}
            >
              <img src={wares[n === 0 ? 0 : 1]} alt="" />
              {n ? c.flowers : c.berries}
            </StoryButton>
          ))}
        </div>
      )}
      <Market
        s={s}
        stage={stage}
        done={done}
        miss={hint === 'short'}
        label={c.scene}
        down={down}
        move={move}
        up={up}
        cancel={cancel}
      />
      {!done && !s.locked && (
        <>
          <div className="tiril-tools">
            {control('left')}
            {control('right')}
            {(['small', 'middle', 'large'] as const).map((k, i) =>
              control(k, false, s.size === i),
            )}
          </div>
          <div className="tiril-tools">
            {control('side')}
            {s.hooked ? control('pin') : control('hook')}
            {control('load')}
          </div>
        </>
      )}
      {(s.locked || done) && (
        <div className="tiril-tools">
          {control('cloth', false, s.draped)}
          {control('colour')}
          {control('load')}
          {done ? (
            control('again')
          ) : (
            <>
              {control('unhook')}
              {control('keep', !ready)}
            </>
          )}
        </div>
      )}
      <div className="tiril-hint">
        {hints.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[done ? 'visit' : hint]}</p>
      </div>
    </section>
  );
}
