import {
  legal,
  pads,
  seats,
  type Hop,
  type JumpGame,
  type P,
  type Pond,
  type RecordPond,
} from './jumps';
import { frogs } from './paint';
import pad from './pad.webp';
const marks = [
  'M0-6 2-2 7-2 3 1 4 6 0 3-4 6-3 1-7-2-2-2Z',
  'M0 5C-11-3-3-9 0-3 3-9 11-3 0 5Z',
  'M-5 5Q-4-7 6-5 5 5-5 5Z',
  'M0-6 6 0 0 6-6 0Z',
  'M-6 2Q0-8 6 2L5 5H-5Z',
];
function Frog({ id, p, size = 78 }: { id: number; p: P; size?: number }) {
  const factor = size / 78;
  return (
    <g
      data-leap-frog={id}
      transform={
        'translate(' +
        p.x +
        ' ' +
        (p.y - 7 * factor) +
        ') scale(' +
        factor +
        ')'
      }
      pointerEvents="none"
    >
      <image href={frogs[id]} x="-40" y="-49" width="80" height="65" />
      <g transform="translate(22 11)">
        <circle
          r="8"
          fill={id === 3 || id === 4 ? '#72516e' : '#604b42'}
          stroke="#fff1bc"
          strokeWidth="1.5"
        />
        <path d={marks[id]} fill="#ffe5a0" />
      </g>
    </g>
  );
}
function Trail({ a, b, last = false }: { a: P; b: P; last?: boolean }) {
  const path =
    'M' +
    a.x +
    ' ' +
    (a.y - 15) +
    'Q' +
    ((a.x + b.x) / 2 + 18) +
    ' ' +
    (Math.min(a.y, b.y) - 56) +
    ' ' +
    b.x +
    ' ' +
    (b.y - 7);
  return (
    <path
      data-leap-trail={last ? 'last' : 'possible'}
      d={path}
      fill="none"
      stroke={last ? '#a2e3e3' : '#fff4a8'}
      strokeWidth={last ? 3.5 : 5}
      strokeDasharray={last ? '2 10' : '2 12'}
      strokeLinecap="round"
      pointerEvents="none"
    />
  );
}
function Board({
  pond,
  hops,
  chosen,
  target,
  floating,
  live,
}: {
  pond: Pond;
  hops: Hop[];
  chosen: number;
  target: number;
  floating: { id: number; p: P } | null;
  live: boolean;
}) {
  const places = pads(pond),
    board = seats(pond, hops),
    options = legal(pond, board).filter((m) => m.from === chosen),
    last = hops.at(-1);
  const start = places[chosen],
    prev = last && places[last.from],
    end = last && places[last.to];
  return (
    <g data-leap-board={pond}>
      {hops.map((h, i) => (
        <g key={i} data-leap-bank={h.guest}>
          <Frog id={h.guest} p={{ x: 218 + i * 50, y: 34 }} size={44} />
        </g>
      ))}
      {places.map((p, i) => (
        <g
          key={i}
          transform={'translate(' + p.x + ' ' + p.y + ')'}
          pointerEvents="none"
        >
          <ellipse cy="9" rx="45" ry="25" fill="#305b54" opacity=".42" />
          <image
            href={pad}
            x="-48"
            y="-34"
            width="96"
            height="67"
            preserveAspectRatio="none"
          />
          {live && i === chosen && (
            <ellipse
              rx="51"
              ry="36"
              fill="none"
              stroke="#ffe191"
              strokeWidth="4"
            />
          )}
          {live && options.some((m) => m.to === i) && (
            <ellipse
              rx="43"
              ry="29"
              fill="#ffe191"
              fillOpacity=".15"
              stroke="#fff5c3"
              strokeWidth={i === target ? 5 : 3}
              strokeDasharray="8 5"
            />
          )}
        </g>
      ))}
      {prev && end && <Trail a={prev} b={end} last />}
      {live &&
        options.map((m) => {
          const dest = places[m.to];
          return start && dest ? <Trail key={m.to} a={start} b={dest} /> : null;
        })}
      {board.map((id, i) => {
        const p = places[i];
        return id >= 0 && p && floating?.id !== id ? (
          <Frog key={id} id={id} p={p} />
        ) : null;
      })}
      {live &&
        places.map((p, i) => (
          <rect
            key={i}
            data-leap-pad={i}
            data-occupant={board[i]}
            data-landing={options.some((m) => m.to === i)}
            x={p.x - 55}
            y={p.y - 55}
            width="110"
            height="105"
            rx="20"
            fill="transparent"
          />
        ))}
      {floating && <Frog id={floating.id} p={floating.p} size={86} />}
    </g>
  );
}
function PicnicGroup({ record }: { record: RecordPond }) {
  const group = record.pond === 0 ? 166 : 434,
    board = seats(record.pond, record.hops);
  const lead = board.find((f) => f >= 0) ?? 0,
    guests = record.hops.map((h) => h.guest);
  return (
    <g data-leap-party={record.pond}>
      <ellipse
        cx={group}
        cy="272"
        rx="117"
        ry="45"
        fill={record.pond === 0 ? '#ead9aa' : '#d5deb4'}
        stroke="#f8eabd"
        strokeWidth="3"
        opacity=".84"
      />
      {guests.map((f, i) => {
        const offset = (i - (guests.length - 1) / 2) * 52;
        return (
          <g key={f} data-leap-guest={f}>
            <Frog
              id={f}
              p={{ x: group + offset, y: 284 + Math.abs(offset) * 0.12 }}
              size={61}
            />
          </g>
        );
      })}
      <g data-leap-survivor={lead}>
        <Frog id={lead} p={{ x: group, y: 219 }} size={94} />
      </g>
      <path
        d={'M' + (group - 17) + ' 134q17-13 34 0-17 16-34 0Z'}
        fill="#fff3ba"
        stroke="#526348"
        strokeWidth="3"
      />
      <circle cx={group} cy="134" r="5" fill="#426255" />
      <rect
        x={group - 126}
        y="110"
        width="252"
        height="218"
        rx="36"
        fill="transparent"
      />
    </g>
  );
}
export function PondArt({
  s,
  floating,
}: {
  s: JumpGame;
  floating: { id: number; p: P } | null;
}) {
  if (s.phase === 'pond')
    return (
      <Board
        pond={s.pond}
        hops={s.hops}
        chosen={s.chosen}
        target={s.target}
        live
        floating={floating}
      />
    );
  if (s.view === null)
    return (
      <>
        {s.kept.map((r) => (
          <PicnicGroup key={r.pond} record={r} />
        ))}
      </>
    );
  const r = s.kept[s.view];
  if (!r) return null;
  return (
    <Board
      pond={r.pond}
      hops={r.hops.slice(0, s.frame)}
      chosen={-1}
      target={-1}
      live={false}
      floating={null}
    />
  );
}
