import { useState } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { cascadeCopy } from './copy';
import { pocket, distinctArrival } from './paths';
import type { Side } from './paths';
import art from './orchard.webp';
import './cascade.css';
type RecordPair = { depth: number; goal: number; paths: Side[][] };
function xy(row: number, col: number) {
  return { x: 150 + (col - row / 2) * 50, y: 23 + row * 34 };
}
function line(path: Side[]) {
  return [[], ...path.map((_, i) => path.slice(0, i + 1))]
    .map((p, r) => {
      const a = xy(r, pocket(p));
      return a.x + ',' + a.y;
    })
    .join(' ');
}
function Board({
  depth,
  goal,
  path,
  previous,
  go,
}: {
  depth: number;
  goal: number;
  path: Side[];
  previous: Side[][];
  go: ((s: Side) => void) | undefined;
}) {
  const row = path.length,
    col = pocket(path),
    pt = xy(row, col);
  return (
    <svg className="pernille-scene" viewBox="0 0 300 192" aria-hidden="true">
      <rect width="300" height="192" fill="#ebc68c" rx="14" />
      {Array.from({ length: depth + 1 }, (_, i) => {
        const p = xy(depth, i);
        return (
          <g key={i}>
            <path
              d={'M' + (p.x - 18) + ' ' + (p.y + 6) + 'q18 33 36 0Z'}
              fill={goal === i ? '#417446' : '#a58552'}
            />
            {goal === i && (
              <text x={p.x} y={p.y + 25} textAnchor="middle" fontSize="18">
                {depth === 3 ? '🐥' : '🐇'}
              </text>
            )}
          </g>
        );
      })}
      {previous.map((p, i) => (
        <polyline
          key={i}
          points={line(p)}
          stroke={i ? '#375867' : '#926247'}
          strokeDasharray={i ? '6 2' : '2 4'}
          strokeWidth="3"
          fill="none"
        />
      ))}
      <polyline
        points={line(path)}
        fill="none"
        stroke="#984a36"
        strokeWidth="3"
      />
      {Array.from({ length: depth }, (_, r) =>
        Array.from({ length: r + 1 }, (_, i) => {
          const p = xy(r, i);
          return (
            <circle
              key={r + '-' + i}
              cx={p.x}
              cy={p.y + 6}
              r="5"
              fill="#a77241"
              stroke="#75472c"
            />
          );
        }),
      )}
      {go &&
        row < depth &&
        (['L', 'R'] as const).map((s, i) => {
          const p = xy(row + 1, col + i);
          return (
            <g
              key={s}
              data-lane={s}
              onPointerUp={(e) => {
                if (
                  e.currentTarget.contains(
                    document.elementFromPoint(e.clientX, e.clientY),
                  )
                )
                  go(s);
              }}
            >
              <path
                d={
                  'M' +
                  pt.x +
                  ' ' +
                  (pt.y + 7) +
                  ' Q' +
                  (pt.x + (i ? 18 : -18)) +
                  ' ' +
                  (pt.y + 9) +
                  ' ' +
                  p.x +
                  ' ' +
                  (p.y - 5)
                }
                fill="none"
                stroke="#508e73"
                strokeWidth="6"
              />
              <circle cx={p.x} cy={p.y} r="17" fill="transparent" />
            </g>
          );
        })}
      <ellipse
        className="pernille-pip"
        cx={pt.x}
        cy={pt.y - 3}
        rx="8"
        ry="6"
        fill="#a7492c"
        stroke="#692e23"
        strokeWidth="2"
      />
    </svg>
  );
}
export function PipCascade({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = cascadeCopy(locale),
    [saved, setSaved] = useState<RecordPair[]>([]),
    [previous, setPrevious] = useState<Side[][]>([]),
    [path, setPath] = useState<Side[]>([]),
    [hint, setHint] = useState(false),
    [open, setOpen] = useState(0),
    [trace, setTrace] = useState(0);
  const stage = saved.length,
    depth = stage === 0 ? 3 : 4,
    goal = stage === 0 ? 1 : 2,
    record = stage === 2 ? saved[open] : undefined;
  function go(s: Side) {
    setPath((p) => (p.length < depth ? [...p, s] : p));
    setHint(false);
  }
  function keep() {
    if (!distinctArrival(path, previous, depth, goal)) {
      setHint(true);
      return;
    }
    const paths = [...previous, path];
    if (paths.length === 2) {
      setSaved([...saved, { paths, depth, goal }]);
      setPrevious([]);
    } else setPrevious(paths);
    setPath([]);
    setHint(false);
  }
  return (
    <section
      className="pernille"
      data-pip-cascade=""
      data-stage={stage}
      data-path={path.join('')}
      lang={locale}
    >
      <header
        style={{
          backgroundImage:
            'linear-gradient(0deg,#29251aee,transparent 65%),url(' + art + ')',
        }}
      >
        <h2>{c.title}</h2>
      </header>
      <p>{stage === 2 ? c.end : stage === 1 ? c.rabbit : c.duck}</p>
      <Board
        path={record?.paths[trace] ?? path}
        previous={record?.paths ?? previous}
        depth={record?.depth ?? depth}
        goal={record?.goal ?? goal}
        go={stage < 2 ? go : undefined}
      />
      {stage < 2 ? (
        <>
          <div>
            {(['L', 'R'] as const).map((s, i) => (
              <StoryButton
                key={s}
                data-roll={s}
                aria-label={i ? c.right : c.left}
                press={() => go(s)}
              >
                {i ? '▶' : '◀'}
              </StoryButton>
            ))}
            <StoryButton
              data-undo=""
              aria-label={c.undo}
              press={() => {
                setPath(path.slice(0, -1));
                setHint(false);
              }}
            >
              ↶
            </StoryButton>
            <StoryButton data-keep="" aria-label={c.keep} press={keep}>
              🧺 ✓
            </StoryButton>
          </div>
          <p role="status">{hint ? c.retry : previous.length ? c.next : ''}</p>
        </>
      ) : (
        <>
          <div>
            {saved.map((r, i) => (
              <StoryButton
                key={i}
                data-basket={i}
                data-paths={r.paths.map((p) => p.join('')).join(',')}
                aria-pressed={i === open}
                aria-label={i ? c.rabbit : c.duck}
                press={() => {
                  setOpen(i);
                  setTrace(0);
                }}
              >
                {i ? '🐇' : '🐥'}
              </StoryButton>
            ))}
            <StoryButton
              data-trace=""
              aria-label={c.end}
              press={() => setTrace(1 - trace)}
            >
              👣 ↔
            </StoryButton>
          </div>
          <StoryButton
            data-pernille-replay=""
            aria-label={c.again}
            press={() => {
              setSaved([]);
              setOpen(0);
              setTrace(0);
              setPath([]);
              setPrevious([]);
              setHint(false);
            }}
          >
            ↻
          </StoryButton>
        </>
      )}
      <StoryButton data-pernille-home="" aria-label={c.home} press={onHome}>
        🏠
      </StoryButton>
    </section>
  );
}
