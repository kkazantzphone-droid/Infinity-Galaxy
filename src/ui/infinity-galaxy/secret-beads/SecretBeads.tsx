import { useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { beadCopy } from './copy';
import { weigh, remaining } from './scale';
import type { Place, Tilt } from './scale';
import art from './stall.webp';
import './beads.css';

const marks = ['★', '♥', '☾', '♣', '✿', '▲', '◆', '❄', '♫'];
const ids = marks.map((_, i) => i);
const colours = [
  '#faac50',
  '#ef9f9e',
  '#b9bedf',
  '#a6ca99',
  '#ffd087',
  '#b5d5b9',
  '#d6b7df',
  '#b5dce7',
  '#e8c591',
];
const emptyTray = (): Place[] => ids.map(() => 'tray');
type Reading = { places: Place[]; tilt: Tilt };
type Necklace = { secret: number; readings: Reading[] };
function bead(id: number) {
  return (
    <b className="ragna-bead" style={{ backgroundColor: colours[id] }}>
      {marks[id]}
    </b>
  );
}
function PlaceIcon({ place }: { place: Place }) {
  if (place === 'tray')
    return (
      <svg viewBox="0 0 56 32" aria-hidden="true">
        <path
          d="M7 14H49L44 28H12Z"
          fill="#d9974e"
          stroke="#674125"
          strokeWidth="2"
        />
        <path
          d="M16 17Q27 -10 40 17"
          fill="none"
          stroke="#be7a3d"
          strokeWidth="4"
        />
      </svg>
    );
  return (
    <svg viewBox="0 0 56 32" aria-hidden="true">
      <path d="M28 3V27M22 28H34M8 8H48" stroke="#deb877" strokeWidth="3" />
      {[10, 45].map((x, i) => (
        <g key={x} opacity={(place === 'left') === (i === 0) ? 1 : 0.35}>
          <path d={'M' + x + ' 7l-8 12h16Z'} stroke="#ecc783" fill="none" />
          <path d={'M' + (x - 10) + ' 19q10 15 20 0Z'} fill="#f3bd68" />
          {(place === 'left') === (i === 0) && (
            <circle cx={x} cy="15" r="4" fill="#fb816e" />
          )}
        </g>
      ))}
    </svg>
  );
}
function ScalePicture({ reading }: { reading: Reading }) {
  const left =
    reading.tilt === 'left' ? 16 : reading.tilt === 'right' ? -16 : 0;
  return (
    <svg viewBox="0 0 300 108" aria-hidden="true">
      <path
        d="M149 18L125 97H175Z"
        fill="#885834"
        stroke="#572e25"
        strokeWidth="4"
      />
      <path
        d={'M53 ' + (26 + left) + 'L247 ' + (26 - left)}
        stroke="#7f542e"
        strokeLinecap="round"
        strokeWidth="9"
      />
      <circle
        cx="150"
        cy="26"
        r="7"
        fill="#ffd26c"
        stroke="#714423"
        strokeWidth="3"
      />
      {(['left', 'right'] as const).map((side, i) => {
        const x = i ? 247 : 53,
          y = 26 + (i ? -left : left);
        const group = ids.filter((id) => reading.places[id] === side);
        return (
          <g key={side} transform={'translate(' + x + ' ' + y + ')'}>
            <path
              d="M0 0L-48 38H48Z"
              fill="none"
              stroke="#9b7550"
              strokeWidth="2"
            />
            <path
              d="M-50 37Q0 77 50 37Z"
              fill="#c39252"
              stroke="#80512c"
              strokeWidth="3"
            />
            {group.map((id, j) => (
              <g
                key={id}
                transform={
                  'translate(' +
                  ((j % 5) - Math.min(group.length - 1, 4) / 2) * 15 +
                  ' ' +
                  (31 - Math.floor(j / 5) * 17) +
                  ')'
                }
              >
                <circle r="8" fill={colours[id]} />
                <text textAnchor="middle" y="4" fontSize="12" fill="#382620">
                  {marks[id]}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
export function SecretBeads({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = beadCopy(locale);
  const [secrets, setSecrets] = useState(() => [
    Math.floor(Math.random() * 9),
    Math.floor(Math.random() * 9),
  ]);
  const [necklaces, setNecklaces] = useState<Necklace[]>([]);
  const [places, setPlaces] = useState(emptyTray);
  const [selected, setSelected] = useState<number | null>(null);
  const [possible, setPossible] = useState(ids);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [tilt, setTilt] = useState<Tilt>('level');
  const [measured, setMeasured] = useState(false);
  const [hint, setHint] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const stage = necklaces.length;
  const core = stage === 0 ? 'solid' : 'hollow';
  function resetScale() {
    setPlaces(emptyTray());
    setSelected(null);
    setPossible(ids);
    setReadings([]);
    setTilt('level');
    setMeasured(false);
    setHint(false);
  }
  function move(place: Place, beadId = selected) {
    if (beadId === null) {
      setHint(true);
      return;
    }
    setPlaces(places.map((p, id) => (id === beadId ? place : p)));
    setMeasured(false);
    setTilt('level');
    setHint(false);
  }
  function compare() {
    if (places.every((p) => p === 'tray')) {
      setHint(true);
      return;
    }
    const secret = secrets[stage];
    if (secret === undefined) return;
    const t = weigh(places, secret, core);
    setTilt(t);
    setMeasured(true);
    const next = remaining(possible, places, t, core);
    setPossible(next);
    setHint(next.length === possible.length);
    if (!readings.some((r) => r.places.every((p, id) => p === places[id])))
      setReadings([...readings, { places, tilt: t }]);
  }
  function thread() {
    if (possible.length !== 1 || selected !== possible[0]) {
      setHint(true);
      return;
    }
    setNecklaces([...necklaces, { secret: selected, readings }]);
    resetScale();
  }
  const tiltText = (v: Tilt) =>
    v === 'left' ? c.lowerLeft : v === 'right' ? c.lowerRight : c.even;
  return (
    <section
      className="ragna"
      data-secret-beads=""
      data-stage={stage}
      lang={locale}
    >
      <header
        style={{
          backgroundImage:
            'linear-gradient(0deg,#172e2ce8,transparent 95%),url(' + art + ')',
        }}
      >
        <h2>{c.title}</h2>
      </header>
      {stage < 2 ? (
        <>
          <p>
            <strong aria-hidden="true">{stage === 0 ? '🪨 ↓' : '🫧 ↑'}</strong>{' '}
            {c[core]}
          </p>
          <div
            className="ragna-board"
            data-tilt={measured ? tilt : 'waiting'}
            aria-label={measured ? tiltText(tilt) : c.weigh}
          >
            <ScalePicture reading={{ places, tilt }} />
            {(['left', 'right'] as const).map((side) => (
              <button
                type="button"
                className={'ragna-pan ' + side}
                key={side}
                data-pan={side}
                aria-label={c[side]}
                onClick={() => move(side)}
              />
            ))}
          </div>
          <div className="ragna-tools">
            {(['left', 'tray', 'right'] as const).map((p) => (
              <button
                type="button"
                key={p}
                data-place={p}
                aria-label={c[p]}
                title={c[p]}
                onClick={() => move(p)}
              >
                <PlaceIcon place={p} />
              </button>
            ))}
          </div>
          <span>{c.move}</span>
          <div className="ragna-rack">
            {ids.map((id) => (
              <button
                type="button"
                key={id}
                data-bead={id}
                data-possible={possible.includes(id)}
                aria-pressed={selected === id}
                aria-label={
                  c.bead + ' ' + marks[id] + ', ' + c[places[id] ?? 'tray']
                }
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerUp={(e) => {
                  const side = document
                    .elementFromPoint(e.clientX, e.clientY)
                    ?.closest('[data-pan]')
                    ?.getAttribute('data-pan');
                  if (side === 'left' || side === 'right') {
                    setSelected(id);
                    move(side, id);
                  }
                }}
                onClick={() => setSelected(id)}
              >
                {bead(id)}
                <small>
                  <PlaceIcon place={places[id] ?? 'tray'} />
                </small>
              </button>
            ))}
          </div>
          <div className="ragna-tools">
            <button
              type="button"
              data-weigh=""
              title={c.weigh}
              aria-label={c.weigh}
              onPointerUp={(e) => {
                if (
                  e.pointerType === 'touch' &&
                  e.currentTarget.contains(
                    document.elementFromPoint(e.clientX, e.clientY),
                  )
                )
                  compare();
              }}
              onClick={compare}
            >
              ⚖️
            </button>
            <button
              type="button"
              data-empty=""
              title={c.clear}
              aria-label={c.clear}
              onClick={() => {
                setPlaces(emptyTray());
                setMeasured(false);
                setTilt('level');
              }}
            >
              ↶ 🧺
            </button>
            <button
              type="button"
              data-thread=""
              title={c.choose}
              aria-label={c.choose}
              onClick={thread}
            >
              📿 ✓
            </button>
          </div>
          <p role="status">
            {hint ? '💡 ' + c.hint : measured ? '⚖ ' + tiltText(tilt) : ''}
          </p>
        </>
      ) : (
        <>
          <p>{c.end}</p>
          <div className="ragna-tools">
            {necklaces.map((n, i) => (
              <button
                type="button"
                key={i}
                data-necklace={i}
                aria-expanded={open === i}
                aria-label={c.record + ' ' + marks[n.secret]}
                onClick={() => setOpen(open === i ? null : i)}
              >
                📿 {bead(n.secret)} {i ? '🫧' : '🪨'}
              </button>
            ))}
          </div>
          {open !== null && (
            <div className="ragna-readings">
              {necklaces[open]?.readings.map((r, i) => (
                <div key={i} aria-label={tiltText(r.tilt)}>
                  <ScalePicture reading={r} />
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            data-ragna-replay=""
            aria-label={c.again}
            onClick={() => {
              setNecklaces([]);
              setOpen(null);
              resetScale();
              setSecrets([
                Math.floor(Math.random() * 9),
                Math.floor(Math.random() * 9),
              ]);
            }}
          >
            ↻ 📿
          </button>
        </>
      )}
      <button
        type="button"
        data-ragna-home=""
        aria-label={c.home}
        onClick={onHome}
      >
        🏠
      </button>
    </section>
  );
}
