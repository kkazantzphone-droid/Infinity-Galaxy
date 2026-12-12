import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import {
  bind,
  dir,
  distance,
  eyeAt,
  eyes,
  handle,
  looseStrip,
  mechanism,
  opening,
  pages,
  slots,
  tab,
  type Action,
  type Eye,
  type Page,
  type Point,
  type Slot,
} from './linkage';
import { Figure, PaperRig, SlotMark } from './PaperRig';
import { popupCopy } from './copy';
import workshop from './workshop.webp';
import book from './book.webp';
import './popup-book.css';

const paths = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  pull: 'M2 10h13v13H2ZM10 16h19m-6-6 6 6-6 6',
  return: 'M30 10H17v13h13ZM22 16H3m6-6-6 6 6 6',
  keep: 'M5 3h18l4 4v22H5ZM9 16l5 5 10-11',
  remove: 'M3 25 15 13l4 4L7 29ZM15 9l8-6 6 7-8 7M7 4v5m-5-3 5 3',
  open: 'M2 5q8-2 14 3 6-5 14-3v20q-8-2-14 3-6-5-14-3ZM16 8v20',
  replay: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function AnimalChip({ page }: { page: Page }) {
  return (
    <svg
      viewBox={page === 'bird' ? '-48 -54 142 122' : '-76 -70 164 138'}
      aria-hidden="true"
    >
      <Figure page={page} limb={false} size={113} />
      <Figure page={page} limb size={90} />
    </svg>
  );
}
function PinChip({ choice }: { choice: Slot | Eye }) {
  if (choice === 'moon' || choice === 'sun')
    return (
      <svg viewBox="-12 -12 24 24" aria-hidden="true">
        <circle r="9" fill="#ecc88a" stroke="#755743" strokeWidth="1.5" />
        <SlotMark slot={choice} />
      </svg>
    );
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M4 25 27 6"
        stroke="#906f50"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {eyes.map((e, i) => (
        <circle
          key={e}
          cx={7 + i * 9}
          cy={23 - i * 7.5}
          r={e === choice ? 4 : 2.6}
          fill={e === choice ? '#fff1c1' : '#514c4c'}
          stroke={e === choice ? '#514c4c' : '#d9b77f'}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}
function ActionButton({
  name,
  ui,
  press,
  disabled = false,
  primary = false,
}: {
  name: keyof typeof paths;
  ui: ReturnType<typeof popupCopy>;
  press: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <StoryButton
      data-pop-action={name}
      disabled={disabled}
      aria-label={ui[name]}
      title={ui[name]}
      className={primary ? 'pop-primary' : undefined}
      press={press}
    >
      <Icon name={name} />
      {(name === 'open' || name === 'keep' || name === 'replay') && (
        <span>{ui[name]}</span>
      )}
    </StoryButton>
  );
}
type Hardware =
  | { kind: 'free'; point: Point; rest: Point }
  | { kind: 'slot'; id: Slot; point: Point }
  | { kind: 'eye'; id: Eye; point: Point }
  | { kind: 'handle'; point: Point };
type Drag = {
  pid: number;
  page: Page;
  source: Hardware;
  start: Point;
  screen: Point;
  t: number;
};
type Input = PointerEvent<SVGSVGElement>;
const coords = (e: Input): Point => ({ x: e.clientX, y: e.clientY });
const fitsMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
export function PopupBook({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, dispatch] = useReducer(bind, opening),
    [ghost, setGhost] = useState<{ page: Page; a: Point; b: Point } | null>(
      null,
    );
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    drag = useRef<Drag | null>(null),
    frame = useRef(0);
  const ui = popupCopy(locale),
    show = s.phase === 'show',
    current = s.rigs[s.page],
    joined = !!current.slot && !!current.eye,
    editable = s.phase === 'build' && !current.kept;
  const visible = show ? pages : [s.page];
  const halt = () => cancelAnimationFrame(frame.current);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    if (s.phase === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-pop-action="open"]')
        ?.focus({ preventScroll: true });
    else heading.current?.focus({ preventScroll: true });
  }, [s.phase]);
  function act(a: Action) {
    halt();
    setGhost(null);
    dispatch(a);
    if (
      a.type === 'remove' &&
      document.activeElement?.matches('[data-pop-action="remove"]')
    )
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLButtonElement>('button[data-pop-slider]')
          ?.focus({ preventScroll: true }),
      );
  }
  function keep() {
    act({ type: 'keep' });
    if (!s.rigs[s.page === 'bird' ? 'bear' : 'bird'].kept)
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLButtonElement>('button[data-pop-slider]')
          ?.focus({ preventScroll: true }),
      );
  }
  function travel(page: Page, to: number) {
    halt();
    const from = s.rigs[page].t;
    if (!fitsMotion() || from === to) {
      dispatch({ type: 'slide', page, t: to });
      return;
    }
    let start: number | undefined;
    function advance(now: number) {
      start ??= now;
      const step = Math.min(1, (now - start) / 340);
      dispatch({ type: 'slide', page, t: from + (to - from) * step });
      if (step < 1) frame.current = requestAnimationFrame(advance);
    }
    frame.current = requestAnimationFrame(advance);
  }
  function matrix(page: Page) {
    return root.current
      ?.querySelector<SVGGElement>('[data-pop-rig="' + page + '"]')
      ?.getScreenCTM();
  }
  function local(page: Page, e: Input): Point | null {
    const m = matrix(page);
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function hardware(page: Page): Hardware[] {
    const r = s.rigs[page],
      items: Hardware[] = [],
      turn = mechanism(page, r).turn;
    if (r.eye && r.slot)
      items.push({ kind: 'handle', point: handle(page, r.t) });
    if (s.phase === 'build' && !r.kept) {
      for (const id of slots)
        items.push({ kind: 'slot', id, point: tab(page, id, r.t) });
      for (const id of eyes)
        items.push({ kind: 'eye', id, point: eyeAt(page, id, turn) });
      const strip = looseStrip(page, r);
      if (strip) {
        items.push({ kind: 'free', point: strip.b, rest: strip.a });
        if (!r.slot && !r.eye) {
          items.push({ kind: 'free', point: strip.a, rest: strip.b });
          items.push({
            kind: 'free',
            point: {
              x: (strip.a.x + strip.b.x) / 2,
              y: (strip.a.y + strip.b.y) / 2,
            },
            rest: strip.a,
          });
        }
      }
    }
    return items;
  }
  function pick(
    e: Input,
    choices: readonly Page[],
    kind?: Hardware['kind'] | 'pin',
  ) {
    let best: { page: Page; item: Hardware } | null = null,
      range = Infinity;
    for (const page of choices) {
      const m = matrix(page);
      if (!m) continue;
      for (const item of hardware(page)) {
        if (
          kind === 'pin'
            ? item.kind !== 'slot' && item.kind !== 'eye'
            : kind && item.kind !== kind
        )
          continue;
        const pt = new DOMPoint(item.point.x, item.point.y).matrixTransform(m),
          d = distance(pt, coords(e));
        if (d <= Math.max(22, 16 * Math.hypot(m.a, m.b)) && d < range) {
          range = d;
          best = { page, item };
        }
      }
    }
    return best;
  }
  function down(e: Input) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return;
    const hit = pick(e, visible);
    if (!hit) return;
    const start = local(hit.page, e);
    if (!start) return;
    e.preventDefault();
    halt();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pid: e.pointerId,
      page: hit.page,
      source: hit.item,
      start,
      screen: coords(e),
      t: s.rigs[hit.page].t,
    };
    if (hit.item.kind === 'handle' && s.page !== hit.page)
      dispatch({ type: 'page', page: hit.page });
  }
  function move(e: Input) {
    const hand = drag.current;
    if (!hand || hand.pid !== e.pointerId) return;
    const point = local(hand.page, e);
    if (!point) return;
    if (hand.source.kind === 'handle')
      dispatch({
        type: 'slide',
        page: hand.page,
        t: hand.t + (point.x - hand.start.x) / (dir(hand.page) * 80),
      });
    else if (distance(coords(e), hand.screen) > 4)
      setGhost({
        page: hand.page,
        a: hand.source.kind === 'free' ? hand.source.rest : hand.source.point,
        b: point,
      });
  }
  function up(e: Input) {
    const hand = drag.current;
    if (!hand || hand.pid !== e.pointerId) return;
    const { source, page } = hand;
    drag.current = null;
    setGhost(null);
    if (source.kind === 'handle') {
      const end = local(page, e);
      if (end)
        dispatch({
          type: 'slide',
          page,
          t: hand.t + (end.x - hand.start.x) / (dir(page) * 80),
        });
    } else if (source.kind === 'free') {
      const r = s.rigs[page],
        target = pick(e, [page], r.slot ? 'eye' : r.eye ? 'slot' : 'pin')?.item;
      if (target?.kind === 'slot')
        dispatch({ type: 'slot', page, slot: target.id });
      else if (target?.kind === 'eye')
        dispatch({ type: 'eye', page, eye: target.id });
      else if (distance(coords(e), hand.screen) >= 6)
        dispatch({ type: 'miss', page });
    } else if (distance(coords(e), hand.screen) < 6) {
      dispatch(
        source.kind === 'slot'
          ? { type: 'slot', page, slot: source.id }
          : { type: 'eye', page, eye: source.id },
      );
    } else {
      const target = pick(
        e,
        [page],
        source.kind === 'slot' ? 'eye' : 'slot',
      )?.item;
      if (source.kind === 'slot' && target?.kind === 'eye')
        dispatch({ type: 'link', page, slot: source.id, eye: target.id });
      else if (source.kind === 'eye' && target?.kind === 'slot')
        dispatch({ type: 'link', page, slot: target.id, eye: source.id });
      else dispatch({ type: 'miss', page });
    }
  }
  function cancel(e: Input) {
    if (drag.current?.pid === e.pointerId) {
      drag.current = null;
      setGhost(null);
    }
  }
  return (
    <section
      ref={root}
      className="pop-book"
      data-popup-book=""
      data-pop-phase={s.phase}
      data-pop-page={s.page}
      data-pop-result={s.result}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header className="pop-head">
        <h2 ref={heading} tabIndex={-1}>
          {show ? ui.ending : ui.title}
        </h2>
        <ActionButton ui={ui} name="home" press={onHome} />
      </header>
      <div className="pop-picture">
        <img
          data-pop-art=""
          src={show ? book : workshop}
          alt=""
          draggable={false}
        />
        <svg
          data-pop-scene=""
          viewBox="0 0 600 400"
          tabIndex={0}
          role="group"
          aria-label={ui.field}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!joined) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              act({
                type: 'slide',
                page: s.page,
                t:
                  current.t +
                  (e.key === 'ArrowRight' ? 1 : -1) * dir(s.page) * 0.125,
              });
            } else if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              travel(s.page, current.t < 0.5 ? 1 : 0);
            }
          }}
        >
          {visible.map((page) => {
            const r = s.rigs[page];
            return (
              <g
                key={page}
                data-pop-rig={page}
                data-pop-slider={r.slot ?? ''}
                data-pop-arm={r.eye ?? ''}
                data-pop-travel={r.t}
                data-pop-angle={mechanism(page, r).turn}
                data-pop-kept={r.kept}
                transform={
                  show
                    ? page === 'bird'
                      ? 'translate(160 165) scale(.8)'
                      : 'translate(435 165) scale(.8)'
                    : 'translate(357 145) scale(1.35)'
                }
              >
                <PaperRig
                  page={page}
                  rig={r}
                  workspace={!show}
                  ghost={ghost?.page === page ? ghost : null}
                  weak={!show && s.result === 'twitch' && page === s.page}
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="pop-message">
        <p aria-live="polite">{ui[s.result]}</p>
        {(
          [
            'choose',
            'attach',
            'linked',
            'loose',
            'moving',
            'twitch',
            'works',
            'kept',
            'both',
            'show',
          ] as const
        ).map((key) => (
          <span key={key} aria-hidden="true">
            {ui[key]}
          </span>
        ))}
      </div>
      <div className="pop-tools">
        <div className="pop-group">
          {pages.map((page) => (
            <StoryButton
              key={page}
              data-pop-page={page}
              aria-label={ui[page]}
              title={ui[page]}
              aria-pressed={page === s.page}
              press={() => act({ type: 'page', page })}
            >
              <AnimalChip page={page} />
              {s.rigs[page].kept && <b aria-hidden="true">✓</b>}
            </StoryButton>
          ))}
        </div>
        {editable && (
          <>
            <div className="pop-group">
              {slots.map((slot) => (
                <StoryButton
                  key={slot}
                  data-pop-slider={slot}
                  aria-label={ui[slot]}
                  title={ui[slot]}
                  aria-pressed={slot === current.slot}
                  press={() => act({ type: 'slot', page: s.page, slot })}
                >
                  <PinChip choice={slot} />
                </StoryButton>
              ))}
            </div>
            <div className="pop-group">
              {eyes.map((eye) => (
                <StoryButton
                  key={eye}
                  data-pop-arm={eye}
                  aria-label={ui[eye]}
                  title={ui[eye]}
                  aria-pressed={eye === current.eye}
                  press={() => act({ type: 'eye', page: s.page, eye })}
                >
                  <PinChip choice={eye} />
                </StoryButton>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="pop-actions" data-pop-direction={s.page}>
        <ActionButton
          ui={ui}
          name="return"
          press={() => travel(s.page, 0)}
          disabled={!joined}
        />
        <ActionButton
          ui={ui}
          name="pull"
          press={() => travel(s.page, 1)}
          disabled={!joined}
          primary={joined && !current.tested && !show && s.result !== 'twitch'}
        />
        {!show && (
          <ActionButton
            ui={ui}
            name="remove"
            press={() => act({ type: 'remove' })}
            disabled={!current.eye && !current.slot}
            primary={s.result === 'twitch'}
          />
        )}
        {s.phase === 'build' && (
          <ActionButton
            ui={ui}
            name="keep"
            press={keep}
            disabled={!current.tested || current.kept}
            primary={current.tested && !current.kept}
          />
        )}
        {s.phase === 'ready' && (
          <ActionButton
            ui={ui}
            name="open"
            press={() => act({ type: 'open' })}
            primary
          />
        )}
        {show && (
          <ActionButton
            ui={ui}
            name="replay"
            press={() => act({ type: 'replay' })}
          />
        )}
      </div>
    </section>
  );
}
