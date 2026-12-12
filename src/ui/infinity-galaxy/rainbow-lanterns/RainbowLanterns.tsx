import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { clamp, fresh, light, setGlass, type Bench } from './optics';
import { LightBench, type Tool } from './LightBench';
import { lanternCopy } from './copy';
import butterfly from './butterfly.webp';
import moth from './moth.webp';
import './lanterns.css';
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  gold: 'M3 26 16 4l13 22Z',
  blue: 'M3 7h26L16 29Z',
  up: 'M16 28V4m-9 10 9-10 9 10',
  down: 'M16 4v24m-9-10 9 10 9-10',
  left: 'M26 22a11 11 0 1 0-20 1m-4-7 4 8 6-7',
  right: 'M6 22a11 11 0 1 1 20 1m4-7-4 8-6-7',
  flip: 'm4 21 6-14 8 14Zm13-10h12l-6 14ZM11 4q6-5 12 0',
  higher: 'M4 23h24m-12-5V3m-6 6 6-6 6 6',
  lower: 'M4 28h24m-12-6V6m-6 9 6 7 6-7',
  shutter: 'M3 7h26v19H3Zm0 0 13 9L29 7M16 7v17',
  keep: 'M4 17l8 9L29 6',
  again: 'M5 17a11 11 0 1 1 5 9M3 7l2 11 9-3',
};
const hints = [
  'first',
  'fan',
  'second',
  'aim',
  'glare',
  'made',
  'kept',
] as const;
interface Hand {
  id: number;
  tool: Tool;
  start: Bench;
  live: Bench;
  inv: DOMMatrix;
  origin: DOMPoint;
  last: number;
  dist: number;
}
function part(tool: Tool) {
  return tool === 'second' || tool === 'blueDial' ? 'second' : 'first';
}
function bearing(p: DOMPoint, s: Bench, k: Tool) {
  return (Math.atan2(p.y - 294, p.x - s[part(k)].x) * 180) / Math.PI;
}
const windowAt = (s: Bench, y: number) => ({ ...s, window: clamp(y, 91, 305) });
export function RainbowLanterns({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = lanternCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [s, set] = useState(() => fresh('butterfly')),
    [book, save] = useState<Bench[]>([]),
    [index, show] = useState(0),
    [selected, select] = useState<'first' | 'second'>('first'),
    [closed, shut] = useState(false);
  const l = light(s),
    done = book.length === 2,
    first = s.lamp === 'butterfly';
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-marit-picture]' : '[data-marit-action="down"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  function tap(k: Tool) {
    if (k === 'window') {
      if (done) {
        shut((t) => !t);
        return;
      }
      const delta = l.centre - s.window;
      set(windowAt(s, s.window + clamp(delta, -22, 22)));
      return;
    }
    const p = part(k);
    select(p);
    const g = s[p];
    if (k === 'first' || k === 'second')
      set(
        setGlass(s, p, {
          y:
            g.y < 90
              ? 111
              : k === 'second'
                ? g.y >= 160
                  ? 134
                  : 161
                : g.y > 125
                  ? 93
                  : g.y + 16,
        }),
      );
    else if (k === 'blueDial')
      set(
        setGlass(s, 'second', {
          tilt: g.tilt >= 90 ? g.tilt - 180 : g.tilt + 180,
        }),
      );
    else set(setGlass(s, 'first', { tilt: g.tilt >= 28 ? -14 : g.tilt + 7 }));
  }
  function point(e: PointerEvent<SVGGElement>, inv: DOMMatrix) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(inv);
  }
  function down(k: Tool) {
    return (e: PointerEvent<SVGGElement>) => {
      if (e.button !== 0 || hand.current) return;
      const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
      if (!m) return;
      const inv = m.inverse(),
        origin = point(e, inv);
      hand.current = {
        id: e.pointerId,
        tool: k,
        start: s,
        live: s,
        inv,
        origin,
        last: bearing(origin, s, k),
        dist: 0,
      };
      if (k !== 'window') select(part(k));
      e.currentTarget.setPointerCapture(e.pointerId);
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    const p = point(e, h.inv),
      dy = p.y - h.origin.y;
    h.dist = Math.max(h.dist, Math.hypot(p.x - h.origin.x, dy));
    if (h.dist < 3) return;
    const k = h.tool,
      id = part(k);
    if (k === 'window') h.live = windowAt(h.start, h.start.window + dy);
    else if (k === 'first' || k === 'second')
      h.live = setGlass(h.start, k, { y: h.start[k].y + dy });
    else {
      const v = bearing(p, h.start, k),
        diff = ((v - h.last + 540) % 360) - 180;
      h.last = v;
      h.live = setGlass(h.live, id, { tilt: h.live[id].tilt + diff });
    }
    set(h.live);
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (h.dist < 3) tap(h.tool);
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      set(h.start);
    }
  }
  function keep() {
    if (done || !l.ready) return;
    const next = [...book, s];
    save(next);
    shut(false);
    if (next.length === 1) {
      select('second');
      set(fresh('moth'));
    } else {
      select('first');
      show(0);
      set(next[0] ?? s);
    }
  }
  function reset() {
    save([]);
    set(fresh('butterfly'));
    shut(false);
    select('first');
    show(0);
  }
  function btn(
    k: keyof typeof icons,
    act: () => void,
    disabled = false,
    pressed?: boolean,
  ) {
    return (
      <StoryButton
        data-marit-action={k}
        aria-label={c[k]}
        title={c[k]}
        disabled={disabled}
        aria-pressed={pressed}
        press={act}
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d={icons[k]}
            fill={k === 'gold' ? '#d8ad67' : k === 'blue' ? '#78b6c8' : 'none'}
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </StoryButton>
    );
  }
  const hint = done
    ? 'kept'
    : l.ready
      ? 'made'
      : first
        ? s.first.y < 78
          ? 'first'
          : l.rays.some((r) => r.land !== null && r.land >= 80 && r.land <= 322)
            ? 'fan'
            : 'glare'
        : l.optical && l.spread <= 0.6
          ? 'aim'
          : 'second';
  return (
    <section
      className="marit-lanterns"
      ref={root}
      data-marit-story=""
      data-marit-stage={book.length}
      data-marit-spread={l.spread}
      data-marit-centre={l.centre}
      data-marit-window-y={s.window}
      data-marit-hits={l.hits}
      data-marit-ready={l.ready}
      data-marit-shutter={closed}
      data-marit-lamp={s.lamp}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {btn('home', onHome)}
      </header>
      {done && (
        <div className="marit-gallery">
          {book.map((item, i) => (
            <StoryButton
              key={item.lamp}
              data-marit-picture={i}
              aria-pressed={i === index}
              press={() => {
                show(i);
                set(item);
                select(i ? 'second' : 'first');
                shut(false);
              }}
            >
              <img src={i ? moth : butterfly} alt="" />
              {c[item.lamp]}
            </StoryButton>
          ))}
        </div>
      )}
      <LightBench
        s={s}
        closed={closed}
        done={done}
        selected={selected}
        names={{
          first: c.gold,
          second: c.blue,
          goldDial: c.right,
          blueDial: c.flip,
          window: c.higher + ' / ' + c.lower,
        }}
        label={c.scene}
        zoom={c.magnify}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
        onTap={tap}
      />
      <div className="marit-tools">
        {!first && (
          <>
            {btn('gold', () => select('first'), false, selected === 'first')}
            {btn('blue', () => select('second'), false, selected === 'second')}
            {btn('flip', () => tap('blueDial'))}
          </>
        )}
        {btn('up', () => set(setGlass(s, selected, { y: s[selected].y - 15 })))}
        {btn('down', () =>
          set(setGlass(s, selected, { y: s[selected].y + 15 })),
        )}
        {btn('left', () =>
          set(setGlass(s, selected, { tilt: s[selected].tilt - 7 })),
        )}
        {btn('right', () =>
          set(setGlass(s, selected, { tilt: s[selected].tilt + 7 })),
        )}
        {btn('higher', () => set(windowAt(s, s.window - 12)))}
        {btn('lower', () => set(windowAt(s, s.window + 12)))}
        {done ? (
          <>
            {btn('shutter', () => shut(!closed), false, closed)}
            {btn('again', reset)}
          </>
        ) : (
          btn('keep', keep, !l.ready)
        )}
      </div>
      <div className="marit-hint">
        {hints.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[hint]}</p>
      </div>
    </section>
  );
}
