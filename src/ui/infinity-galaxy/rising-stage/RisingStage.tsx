import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  fit,
  height,
  push,
  resting,
  type StageLift,
  type Barrel,
} from './hydraulics';
import { stageCopy } from './copy';
import art from './theatre.webp';
import './stage.css';
const goals = [
  [2.5, 3],
  [1.5, 2],
] as const;
function Theatre({
  lift,
  round,
  bow = false,
  handle,
}: {
  lift: StageLift;
  round: number;
  bow?: boolean;
  handle?: {
    start: (e: PointerEvent<SVGGElement>) => void;
    move: (e: PointerEvent<SVGGElement>) => void;
    end: (e: PointerEvent<SVGGElement>) => void;
    cancel: (e: PointerEvent<SVGGElement>) => void;
  };
}) {
  const input = 15 + lift.stroke * 2,
    platform = 27 - height(lift) * 4,
    w = 3.4 * Math.sqrt(lift.area),
    [low, high] = goals[round === 0 ? 0 : 1];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 38"
      data-stroke={lift.stroke}
      data-area={lift.area}
    >
      <image
        href={art}
        width="64"
        height="38"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect
        x="21"
        y="1"
        width="42"
        height="36"
        rx="2"
        fill="#705137"
        stroke="#dcac65"
        strokeWidth=".45"
      />
      <rect x="22" y="2" width="40" height="34" rx="1.5" fill="#efe1bd" />
      <path
        d="M29 30V33Q29 35 31 35H52Q54 35 54 33V30"
        stroke="#686653"
        strokeWidth="1.6"
        fill="none"
      />
      <path
        d="M29 30V33Q29 35 31 35H52Q54 35 54 33V30"
        stroke="#58adbe"
        strokeWidth=".95"
        fill="none"
      />
      <rect
        x="26.8"
        y="12"
        width="4.4"
        height="19"
        rx=".4"
        fill="#c6deda"
        stroke="#547879"
        strokeWidth=".4"
      />
      <rect x="27" y={input} width="4" height={31 - input} fill="#60b6c8" />
      <rect
        x={54 - w / 2}
        y="8"
        width={w}
        height="23"
        rx=".5"
        fill="#c6deda"
        stroke="#547879"
        strokeWidth=".4"
      />
      <rect
        x={54 - w / 2 + 0.18}
        y={platform}
        width={w - 0.36}
        height={31 - platform}
        fill="#60b6c8"
      />
      <rect
        x="45"
        y={27 - high * 4 - 0.32}
        width="17"
        height={(high - low) * 4 + 0.64}
        fill="#e7b549"
        opacity=".8"
      />
      <path d={`M44.6 ${27 - low * 4}l2 -.9v1.8Z`} fill="#885320" />
      <g>
        <rect
          x={54 - w / 2}
          y={platform}
          width={w}
          height=".8"
          fill="#494f4d"
        />
        <rect
          x="49"
          y={platform - 1}
          width="10"
          height="1"
          rx=".4"
          fill="#994e40"
        />
        <text
          x="54"
          y={platform - 1.1}
          textAnchor="middle"
          fontSize="5.8"
          transform={bow ? `rotate(12 54 ${platform - 1.1})` : undefined}
        >
          {round ? '🐋' : '🐦'}
        </text>
      </g>
      <g
        data-handle=""
        style={{ touchAction: 'none', cursor: 'grab' }}
        onPointerDown={handle?.start}
        onPointerMove={handle?.move}
        onPointerUp={handle?.end}
        onPointerCancel={handle?.cancel}
      >
        <rect x="24" y={input - 8} width="10" height="11" fill="transparent" />
        <rect x="28.4" y={input - 5} width="1.2" height="5" fill="#ae7945" />
        <rect x="26.9" y={input - 0.5} width="4.2" height=".9" fill="#545651" />
        <rect
          x="25.6"
          y={input - 6.1}
          width="6.8"
          height="2"
          rx="1"
          fill="#ce9155"
          stroke="#805933"
          strokeWidth=".4"
        />
      </g>
      <text x="38.5" y="6" textAnchor="middle" fontSize="3.3">
        {bow ? '👏' : '🎭'}
      </text>
      {bow && (
        <path d="M22 2H30Q29 8 22 10Z M62 2H57Q58 8 62 10Z" fill="#b3594e" />
      )}
    </svg>
  );
}
export function RisingStage({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = stageCopy(locale),
    [lift, set] = useState(() => resting()),
    [saved, save] = useState<StageLift[]>([]),
    [hint, say] = useState<'start' | 'miss' | 'stuck' | 'lower'>('start');
  const first = useRef<HTMLButtonElement>(null),
    again = useRef<HTMLButtonElement>(null),
    drag = useRef<{ id: number; y: number; base: StageLift } | null>(null);
  const round = saved.length,
    done = round === 2,
    load = round ? 5 : 2,
    [low, high] = goals[round === 0 ? 0 : 1],
    ready = height(lift) >= low && height(lift) <= high;
  useLayoutEffect(() => {
    (done ? again : first).current?.focus({ preventScroll: true });
  }, [done, round]);
  function apply(base: StageLift, delta: number) {
    set(push(base, delta, 2, load));
    say(delta > 0 && 2 * base.area < load ? 'stuck' : 'start');
  }
  function swap(area: Barrel) {
    set(fit(lift, area));
    say(lift.stroke ? 'lower' : 'start');
  }
  function show() {
    if (!ready) {
      say('miss');
      return;
    }
    save([...saved, lift]);
    set(resting());
    say('start');
  }
  function yOf(e: PointerEvent<SVGGElement>) {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return 0;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM()?.inverse()).y;
  }
  function slide(e: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (d?.id === e.pointerId)
      apply(d.base, Math.round((yOf(e) - d.y) * 2) / 4);
  }
  return (
    <section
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
      className="tilda"
      lang={locale}
      data-rising-stage=""
      data-stage={round}
    >
      <header>
        <h2>{c.title}</h2>
        <button data-tilda-home="" aria-label={c.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      {done ? (
        <div className="tilda-bows">
          {saved.map((v, i) => (
            <Theatre key={i} lift={v} round={i} bow />
          ))}
        </div>
      ) : (
        <>
          <Theatre
            lift={lift}
            round={round}
            handle={{
              start: (e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { id: e.pointerId, y: yOf(e), base: lift };
              },
              move: slide,
              end: (e) => {
                if (drag.current?.id === e.pointerId) {
                  slide(e);
                  drag.current = null;
                }
              },
              cancel: (e) => {
                if (drag.current?.id === e.pointerId) {
                  set(drag.current.base);
                  drag.current = null;
                }
              },
            }}
          />
          <div className="tilda-controls">
            {([1, 2, 3] as const).map((a) => (
              <button
                key={a}
                data-fit={a}
                aria-label={c.width + ' ' + a}
                aria-pressed={a === lift.area}
                onClick={() => swap(a)}
              >
                <span
                  className="tilda-barrel"
                  style={{ width: 9 * Math.sqrt(a) }}
                />
              </button>
            ))}
            <button
              ref={first}
              data-push=""
              aria-label={c.down}
              onClick={() => apply(lift, 0.5)}
            >
              ✋↓
            </button>
            <button
              data-pull=""
              aria-label={c.up}
              onClick={() => apply(lift, -0.5)}
            >
              ✋↑
            </button>
            <button data-show="" aria-label={c.show} onClick={show}>
              🎭{ready ? ' ✓' : ''}
            </button>
          </div>
        </>
      )}
      <p role="status">
        {done ? c.end : ready && hint === 'start' ? c.ready : c[hint]}
      </p>
      {done && (
        <button
          ref={again}
          data-tilda-replay=""
          aria-label={c.again}
          onClick={() => {
            save([]);
            set(resting());
            say('start');
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
