import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { gardens, inspectGarden } from './plan';
import type { Flower, GardenMap } from './plan';
import { gardenCopy } from './copy';
import art from './beds.webp';
import './gardens.css';
const kinds: Flower[] = ['star', 'bell', 'daisy', 'pearl'];
function Bloom({ kind }: { kind: Flower | null }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 33V17M20 28Q10 29 9 23Q17 22 20 28"
        stroke="#455d36"
        fill="#73905d"
        strokeWidth="2"
      />
      {kind === 'star' ? (
        <path
          fill="#f3c452"
          stroke="#7e5d28"
          d="M20 3l4 9 10 1-8 7 2 10-8-5-9 5 2-10-8-7 11-1Z"
        />
      ) : kind === 'bell' ? (
        <path
          fill="#ef997f"
          stroke="#813e3b"
          d="M10 24q4-3 4-10a7 7 0 0114 0q0 7 4 10l-6-2-5 5-5-4Z"
        />
      ) : kind === 'daisy' ? (
        <g>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse
              key={a}
              transform={`rotate(${a} 20 17)`}
              cx="20"
              cy="10"
              rx="4"
              ry="7"
              fill="#91beed"
              stroke="#446481"
            />
          ))}
          <circle cx="20" cy="17" r="4" fill="#f4cf77" />
        </g>
      ) : kind === 'pearl' ? (
        <g fill="#fff3cd" stroke="#927c62">
          <circle cx="16" cy="17" r="7" />
          <circle cx="24" cy="17" r="7" />
          <circle cx="20" cy="11" r="7" />
        </g>
      ) : (
        <path d="M19 21q0-12 10-12-1 9-10 12" fill="#9aaa79" />
      )}
    </svg>
  );
}
function Plan({
  map,
  plants,
  onPlant,
  focus,
  labels,
}: {
  map: GardenMap;
  plants: readonly (Flower | null)[];
  onPlant?: (bed: number) => void;
  focus?: Flower | null;
  labels: ReturnType<typeof gardenCopy>;
}) {
  const seen = new Set<number>();
  return (
    <div className="tuva-plan">
      {map.flatMap((row, y) =>
        row.map((id, x) => {
          const first = !seen.has(id);
          seen.add(id);
          const flower = plants[id] ?? null;
          const style: CSSProperties = {};
          for (const [side, other] of [
            ['Top', map[y - 1]?.[x]],
            ['Right', row[x + 1]],
            ['Bottom', map[y + 1]?.[x]],
            ['Left', row[x - 1]],
          ] as const) {
            const match =
              other !== undefined &&
              other !== id &&
              flower !== null &&
              plants[other] === flower;
            Object.assign(style, {
              ['border' + side]:
                other === id
                  ? '0'
                  : match
                    ? '4px dashed #733147'
                    : '2px solid #d5bd8d',
            });
          }
          const picture = <Bloom kind={flower} />,
            className =
              'tuva-bed' + (focus === flower && flower ? ' tuva-found' : '');
          return onPlant ? (
            <button
              key={y + '-' + x}
              data-bed={id}
              data-flower={flower ?? ''}
              tabIndex={first ? 0 : -1}
              className={className}
              style={style}
              aria-label={
                labels.bed +
                ' ' +
                (id + 1) +
                (flower ? ', ' + labels[flower] : '')
              }
              onClick={() => onPlant(id)}
            >
              {picture}
            </button>
          ) : (
            <span key={y + '-' + x} className={className} style={style}>
              {picture}
            </span>
          );
        }),
      )}
    </div>
  );
}
export function NeighbourGardens({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = gardenCopy(locale),
    [kept, setKept] = useState<Flower[][]>([]),
    [plants, setPlants] = useState<(Flower | null)[]>([]),
    [selected, setSelected] = useState<Flower>('star'),
    [tried, setTried] = useState(false),
    [visits, setVisits] = useState([-1, -1]);
  const done = kept.length === 2,
    map = gardens[kept.length === 0 ? 0 : 1],
    result = inspectGarden(map, plants);
  function finish() {
    if (!result.complete) {
      setTried(true);
      return;
    }
    setKept([...kept, plants.filter((f): f is Flower => f != null)]);
    setPlants([]);
    setTried(false);
  }
  return (
    <section
      className="tuva"
      data-neighbour-gardens=""
      lang={locale}
      data-stage={kept.length}
      data-clashes={result.clashes.length}
    >
      <header>
        <img src={art} alt="" />
        <h2>{t.title}</h2>
        <button data-tuva-home="" aria-label={t.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      {!done && (
        <>
          <div className="tuva-palette">
            {kinds.map((k) => (
              <button
                key={k}
                data-kind={k}
                aria-label={t[k]}
                aria-pressed={selected === k}
                onClick={() => setSelected(k)}
              >
                <Bloom kind={k} />
              </button>
            ))}
          </div>
          <Plan
            map={map}
            plants={plants}
            labels={t}
            onPlant={(bed) => {
              const next = [...plants];
              next[bed] = selected;
              setPlants(next);
              setTried(false);
            }}
          />
          <button data-gate="" aria-label={t.finish} onClick={finish}>
            🌷 ➜
          </button>
        </>
      )}
      {done && (
        <div className="tuva-tour">
          {kept.map((p, i) => {
            const planted = kinds.filter((k) => p.includes(k));
            const viewing = planted[visits[i] ?? -1] ?? null;
            return (
              <div key={i} data-kept={p.join(',')}>
                <Plan
                  map={gardens[i === 0 ? 0 : 1]}
                  plants={p}
                  labels={t}
                  focus={viewing}
                />
                <button
                  data-visit={i}
                  aria-label={t.visit}
                  onClick={() =>
                    setVisits(
                      visits.map((v, j) =>
                        i === j ? (v + 1) % planted.length : v,
                      ),
                    )
                  }
                >
                  🐝 <Bloom kind={viewing} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p role="status">
        {done
          ? t.end
          : result.clashes.length
            ? t.clash
            : tried
              ? t.empty
              : t.start}
      </p>
      {done && (
        <button
          data-tuva-replay=""
          aria-label={t.again}
          onClick={() => {
            setKept([]);
            setPlants([]);
            setSelected('star');
            setTried(false);
            setVisits([-1, -1]);
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
