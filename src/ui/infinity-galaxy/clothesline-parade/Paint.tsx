import cloth from './cloth.webp';
import {
  centre,
  getTool,
  clothAt,
  rad,
  half,
  hanging,
  height,
  registration,
  rope,
  sag,
  tail,
  type Job,
  type Tool,
} from './peg';
export function Cloth({ job: j, gust = false }: { job: Job; gust?: boolean }) {
  const shape = hanging(j),
    h = height(j.kind);
  // Crop each printed textile at its stitched hem, preserving the original drawing.
  const a = registration(j.kind),
    base = j.kind === 'fox' ? 0 : 320,
    scaleX = (2 * half) / a.span,
    fullWidth = 320 * scaleX,
    top = (-22 * h) / 283;
  const u = (x: number) => x - half;
  const collapse = j.mode === 'fall' ? 0.49 : 1;
  const stroke = j.ink ? '#ffdab6' : j.kind === 'fox' ? '#86e8dc' : '#ffe367';
  const l = -a.x * scaleX,
    edge = l + fullWidth;
  const xs =
    shape.p.length === 2 && j.mode === 'hang'
      ? Array.from(
          new Set([
            ...Array.from({ length: 25 }, (_, i) => l + (fullWidth * i) / 24),
            ...shape.p.map((x) => x - centre),
          ]),
        ).sort((a, b) => a - b)
      : [l, edge];
  const inner = xs.slice(0, -1).map((x, i) => {
    const end = xs[i + 1] ?? edge,
      w = end - x,
      low = sag(j, x),
      m = (sag(j, end) - low) / w;
    return (
      <g key={x} transform={`matrix(1 ${m} 0 1 0 ${low - m * x})`}>
        <svg
          x={x}
          y={top}
          width={w + 0.09}
          height={(320 * h) / 283}
          viewBox={`${base + (x - l) / scaleX} 0 ${(w + 0.09) / scaleX} 320`}
          preserveAspectRatio="none"
          overflow="hidden"
        >
          <image href={cloth} width="640" height="320" />
        </svg>
      </g>
    );
  });
  const seam = (v: number) =>
    Array.from(
      { length: 89 },
      (_, i) => `${i ? 'L' : 'M'}${u(i * 2)} ${v + sag(j, u(i * 2))}`,
    ).join(' ');
  return (
    <g
      data-peg-cloth={j.kind}
      data-peg-grip="cloth"
      data-ink={j.ink ? 'rose' : 'gold'}
      data-angle={shape.angle}
      data-cx={shape.com.x}
      data-cy={shape.com.y}
      transform={`translate(${shape.pivot} ${shape.top}) rotate(${shape.angle}) translate(${centre - shape.pivot} 0) scale(1 ${collapse}) skewX(${gust ? 9 : 0})`}
    >
      {inner}
      <path d={seam(1)} fill="none" stroke="#573d32" strokeWidth="4" />
      <path
        data-peg-seam=""
        d={seam(2)}
        fill="none"
        stroke={stroke}
        strokeWidth="3"
        strokeDasharray={j.ink ? '6 2 2 2' : '3 3'}
      />
    </g>
  );
}
const wood =
  'M 5 8 Q 7 -6 15 -26 L 31 -55 Q 35 -63 42 -58 Q 47 -55 43 -46 L 23 -4 Q 18 7 15 22 L 10 46 Q 8 51 3 48 L .8 48 L .8 28 Q 4 22 5 14 Z';
