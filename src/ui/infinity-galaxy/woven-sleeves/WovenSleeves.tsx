import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  bend,
  delivered,
  fresh,
  geometry,
  insert,
  raise,
  maxLength,
  minLength,
  type Band,
  type Sleeve,
} from './braid';
import { SleeveScene } from './SleeveScene';
import { sleeveCopy } from './copy';
import chart from './chart.webp';
import flowers from './flowers.webp';
import './sleeves.css';
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  open: 'M2 16h10l-5-5m5 5-5 5m23-5H20l5-5m-5 5 5 5',
  close: 'M13 16H3l6-6m-6 6 6 6m10-6h10l-6-6m6 6-6 6',
  insideBtn: 'm2 16 15 0-5-5m5 5-5 5m7-16q14-5 12 13-1 14-10 9',
  outside: 'M18 16H3l6-6m-6 6 6 6m10-18q14-4 12 14-1 14-10 9',
  lift: 'M3 26q12 4 25-2M16 21V4m-6 6 6-6 6 6',
  lower: 'M3 27q12 4 25-2M16 4v17m-6-6 6 6 6-6',
  colour: 'M3 9q13-8 26 1L4 25q12-7 25 0',
  keep: 'M4 16l8 9L29 6',
  again: 'M5 17a11 11 0 1 1 5 9M3 7l2 11 9-3',
  restore: 'M4 8l12-5 12 5v17l-12 5-12-5Zm0 0 12 6 12-6m-12 6v16',
};
const bandOrder: Band[] = ['sea', 'berry', 'honey'];
type Input = 'ring' | 'parcel' | 'lift';
interface Hand {
  id: number;
  part: Input;
  inverse: DOMMatrix;
  origin: DOMPoint;
  start: Sleeve;
  distance: number;
  mode: 'length' | 'height' | null;
}
export function WovenSleeves({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = sleeveCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [s, set] = useState(() => fresh('chart')),
    [book, save] = useState<Sleeve[]>([]),
    [page, pick] = useState(0);
  const done = book.length === 2,
    g = geometry(s);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-sleeve-picture]' : '[data-sleeve-action="open"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  function nudge(part: Input) {
    set((old) => {
      if (part === 'lift') return raise(old, old.height ? 0 : 60);
      if (part === 'parcel') return insert(old, done ? -40 : 40);
      const geo = geometry(old);
      if (done && old.height > 0) return raise(old, 0);
      return bend(
        old,
        geo.overlap > 20 && geo.pressure <= 0.02 ? maxLength : minLength,
      );
    });
  }
  function coord(e: PointerEvent<SVGGElement>, inv: DOMMatrix) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(inv);
  }
  function down(part: Input) {
    return (e: PointerEvent<SVGGElement>) => {
      if (e.button !== 0 || hand.current) return;
      const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
      if (!m) return;
      const inverse = m.inverse();
      hand.current = {
        id: e.pointerId,
        part,
        start: s,
        inverse,
        origin: coord(e, inverse),
        distance: 0,
        mode: null,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = coord(e, h.inverse),
      dx = p.x - h.origin.x,
      dy = p.y - h.origin.y;
    h.distance = Math.max(h.distance, Math.hypot(dx, dy));
    if (h.distance < 3) return;
    if (h.part === 'parcel') {
      set(insert(h.start, dx));
      return;
    }
    if (!h.mode)
      h.mode =
        h.part === 'lift' || Math.abs(dy) > Math.abs(dx) * 1.3
          ? 'height'
          : 'length';
    set(
      h.mode === 'height'
        ? raise(h.start, h.start.height - dy)
        : bend(h.start, h.start.requested + dx),
    );
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (h.distance < 3) nudge(h.part);
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      set(h.start);
    }
  }
  function keep() {
    if (done || !delivered(s)) return;
    const pair = [...book, { ...s }];
    save(pair);
    if (pair.length === 2) {
      pick(0);
      set(pair[0] ?? s);
    } else set(fresh('flowers'));
  }
  function reset() {
    save([]);
    pick(0);
    set(fresh('chart'));
  }
  function btn(k: keyof typeof icons, act: () => void, disabled = false) {
    return (
      <StoryButton
        data-sleeve-action={k}
        aria-label={c[k]}
        title={c[k]}
        disabled={disabled}
        press={act}
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d={icons[k]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </StoryButton>
    );
  }
  const message = done && s === book[page] ? c.choose : c[s.mood];
  return (
    <section
      className="solveig-sleeves"
      ref={root}
      data-sleeve-story=""
      data-sleeve-stage={book.length}
      data-sleeve-parcel-type={s.parcel}
      data-sleeve-length={g.length}
      data-sleeve-radius={g.radius}
      data-sleeve-request={s.requested}
      data-sleeve-depth={s.depth}
      data-sleeve-height={s.height}
      data-sleeve-carried={s.carried}
      data-sleeve-grip-force={g.grip}
      data-sleeve-band={s.band}
      data-sleeve-mood={s.mood}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {btn('home', onHome)}
      </header>
      {done && (
        <div className="solveig-gallery">
          {book.map((item, i) => (
            <StoryButton
              key={item.parcel}
              data-sleeve-picture={i}
              aria-pressed={i === page}
              press={() => {
                pick(i);
                set(item);
              }}
            >
              <img src={item.parcel === 'chart' ? chart : flowers} alt="" />
              <span>{c[item.parcel]}</span>
            </StoryButton>
          ))}
        </div>
      )}
      <SleeveScene
        s={s}
        label={c.scene}
        names={{
          ring: c.open + ' / ' + c.close,
          parcel: c.insideBtn + ' / ' + c.outside,
          lift: c.lift + ' / ' + c.lower,
        }}
        onStep={nudge}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      <div className="solveig-tools">
        {btn('open', () => set(bend(s, s.requested - 36)))}
        {btn('close', () => set(bend(s, s.requested + 36)))}
        {btn('insideBtn', () => set(insert(s, 40)))}
        {btn('outside', () => set(insert(s, -40)))}
        {btn('lift', () => set(raise(s, 60)))}
        {btn('lower', () => set(raise(s, 0)))}
        {done ? (
          <>
            {btn('restore', () => {
              const item = book[page];
              if (item) set(item);
            })}
            {btn('again', reset)}
          </>
        ) : (
          <>
            {btn('colour', () =>
              set({
                ...s,
                band:
                  bandOrder[
                    (bandOrder.indexOf(s.band) + 1) % bandOrder.length
                  ] ?? 'sea',
              }),
            )}
            {btn('keep', keep, !delivered(s))}
          </>
        )}
      </div>
      <p aria-live="polite">{message}</p>
    </section>
  );
}
