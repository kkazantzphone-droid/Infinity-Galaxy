import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  appendPoint,
  clamp,
  coverage,
  field,
  height,
  width,
  type Face,
  type Flag,
  type Ink,
  type Mark,
  type Point,
  type Tool,
} from './paper';
import { FishPaper } from './FishPaper';
import { waxCopy } from './copy';
import crayon from './crayon.webp';
import brush from './brush.webp';
import sponge from './sponge.webp';
import bream from './bream.webp';
import flying from './flying.webp';
import table from './table.webp';
import pier from './pier.webp';
import './wax.css';
const tools = { wax: crayon, wash: brush, sponge };
const inks: Ink[] = ['coral', 'blue', 'teal'];
const paints = { coral: '#dc655b', blue: '#4779b7', teal: '#349a83' };
const actions = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  dab: 'M3 23q8-11 13-6t13-10',
  turn: 'M6 19a10 10 0 1 1 7 6M4 9l2 11 10-3',
  undo: 'M14 6 4 14l10 8M5 14h10q13 0 11 12',
  keep: 'M3 9q13 5 26 0m-20 1v6l10 7V11m0 12 6-4',
  zoom: 'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-1 6 9 9',
  again: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
};
type Glyph = keyof typeof actions;
type Notice =
  | 'start'
  | 'waxed'
  | 'paintFirst'
  | 'miss'
  | 'gap'
  | 'wet'
  | 'lifted'
  | 'empty';
