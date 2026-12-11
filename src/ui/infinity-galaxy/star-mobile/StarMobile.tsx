import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { torque, weights, startingHooks, type Hooks } from './balance';
import { mobileCopy } from './copy';
import art from './nursery.webp';
import './mobile.css';
const places = [1, 2, 3, 4];
type Side = 0 | 1;
function Beam({
  stage,
  hooks,
  move,
}: {
  stage: number;
  hooks: Hooks;
  move?: (side: Side, distance: number) => void;
}) {
  const drag = useRef<{ side: Side; id: number; original: number } | null>(
    null,
  );
  const tilt = Math.max(-20, Math.min(20, torque(stage, hooks) * 4));
  return (
    <svg
      className="luma-beam"
      onPointerDown={(e) => {
        if (!move || drag.current || e.button !== 0) return;
        const id = (e.target as Element)
          .closest('[data-charm]')
          ?.getAttribute('data-charm');
        if (id !== '0' && id !== '1') return;
        const side = id === '0' ? 0 : 1;
        drag.current = { side, id: e.pointerId, original: hooks[side] };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const held = drag.current;
        if (!held || held.id !== e.pointerId || !move) return;
        const matrix = e.currentTarget.getScreenCTM();
        if (!matrix) return;
        const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          matrix.inverse(),
        );
        const distance =
          ((point.x - 150) * (held.side === 0 ? -1 : 1)) /
          (31 * Math.cos((tilt * Math.PI) / 180));
        move(held.side, Math.max(1, Math.min(4, Math.round(distance))));
      }}
      onPointerUp={(e) => {
        if (drag.current?.id === e.pointerId) drag.current = null;
      }}
      onLostPointerCapture={(e) => {
        const held = drag.current;
        if (held && held.id === e.pointerId) {
          move?.(held.side, held.original);
          drag.current = null;
        }
      }}
      onPointerCancel={(e) => {
        const held = drag.current;
        if (held && held.id === e.pointerId) {
          move?.(held.side, held.original);
          drag.current = null;
        }
      }}
      viewBox="0 0 300 145"
      aria-hidden="true"
      data-hooks={hooks.join('-')}
    >
      <path d="M150 0V43" stroke="#fff1b6" strokeWidth="3" />
      <g transform={`rotate(${tilt} 150 43)`}>
        <rect
          x="14"
          y="39"
          width="272"
          height="9"
          rx="4"
          fill="#d99953"
          stroke="#61381c"
          strokeWidth="2"
        />
        {([-1, 1] as const).flatMap((sign) =>
          places.map((i) => (
            <circle
              key={sign * i}
              cx={150 + sign * i * 31}
              cy="43"
              r="2"
              fill="#5c351e"
            />
          )),
        )}
        {([0, 1] as const).map((side) => {
          const dist = hooks[side];
          const x = 150 + (side === 0 ? -1 : 1) * dist * 31;
          const mass = weights(stage)[side];
          return (
            <g
              data-charm={side}
              key={side}
              transform={`translate(${x} 43) rotate(${-tilt})`}
            >
              <rect x="-20" y="0" width="40" height="51" fill="transparent" />
              <path d="M0 0V29" stroke="#ffdfa1" strokeWidth="2" />
              {Array.from({ length: mass }, (_, i) => (
                <g
                  key={i}
                  transform={`translate(${(i - (mass - 1) / 2) * 16} 36)`}
                >
                  <path
                    d={
                      side === 0
                        ? 'M4 -10 A10 10 0 1 0 9 7 A10 10 0 0 1 4 -10Z'
                        : 'M0 -10 L3 -3 10 -2 5 3 6 10 0 6 -6 10 -5 3 -10 -2 -3 -3Z'
                    }
                    fill={side === 0 ? '#ffd06c' : '#f4edb9'}
                    stroke="#855632"
                    strokeWidth="1.5"
                  />
                </g>
              ))}
            </g>
          );
        })}
        <circle cx="150" cy="43" r="5" fill="#ffebaa" />
      </g>
    </svg>
  );
}
export function StarMobile({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = mobileCopy(locale);
  const [saved, save] = useState<readonly Hooks[]>([]);
  const [hooks, set] = useState<Hooks>(startingHooks);
  const [hint, warn] = useState(false);
  const stage = saved.length;
  const done = stage === 2;
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    (stage === 2 ? replay : first).current?.focus({ preventScroll: true });
  }, [stage]);
  function move(side: Side, distance: number) {
    set((previous) =>
      side === 0 ? [distance, previous[1]] : [previous[0], distance],
    );
    warn(false);
  }
  function hang() {
    if (torque(stage, hooks) !== 0) {
      warn(true);
      return;
    }
    save([...saved, hooks]);
    set(startingHooks);
    warn(false);
  }
  return (
    <section
      onTouchEnd={(event) => {
        const button =
          event.target instanceof Element
            ? event.target.closest('button')
            : null;
        const touch = event.changedTouches[0];
        if (
          !button ||
          !touch ||
          event.touches.length ||
          !button.contains(
            document.elementFromPoint(touch.clientX, touch.clientY),
          )
        )
          return;
        event.preventDefault();
        button.click();
      }}
      className="luma"
      data-star-mobile=""
      lang={locale}
      data-stage={stage}
      style={{ backgroundImage: `url(${art})` }}
    >
      <header>
        <h2>{c.title}</h2>
        <button aria-label={c.home} onClick={onHome} data-luma-home="">
          🗺️
        </button>
      </header>
      {done ? (
        <>
          <div className="luma-ending">
            {saved.map((pair, i) => (
              <Beam key={i} stage={i} hooks={pair} />
            ))}
          </div>
          <p>{c.end}</p>
          <button
            ref={replay}
            aria-label={c.again}
            data-luma-replay=""
            onClick={() => {
              save([]);
              set(startingHooks);
              warn(false);
            }}
          >
            ↻
          </button>
        </>
      ) : (
        <>
          <div className="luma-stage">
            <Beam stage={stage} hooks={hooks} move={move} />
          </div>
          <div className="luma-controls">
            {([0, 1] as const).map((side) => (
              <div
                key={side}
                role="group"
                aria-label={side === 0 ? c.moon : c.star}
              >
                <b aria-hidden="true">{side === 0 ? '🌙' : '🌟'}</b>
                {(side === 0 ? [4, 3, 2, 1] : places).map((d, i) => (
                  <button
                    key={d}
                    ref={side === 0 && i === 0 ? first : undefined}
                    data-hook={side + '-' + d}
                    aria-label={(side === 0 ? c.moon : c.star) + ' ' + d}
                    aria-pressed={hooks[side] === d}
                    onClick={() => move(side, d)}
                  >
                    {'•'.repeat(d)}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <p role="status">{hint ? c.tilt : c.move}</p>
          <button data-luma-hang="" aria-label={c.hang} onClick={hang}>
            {torque(stage, hooks) === 0 ? '⚖️' : '🪝'} ➜ 🪺
          </button>
        </>
      )}
    </section>
  );
}
