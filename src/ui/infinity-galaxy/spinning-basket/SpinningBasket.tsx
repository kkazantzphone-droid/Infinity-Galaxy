import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { basketCopy } from './copy';
import { brakeBasket, pourBowl, type Basket } from './spinner';
import {
  bearing,
  crankRadius,
  followHand,
  freshDrive,
  handAt,
  hub,
  meteredPour,
  pushButton,
  shortTurn,
  type Drive,
} from './crank';
import { Dish, Jar, Paint, Rig } from './Pictures';
import workshop from './workshop.webp';
import picnic from './picnic.webp';
import './basket.css';

type Target = 'crank' | 'brake' | 'pour' | 'serve' | 'plate-0' | 'plate-1';
type Hint = 'start' | 'moving' | 'wet';
type Point = { x: number; y: number };
type Hold = {
  id: number;
  kind: Target;
  start: Point;
  origin: Drive;
  live: Drive;
  angle: number;
  swept: number;
  hint: Hint;
  spray: number;
  flow: boolean;
};
const brake = { x: hub.x + 154 * 0.8, y: hub.y - 154 * 0.6 },
  jug = { x: 501, y: 234 },
  serving = { x: 498, y: 331 };
const dishes = [
  { x: 234, y: 249 },
  { x: 453, y: 249 },
] as const;
const tools = ['left', 'right', 'coast', 'brake', 'pour', 'serve'] as const;
const signs = {
  left: '↶',
  right: '↷',
  coast: '➰',
  brake: '✋',
  pour: '🫗',
  serve: '🍽',
};
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function Cue({ path, tip }: { path: string; tip: string }) {
  return (
    <g
      aria-hidden="true"
      data-runa-cue=""
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path d={path + ' ' + tip} stroke="#563f28" strokeWidth="8" />
      <path d={path + ' ' + tip} stroke="#ffe699" strokeWidth="3.5" />
    </g>
  );
}
export function SpinningBasket({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = basketCopy(locale),
    [drive, setDrive] = useState(() => freshDrive(8)),
    [plates, setPlates] = useState<Basket[]>([]),
    [raised, setRaised] = useState([false, false]),
    [hint, say] = useState<Hint>('start'),
    [spray, shed] = useState(0),
    [flow, stream] = useState(false),
    [held, holding] = useState<Target | null>(null),
    [scale, resize] = useState(1);
  const root = useRef<HTMLElement>(null),
    field = useRef<SVGSVGElement>(null),
    grip = useRef<Hold | null>(null),
    focus = useRef('');
  const done = plates.length === 2,
    round = plates.length,
    capacity = round ? 10 : 8,
    b = drive.basket,
    hitRadius = 23 / scale;
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const measure = () => {
      const v = el.getScreenCTM()?.a;
      if (v) resize(v);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!focus.current) return;
    const key = focus.current;
    focus.current = '';
    root.current
      ?.querySelector<HTMLButtonElement>(key)
      ?.focus({ preventScroll: true });
  });
  function turn(impulse: number) {
    const next = pushButton(drive, impulse);
    setDrive(next);
    shed(Math.max(0, next.basket.inBowl - b.inBowl));
    stream(false);
    say('start');
  }
  function perform(kind: Target | 'left' | 'right' | 'coast') {
    if (grip.current) return;
    if (kind === 'plate-0' || kind === 'plate-1') {
      if (done) {
        const i = kind === 'plate-0' ? 0 : 1;
        setRaised((a) => a.map((v, j) => (j === i ? !v : v)));
      }
      return;
    }
    if (done) return;
    if (
      kind === 'left' ||
      kind === 'right' ||
      kind === 'coast' ||
      kind === 'crank'
    ) {
      turn(kind === 'coast' ? 0 : kind === 'left' ? -1.5 : 1.5);
      return;
    }
    if (kind === 'brake') {
      setDrive({ ...drive, basket: brakeBasket(b) });
      shed(0);
      stream(false);
      say('start');
      return;
    }
    if (kind === 'pour') {
      if (b.speed !== 0) {
        say('moving');
        return;
      }
      setDrive({ ...drive, basket: pourBowl(b) });
      shed(0);
      stream(false);
      say('start');
      return;
    }
    if (b.speed !== 0 || b.inBowl > 0 || b.poured < capacity * 0.5) {
      say(b.speed !== 0 ? 'moving' : 'wet');
      return;
    }
    setPlates([...plates, b]);
    setDrive(freshDrive(10));
    say('start');
    shed(0);
    stream(false);
    focus.current = round === 1 ? 'button[data-kept]' : '[data-action="right"]';
  }
  function restart() {
    grip.current = null;
    setDrive(freshDrive(8));
    setPlates([]);
    setRaised([false, false]);
    say('start');
    holding(null);
    shed(0);
    stream(false);
    focus.current = '[data-action="right"]';
  }
  const world = (e: PointerEvent<SVGSVGElement>) => {
    const m = field.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const centres: Partial<Record<Target, Point>> = done
    ? { 'plate-0': dishes[0], 'plate-1': dishes[1] }
    : { crank: handAt(drive.hand), brake, pour: jug, serve: serving };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (grip.current || e.button !== 0) return;
    const el = (e.target as Element).closest<SVGElement>('[data-runa-grip]');
    if (!el) return;
    const p = world(e);
    // Neighboring mobile hit halos may touch. The nearest painted control owns that point.
    const name = el.dataset.runaGrip as Target;
    let kind = name;
    let nearest = Infinity;
    for (const [k, v] of Object.entries(centres)) {
      const d = dist(v, p);
      if (d <= hitRadius && d < nearest) {
        nearest = d;
        kind = k as Target;
      }
    }
    const g: Hold = {
      id: e.pointerId,
      kind,
      start: p,
      origin: drive,
      live: drive,
      angle: bearing(p.x, p.y),
      swept: 0,
      hint,
      spray,
      flow,
    };
    grip.current = g;
    holding(kind);
    if (kind === 'brake') {
      g.live = { ...drive, basket: brakeBasket(b) };
      setDrive(g.live);
      shed(0);
      stream(false);
      say('start');
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    const p = world(e);
    if (
      g.kind === 'pour' &&
      g.origin.basket.speed === 0 &&
      g.origin.basket.inBowl > 0
    ) {
      const rise = g.start.y - p.y;
      if (rise > 3 && rise > Math.abs(g.start.x - p.x) * 0.7) {
        const fraction = Math.min(1, rise / 50);
        if (fraction > g.swept) {
          g.swept = fraction;
          g.live = {
            ...g.origin,
            basket: meteredPour(g.origin.basket, fraction),
          };
          setDrive(g.live);
          stream(true);
          shed(0);
          say('start');
        }
      }
      return;
    }
    if (g.kind !== 'crank') return;
    if (dist(p, hub) < 12) return;
    const next = bearing(p.x, p.y),
      d = shortTurn(g.angle, next);
    g.angle = next;
    if (Math.abs(d) < 0.001) return;
    g.swept += Math.abs(d);
    const was = g.live.basket.inBowl;
    g.live = followHand(g.live, d);
    setDrive(g.live);
    const amount = g.live.basket.inBowl - was;
    if (amount > 0) shed(amount);
    stream(false);
    say('start');
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    if (!cancel) move(e);
    const p = world(e),
      centre = centres[g.kind] ?? g.start,
      over = g.kind.startsWith('plate')
        ? Math.abs(p.x - centre.x) <= 84 &&
          p.y <= centre.y + Math.max(46, hitRadius) &&
          p.y >= centre.y - plateAbove(g.kind)
        : dist(p, centre) <= Math.max(hitRadius, g.kind === 'serve' ? 39 : 0);
    grip.current = null;
    holding(null);
    if (field.current?.hasPointerCapture(e.pointerId))
      field.current.releasePointerCapture(e.pointerId);
    if (
      cancel ||
      (g.kind !== 'crank' && !(g.kind === 'pour' && g.swept > 0) && !over)
    ) {
      setDrive(g.origin);
      say(g.hint);
      shed(g.spray);
      stream(g.flow);
      return;
    }
    if (g.kind === 'crank') {
      if (g.swept < 2 && dist(p, g.start) * scale < 4 && over) perform('crank');
      return;
    }
    if (g.kind === 'pour' && g.swept > 0) {
      stream(false);
      return;
    }
    if (g.kind !== 'brake') perform(g.kind);
  }
  function plateAbove(k: Target) {
    return raised[k === 'plate-0' ? 0 : 1] ? 105 : Math.max(46, hitRadius);
  }
  function hit(k: Target, p: Point, wide = false) {
    return wide ? (
      <rect
        data-runa-grip={k}
        x={p.x - 84}
        y={p.y - plateAbove(k)}
        width="168"
        height={Math.max(46, hitRadius) + plateAbove(k)}
        rx="22"
        fill="transparent"
      />
    ) : (
      <circle
        data-runa-grip={k}
        cx={p.x}
        cy={p.y}
        r={Math.max(hitRadius, k === 'serve' ? 39 : 0)}
        fill="transparent"
      />
    );
  }
  const next =
    b.speed !== 0 && b.inBowl + b.poured >= capacity * 0.5
      ? 'brake'
      : b.speed === 0 && b.inBowl > 0
        ? 'pour'
        : b.speed === 0 && b.poured >= capacity * 0.5
          ? 'serve'
          : 'crank';
  const a = (drive.hand * Math.PI) / 180,
    knob = handAt(drive.hand),
    dest = handAt(drive.hand + 53),
    tangent = {
      x: -Math.sin(a + (53 * Math.PI) / 180),
      y: Math.cos(a + (53 * Math.PI) / 180),
    };
  return (
    <section
      ref={root}
      className="runa"
      data-spinning-basket=""
      data-stage={round}
      data-speed={b.speed}
      data-bowl={b.inBowl}
      data-poured={b.poured}
      data-leaves={b.onLeaves}
      data-angle={b.angle}
      data-hand={drive.hand}
      lang={locale}
    >
      <header>
        <h2>{c.title}</h2>
        <StoryButton
          data-runa-home=""
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{done ? c.end : c[hint]}</p>
      <svg
        ref={field}
        data-runa-field=""
        className="runa-scene"
        viewBox="0 0 600 400"
        aria-label={c.title}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
      >
        <Paint />
        <image
          href={done ? picnic : workshop}
          width="600"
          height="400"
          preserveAspectRatio="xMidYMid slice"
        />
        {!done && (
          <>
            <Rig
              drive={drive}
              round={round}
              braking={held === 'brake'}
              spray={spray}
              flow={flow}
            />
            <g transform={`translate(${serving.x} ${serving.y}) scale(.69)`}>
              <ellipse
                rx="67"
                ry="38"
                fill="#ece3b9"
                stroke="#69847c"
                strokeWidth="5"
              />
              <ellipse
                rx="54"
                ry="28"
                fill="none"
                stroke="#c1a669"
                strokeWidth="2"
              />
              <path
                d="M-14 7Q-12-13 12-15 17-2 0 9Z"
                fill="#afbc80"
                stroke="#698866"
              />
              <path d="M-14 12 6-9" stroke="#7b9464" strokeWidth="2" />
            </g>
            {round === 1 && plates[0] && (
              <g transform="translate(137 329) scale(.57)">
                <Dish round={0} b={plates[0]} raised={false} />
              </g>
            )}
            {!held && next === 'crank' && (
              <Cue
                path={`M${knob.x} ${knob.y} A${crankRadius} ${crankRadius} 0 0 1 ${dest.x} ${dest.y}`}
                tip={`M${dest.x - tangent.x * 12 - tangent.y * 6} ${dest.y - tangent.y * 12 + tangent.x * 6}L${dest.x} ${dest.y}l${-tangent.x * 12 + tangent.y * 6} ${-tangent.y * 12 - tangent.x * 6}`}
              />
            )}
            {!held && next !== 'crank' && (
              <g
                transform={`translate(${centres[next]?.x} ${(centres[next]?.y ?? 0) - 22})`}
              >
                <Cue path="M17 -26Q5 -24 0 0" tip="M-6 -12L0 0 9 -9" />
              </g>
            )}
            {hit('brake', brake)}
            {hit('pour', jug)}
            {hit('serve', serving)}
            {hit('crank', knob)}
          </>
        )}
        {done &&
          plates.map((plate, i) => {
            const p = dishes[i] ?? dishes[0];
            return (
              <g key={i}>
                <g transform={`translate(${p.x} ${p.y})`}>
                  <Dish
                    round={i}
                    b={plate}
                    raised={!!raised[i]}
                    painted={false}
                  />
                </g>
                {hit(i === 0 ? 'plate-0' : 'plate-1', p, true)}
              </g>
            );
          })}
      </svg>
      {!done && (
        <div className="runa-tools">
          {tools.map((id) => (
            <StoryButton
              key={id}
              data-action={id}
              aria-label={c[id]}
              title={c[id]}
              press={() => perform(id)}
            >
              <span aria-hidden="true">{signs[id]}</span>
              <b>{c.short[id]}</b>
            </StoryButton>
          ))}
        </div>
      )}
      <div className="runa-plates">
        {plates.map((plate, i) => (
          <StoryButton
            key={i}
            data-kept={plate.poured}
            aria-label={`${i ? c.second : c.first} · ${raised[i] ? c.lower : c.lift}`}
            aria-pressed={raised[i]}
            disabled={!done}
            press={() => perform(i === 0 ? 'plate-0' : 'plate-1')}
          >
            <svg viewBox="-25 -38 65 75" aria-hidden="true">
              <Jar
                name={'label-' + i}
                amount={plate.poured}
                capacity={i ? 10 : 8}
              />
            </svg>
            <b>{i ? c.second : c.first}</b>
          </StoryButton>
        ))}
      </div>
      {done && (
        <StoryButton data-runa-replay="" aria-label={c.again} press={restart}>
          ↻ {c.again}
        </StoryButton>
      )}
    </section>
  );
}