export function Peg({
  t,
  i,
  active = false,
}: {
  t: Tool;
  i: number;
  active?: boolean;
}) {
  const h = tail(t),
    ax = i ? '#486c74' : '#a44939';
  return (
    <g
      data-peg-tool={i}
      data-x={t.x}
      data-y={t.y}
      data-angle={t.angle}
      data-state={t.state}
      transform={`translate(${t.x} ${t.y})`}
    >
      <g transform="matrix(.88 -.28 0 1 0 0)">
        {[-1, 1].map((side) => (
          <g
            key={side}
            data-peg-jaw={side}
            transform={`scale(${side} 1) rotate(${-t.angle})`}
          >
            <path
              d={wood}
              fill={side === 1 ? '#e7b770' : '#be8750'}
              stroke="#593b29"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M37 -51 Q20 -25 12 0 M13 16L7 40"
              fill="none"
              stroke="#fff1bc"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M22 -13L32 -33"
              stroke={ax}
              strokeWidth="5.6"
              strokeLinecap="round"
            />
            <path
              d="M20 -6L31 -29 M5 32L4 44"
              fill="none"
              stroke="#94623a"
              strokeWidth="1.25"
            />
          </g>
        ))}
      </g>
      <path
        d="M-14 -7 Q-4 -14 10 -7 L12 6 Q1 13 -10 8Z"
        fill="#806749"
        stroke="#452e23"
        strokeWidth="2"
      />
      {[-8, -4, 0, 4].map((x) => (
        <path
          key={x}
          d={`M${x} -8q6 4 4 15`}
          fill="none"
          stroke="#e9c780"
          strokeWidth="2.5"
        />
      ))}
      <circle data-peg-pin="" r="4.3" fill="#e2ac53" stroke="#664829" />
      {active && (
        <circle
          cx={h.x - t.x}
          cy={h.y - t.y}
          r="5.2"
          fill={ax}
          stroke="#fff0b0"
          strokeWidth="1.8"
        />
      )}
    </g>
  );
}
export function Clothes({
  j,
  selected,
  all = true,
  gust = false,
}: {
  j: Job;
  selected?: number;
  all?: boolean;
  gust?: boolean;
}) {
  return (
    <>
      <Cloth job={j} gust={gust} />
      {j.tools.map(
        (t, i) =>
          (all || t.state === 'cloth') && (
            <Peg key={i} i={i} t={t} active={i === selected} />
          ),
      )}
    </>
  );
}
export function Line({
  lo = 116,
  hi = 580,
  y = rope,
}: {
  lo?: number;
  hi?: number;
  y?: number;
}) {
  return (
    <g aria-hidden="true">
      <path
        d={`M${lo} ${y}H${hi}`}
        stroke="#503729"
        strokeWidth="10.4"
        strokeLinecap="round"
      />
      <path
        d={`M${lo} ${y - 1}H${hi}`}
        stroke="#d4aa66"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d={`M${lo} ${y - 1}H${hi}`}
        stroke="#f8df99"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
    </g>
  );
}
export function Section({ job, ix }: { job: Job; ix: number }) {
  const t = getTool(job, ix),
    depth = rope - t.y,
    cloth = clothAt(job, t.x),
    r = cloth ? 8.5 : 5.2;
  return (
    <g transform="translate(530 304)" data-peg-section="" pointerEvents="none">
      <circle r="49" fill="#304941" stroke="#d9b677" strokeWidth="4" />
      <circle r="46" fill="#eee2bd" />
      <svg
        x="-44"
        y="-44"
        width="88"
        height="88"
        viewBox={`-28 ${Math.min(0, 40 - depth)} 56 ${Math.max(56, depth + 16)}`}
        overflow="hidden"
      >
        <g transform={`translate(0 ${32 - depth})`}>
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1) rotate(${-t.angle})`}>
              <path
                d={wood}
                fill={side < 0 ? '#b17944' : '#e2af6c'}
                stroke="#644932"
                strokeWidth="1.2"
              />
              <circle r="6" fill="#bb874d" stroke="#644932" />
            </g>
          ))}
          <circle r="3" fill="#caa160" />
        </g>
        {cloth && (
          <circle
            cx="0"
            cy="32"
            r={r}
            fill={job.kind === 'fox' ? '#477fa2' : '#aa5747'}
            stroke="#f4d18e"
            strokeWidth=".6"
          />
        )}
        <circle
          data-peg-cord=""
          cx="0"
          cy="32"
          r="5.2"
          fill="#b68e59"
          stroke="#735d3e"
          strokeWidth=".65"
        />
        <path
          d="M-3 32q3-5 5-1m-4 3q2-3 4-2"
          stroke="#f6db98"
          strokeWidth="1"
          fill="none"
        />
        {t.state !== 'free' &&
          [-1, 1].map((side) => (
            <circle
              key={side}
              data-peg-contact={side}
              cx={side * r * Math.cos(rad(t.angle))}
              cy={32 - r * Math.sin(rad(t.angle))}
              r="1.15"
              fill="#fff5aa"
              stroke="#496649"
              strokeWidth=".6"
            />
          ))}
      </svg>
    </g>
  );
}
