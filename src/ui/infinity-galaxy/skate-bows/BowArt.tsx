import {
  grip,
  ink,
  laces,
  other,
  strand,
  target,
  usable,
  type Bow,
  type Lace,
  type Point,
} from './laces';
export function LaceStroke({
  d,
  id,
  part,
}: {
  d: string;
  id: Lace;
  part?: 'cord' | 'loop' | 'tail';
}) {
  const hook =
    part === 'cord'
      ? { 'data-skate-cord': id }
      : part === 'loop'
        ? { 'data-skate-loop': id }
        : part === 'tail'
          ? { 'data-skate-tail': id }
          : {};
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke="#503b47" strokeWidth="9" />
      <path {...hook} d={d} stroke={ink[id]} strokeWidth="6.4" />
      <path
        d={d}
        stroke={id === 'berry' ? '#ffced5' : '#fff4bf'}
        strokeWidth={id === 'berry' ? 2.4 : 2.6}
        strokeDasharray={id === 'berry' ? '4 9' : '0.2 9'}
      />
    </g>
  );
}
export function BowArt({
  s,
  pull,
  working,
}: {
  s: Bow;
  pull: { id: Lace; p: Point } | null;
  working: boolean;
}) {
  const top = s.over ?? s.base ?? s.selected,
    order = [other(top), top],
    done = s.phase === 'ready' || s.phase === 'rink';
  function held(id: Lace) {
    if (!pull) return null;
    if (pull.id === id) return pull.p;
    if (s.phase !== 'snug' && s.phase !== 'pull') return null;
    const start = grip(s, pull.id),
      end = target(s, pull.id);
    const f = Math.max(
      0,
      Math.min(1, (pull.p.x - start.x) / (end.x - start.x)),
    );
    const a = grip(s, id),
      b = target(s, id);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }
  return (
    <>
      {laces.map((id) => (
        <LaceStroke
          key={id}
          id={id}
          d={
            id === 'berry'
              ? working
                ? 'M57 107Q13 82 -60 30'
                : 'M64 91Q15 72 -60 30'
              : working
                ? 'M-57 107Q-13 81 60 30'
                : 'M-57 91Q-13 72 60 30'
          }
        />
      ))}
      {order.map((id) => {
        const shape = strand(s, id, held(id));
        return (
          <g key={id} data-skate-strand={id}>
            <LaceStroke d={shape.body} id={id} part="cord" />
            {shape.tail && <LaceStroke d={shape.tail} id={id} part="tail" />}
            {shape.loop && <LaceStroke d={shape.loop} id={id} part="loop" />}
            <g
              transform={
                'translate(' +
                shape.tipped.x +
                ' ' +
                shape.tipped.y +
                ') rotate(' +
                (shape.tail
                  ? shape.tipped.x < 0
                    ? -50
                    : 50
                  : shape.tipped.x < 0
                    ? -43
                    : 43) +
                ')'
              }
            >
              <rect
                x="-3.2"
                y="-6"
                width="6.4"
                height="12"
                rx="1.7"
                fill="#ecddbf"
                stroke="#755d56"
                strokeWidth="1.5"
              />
            </g>
          </g>
        );
      })}
      {s.base && s.phase !== 'tuck' && (
        <g data-skate-base-knot={s.base}>
          <LaceStroke
            id={other(s.base)}
            d={s.base === 'berry' ? 'M-8 -3Q0 3 8 6' : 'M8 -3Q0 3 -8 6'}
          />
          <LaceStroke
            id={s.base}
            d={s.base === 'berry' ? 'M-7 6Q-2 0 7 -4' : 'M7 6Q2 0 -7 -4'}
          />
        </g>
      )}
      {s.over && (
        <g data-skate-loop-knot={s.over}>
          <LaceStroke
            id={other(s.over)}
            d={s.over === 'berry' ? 'M-9 -6Q-2 -2 9 2' : 'M9 -6Q2 -2 -9 2'}
          />
          <LaceStroke
            id={s.over}
            d={s.over === 'berry' ? 'M-8 3Q-2 -3 8 -8' : 'M8 3Q2 -3 -8 -8'}
          />
        </g>
      )}
      {working &&
        !done &&
        laces
          .filter((id) => usable(s, id))
          .map((id) => {
            const selected = s.selected === id,
              src = grip(s, id),
              dst = target(s, id),
              pos = held(id) ?? src;
            const bend = {
              x: src.x * 0.56 + dst.x * 0.44,
              y: Math.min(src.y, dst.y) - 20,
            };
            const direction = Math.atan2(dst.y - bend.y, dst.x - bend.x);
            const line =
              'M' +
              src.x +
              ' ' +
              src.y +
              ' Q' +
              bend.x +
              ' ' +
              bend.y +
              ' ' +
              dst.x +
              ' ' +
              dst.y;
            return (
              <g key={id} data-skate-guide={id}>
                {selected && !pull && (
                  <g
                    data-skate-cue=""
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d={line}
                      stroke="#59494a"
                      strokeWidth="5.6"
                      opacity=".85"
                    />
                    <path
                      d={line}
                      stroke="#fff1bc"
                      strokeWidth="3"
                      strokeDasharray="3 6"
                    />
                    <g
                      transform={
                        'translate(' +
                        (dst.x - 17 * Math.cos(direction)) +
                        ' ' +
                        (dst.y - 17 * Math.sin(direction)) +
                        ') rotate(' +
                        (direction * 180) / Math.PI +
                        ')'
                      }
                    >
                      <path
                        d="m-11 -7 11 7-11 7"
                        stroke="#584448"
                        strokeWidth="7.5"
                      />
                      <path
                        d="m-11 -7 11 7-11 7"
                        stroke="#fff1bc"
                        strokeWidth="3.7"
                      />
                    </g>
                  </g>
                )}
                <g
                  data-skate-target={id}
                  transform={'translate(' + dst.x + ' ' + dst.y + ')'}
                  opacity={selected ? 1 : 0}
                >
                  <ellipse
                    rx={s.phase === 'tuck' || s.phase === 'loop-tuck' ? 15 : 11}
                    ry="12"
                    fill="#4a4755"
                    fillOpacity=".42"
                    stroke="#5c4450"
                    strokeWidth="5"
                  />
                  <ellipse
                    rx={s.phase === 'tuck' || s.phase === 'loop-tuck' ? 15 : 11}
                    ry="12"
                    fill="none"
                    stroke="#ffe8a2"
                    strokeWidth={s.miss ? 4 : 2.8}
                    strokeDasharray="4.3 2.8"
                  />
                </g>
                <g
                  data-skate-grip={id}
                  transform={'translate(' + pos.x + ' ' + pos.y + ')'}
                >
                  {!pull && (
                    <circle
                      r={selected ? 10 : 7.5}
                      fill="none"
                      stroke={selected ? '#fff5cd' : ink[id]}
                      strokeWidth={selected ? 2.8 : 1.9}
                    />
                  )}
                </g>
              </g>
            );
          })}
    </>
  );
}
