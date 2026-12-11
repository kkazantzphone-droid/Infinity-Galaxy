import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  actual,
  bowl,
  deltaAngle,
  food,
  gapAtY,
  knobAngle,
  load,
  mouth,
  opening,
  raw,
  refeed,
  resize,
  scaleY,
  serve,
  turn,
  type Guest,
  type Point,
  type Seed,
  type State,
} from './milling';
import { Machine, Paints, Sample } from './MillArt';
import { millCopy } from './copy';
import millScene from './mill.webp';
import supperScene from './supper.webp';
import robin from './robin.webp';
import baker from './baker.webp';
import './grain-mill.css';
const guests = ['robin', 'baker'] as const,
  seeds = ['gold', 'red'] as const;
const portrait = { robin, baker };
const plate: Record<Guest, Point> = {
  robin: { x: 231, y: 283 },
  baker: { x: 419, y: 283 },
};
const sizes = { wide: 15, crack: 7.5, fine: 3.2 } as const;
type Grip = 'stone' | 'gap' | 'output' | Seed;
interface Drag {
  id: number;
  part: Grip;
  start: Point;
  previous: Point;
  before: State;
  moved: boolean;
}
export function GrainMill({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = millCopy(locale),
    motion = useStoryMotion();
  const [s, setS] = useState(opening),
    state = useRef(s),
    [supper, setSupper] = useState(false),
    [look, setLook] = useState<Guest | null>(null);
  const [held, setHeld] = useState<{ part: 'output' | Seed; p: Point } | null>(
      null,
    ),
    [busy, setBusy] = useState(false);
  const head = useRef<HTMLHeadingElement>(null),
    field = useRef<SVGSVGElement>(null),
    drag = useRef<Drag | null>(null);
  const frame = useRef(0),
    remainder = useRef(0);
  const nextFocus = useRef<string | null>(null);
  function apply(next: State) {
    const active = document.activeElement?.getAttribute('data-mill-action');
    if (
      state.current.mode !== next.mode &&
      active === 'turn' &&
      next.mode === 'output'
    ) {
      const result = food(next.batch);
      nextFocus.current =
        result === 'cracked' && !next.bowls.robin
          ? 'robin'
          : result === 'powder' && !next.bowls.baker
            ? 'baker'
            : 'crack';
    } else if (active === 'refeed' && next.mode === 'mill')
      nextFocus.current = 'turn';
    state.current = next;
    setS(next);
  }
  function stop() {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    remainder.current = 0;
    setBusy(false);
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [supper]);
  useLayoutEffect(() => {
    if (nextFocus.current)
      head.current
        ?.closest('section')
        ?.querySelector<HTMLButtonElement>(
          '[data-mill-action="' + nextFocus.current + '"]',
        )
        ?.focus({ preventScroll: true });
    nextFocus.current = null;
  }, [s.mode]);
  function rotate(degrees: number) {
    if (state.current.mode !== 'mill' || drag.current) return;
    if (!motion) {
      apply(turn(state.current, degrees));
      return;
    }
    remainder.current += degrees;
    if (frame.current) return;
    let previous: number | undefined;
    setBusy(true);
    function step(now: number) {
      const dt = previous === undefined ? 0 : Math.min(50, now - previous);
      previous = now;
      const d =
        Math.sign(remainder.current) *
        Math.min(Math.abs(remainder.current), dt * 0.45);
      if (d) apply(turn(state.current, d));
      remainder.current -= d;
      if (
        Math.abs(remainder.current) < 0.00001 ||
        state.current.mode !== 'mill'
      ) {
        stop();
        return;
      }
      frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }
  function pos(e: PointerEvent<SVGSVGElement>): Point {
    const ctm = e.currentTarget.getScreenCTM();
    return ctm
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
      : { x: 0, y: 0 };
  }
  function fromBag(kind: Seed) {
    if (state.current.order.length < 2) apply(load(state.current, kind));
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      supper ||
      !e.isPrimary ||
      e.button !== 0 ||
      drag.current ||
      state.current.order.length === 2
    )
      return;
    const p = pos(e),
      node = e.target as Element,
      hit = node
        .closest('[data-mill-grip]')
        ?.getAttribute('data-mill-grip') as Grip | null,
      bag = node
        .closest('[data-mill-bag]')
        ?.getAttribute('data-mill-bag') as Seed | null;
    const part =
      hit ??
      bag ??
      (state.current.mode === 'output' &&
      Math.hypot((p.x - bowl.x) * 0.68, p.y - bowl.y) < 34
        ? 'output'
        : null);
    if (
      !part ||
      (part === 'stone' && state.current.mode !== 'mill') ||
      ((part === 'gold' || part === 'red') &&
        state.current.mode === 'mill' &&
        state.current.progress > 0)
    )
      return;
    e.preventDefault();
    stop();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      part,
      start: p,
      previous: p,
      before: state.current,
      moved: false,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const p = pos(e);
    if (Math.hypot(p.x - d.start.x, p.y - d.start.y) > 0.8) d.moved = true;
    if (d.moved) {
      if (d.part === 'stone') {
        const gap = actual(state.current);
        apply(
          turn(
            state.current,
            deltaAngle(knobAngle(d.previous, gap), knobAngle(p, gap)),
          ),
        );
      } else if (d.part === 'gap')
        apply(
          resize(state.current, gapAtY(scaleY(d.before.gap) + p.y - d.start.y)),
        );
      else setHeld({ part: d.part, p });
    }
    d.previous = p;
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!cancel) move(e);
    const p = pos(e);
    drag.current = null;
    setHeld(null);
    if (cancel) apply(d.before);
    else if (d.part === 'stone' && !d.moved) rotate(90);
    else if (d.part === 'gap' && !d.moved)
      apply(resize(state.current, gapAtY(p.y)));
    else if (d.part === 'output' || d.part === 'gold' || d.part === 'red') {
      if (!d.moved || Math.hypot(p.x - mouth.x, p.y - mouth.y) < 46) {
        if (d.part === 'output') apply(refeed(state.current));
        else fromBag(d.part);
      }
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function key(e: React.KeyboardEvent<SVGSVGElement>) {
    if (supper || s.order.length === 2) return;
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        ' ',
        'Enter',
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      apply(
        resize(
          state.current,
          state.current.gap + (e.key === 'ArrowUp' ? 0.5 : -0.5),
        ),
      );
      return;
    }
    if (s.mode === 'output' && (e.key === 'Enter' || e.key === ' '))
      apply(refeed(s));
    else rotate(e.key === 'ArrowLeft' ? -90 : 90);
  }
  const message =
    s.note === 'turn' ? c.turning : s.note === 'refeed' ? c.again : c[s.note];
  const fresh = s.order.length < 2 && (s.mode !== 'mill' || s.progress === 0);
  return (
    <section
      className="grain-mill"
      data-mill-root=""
      data-phase={supper ? 'supper' : 'workshop'}
      data-mode={s.mode}
      data-gap={s.gap}
      data-actual-gap={actual(s)}
      data-progress={s.progress}
      data-angle={s.angle}
      data-grain={s.batch.seed}
      data-order={s.order.join(',')}
      data-mill-helper={busy ? 'turning' : 'idle'}
    >
      <header>
        <h2 ref={head} tabIndex={-1}>
          {c.title}
        </h2>
        <StoryButton
          data-mill-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          <span aria-hidden="true">🗺️</span>
        </StoryButton>
      </header>
      <svg
        ref={field}
        data-mill-field=""
        viewBox="0 0 600 400"
        tabIndex={supper ? -1 : 0}
        role="group"
        aria-label={supper ? c.ending : c.scene}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
        onKeyDown={key}
      >
        <image
          href={supper ? supperScene : millScene}
          data-mill-art=""
          width="600"
          height="400"
        />
        <Paints />
        {supper ? (
          <>
            {guests.map((g) => {
              const b = s.bowls[g];
              return (
                b && (
                  <g key={g} onClick={() => setLook(g)} data-mill-plate={g}>
                    <ellipse
                      cx={plate[g].x}
                      cy={plate[g].y}
                      rx="56"
                      ry="20"
                      fill="#46635d"
                      stroke="#ad8053"
                      strokeWidth="2"
                    />
                    <ellipse
                      cx={plate[g].x}
                      cy={plate[g].y}
                      rx="51"
                      ry="16"
                      fill="none"
                      stroke="#84968a"
                      strokeWidth="1.2"
                    />
                    <Sample batch={b} id={g} {...plate[g]} scale={1.9} />
                    <ellipse
                      cx={plate[g].x}
                      cy={plate[g].y}
                      rx="50"
                      ry="31"
                      fill="transparent"
                    />
                  </g>
                )
              );
            })}
            {look && s.bowls[look] && (
              <g>
                <rect
                  x="198"
                  y="330"
                  width="188"
                  height="59"
                  rx="25"
                  fill="#3d5854"
                  stroke="#ad8053"
                  strokeWidth="3"
                />
                <image
                  href={portrait[look]}
                  x="209"
                  y="337"
                  width="44"
                  height="44"
                />
                <Sample
                  id="closeup"
                  batch={s.bowls[look]}
                  x={314}
                  y={361}
                  scale={2.4}
                />
              </g>
            )}
          </>
        ) : (
          <>
            <Machine
              s={s}
              carrying={held?.part === 'output'}
              first={s.note === 'start'}
              recover={s.note === 'whole' && s.gap > 10}
              feed={s.mode === 'output' && s.note === 'gap'}
            />
            {held && (
              <Sample
                id="held"
                batch={held.part === 'output' ? s.batch : raw(held.part)}
                x={held.p.x}
                y={held.p.y}
                scale={1.8}
              />
            )}
          </>
        )}
      </svg>
      <p className="mill-message" role="status">
        {supper ? c.ending : message}
      </p>
      {!supper && s.order.length < 2 && (
        <>
          <div className="mill-controls mill-gaps">
            {(Object.keys(sizes) as (keyof typeof sizes)[]).map((k) => (
              <StoryButton
                key={k}
                data-mill-action={k}
                aria-pressed={Math.abs(s.gap - sizes[k]) < 0.1}
                press={() => apply(resize(state.current, sizes[k]))}
              >
                <svg aria-hidden="true" viewBox="0 0 40 27">
                  <path
                    d={'M4 ' + (17 - sizes[k] * 0.66) + 'h32'}
                    stroke="#968c74"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M4 23h32"
                    stroke="#605d4b"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
                {c[k]}
              </StoryButton>
            ))}
            <StoryButton
              className="mill-turn"
              data-mill-action="turn"
              disabled={s.mode !== 'mill'}
              press={() => rotate(90)}
            >
              <span aria-hidden="true">⟳</span>
              {c.turn}
            </StoryButton>
          </div>
          <div className="mill-controls mill-supplies">
            {seeds.map((seed) => (
              <StoryButton
                key={seed}
                data-mill-source={seed}
                disabled={!fresh}
                press={() => fromBag(seed)}
              >
                <i className={'mill-kernel ' + seed} aria-hidden="true" />
                {c[seed]}
              </StoryButton>
            ))}
            <StoryButton
              data-mill-action="refeed"
              disabled={s.mode !== 'output'}
              press={() => apply(refeed(state.current))}
            >
              <span aria-hidden="true">↶</span>
              {c.refeed}
            </StoryButton>
          </div>
        </>
      )}
      <div className="mill-controls mill-guests">
        {guests.map((g) => {
          const b = s.bowls[g];
          return (
            <StoryButton
              key={g}
              data-mill-action={g}
              disabled={!supper && (!!b || s.mode !== 'output')}
              aria-pressed={supper ? look === g : undefined}
              press={() => {
                if (supper) setLook(g);
                else {
                  const next = serve(state.current, g);
                  apply(next);
                  if (next.mode === 'empty')
                    requestAnimationFrame(() => {
                      const root = head.current?.closest('section');
                      root
                        ?.querySelector<HTMLButtonElement>(
                          next.order.length === 2
                            ? '[data-mill-action="supper"]'
                            : '[data-mill-source]',
                        )
                        ?.focus({ preventScroll: true });
                    });
                }
              }}
            >
              <img src={portrait[g]} alt="" />
              <span>{c[g]}</span>
              {b && !supper && (
                <svg viewBox="-23 -14 46 28" aria-hidden="true">
                  <Sample id={'kept-' + g} batch={b} x={0} y={0} scale={1} />
                </svg>
              )}
            </StoryButton>
          );
        })}
      </div>
      {s.order.length === 2 && (
        <StoryButton
          className="mill-visit"
          data-mill-action={supper ? 'replay' : 'supper'}
          press={() => {
            stop();
            setLook(null);
            if (supper) apply(opening());
            setSupper(!supper);
          }}
        >
          <span aria-hidden="true">{supper ? '⟳' : '☀'}</span>
          {supper ? c.replay : c.supper}
        </StoryButton>
      )}
    </section>
  );
}
