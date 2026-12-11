import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import {
  arch,
  base,
  compression,
  cx,
  openHeight,
  opening,
  parts,
  pieceNumber,
  racks,
  seat,
  stonePose,
  type Action,
  type Part,
  type Point,
  type State,
  type Visitor,
} from './arch';
import { Carving, Structure, Traveller, VisitorArt } from './Stonework';
import { archCopy } from './copy';
import stream from './stream.webp';
import crossings from './crossings.webp';
import './keystone.css';
const icon = {
  home: 'M3 8l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 3v21M21 8v21',
  remove: 'M26 22Q20 9 6 11m6-7-7 7 8 5',
  fit: 'm4 24 6-10 7 3 6-8m-6 1 7-2 1 7',
  raise: 'M16 28V5m-8 8 8-8 8 8',
  lower: 'M16 4v23m-8-8 8 8 8-8',
  keep: 'M4 17l8 9L29 6',
  visit: 'M2 28V16a14 14 0 0 1 28 0v12h-5V16a9 9 0 0 0-18 0v12Z',
  cross: 'm8 5 17 11-17 11Z',
  step: 'm4 7 12 9-12 9Zm17 0v18',
  replay: 'M5 18a11 11 0 1 1 5 8M4 7l1 11 9-2',
};
type Id = keyof typeof icon;
function Control({
  id,
  label,
  press,
  lead = false,
}: {
  id: Id;
  label: string;
  press: () => void;
  lead?: boolean;
}) {
  return (
    <StoryButton
      data-arch-action={id}
      title={label}
      aria-label={label}
      className={lead ? 'arch-lead' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icon[id]}
          fill={id === 'cross' ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {id !== 'home' && <span>{label}</span>}
    </StoryButton>
  );
}
const visitors: Visitor[] = ['ducks', 'heron'];
type Held = {
  id: number;
  part: Part | 'handle';
  start: Point;
  from: Point;
  before: State;
  tilt: number;
};
function Cue({ from, to }: { from: Point; to: Point }) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x),
    c = Math.cos(angle),
    s = Math.sin(angle);
  return (
    <g
      data-arch-cue="slide"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      {['#4b4033', '#ffea95'].map((col, i) => (
        <g key={col} stroke={col} strokeWidth={i ? 3 : 6}>
          <path
            d={
              'M' +
              (from.x + 24 * c) +
              ' ' +
              (from.y + 24 * s) +
              'L' +
              (to.x - 17 * c) +
              ' ' +
              (to.y - 17 * s)
            }
            strokeDasharray="4 7"
          />
          <path
            transform={
              'translate(' +
              (to.x - 14 * c) +
              ' ' +
              (to.y - 14 * s) +
              ') rotate(' +
              (angle * 180) / Math.PI +
              ')'
            }
            d="m-8-5 8 5-8 5"
          />
        </g>
      ))}
    </g>
  );
}
export function KeystoneCrossing({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = archCopy(locale),
    motion = useStoryMotion(),
    [s, set] = useState(opening),
    [drag, setDrag] = useState<{ part: Part; at: Point; tilt: number } | null>(
      null,
    );
  const logical = useRef(s),
    grip = useRef<Held | null>(null),
    anim = useRef(0),
    root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    surface = useRef<SVGSVGElement>(null);
  const v = s.active,
    b = s.builds[v],
    line = useMemo(() => compression(v, b), [v, b]),
    walk = s.phase === 'walk';
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [walk]);
  useEffect(() => () => cancelAnimationFrame(anim.current), []);
  useEffect(() => {
    if (!motion) cancelAnimationFrame(anim.current);
  }, [motion]);
  const stop = () => cancelAnimationFrame(anim.current);
  function apply(a: Action) {
    const next = arch(logical.current, a);
    logical.current = next;
    set(next);
  }
  function edit(a: Action) {
    stop();
    apply(a);
  }
  function keep() {
    edit({ type: 'keep' });
    const r = logical.current.result,
      selector =
        r === 'ready'
          ? '[data-arch-action="visit"]'
          : r === 'next'
            ? '[data-arch-part="left"]'
            : r === 'try'
              ? '[data-arch-action="lower"]'
              : null;
    if (selector)
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLButtonElement>(selector)
          ?.focus({ preventScroll: true }),
      );
  }
  function trip(w: Visitor, auto: boolean) {
    stop();
    apply({ type: 'choose', v: w });
    const p = logical.current.visits[w],
      from = p >= 1 ? 0 : p;
    if (!auto || !motion) {
      apply({ type: 'travel', step: Math.min(1, from + 0.25) });
      return;
    }
    apply({ type: 'travel', step: from });
    let start: number | undefined;
    const frame = (now: number) => {
      start ??= now;
      const t = Math.min(1, from + (now - start) / 1900);
      apply({ type: 'travel', step: t });
      if (t < 1) anim.current = requestAnimationFrame(frame);
    };
    anim.current = requestAnimationFrame(frame);
  }
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (walk || !e.isPrimary || e.button !== 0 || grip.current) return;
    const node = (e.target as Element).closest<SVGElement>(
        '[data-arch-pick],[data-arch-stone]',
      ),
      id = node?.dataset.archPick ?? node?.dataset.archStone,
      p = point(e);
    if (
      !p ||
      !(id === 'handle' || id === 'left' || id === 'right' || id === 'key')
    )
      return;
    if (id !== 'handle' && s.drop > 0.001) {
      edit({ type: 'place', p: id, point: p });
      return;
    }
    stop();
    e.preventDefault();
    surface.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const pose =
      id === 'handle'
        ? { x: 531, y: 208 + s.drop * 70, tilt: 0 }
        : stonePose(v, b, id, s.drop, !!line);
    grip.current = {
      id: e.pointerId,
      part: id,
      start: p,
      from: pose,
      before: logical.current,
      tilt: pose.tilt,
    };
    if (id !== 'handle') {
      apply({ type: 'part', p: id });
      setDrag({ part: id, at: pose, tilt: pose.tilt });
    }
  }
  function placeAt(g: Held, p: Point) {
    return { x: g.from.x + p.x - g.start.x, y: g.from.y + p.y - g.start.y };
  }
  function moved(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      p = point(e);
    if (!g || !p || g.id !== e.pointerId) return;
    const at = placeAt(g, p);
    if (g.part === 'handle') {
      apply({ type: 'drop', amount: (at.y - 208) / 70 });
      return;
    }
    const t = seat(v, pieceNumber[g.part]),
      dist = Math.hypot(at.x - t.x, at.y - t.y),
      initial = Math.hypot(g.from.x - t.x, g.from.y - t.y);
    setDrag({
      part: g.part,
      at,
      tilt: g.tilt * Math.min(1, dist / Math.max(1, initial)),
    });
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      p = point(e);
    if (!g || !p || g.id !== e.pointerId) return;
    moved(e);
    const at = placeAt(g, p);
    if (g.part !== 'handle' && Math.hypot(p.x - g.start.x, p.y - g.start.y) > 5)
      apply({ type: 'place', p: g.part, point: at });
    if (g.part === 'handle' && at.y > 276) apply({ type: 'drop', amount: 1 });
    else if (g.part === 'handle' && at.y < 210)
      apply({ type: 'drop', amount: 0 });
    grip.current = null;
    setDrag(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel() {
    const g = grip.current;
    if (!g) return;
    grip.current = null;
    setDrag(null);
    logical.current = g.before;
    set(g.before);
  }
  const seatPiece = () =>
    edit({
      type: 'place',
      p: s.chosen,
      point: b.at[s.chosen] ? racks[s.chosen] : seat(v, pieceNumber[s.chosen]),
    });
  const status =
    s.result === 'fit' ? 'fitted' : s.result === 'raise' ? 'raised' : s.result;
  const first =
    !walk &&
    !drag &&
    s.drop === 0 &&
    !b.at[s.chosen] &&
    ['start', 'miss', 'next', 'need'].includes(s.result);
  return (
    <section
      ref={root}
      data-keystone-crossing=""
      data-arch-phase={s.phase}
      data-arch-active={v}
      data-arch-result={s.result}
      data-arch-kept={s.held.join(',')}
      data-arch-drop={s.drop}
      data-arch-stable={!!line}
      className="marnie-arch"
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {c.title}
        </h2>
        <Control id="home" label={c.home} press={onHome} />
      </header>
      <div className="arch-visitors">
        {visitors.map((w) => (
          <StoryButton
            key={w}
            data-arch-crossing={w}
            data-arch-trip={walk ? w : undefined}
            aria-label={c[w]}
            aria-pressed={v === w}
            press={() =>
              walk ? trip(w, true) : edit({ type: 'choose', v: w })
            }
          >
            <svg
              viewBox={w === 'ducks' ? '-100 -45 200 50' : '-33 -83 66 86'}
              aria-hidden="true"
            >
              <VisitorArt visitor={w} />
            </svg>
            <span>{c[w]}</span>
            {s.held.includes(w) && <b aria-hidden="true">✓</b>}
          </StoryButton>
        ))}
      </div>
      <svg
        ref={surface}
        className="arch-scene"
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        data-arch-scene=""
        onPointerDown={down}
        onPointerMove={moved}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          if (walk) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            edit({
              type: 'drop',
              amount: s.drop + (e.key === 'ArrowDown' ? 0.25 : -0.25),
            });
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            seatPiece();
          }
        }}
      >
        <image
          href={walk ? crossings : stream}
          width="600"
          height="400"
          data-arch-art=""
        />
        {walk ? (
          s.held.map((w, i) => {
            const build = s.builds[w],
              p = s.visits[w],
              x = i ? 448 : 156,
              scale = 0.82;
            return (
              <g
                key={w}
                data-arch-display={w}
                data-arch-capstone={build.cap}
                data-arch-clearance={openHeight(w, 0)}
                transform={
                  'translate(' +
                  (x - cx * scale) +
                  ' ' +
                  (259 - base * scale) +
                  ') scale(' +
                  scale +
                  ')'
                }
              >
                {p >= 0.5 && <Traveller visitor={w} progress={p} />}
                <Structure
                  v={w}
                  b={build}
                  drop={1}
                  line={compression(w, build)}
                  building={false}
                />
                {p < 0.5 && <Traveller visitor={w} progress={p} />}
              </g>
            );
          })
        ) : (
          <>
            <Structure
              v={v}
              b={b}
              drop={s.drop}
              line={line}
              building
              drag={drag}
            />
            <g transform={'translate(' + cx + ' 350) scale(.71)'}>
              <VisitorArt visitor={v} />
            </g>
            <path
              d="M531 202v82"
              stroke="#674a36"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M531 203v79"
              stroke="#c0935e"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <g
              data-arch-handle=""
              transform={'translate(531 ' + (208 + s.drop * 70) + ')'}
            >
              <path
                d="M-16 0h32"
                stroke="#674a34"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M-16-2h32"
                stroke="#edb863"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle r="23" fill="transparent" data-arch-pick="handle" />
            </g>
            {first && (
              <Cue from={racks[s.chosen]} to={seat(v, pieceNumber[s.chosen])} />
            )}
          </>
        )}
      </svg>
      <p role="status">{c[status]}</p>
      {!walk && (
        <div className="arch-pieces">
          {parts.map((p, i) => (
            <StoryButton
              key={p}
              data-arch-part={p}
              aria-pressed={s.chosen === p}
              aria-label={c[p]}
              press={() => edit({ type: 'part', p })}
            >
              <svg viewBox="-20 -15 40 30" aria-hidden="true">
                <g transform={'rotate(' + (i - 1) * 23 + ')'}>
                  <path
                    d="m-15-10 30 0-5 20h-20Z"
                    fill={i === 1 ? '#e4b575' : '#a9aca6'}
                    stroke="#4d493d"
                    strokeWidth="2"
                  />
                  {p === 'key' && <Carving cap={b.cap} />}
                </g>
              </svg>
              <span>{c[p]}</span>
            </StoryButton>
          ))}
          {(['sun', 'fern'] as const).map((cap) => (
            <StoryButton
              key={cap}
              data-arch-cap={cap}
              aria-label={c[cap]}
              title={c[cap]}
              aria-pressed={b.cap === cap}
              press={() => edit({ type: 'cap', cap })}
            >
              <svg viewBox="-15 -15 30 30" aria-hidden="true">
                <rect
                  x="-13"
                  y="-13"
                  width="26"
                  height="26"
                  rx="6"
                  fill={cap === 'sun' ? '#dca459' : '#a7c4a8'}
                />
                <Carving cap={cap} />
              </svg>
            </StoryButton>
          ))}
        </div>
      )}
      <div className="arch-tools">
        {walk ? (
          <>
            <Control id="step" label={c.step} press={() => trip(v, false)} />
            {motion && (
              <Control id="cross" label={c.cross} press={() => trip(v, true)} />
            )}
            <Control
              id="replay"
              label={c.replay}
              press={() => edit({ type: 'reset' })}
            />
          </>
        ) : (
          <>
            <Control
              id={b.at[s.chosen] ? 'remove' : 'fit'}
              label={b.at[s.chosen] ? c.remove : c.fit}
              press={seatPiece}
            />
            <Control
              id="raise"
              label={c.raise}
              lead={s.drop > 0 && (!line || s.result === 'liftFirst')}
              press={() => edit({ type: 'drop', amount: 0 })}
            />
            <Control
              id="lower"
              label={c.lower}
              lead={!!line && s.drop < 1}
              press={() => edit({ type: 'drop', amount: 1 })}
            />
            {s.held.length === 2 ? (
              <Control
                id="visit"
                label={c.visit}
                lead
                press={() => edit({ type: 'visit' })}
              />
            ) : (
              <Control
                id="keep"
                label={c.keep}
                lead={!!line && s.drop === 1}
                press={keep}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
