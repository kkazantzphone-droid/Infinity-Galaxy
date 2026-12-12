import { stations } from './trail';
import type { Ribbon, Spot } from './trail';

const samples = 72;
/** A paper strip projected into the picture plane, with its far edge drawn first. */
function project(t: number, offset: number, ribbon: Ribbon) {
  const turn = ribbon === 'ring' ? 0 : t / 2;
  const radius = 92 + offset * Math.sin(turn);
  return [
    132 + radius * Math.cos(t),
    73 + radius * 0.39 * Math.sin(t) + offset * Math.cos(turn),
  ];
}
function point(t: number, offset: number, ribbon: Ribbon) {
  return project(t, offset, ribbon).join(',');
}
export function RibbonPicture({
  ribbon,
  spot,
  prints,
}: {
  ribbon: Ribbon;
  spot: Spot;
  prints: readonly (Spot & { mark: string })[];
}) {
  const panels = Array.from({ length: samples }, (_, i) => i).sort(
    (a, b) =>
      Math.sin(((a + 0.5) * 2 * Math.PI) / samples) -
      Math.sin(((b + 0.5) * 2 * Math.PI) / samples),
  );
  function location(s: Spot) {
    return project(
      (s.station * 2 * Math.PI) / stations,
      s.reverse ? 7 : -7,
      ribbon,
    );
  }
  const [x, y] = location(spot);
  return (
    <svg viewBox="0 0 264 145" aria-hidden="true">
      {panels.map((i) => {
        const a = (i * 2 * Math.PI) / samples,
          b = ((i + 1) * 2 * Math.PI) / samples;
        return (
          <g key={i}>
            <polygon
              points={[
                point(a, -15, ribbon),
                point(b, -15, ribbon),
                point(b, 15, ribbon),
                point(a, 15, ribbon),
              ].join(' ')}
              fill={
                Math.cos(a / 2) < 0 && ribbon === 'half-twist'
                  ? '#d3938f'
                  : '#ffdd9b'
              }
            />
            {([-15, 15] as const).map((offset) => (
              <path
                key={offset}
                d={
                  'M' +
                  point(a, offset, ribbon) +
                  'L' +
                  point(b, offset, ribbon)
                }
                stroke="#855d46"
                strokeWidth="1.5"
              />
            ))}
          </g>
        );
      })}
      {prints.map((s) => {
        const [cx, cy] = location(s);
        return (
          <text
            key={s.station + '-' + s.reverse}
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#732e48"
            fontSize="12"
          >
            {s.mark}
          </text>
        );
      })}
      <g transform={'translate(' + x + ' ' + y + ')'}>
        <circle r="8" fill="#c94d3b" stroke="#382d29" strokeWidth="2" />
        <path d="M0 -7V7" stroke="#352e26" strokeWidth="2" />
        <circle cx="-4" cy="-2" r="1.6" />
        <circle cx="4" cy="2" r="1.6" />
        <circle cy="-8" r="3.1" fill="#352e26" />
      </g>
    </svg>
  );
}