const origin = { x: 56, y: 43 };
const normalize = (e: PointerEvent<HTMLDivElement>): Point => {
  const r = e.currentTarget.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * width) / r.width,
    y: ((e.clientY - r.top) * height) / r.height,
  };
};
type Grab = { id: number; mark: Mark; origin: Point };
function Icon({ kind }: { kind: Glyph }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={actions[kind]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function WaxFish({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const w = waxCopy(locale),
    root = useRef<HTMLElement>(null),
    grab = useRef<Grab | null>(null);
  const [face, setFace] = useState<Face>(0),
    [sheet, paintSheet] = useState(() => ({
      marks: [] as Mark[],
      dry: field(0, []),
    })),
    [kept, store] = useState<Flag[]>([]);
  const [tool, take] = useState<Tool>('wax'),
    [ink, dip] = useState<Ink>('blue'),
    [cursor, point] = useState<Point>(origin),
    [tilt, turn] = useState(0),
    [live, preview] = useState<Mark | null>(null),
    [notice, say] = useState<Notice>('start'),
    [which, choose] = useState<Face>(0),
    [zoom, enlarge] = useState(false);
  const { marks, dry } = sheet;
  const paint = useMemo(
    () => (live ? field(face, [live], dry) : dry),
    [face, live, dry],
  );
  const flags = useMemo(() => kept.map((f) => field(f.face, f.marks)), [kept]),
    done = kept.length === 2;
  useLayoutEffect(() => {
    const r = root.current;
    if (r && !r.closest('dialog')?.contains(document.activeElement))
      (
        r.querySelector<HTMLButtonElement>(
          '[data-wax-action="zoom"],[data-wax-action="wax"]',
        ) ?? r.querySelector('button')
      )?.focus({ preventScroll: true });
  }, [face, done]);
  function commit(mark: Mark) {
    if (!coverage(face, mark).some((v) => v > 0.05)) {
      say('miss');
      return;
    }
    const next = [...marks, mark];
    const result = field(face, [mark], dry);
    paintSheet({ marks: next, dry: result });
    say(
      mark.tool === 'sponge'
        ? 'lifted'
        : result.ready
          ? 'wet'
          : mark.tool === 'wax'
            ? 'waxed'
            : result.waxed
              ? 'gap'
              : 'paintFirst',
    );
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (grab.current || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    const p = normalize(e),
      mark = { tool, ink, path: appendPoint([], p) };
    grab.current = { id: e.pointerId, mark, origin: cursor };
    e.currentTarget.setPointerCapture(e.pointerId);
    point(p);
    preview(mark);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const p = normalize(e);
    const path = appendPoint(g.mark.path, p);
    if (path !== g.mark.path) {
      g.mark = { ...g.mark, path };
      point(p);
      preview(g.mark);
    }
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    move(e);
    grab.current = null;
    preview(null);
    commit(g.mark);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel(e: PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    if (g?.id === e.pointerId) {
      grab.current = null;
      preview(null);
      point(g.origin);
    }
  }
  function stripe() {
    const a = (tilt * Math.PI) / 180,
      dx = 14 * Math.cos(a),
      dy = 14 * Math.sin(a);
    commit({
      tool,
      ink,
      path: [
        { x: cursor.x - dx, y: cursor.y - dy },
        { ...cursor },
        { x: cursor.x + dx, y: cursor.y + dy },
      ],
    });
  }
  function newPaper(n: Face) {
    setFace(n);
    paintSheet({ marks: [], dry: field(n, []) });
    point(origin);
    take('wax');
    dip(n ? 'coral' : 'blue');
    turn(0);
    say('start');
  }
  function keep() {
    if (!dry.ready) {
      say('gap');
      return;
    }
    store([...kept, { face, marks }]);
    if (!face) newPaper(1);
  }
  function undo() {
    const next = marks.slice(0, -1);
    paintSheet({ marks: next, dry: field(face, next) });
    say(marks.length <= 1 ? 'empty' : 'start');
  }
  const btn = (
    name: string,
    label: string,
    fn: () => void,
    icon?: Glyph,
    img?: string,
    text = false,
    pressed?: boolean,
    cue = false,
  ) => (
    <StoryButton
      key={name}
      data-wax-action={name}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      data-wax-cue={cue}
      press={fn}
    >
      {icon && <Icon kind={icon} />} {img && <img alt="" src={img} />}{' '}
      {text && <span>{label}</span>}
    </StoryButton>
  );
  const hints = [
    w.start,
    w.waxed,
    w.paintFirst,
    w.miss,
    w.gap,
    w.wet,
    w.lifted,
    w.empty,
    w.pier,
  ];
  return (
    <section
      ref={root}
      className="wax-story"
      data-wax-board=""
      data-wax-face={face}
      data-wax-notice={notice}
      data-wax-mode={tool}
      data-wax-ink={ink}
      data-wax-marks={marks.length}
      data-wax-coloured={paint.coloured}
      data-wax-waxed={paint.waxed}
      data-wax-resist={paint.beads}
      data-wax-ready={paint.ready}
      data-wax-final={done}
      data-wax-zoom={zoom}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !done &&
          !grab.current &&
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          point({
            x: clamp(
              cursor.x +
                (e.key === 'ArrowRight' ? 6 : e.key === 'ArrowLeft' ? -6 : 0),
              3,
              width - 4,
            ),
            y: clamp(
              cursor.y +
                (e.key === 'ArrowDown' ? 6 : e.key === 'ArrowUp' ? -6 : 0),
              3,
              height - 4,
            ),
          });
        }
      }}
    >
      <header>
        <h2>{done ? w.ending : w.title}</h2>
        {btn('home', w.home, onHome, 'home')}
      </header>
      <div
        className={'wax-scene' + (done ? ' wax-quay' : '')}
        style={{ backgroundImage: 'url(' + (done ? pier : table) + ')' }}
        data-wax-stage=""
      >
        {done ? (
          kept.map((flag, i) => {
            const rendered = flags[i];
            if (!rendered || (zoom && which !== i)) return null;
            return (
              <StoryButton
                key={i}
                className={
                  'wax-flag wax-flag-' + i + (zoom ? ' wax-large' : '')
                }
                data-wax-flag={i}
                aria-label={i ? w.second : w.first}
                press={() => {
                  choose(flag.face);
                  enlarge(true);
                }}
              >
                <FishPaper face={flag.face} paint={rendered} />
                <span aria-hidden="true" className="wax-pin" data-wax-pin="" />
              </StoryButton>
            );
          })
        ) : (
          <div
            className="wax-working"
            data-wax-paper=""
            role="group"
            tabIndex={0}
            aria-label={w.paper}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                stripe();
              }
            }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
          >
            <FishPaper face={face} paint={paint} />
            <svg
              data-wax-cursor=""
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {!marks.length && !live && (
                <path
                  d="M56 43q12-8 23-5l-4-4m4 4-5 4"
                  fill="none"
                  stroke="#a57c36"
                  strokeWidth="1.7"
                  strokeDasharray="2.4 1.3"
                />
              )}
              <g
                transform={`translate(${clamp(cursor.x, 0, width - 1)} ${clamp(cursor.y, 0, height - 1)})`}
              >
                <circle
                  r={tool === 'wash' ? 7 : tool === 'sponge' ? 6 : 2.5}
                  fill="none"
                  stroke="#70482d"
                  strokeWidth=".7"
                  strokeDasharray="1.2 .9"
                />
                {!live && (
                  <image
                    href={tools[tool]}
                    x="0"
                    y={tool === 'sponge' ? -5 : -3}
                    width={tool === 'sponge' ? 14 : 29}
                    height={tool === 'sponge' ? 9 : 6}
                    transform="rotate(-25)"
                  />
                )}
              </g>
            </svg>
          </div>
        )}
      </div>
      <div className="wax-controls">
        {done ? (
          <>
            <div>
              {btn(
                'first',
                w.first,
                () => choose(0),
                undefined,
                bream,
                false,
                which === 0,
              )}
              {btn(
                'second',
                w.second,
                () => choose(1),
                undefined,
                flying,
                false,
                which === 1,
              )}
              {btn(
                'zoom',
                zoom ? w.both : w.zoom,
                () => enlarge(!zoom),
                'zoom',
              )}
            </div>
            <div>
              {btn(
                'again',
                w.again,
                () => {
                  store([]);
                  choose(0);
                  enlarge(false);
                  newPaper(0);
                },
                'again',
                undefined,
                true,
              )}
            </div>
          </>
        ) : (
          <>
            <div>
              {btn(
                'wax',
                w.wax,
                () => take('wax'),
                undefined,
                crayon,
                false,
                tool === 'wax',
              )}
              {inks.map((k) => (
                <StoryButton
                  key={k}
                  data-wax-paint={k}
                  aria-label={w[k]}
                  title={w[k]}
                  aria-pressed={tool === 'wash' && ink === k}
                  press={() => {
                    dip(k);
                    take('wash');
                  }}
                >
                  <span
                    aria-hidden="true"
                    className={'wax-pan wax-pan-' + k}
                    style={{ backgroundColor: paints[k] }}
                  />
                </StoryButton>
              ))}
              {btn(
                'sponge',
                w.sponge,
                () => take('sponge'),
                undefined,
                sponge,
                false,
                tool === 'sponge',
              )}
            </div>
            <div>
              {btn(
                'dab',
                w.dab,
                stripe,
                'dab',
                tools[tool],
                false,
                undefined,
                !marks.length,
              )}
              {btn('turn', w.turn, () => turn((tilt + 45) % 180), 'turn')}
              {btn('undo', w.undo, undo, 'undo')}
              {btn(
                'keep',
                w.keep,
                keep,
                'keep',
                undefined,
                false,
                undefined,
                dry.ready,
              )}
            </div>
          </>
        )}
      </div>
      <div className="wax-hint">
        <p role="status">{done ? w.pier : w[notice]}</p>
        {hints.map((v) => (
          <p aria-hidden="true" key={v}>
            {v}
          </p>
        ))}
      </div>
    </section>
  );
}
