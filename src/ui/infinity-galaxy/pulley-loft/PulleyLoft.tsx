import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { thread, haul, travel, effort, pawForce, type Hoist } from './hoist';
import { loftCopy } from './copy';
import art from './loft.webp';
import './loft.css';
const fresh = (round: number): Hoist => ({
  load: round === 0 ? 6 : 8,
  strands: 1,
  line: 0,
});
const goal = (round: number) => (round === 0 ? 2 : 3);
const fall = (height: number) => 156 - height * 30;
function Wheel({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r="8"
        fill="#b68e49"
        stroke="#67472d"
        strokeWidth="2"
      />
      <circle cx={x} cy={y} r="3" fill="#493923" />
    </g>
  );
}
function Rig({
  rig,
  round,
  grip,
}: {
  rig: Hoist;
  round: number;
  grip?: {
    start: (e: PointerEvent<SVGGElement>) => void;
    move: (e: PointerEvent<SVGGElement>) => void;
    end: () => void;
    cancel: () => void;
  };
}) {
  const low = fall(travel(rig)),
    target = fall(goal(round)),
    n = rig.strands;
  const start = n === 4 ? 62 : 86,
    handle = n === 1 ? start + 16 : start + n * 16;
  const wheels =
    n === 1 ? [] : Array.from({ length: n / 2 }, (_, i) => start + i * 32 + 8);
  const path =
    n === 1
      ? `M${start} ${low}V24a8 8 0 0 1 16 0V115`
      : `M${start} 16` +
        wheels.map(() => `V${low}a8 8 0 0 0 16 0V24a8 8 0 0 1 16 0`).join('') +
        'V115';
  return (
    <svg
      viewBox="0 0 190 205"
      data-rig={n}
      data-line={rig.line}
      aria-hidden="true"
    >
      <rect x="45" y="12" width="109" height="9" rx="4" fill="#a87b4f" />
      <path d={`M5 ${target + 25}h42v8H5`} fill="#e1ae6e" />
      {!grip && (
        <g data-lit-lantern="">
          <circle
            cx="23"
            cy={target + 12}
            r="23"
            fill="#ffd367"
            opacity=".22"
          />
          <circle
            cx="23"
            cy={target + 12}
            r="14"
            fill="#ffc451"
            opacity=".55"
          />
        </g>
      )}
      <text x="12" y={target + 20} fontSize="21">
        {round === 0 ? '☾' : '★'}
      </text>
      <g data-coil="">
        <path d="M142 174h34" stroke="#996b47" strokeWidth="8" />
        {Array.from({ length: rig.line }, (_, i) => (
          <ellipse
            key={i}
            cx={143 + 2 * i}
            cy="174"
            rx="3"
            ry="7"
            stroke="#f1ca8a"
            fill="none"
            strokeWidth="1.5"
          />
        ))}
      </g>
      <rect x="52" y="184" width="80" height="9" rx="5" fill="#c98a66" />
      {n === 1 ? (
        <Wheel x={start + 8} y={24} />
      ) : (
        wheels.map((x) => (
          <g key={x}>
            <Wheel x={x} y={low} />
            <Wheel x={x + 16} y={24} />
            <path d={`M${x} ${low + 2}v12`} stroke="#dea96e" strokeWidth="4" />
          </g>
        ))
      )}
      <path d={path} fill="none" stroke="#f3d092" strokeWidth="4" />
      <path
        d={path}
        fill="none"
        stroke="#965f38"
        strokeDasharray="2 6"
        strokeDashoffset={-rig.line * 10}
        strokeWidth="2"
      />
      <g transform={'translate(0 ' + low + ')'}>
        <path
          d={n === 1 ? 'M86 0L64 13h54L86 0' : 'M61 12h60'}
          stroke="#d3a776"
          fill="none"
          strokeWidth="3"
        />
        <path
          d="M59 12h64l-7 16H67Z"
          fill="#bb7543"
          stroke="#f2bc77"
          strokeWidth="2"
        />
        <text x="91" y="24" fontSize="20" textAnchor="middle" fill="#ffeca8">
          {grip ? (round === 0 ? '☾' : '★★') : ''}
        </text>
      </g>
      <g
        data-knot=""
        style={{ touchAction: 'none', cursor: grip ? 'grab' : undefined }}
        onPointerDown={grip?.start}
        onPointerMove={grip?.move}
        onPointerUp={grip?.end}
        onPointerCancel={grip?.cancel}
      >
        <rect
          x={handle - 27}
          y="86"
          width="54"
          height="75"
          fill="transparent"
        />
        <path d={`M${handle} 106v24`} stroke="#f8d9a1" strokeWidth="7" />
        <circle
          cx={handle}
          cy="115"
          r="8"
          fill="#e9b569"
          stroke="#724e32"
          strokeWidth="2"
        />
        <text
          x={handle}
          y="153"
          fill="#fff3ba"
          textAnchor="middle"
          fontSize="21"
        >
          ↓
        </text>
      </g>
    </svg>
  );
}
export function PulleyLoft({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = loftCopy(locale),
    [saved, save] = useState<Hoist[]>([]),
    [rig, set] = useState(() => fresh(0)),
    [hint, say] = useState<'play' | 'heavy' | 'floor' | 'near'>('play'),
    drag = useRef<{ y: number; base: Hoist; pointer: number } | null>(null);
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null),
    round = saved.length,
    done = round === 2,
    ready = travel(rig) === goal(round);
  useLayoutEffect(() => {
    (done ? replay : first).current?.focus({ preventScroll: true });
  }, [round, done]);
  function pull(base: Hoist, delta: number) {
    set(haul(base, delta, 4));
    say(delta > 0 && effort(base) > pawForce ? 'heavy' : 'play');
  }
  function deliver() {
    if (!ready) {
      say('near');
      return;
    }
    save([...saved, rig]);
    set(fresh(round + 1));
    say('play');
  }
  return (
    <section
      className="fern"
      lang={locale}
      data-pulley-loft=""
      data-stage={round}
      data-hint={hint}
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
        <button aria-label={c.home} data-fern-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      <div className={'fern-stage ' + (done ? 'both' : '')}>
        {done ? (
          saved.map((v, i) => <Rig key={i} rig={v} round={i} />)
        ) : (
          <Rig
            rig={rig}
            round={round}
            grip={{
              start: (e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  base: rig,
                  y: e.clientY,
                  pointer: e.pointerId,
                };
              },
              move: (e) => {
                const d = drag.current;
                if (d && e.pointerId === d.pointer)
                  pull(d.base, Math.round((e.clientY - d.y) / 18));
              },
              end: () => {
                drag.current = null;
              },
              cancel: () => {
                if (drag.current) set(drag.current.base);
                drag.current = null;
                say('play');
              },
            }}
          />
        )}
      </div>
      <footer>
        {!done && (
          <>
            <div className="fern-rigging">
              {([1, 2, 4] as const).map((n) => (
                <button
                  ref={n === 1 ? first : undefined}
                  key={n}
                  aria-label={c.loops + ' ' + n}
                  aria-pressed={rig.strands === n}
                  data-strands={n}
                  onClick={() => {
                    set(thread(rig, n));
                    say(rig.line ? 'floor' : 'play');
                  }}
                >
                  <svg viewBox="0 0 42 32" aria-hidden="true">
                    <path d="M3 4H39" stroke="#ad8053" strokeWidth="4" />
                    <path
                      d={
                        n === 1
                          ? 'M21 5v20'
                          : n === 2
                            ? 'M14 5v15a6 6 0 0 0 12 0V5'
                            : 'M5 5v15a4 4 0 0 0 8 0V8a4 4 0 0 1 8 0v12a4 4 0 0 0 8 0V5'
                      }
                      stroke="#f8d69c"
                      strokeWidth="2.8"
                      fill="none"
                    />
                    <path d="M11 25h20l-3 5H14Z" fill="#ecaa61" />
                  </svg>
                </button>
              ))}
            </div>
            <button
              data-lower=""
              aria-label={c.lower}
              onClick={() => pull(rig, -2)}
            >
              🪢 ↑
            </button>
            <button
              data-haul=""
              aria-label={c.pull}
              onClick={() => pull(rig, 2)}
            >
              🪢 ↓
            </button>
            <button data-unload="" aria-label={c.give} onClick={deliver}>
              {ready ? '✨' : '🧺'} ➜ {round === 0 ? '☾' : '★'}
            </button>
          </>
        )}
        <p role="status">{done ? c.end : ready ? c.give : c[hint]}</p>
        {done && (
          <button
            data-fern-replay=""
            ref={replay}
            aria-label={c.again}
            onClick={() => {
              save([]);
              set(fresh(0));
              say('play');
            }}
          >
            ↻
          </button>
        )}
      </footer>
    </section>
  );
}
