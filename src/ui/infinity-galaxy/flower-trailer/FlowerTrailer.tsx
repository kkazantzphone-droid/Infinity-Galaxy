import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { axle } from './tow';
import { bays, docked, fresh, lastPose, step, type Trip } from './lane';
import { trailerCopy } from './copy';
import art from './lane.webp';
import courtyard from './courtyard.webp';
import cart from './elva-cart.webp';
import wagon from './wagon.webp';
import hibiscus from './hibiscus.webp';
import violets from './violets.webp';
import './trailer.css';
const deg = (a: number) => (a * 180) / Math.PI;
function Lane({
  trip,
  round,
  steer,
  planted = false,
  showTracks = false,
}: {
  trip: Trip;
  round: number;
  steer: number;
  planted?: boolean;
  showTracks?: boolean;
}) {
  const p = lastPose(trip),
    a = axle(p),
    b = bays[round === 0 ? 0 : 1],
    flower = round ? violets : hibiscus,
    species = round ? 'violets' : 'hibiscus';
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
      viewBox={planted ? '6 6 22 14' : '0 4 32 19'}
      data-rig={trip.poses.length}
      data-angle={p.trailer.toFixed(3)}
      data-elva-tracks-shown={showTracks}
    >
      <image
        href={courtyard}
        x="0"
        y="4"
        width="32"
        height="19"
        preserveAspectRatio="none"
      />
      <g
        data-elva-bay=""
        transform={`translate(${b.x} ${b.y}) rotate(${deg(b.angle)})`}
      >
        <rect
          x="-2.1"
          y="-1.45"
          width="4.2"
          height="2.9"
          rx=".45"
          fill="#ddedbd"
          fillOpacity=".78"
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
          r=".29"
          fill="#632c68"
          stroke="#fff1cd"
          strokeWidth=".13"
          paintOrder="stroke"
        />
      ))}
      <polyline
        points={tracks(true)}
        fill="none"
        data-elva-track="cart"
        stroke="#704622"
        strokeDasharray=".35 .28"
        strokeLinecap="round"
        strokeWidth={showTracks ? '.32' : '.24'}
      />
      <polyline
        points={tracks(false)}
        fill="none"
        data-elva-track="trailer"
        stroke="#762956"
        strokeWidth={showTracks ? '.29' : '.23'}
      />
      <path
        d={`M${a.x} ${a.y}L${p.x} ${p.y}`}
        stroke="#816548"
        strokeWidth=".4"
        data-elva-hitch=""
        opacity={showTracks ? 0.18 : 1}
      />
      <g
        data-elva-wagon=""
        opacity={showTracks ? 0.16 : 1}
        transform={`translate(${a.x} ${a.y}) rotate(${deg(p.trailer)})`}
      >
        <rect x="-1" y="-1.4" width="1.8" height="2.8" rx=".3" fill="#4a423b" />
        <image
          href={wagon}
          x="-1.78"
          y="-1.18"
          width="3.56"
          height="2.36"
          preserveAspectRatio="none"
        />
        {!planted && (
          <image
            data-elva-cargo={species}
            href={flower}
            x="-1.32"
            y="-1.36"
            width="2.64"
            height="2.64"
          />
        )}
      </g>
      <g
        data-elva-cart=""
        opacity={showTracks ? 0.16 : 1}
        transform={`translate(${p.x} ${p.y}) rotate(${deg(p.heading)})`}
      >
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
        <image
          href={cart}
          x="-1.15"
          y="-2.7"
          width="5.05"
          height="3.85"
          preserveAspectRatio="none"
        />
      </g>
      {planted ? (
        <image
          data-elva-planted={species}
          href={flower}
          x={b.x - 5.8}
          y={b.y + (round ? 0.45 : -4.25)}
          width="3.9"
          height="3.9"
        />
      ) : (
        <ellipse
          data-elva-soil=""
          cx={b.x - 3.85}
          cy={b.y + (round ? 2.45 : -2.3)}
          rx="1.45"
          ry="1.05"
          fill="#795438"
          stroke="#ad8053"
          strokeWidth=".25"
        />
      )}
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
    [showTracks, toggleTracks] = useState(false),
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
            <Lane
              key={i}
              trip={t}
              round={i}
              steer={0}
              planted
              showTracks={showTracks}
            />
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
        <div className="elva-finale">
          <StoryButton
            data-elva-traces=""
            aria-pressed={showTracks}
            press={() => toggleTracks(!showTracks)}
          >
            <span aria-hidden="true" className="elva-track-icon" />
            {showTracks ? c.showCart : c.showTracks}
          </StoryButton>
          <button
            ref={again}
            data-elva-replay=""
            aria-label={c.again}
            onClick={() => {
              save([]);
              toggleTracks(false);
              reset();
            }}
          >
            ↻
          </button>
        </div>
      )}
    </section>
  );
}
