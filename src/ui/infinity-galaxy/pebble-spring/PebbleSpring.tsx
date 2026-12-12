import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { drop, lift, level, stones, type Pitcher, type Stone } from './pitcher';
import { springCopy } from './copy';
import art from './spring.webp';
import './spring.css';

const reach = 6.5;
function fresh(round: number): Pitcher {
  const baseArea = round === 0 ? 2 : 4;
  return { baseArea, rim: 8, water: 5 * baseArea, bed: [] };
}
const colours = ['#efaa75', '#a8b7bd', '#daa04d', '#8aa7aa'];
function Vessel({
  jar,
  actions,
}: {
  jar: Pitcher;
  actions?: { collect: () => void; lift: (stone: Stone) => void };
}) {
  const width = jar.baseArea === 2 ? 98 : 165,
    left = (200 - width) / 2;
  const y = (height: number) => 180 - height * 18;
  const surface = y(level(jar));
  const pebbles = jar.bed.map((s, i) => ({
    s,
    x: left + ((i + 0.5) * width) / 4,
    y: 174 - s,
    rx: 5 + 2 * s,
    ry: 5 + s,
  }));
  const position = (x: number, y: number) => ({
    left: (100 * x) / 220 + '%',
    top: (100 * y) / 202 + '%',
  });
  return (
    <div className="crow-vessel">
      <svg
        viewBox="0 0 220 202"
        aria-hidden="true"
        data-bed={jar.bed.join('-')}
        data-level={level(jar)}
      >
        <path
          d={`M${left} 33V180H${left + width}V33`}
          fill="#244950"
          fillOpacity=".85"
          stroke="#f9dea6"
          strokeWidth="5"
        />
        <rect
          x={left + 3}
          y={surface}
          width={width - 6}
          height={180 - surface}
          fill="#60c5ca"
          fillOpacity=".78"
        />
        <path
          d={`M${left + 3} ${surface}h${width - 6}`}
          stroke="#bafbf1"
          strokeWidth="3"
        />
        {pebbles.map(({ s, x, y, rx, ry }) => (
          <ellipse
            key={s}
            cx={x}
            cy={y}
            rx={rx}
            ry={ry}
            fill={colours[s - 1]}
            stroke="#453c31"
            strokeWidth="2"
          />
        ))}
        <path
          d={`M${left + width - 14} ${y(reach)}h30v-10`}
          stroke="#ffe0a2"
          strokeWidth="5"
          fill="none"
        />
        <text x="100" y={surface + 2} textAnchor="middle" fontSize="30">
          {jar.baseArea === 2 ? '🌸' : '🌼'}
        </text>
      </svg>
      {actions && (
        <>
          <StoryButton
            className="crow-flower-pick"
            data-spring-flower=""
            data-ready={level(jar) === reach}
            style={position(100, surface - 8)}
            tabIndex={-1}
            aria-hidden="true"
            onMouseDown={(e) => e.preventDefault()}
            press={actions.collect}
          />
          {pebbles.map(({ s, x, y, rx, ry }) => (
            <StoryButton
              key={s}
              className="crow-stone-pick"
              data-spring-stone={s}
              style={{
                ...position(x, y),
                width: (100 * Math.min(width / 4, 2 * rx + 8)) / 220 + '%',
                height: (100 * (2 * ry + 8)) / 202 + '%',
              }}
              tabIndex={-1}
              aria-hidden="true"
              onMouseDown={(e) => e.preventDefault()}
              press={() => actions.lift(s)}
            />
          ))}
        </>
      )}
    </div>
  );
}
export function PebbleSpring({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = springCopy(locale),
    [saved, setSaved] = useState<Pitcher[]>([]),
    [jar, setJar] = useState(() => fresh(0)),
    [hint, setHint] = useState<'play' | 'low' | 'high' | 'spill'>('play');
  const ready = level(jar) === reach,
    done = saved.length === 2,
    first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    (done ? replay : first).current?.focus({ preventScroll: true });
  }, [done, saved.length]);
  function move(s: Stone) {
    const next = jar.bed.includes(s) ? lift(jar, s) : drop(jar, s);
    setHint(next.water < jar.water ? 'spill' : 'play');
    setJar(next);
  }
  function collect() {
    if (!ready) {
      setHint(level(jar) < reach ? 'low' : 'high');
      return;
    }
    setSaved([...saved, jar]);
    setJar(fresh(saved.length + 1));
    setHint('play');
  }
  return (
    <section
      className="crow"
      data-pebble-spring=""
      lang={locale}
      data-stage={saved.length}
      style={{ backgroundImage: 'url(' + art + ')' }}
    >
      <header>
        <h2>{c.title}</h2>
        <button data-crow-home="" aria-label={c.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      <div className={'crow-water ' + (done ? 'both' : '')}>
        {done ? (
          saved.map((v, i) => <Vessel key={i} jar={v} />)
        ) : (
          <Vessel jar={jar} actions={{ collect, lift: move }} />
        )}
      </div>
      <footer>
        {!done && (
          <div className="crow-stones">
            {stones.map((s, i) => (
              <button
                ref={i === 0 ? first : undefined}
                key={s}
                data-pebble={s}
                aria-label={c.stone + ' ' + s}
                aria-pressed={jar.bed.includes(s)}
                onClick={() => move(s)}
              >
                <svg viewBox="0 0 48 32" aria-hidden="true">
                  <ellipse
                    cx="24"
                    cy="19"
                    rx={8 + s * 3}
                    ry={5 + s * 2}
                    fill={colours[i]}
                    stroke="#574837"
                    strokeWidth="2"
                  />
                  {Array.from({ length: s }, (_, j) => (
                    <circle
                      key={j}
                      cx={24 + (j - (s - 1) / 2) * 5}
                      cy="19"
                      r="1.7"
                      fill="#353c3b"
                    />
                  ))}
                </svg>
                {jar.bed.includes(s) ? '↑' : '↓'}
              </button>
            ))}
          </div>
        )}
        <p role="status">{done ? c.end : ready ? c.pick : c[hint]}</p>
        {done ? (
          <button
            ref={replay}
            aria-label={c.again}
            data-crow-replay=""
            onClick={() => {
              setSaved([]);
              setJar(fresh(0));
              setHint('play');
            }}
          >
            ↻
          </button>
        ) : (
          <>
            <button
              aria-label={c.refill}
              data-refill=""
              onClick={() => {
                setJar(fresh(saved.length));
                setHint('play');
              }}
            >
              💧 ↻
            </button>
            <button aria-label={c.pick} data-collect="" onClick={collect}>
              {ready ? '✨' : level(jar) < reach ? '↑' : '↓'}{' '}
              {saved.length === 0 ? '🌸' : '🌼'} ➜ 🪺
            </button>
          </>
        )}
      </footer>
    </section>
  );
}
