import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { meetsMarker, shadowTip, type Point } from './dial';
import { picnicCopy } from './copy';
import art from './picnic.webp';
import './picnic.css';

type Visit = {
  readonly mark: Point;
  readonly height: number;
  readonly hour: number;
};
const xy = (p: Point) => ({ x: 110 + p.east * 34, y: 128 - p.north * 28 });
function face(hour: number, height: number) {
  const tip = shadowTip(hour, height);
  if (!tip)
    throw new RangeError(
      'The picnic dial requires daylight and an upright peg.',
    );
  return tip;
}
function Dial({
  hour,
  height,
  mark,
  guest,
  ring,
  setMark,
}: {
  hour: number;
  height: number;
  mark: Point | null;
  guest: number;
  ring: boolean;
  setMark?: ((p: Point | null) => void) | undefined;
}) {
  const pointer = useRef<{ id: number; start: Point | null } | null>(null);
  const tip = xy(face(hour, height)),
    stone = mark ? xy(mark) : { x: 186, y: 154 };
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    setMark?.({
      east: (Math.max(8, Math.min(212, p.x)) - 110) / 34,
      north: (128 - Math.max(58, Math.min(160, p.y))) / 28,
    });
  }
  return (
    <svg
      viewBox="0 0 220 176"
      className="una-dial"
      data-height={height}
      data-hour={hour}
      data-mark={mark ? mark.east.toFixed(2) + ',' + mark.north.toFixed(2) : ''}
      data-ringing={ring}
      aria-hidden="true"
      onPointerDown={(e) => {
        if (!setMark || !e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = { id: e.pointerId, start: mark };
        point(e);
      }}
      onPointerMove={(e) => {
        if (pointer.current?.id === e.pointerId) point(e);
      }}
      onPointerUp={(e) => {
        if (pointer.current?.id === e.pointerId) {
          point(e);
          pointer.current = null;
        }
      }}
      onPointerCancel={() => {
        if (pointer.current) setMark?.(pointer.current.start);
        pointer.current = null;
      }}
    >
      <rect
        x="2"
        y="2"
        width="216"
        height="172"
        rx="19"
        fill="#204b45"
        opacity=".92"
      />
      <path
        d="M25 42Q106 -4 196 42"
        stroke="#a9cfbc"
        fill="none"
        strokeDasharray="3 4"
      />
      <g
        transform={
          'translate(' + (110 - 26 * hour) + ' ' + (17 + hour * hour * 2) + ')'
        }
      >
        <circle r="10" fill="#ffca59" />
        <circle r="14" stroke="#ffe29a" fill="none" strokeDasharray="3 4" />
      </g>
      <ellipse
        cx="110"
        cy="111"
        rx="105"
        ry="56"
        fill="#d9b677"
        stroke="#8c6941"
        strokeWidth="4"
      />
      <path
        d={'M110 128 L' + tip.x + ' ' + tip.y}
        stroke="#50483e"
        strokeLinecap="round"
        strokeWidth="8"
      />
      <circle
        data-tip=""
        cx={tip.x}
        cy={tip.y}
        r="5"
        fill="#403931"
        stroke="#fff1ba"
        strokeDasharray="2 2"
      />
      <path
        d={'M110 128l-4 -' + height * 23}
        stroke="#a2582f"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g transform={'translate(' + stone.x + ' ' + stone.y + ')'}>
        <ellipse
          rx="11"
          ry="7"
          fill={guest === 0 ? '#ab5d59' : '#437997'}
          stroke="#ffdfa1"
          strokeWidth="2"
        />
        <text textAnchor="middle" y="4" fill="white" fontSize="12">
          {guest === 0 ? '❀' : '✦'}
        </text>
      </g>
      <text x="12" y="67" fontSize="21">
        {guest === 0 ? '🐇' : '🐦'}
      </text>
      <text x="166" y="66" fontSize="19">
        {ring ? '🔔✨' : guest === 0 ? '☀ ↗' : '☀ ↘'}
      </text>
    </svg>
  );
}
export function SundialPicnic({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = picnicCopy(locale),
    [hour, time] = useState(0),
    [height, peg] = useState(1),
    [mark, stone] = useState<Point | null>(null),
    [visits, save] = useState<Visit[]>([]),
    [playing, run] = useState(false),
    [miss, warn] = useState(false),
    [arrived, welcome] = useState(false);
  const done = visits.length === 2,
    guest = visits.length;
  const sun = useRef<HTMLInputElement>(null),
    replay = useRef<HTMLButtonElement>(null),
    next = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    (done ? replay : arrived ? next : sun).current?.focus({
      preventScroll: true,
    });
  }, [done, guest, arrived]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (
        !done &&
        mark &&
        (guest === 0 ? hour <= -2 : hour >= 2) &&
        meetsMarker(face(hour, height), mark, 0.22)
      ) {
        run(false);
        welcome(true);
        warn(false);
        return;
      }
      if (hour >= 3) {
        run(false);
        warn(!done);
      } else time(hour + 0.5);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [playing, done, mark, guest, hour, height, visits]);
  function continuePicnic() {
    if (!mark || !arrived) return;
    save([...visits, { mark, height, hour }]);
    welcome(false);
    stone(null);
    time(0);
    peg(1);
    warn(false);
  }
  function place(p: Point | null) {
    stone(p);
    warn(false);
  }
  function play() {
    if (!done && !mark) {
      warn(true);
      return;
    }
    time(-3);
    run(true);
    warn(false);
  }
  return (
    <section
      className="una"
      lang={locale}
      data-sundial-picnic=""
      data-stage={guest}
      data-playing={playing}
      style={{ backgroundImage: 'url(' + art + ')' }}
      onTouchEnd={(e) => {
        const b =
            e.target instanceof Element ? e.target.closest('button') : null,
          t = e.changedTouches[0];
        if (
          !b ||
          b.disabled ||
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
        <button data-una-home="" aria-label={c.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      <div className={'una-stage ' + (done ? 'both' : '')}>
        {done ? (
          visits.map((v, i) => (
            <Dial
              key={i}
              guest={i}
              mark={v.mark}
              height={v.height}
              hour={playing ? hour : v.hour}
              ring={!playing || meetsMarker(face(hour, v.height), v.mark, 0.22)}
            />
          ))
        ) : (
          <Dial
            guest={guest}
            hour={hour}
            height={height}
            mark={mark}
            ring={arrived}
            setMark={playing || arrived ? undefined : place}
          />
        )}
      </div>
      <footer>
        {!done && !arrived && (
          <>
            <label className="una-time">
              🌅
              <input
                ref={sun}
                data-sky=""
                aria-label={c.sky}
                type="range"
                min="-3"
                max="3"
                step=".5"
                value={hour}
                disabled={playing}
                onChange={(e) => {
                  time(Number(e.target.value));
                  warn(false);
                }}
              />
              🌇
            </label>
            <button
              data-peg=""
              aria-label={c.peg}
              aria-pressed={height === 1.75}
              disabled={playing}
              onClick={() => peg(height === 1 ? 1.75 : 1)}
            >
              📏 {height === 1 ? '↑' : '↓'}
            </button>
            <button
              data-place=""
              aria-label={c.stone}
              disabled={playing}
              onClick={() => place(face(hour, height))}
            >
              {guest === 0 ? '❀' : '✦'} ⤓
            </button>
          </>
        )}
        {arrived ? (
          <button
            data-welcome=""
            ref={next}
            aria-label={c.welcome}
            onClick={continuePicnic}
          >
            {guest === 0 ? '🐇' : '🐦'} ➜ 🧺
          </button>
        ) : (
          <button
            data-day=""
            aria-label={c.run}
            onClick={play}
            disabled={playing}
          >
            ☀ ▶
          </button>
        )}
        <p role="status">
          {done
            ? c.end
            : arrived
              ? c.ring
              : miss
                ? c.miss
                : guest === 0
                  ? c.morning
                  : c.late}
        </p>
        {done && (
          <button
            ref={replay}
            aria-label={c.again}
            data-una-replay=""
            onClick={() => {
              run(false);
              save([]);
              stone(null);
              peg(1);
              time(0);
              warn(false);
            }}
          >
            ↻
          </button>
        )}
      </footer>
    </section>
  );
}
