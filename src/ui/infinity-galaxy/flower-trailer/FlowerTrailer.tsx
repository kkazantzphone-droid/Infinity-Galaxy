import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { axle } from './tow';
import { bays, docked, fresh, lastPose, step, type Trip } from './lane';
import { trailerCopy } from './copy';
import art from './lane.webp';
import './trailer.css';
const deg = (a: number) => (a * 180) / Math.PI;
function Lane({
  trip,
  round,
  steer,
  planted = false,
}: {
  trip: Trip;
  round: number;
  steer: number;
  planted?: boolean;
}) {
  const p = lastPose(trip),
    a = axle(p),
    b = bays[round === 0 ? 0 : 1],
    flower = round ? '🪻' : '🌺';
  const preview = [];
  let predicted: Trip = { poses: [p], reverse: false };
  if (!planted)
    for (let i = 0; i < 5; i++) {
      const next = step(predicted, steer, -1);
      if (next === predicted) break;
      predicted = next;
      preview.push(axle(lastPose(next)));
    }
  const tracks = (tow: boolean) =>
    trip.poses
      .map((q) => {
        const v = tow ? q : axle(q);
        return v.x.toFixed(2) + ',' + v.y.toFixed(2);
      })
      .join(' ');
  return (
    <svg
      aria-hidden="true"
      viewBox="0 4 32 19"
      data-rig={trip.poses.length}
      data-angle={p.trailer.toFixed(3)}
    >
      <image
        href={art}
        x="0"
        y="2"
        width="32"
        height="23"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect
        x="1"
        y="5"
        width="30"
        height="17"
        rx="3"
        fill="#f3deb9"
        stroke="#ad8b65"
        strokeWidth=".2"
      />
      <path
        d="M2 7Q5 4 9 6L10 8L7 9L3 9Z M2 18Q6 16 9 18L9 21L3 21Z"
        fill="#98a873"
      />
      <text x="4" y={round ? 20 : 9} fontSize="3.3">
        {round ? '🌿' : '🥖'}
      </text>
      <g transform={`translate(${b.x} ${b.y}) rotate(${deg(b.angle)})`}>
        <rect
          x="-2.1"
          y="-1.45"
          width="4.2"
          height="2.9"
          rx=".45"
          fill="#c6d8a2"
          stroke="#536437"
          strokeWidth=".2"
          strokeDasharray=".5 .3"
        />
        <path
          d="M-1 0H1M0 -.6L1 0L0 .6"
          stroke="#536437"
          fill="none"
          strokeWidth=".23"
        />
      </g>
      {preview.map((q, i) => (
        <circle
          key={i}
          cx={q.x}
          cy={q.y}
          r=".18"
          fill="#795887"
          opacity={1 - i * 0.11}
        />
      ))}
      <polyline
        points={tracks(true)}
        fill="none"
        stroke="#b48b55"
        strokeDasharray=".35 .22"
        strokeWidth=".21"
      />
      <polyline
        points={tracks(false)}
        fill="none"
        stroke="#965681"
        strokeWidth=".2"
      />
      <path
        d={`M${a.x} ${a.y}L${p.x} ${p.y}`}
        stroke="#816548"
        strokeWidth=".4"
      />
      <g transform={`translate(${a.x} ${a.y}) rotate(${deg(p.trailer)})`}>
        <rect x="-1" y="-1.4" width="1.8" height="2.8" rx=".3" fill="#4a423b" />
        <rect
          x="-1.7"
          y="-1.13"
          width="3.5"
          height="2.26"
          rx=".24"
          fill="#be915d"
          stroke="#654c34"
          strokeWidth=".18"
        />
        {!planted && (
          <text x="0" y=".72" fontSize="1.8" textAnchor="middle">
            {flower}
          </text>
        )}
      </g>
      <g transform={`translate(${p.x} ${p.y}) rotate(${deg(p.heading)})`}>
        <rect
          x="-.7"
          y="-1.48"
          width="1.3"
          height="2.96"
          rx=".3"
          fill="#4a423b"
        />
        {[-1.12, 1.12].map((y) => (
          <rect
            key={y}
            x="2.25"
            y={y - 0.29}
            width="1.5"
            height=".58"
            rx=".22"
            fill="#4a423b"
            transform={`rotate(${deg(steer)} 3 ${y})`}
          />
        ))}
        <rect
          x="-.7"
          y="-1.09"
          width="3.95"
          height="2.18"
          rx=".5"
          fill="#628975"
          stroke="#374d42"
          strokeWidth=".19"
        />
        <text x="-.4" y=".72" fontSize="1.8">
          🫏
        </text>
        <path
          d="M2 -.52L2.65 0L2 .52"
          stroke="ivory"
          fill="none"
          strokeWidth=".23"
        />
      </g>
      <text
        x={b.x - 4}
        y={b.y + (round ? 2 : -1.6)}
        fontSize={planted ? '2.6' : '1.5'}
      >
        {planted ? flower : '🪴'}
      </text>
    </svg>
  );
}
export function FlowerTrailer({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = trailerCopy(locale),
    [trip, drive] = useState(fresh),
    [steer, turn] = useState(0),
    [saved, save] = useState<Trip[]>([]),
    [hint, say] = useState<'start' | 'miss' | 'blocked'>('start');
  const first = useRef<HTMLButtonElement>(null),
    again = useRef<HTMLButtonElement>(null),
    round = saved.length,
    done = round === 2,
    ready = docked(trip, round);
  useLayoutEffect(() => {
    (done ? again : first).current?.focus({ preventScroll: true });
  }, [done, round]);
  function reset() {
    drive(fresh());
    turn(0);
    say('start');
  }
  function go(d: number) {
    const t = step(trip, steer, d);
    drive(t);
    say(t === trip ? 'blocked' : 'start');
  }
  function unload() {
    if (!ready) {
      say('miss');
      return;
    }
    save([...saved, trip]);
    reset();
  }
  return (
    <section
      className="elva"
      lang={locale}
      data-flower-trailer=""
      data-stage={round}
    >
      <header>
        <span className="elva-portrait">
          <img alt="" src={art} />
        </span>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-elva-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {done ? (
        <div className="elva-views">
          {saved.map((t, i) => (
            <Lane key={i} trip={t} round={i} steer={0} planted />
          ))}
        </div>
      ) : (
        <>
          <Lane trip={trip} round={round} steer={steer} />
          <div className="elva-controls">
            <button
              ref={first}
              data-left=""
              aria-label={c.left}
              onClick={() => turn(Math.max(-0.5, steer - 0.25))}
            >
              ↶
            </button>
            <input
              aria-label={c.wheel}
              type="range"
              min="-.5"
              max=".5"
              step=".25"
              value={steer}
              onChange={(e) => turn(Number(e.target.value))}
            />
            <button
              data-right=""
              aria-label={c.right}
              onClick={() => turn(Math.min(0.5, steer + 0.25))}
            >
              ↷
            </button>
          </div>
          <div className="elva-controls">
            <button data-reverse="" aria-label={c.back} onClick={() => go(-1)}>
              ◀ 🛞
            </button>
            <button data-ahead="" aria-label={c.forward} onClick={() => go(1)}>
              🛞 ▶
            </button>
            <button data-unload="" aria-label={c.unload} onClick={unload}>
              {round ? '🪻' : '🌺'}
              {ready ? ' ✓' : ''}
            </button>
            <button data-reset="" aria-label={c.reset} onClick={reset}>
              ↺
            </button>
          </div>
        </>
      )}
      <p role="status">{done ? c.end : ready ? c.ready : c[hint]}</p>
      {done && (
        <button
          ref={again}
          data-elva-replay=""
          aria-label={c.again}
          onClick={() => {
            save([]);
            reset();
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
