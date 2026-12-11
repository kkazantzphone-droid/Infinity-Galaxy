import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { flow, prime, setInlet, type Pools } from './siphon';
import { poolCopy } from './copy';
import art from './pools.webp';
import './pools.css';

const fresh = (): Pools => ({
  source: 8,
  receiver: 0,
  inlet: 2,
  outlet: 9,
  primed: false,
});
type End = 'inlet' | 'outlet';
const y = (h: number) => 142 - 12 * h;
const target = (round: number) => (round === 0 ? 2 : 4);
const clamp = (h: number) => Math.max(1, Math.min(9, Math.round(h)));
function hose(p: Pools, end: End, h: number): Pools {
  return end === 'inlet' ? setInlet(p, clamp(h)) : { ...p, outlet: clamp(h) };
}
function Basin({
  p,
  round,
  grip,
  running = false,
}: {
  p: Pools;
  round: number;
  running?: boolean;
  grip?: {
    dip: () => void;
    pause: () => void;
    start: (end: End, e: PointerEvent<SVGGElement>) => void;
    move: (e: PointerEvent<SVGGElement>) => void;
    end: () => void;
    cancel: () => void;
  };
}) {
  const [dip, carry] = useState<{ x: number; y: number } | null>(null);
  const holding = useRef<number | null>(null);
  function location(e: PointerEvent<SVGGElement>) {
    const matrix = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  }
  const submerged = (point: { x: number; y: number }) =>
    point.x >= 25 &&
    point.x <= 72 &&
    point.y >= y(p.source) + 4 &&
    point.y <= 139;
  const scale = dip ? Math.min(1, Math.max(0.22, 1 - (dip.y - 12) / 55)) : 1;
  const path = `M51 ${y(p.inlet)}V31Q51 11 72 11H129Q150 11 150 31V${y(p.outlet)}`;
  return (
    <svg
      viewBox="0 0 220 166"
      aria-hidden="true"
      data-inlet={p.inlet}
      data-outlet={p.outlet}
      data-water={p.receiver.toFixed(2)}
      data-filled={p.primed}
    >
      <rect
        x="1"
        y="1"
        width="218"
        height="164"
        fill="#204039"
        fillOpacity=".90"
        rx="14"
      />
      {[p.source, p.receiver].map((h, i) => (
        <g key={i} transform={'translate(' + i * 106 + ' 0)'}>
          <path
            d="M8 32v110h92V32"
            fill="#c6a567"
            stroke="#e7d2a3"
            strokeWidth="4"
          />
          <rect x="10" y={y(h)} width="88" height={142 - y(h)} fill="#40a9b5" />
          <path d={'M10 ' + y(h) + 'h88'} stroke="#a3eee3" strokeWidth="3" />
        </g>
      ))}
      <path
        d={'M191 ' + y(target(round)) + 'h24v4h-24'}
        fill="#8a5129"
        stroke="#ffd28b"
        strokeWidth="2"
      />
      <g transform={'translate(182 ' + y(p.receiver) + ')'}>
        <path d="M-17 -9h33L7 0H-7Z" fill="#f3c960" stroke="#956c31" />
        <path
          d="M-8 -10L0 -22l8 12Z"
          fill={round === 0 ? '#ffe9b1' : '#edaa95'}
        />
      </g>
      {grip && !p.primed && (
        <g
          data-dip-target=""
          transform={'translate(49 ' + (y(p.source) + 18) + ')'}
        >
          <circle r="12" stroke="#fff4b1" fill="none" strokeDasharray="3 3" />
          <text y="5" textAnchor="middle" fill="#fff5c7">
            ↓
          </text>
        </g>
      )}
      <g
        transform={
          dip
            ? 'translate(' +
              dip.x +
              ' ' +
              dip.y +
              ') scale(' +
              scale +
              ') translate(-96 -12)'
            : undefined
        }
      >
        <path d={path} fill="none" stroke="#9c7e55" strokeWidth="9" />
        <path
          d={path}
          fill="none"
          stroke={p.primed || (dip && submerged(dip)) ? '#94f4e7' : '#ead9ad'}
          strokeWidth="5"
        />
        {running && (
          <path
            className="nessa-current"
            d={path}
            stroke="white"
            fill="none"
            strokeDasharray="2 12"
            strokeWidth="3"
          />
        )}
        {grip && (
          <g
            data-dip-grip=""
            style={{ touchAction: 'none', cursor: 'grab' }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              holding.current = e.pointerId;
              grip.pause();
              carry(location(e));
            }}
            onPointerMove={(e) => {
              if (holding.current === e.pointerId) carry(location(e));
            }}
            onPointerCancel={() => {
              holding.current = null;
              carry(null);
            }}
            onPointerUp={(e) => {
              if (holding.current !== e.pointerId) return;
              const point = location(e);
              holding.current = null;
              carry(null);
              if (point && submerged(point)) grip.dip();
            }}
          >
            <rect x="76" y="0" width="48" height="42" fill="transparent" />
            <rect
              x="85"
              y="5"
              width="22"
              height="13"
              rx="6"
              fill="#daa554"
              stroke="#fff0b0"
            />
            <path d="M92 10h8" stroke="#744528" />
          </g>
        )}
        {(['inlet', 'outlet'] as const).map((end, i) => (
          <g
            key={end}
            data-hose={end}
            transform={
              'translate(' + (i === 0 ? 51 : 150) + ' ' + y(p[end]) + ')'
            }
            style={{ touchAction: 'none', cursor: grip ? 'grab' : undefined }}
            onPointerDown={(e) => grip?.start(end, e)}
            onPointerMove={grip?.move}
            onPointerUp={grip?.end}
            onPointerCancel={grip?.cancel}
          >
            <rect x="-24" y="-25" width="48" height="50" fill="transparent" />
            <rect
              x="-8"
              y="-8"
              width="16"
              height="13"
              rx="4"
              fill={i === 0 ? '#bf6551' : '#397491'}
              stroke="#fff1ba"
              strokeWidth="2"
            />
            <path
              d={i === 0 ? 'M-3 0l3 -4 3 4' : 'M-3 -3l3 4 3 -4'}
              fill="none"
              stroke="white"
              strokeWidth="2"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
export function SiphonPools({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = poolCopy(locale),
    [p, set] = useState(fresh),
    [saved, save] = useState<Pools[]>([]),
    [running, run] = useState(false),
    [hint, say] = useState<'start' | 'dry' | 'high' | 'miss'>('start');
  const drag = useRef<{
      end: End;
      base: Pools;
      id: number;
      y: number;
      scale: number;
    } | null>(null),
    first = useRef<HTMLButtonElement>(null),
    again = useRef<HTMLButtonElement>(null);
  const round = saved.length,
    done = round === 2,
    ready = Math.abs(p.receiver - target(round)) < 0.035;
  useLayoutEffect(() => {
    (done ? again : first).current?.focus({ preventScroll: true });
  }, [round, done]);
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => {
      const q = flow(p, 0.4);
      if (q === p) {
        run(false);
        say(!p.primed ? 'dry' : 'high');
      } else set(q);
    }, 100);
    return () => window.clearTimeout(t);
  }, [running, p]);
  function change(end: End, h: number) {
    run(false);
    set(hose(p, end, h));
    say('start');
  }
  function fill() {
    run(false);
    const q = prime(p);
    set(q);
    say(q.primed ? 'start' : 'dry');
  }
  function start() {
    if (running) {
      run(false);
      return;
    }
    if (!p.primed) {
      say('dry');
      return;
    }
    if (p.source <= Math.max(p.outlet, p.receiver)) {
      say('high');
      return;
    }
    say('start');
    run(true);
  }
  function reset() {
    run(false);
    set(fresh());
    say('start');
  }
  function moor() {
    if (!ready) {
      say('miss');
      return;
    }
    save([...saved, p]);
    reset();
  }
  return (
    <section
      className="nessa"
      lang={locale}
      data-siphon-pools=""
      data-stage={round}
      data-running={running}
      style={{ backgroundImage: 'url(' + art + ')' }}
      onTouchEnd={(e) => {
        const b =
            e.target instanceof Element ? e.target.closest('button') : null,
          t = e.changedTouches[0];
        if (
          !b ||
          !t ||
          e.touches.length ||
          !b.contains(document.elementFromPoint(t.clientX, t.clientY))
        )
          return;
        e.preventDefault();
        b.click();
      }}
    >
      <header>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-nessa-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      <div className={'nessa-stage ' + (done ? 'both' : '')}>
        {done ? (
          saved.map((v, i) => <Basin key={i} p={v} round={i} />)
        ) : (
          <Basin
            p={p}
            round={round}
            running={running}
            grip={{
              dip: fill,
              pause: () => run(false),
              start: (end, e) => {
                if (!e.isPrimary || e.button !== 0) return;
                const svg = e.currentTarget.ownerSVGElement;
                if (!svg) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                run(false);
                drag.current = {
                  end,
                  base: p,
                  id: e.pointerId,
                  y: e.clientY,
                  scale: svg.getBoundingClientRect().height / 166,
                };
              },
              move: (e) => {
                const d = drag.current;
                if (d && e.pointerId === d.id)
                  set((prev) =>
                    hose(
                      prev,
                      d.end,
                      d.base[d.end] + (d.y - e.clientY) / (12 * d.scale),
                    ),
                  );
              },
              end: () => {
                drag.current = null;
              },
              cancel: () => {
                if (drag.current) set(drag.current.base);
                drag.current = null;
              },
            }}
          />
        )}
      </div>
      <footer>
        {!done && (
          <>
            <div className="nessa-ends">
              {(['inlet', 'outlet'] as const).map((end, i) => (
                <div key={end}>
                  <span aria-hidden="true">{i === 0 ? '🔴' : '🔵'}</span>
                  {[-1, 1].map((delta) => (
                    <button
                      key={delta}
                      aria-label={(delta < 0 ? c.down : c.up) + ' · ' + c[end]}
                      data-shift={end + delta}
                      onClick={() => change(end, p[end] + delta)}
                    >
                      {delta < 0 ? '↓' : '↑'}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <button
              ref={first}
              data-prime=""
              aria-label={c.prime}
              onClick={fill}
            >
              💧 ⤓
            </button>
            <button
              data-flow=""
              aria-label={c.open}
              aria-pressed={running}
              onClick={start}
            >
              {running ? '✋' : '🌊 ▶'}
            </button>
            <button data-moor="" aria-label={c.dock} onClick={moor}>
              {ready ? '✨' : '⚓'} ⛵
            </button>
            <button data-reset="" aria-label={c.reset} onClick={reset}>
              ↺
            </button>
          </>
        )}
        <p role="status">{done ? c.end : ready ? c.ready : c[hint]}</p>
        {done && (
          <button
            ref={again}
            data-nessa-replay=""
            aria-label={c.again}
            onClick={() => {
              save([]);
              reset();
            }}
          >
            ↻
          </button>
        )}
      </footer>
    </section>
  );
}
