import dancers from './dancers.webp';
import {
  at,
  bit,
  socket,
  toothBend,
  tracks,
  xTrack,
  type Dancer,
  type Score,
  type Track,
} from './cylinder';
const ink: Record<Track, string> = {
  low: '#ffac91',
  mid: '#ffdc73',
  high: '#8de1e0',
};
export function Motif({ track }: { track: Track | 'rest' }) {
  if (track === 'rest')
    return (
      <g fill="none" stroke="#d3cfb9" strokeWidth="2" strokeDasharray="2 3">
        <circle r="6.8" />
      </g>
    );
  return (
    <g fill={ink[track]} stroke="#422b33" strokeWidth="1.2">
      {track === 'mid' ? (
        <path d="m0-7 7 7-7 7-7-7Z" />
      ) : track === 'high' ? (
        <>
          <path d="M-6 7Q-8-8 7-8 9 2-6 7Z" />
          <path d="m-5 5 9-10" fill="none" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <ellipse cy="2.5" rx="6" ry="4.3" />
          <circle cx="-5.5" cy="-3.3" r="2.6" />
          <circle cy="-5.8" r="2.6" />
          <circle cx="5.5" cy="-3.3" r="2.6" />
        </>
      )}
    </g>
  );
}
export function Figure({ who, size }: { who: Dancer; size: number }) {
  const x = who === 'bird' ? 0 : 320,
    foot = who === 'bird' ? 202 : 117;
  return (
    <svg
      x={(-foot * size) / 320}
      y={(-306 * size) / 320}
      width={size}
      height={size}
      viewBox={x + ' 0 320 320'}
      overflow="hidden"
      data-box-figure={who}
    >
      <image href={dancers} width="640" height="320" />
    </svg>
  );
}
export function DancerFigure({
  who,
  x,
  y,
  size,
  mask,
  phase,
  beat,
}: {
  who: Dancer;
  x: number;
  y: number;
  size: number;
  mask: number;
  phase: number;
  beat: number;
}) {
  const voice = who === 'bird' ? bit.high : bit.low,
    active = (mask & voice) !== 0,
    middle = (mask & bit.mid) !== 0,
    amp = active ? 1 : middle ? 0.43 : 0;
  const lift = (who === 'bird' ? 18 : 11) * amp * phase,
    tilt = (who === 'bird' ? -16 : beat % 2 === 0 ? 13 : -13) * amp * phase;
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <ellipse
        cx="0"
        cy="1"
        rx={size * 0.21}
        ry={size * 0.035}
        fill="#342625"
        opacity=".54"
      />
      <g
        data-box-dancer={who}
        transform={'translate(0 ' + -lift + ') rotate(' + tilt + ')'}
      >
        <Figure who={who} size={size} />
      </g>
    </g>
  );
}
export function Drum({
  score,
  angle,
  mark,
}: {
  score: Score;
  angle: number;
  mark: number;
}) {
  const holes = Array.from({ length: 6 }, (_, s) => s);
  return (
    <>
      <defs>
        <linearGradient id="jori-wood" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#783e25" />
          <stop offset=".17" stopColor="#d59956" />
          <stop offset=".51" stopColor="#f3c584" />
          <stop offset=".83" stopColor="#c3884c" />
          <stop offset="1" stopColor="#6d3a23" />
        </linearGradient>
        <linearGradient id="jori-tine">
          <stop stopColor="#69777e" />
          <stop offset=".42" stopColor="#d7f0e9" />
          <stop offset="1" stopColor="#8c9fa0" />
        </linearGradient>
      </defs>
      <path
        d="M153 178H489"
        stroke="#3b241d"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path d="M156 175H490" stroke="#dcae65" strokeWidth="6" />
      <path
        d="M179 121Q171 178 179 235H419Q431 178 419 121Z"
        fill="url(#jori-wood)"
        stroke="#482c25"
        strokeWidth="4"
      />
      {[181, 190, 405, 416].map((x) => (
        <path
          key={x}
          d={'M' + x + ' 122q-8 51 0 112'}
          fill="none"
          stroke="#6b442b"
          strokeWidth="3"
          opacity=".75"
        />
      ))}
      {holes.map((s) => {
        const p = socket('low', s, angle);
        if (!p.visible) return null;
        return (
          <path
            key={s}
            d={'M193 ' + p.y + 'Q300 ' + (p.y + 2) + ' 403 ' + p.y}
            stroke="#8c582e"
            strokeWidth="1.4"
            opacity=".7"
            fill="none"
          />
        );
      })}
      <path
        d="m197 320 205-24v13l-205 25Z"
        fill="#856044"
        stroke="#493a32"
        strokeWidth="3"
      />
      <path d="m198 321 204-24" stroke="#ebbf76" strokeWidth="3" />
      {tracks.map((t, idx) => {
        const x = xTrack[t],
          bend = toothBend(score, t, angle),
          base = 320 - idx * 9,
          y = 237 + bend,
          glow = (mark & bit[t]) !== 0;
        return (
          <g key={t}>
            <path
              data-box-tooth={t}
              data-box-flex={bend}
              d={
                'M' +
                (x - 10) +
                ' ' +
                base +
                'Q' +
                (x - 8) +
                ' 269 ' +
                (x - 5) +
                ' ' +
                y +
                'Q' +
                x +
                ' ' +
                (y - 3) +
                ' ' +
                (x + 5) +
                ' ' +
                y +
                'Q' +
                (x + 7) +
                ' 269 ' +
                (x + 10) +
                ' ' +
                base +
                'Z'
              }
              fill="url(#jori-tine)"
              stroke="#4e5759"
              strokeWidth="2.4"
            />
            <circle
              data-box-tooth-tip={t}
              cx={x}
              cy={y}
              r="3.3"
              fill={glow ? ink[t] : '#bcc8bf'}
            />
            <path
              d={'M' + (x - 19) + ' ' + base + 'h38'}
              stroke="#a27e45"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <g transform={'translate(' + x + ' ' + (base - 12) + ')'}>
              <Motif track={t} />
            </g>
            {glow && (
              <path
                data-box-vibration={t}
                d={'M' + (x - 13) + ' 251q-8 6 -1 12m26-13q7 6 0 12'}
                stroke={ink[t]}
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      {holes.map((s) =>
        tracks.map((t) => {
          const p = socket(t, s, angle),
            inserted = (at(score, s) & bit[t]) !== 0;
          if (!p.visible) return null;
          return (
            <g key={t + s}>
              <ellipse
                data-box-hole={t + '-' + s}
                cx={p.x}
                cy={p.y}
                rx="9"
                ry={Math.max(1.7, 6 * p.front)}
                fill="#4a3229"
                stroke="#ead5a3"
                strokeWidth="2"
              />
              {inserted && (
                <g data-box-peg={t + '-' + s}>
                  <line
                    x1={p.x}
                    y1={p.y}
                    x2={p.x}
                    y2={p.tipY}
                    stroke="#4a3830"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <line
                    x1={p.x - 1}
                    y1={p.y}
                    x2={p.x - 1}
                    y2={p.tipY}
                    stroke="#ffd277"
                    strokeWidth="3.3"
                  />
                  <ellipse
                    data-box-peg-tip=""
                    cx={p.x}
                    cy={p.tipY}
                    rx="5.5"
                    ry={Math.max(2.4, 4 * p.front)}
                    fill={ink[t]}
                    stroke="#674522"
                    strokeWidth="1.6"
                  />
                </g>
              )}
              {p.front > 0.15 && (
                <ellipse
                  cx={p.x}
                  cy={p.y}
                  rx="24"
                  ry={Math.max(12, 18 * p.front)}
                  data-box-pick={t + '-' + s}
                  fill="transparent"
                />
              )}
            </g>
          );
        }),
      )}
    </>
  );
}
export function Crank({ angle }: { angle: number }) {
  const a = (angle * Math.PI) / 180,
    x = 490 + 42 * Math.cos(a),
    y = 178 + 42 * Math.sin(a);
  return (
    <g>
      <circle
        cx="490"
        cy="178"
        r="44"
        stroke="#a98352"
        fill="#503b32"
        fillOpacity=".42"
        strokeWidth="3.5"
      />
      <path
        d={'M490 178L' + x + ' ' + y}
        fill="none"
        stroke="#402a23"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d={'M490 178L' + x + ' ' + y}
        fill="none"
        stroke="#e0b371"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle
        data-box-pivot=""
        cx="490"
        cy="178"
        r="6.4"
        fill="#f3ce88"
        stroke="#624333"
        strokeWidth="2"
      />
      <g data-box-handle="" transform={'translate(' + x + ' ' + y + ')'}>
        <circle r="11.5" fill="#a05234" stroke="#492e27" strokeWidth="3" />
        <circle cx="-2.5" cy="-3" r="5" fill="#e69f61" />
        <circle r="22" data-box-pick="crank" fill="transparent" />
      </g>
    </g>
  );
}
export function Peg({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <path
        d="m-4 9 9-18"
        stroke="#422b20"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="m-4 9 9-18"
        stroke="#edb65f"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse
        cx="4.5"
        cy="-9"
        rx="7.5"
        ry="5"
        fill="#ffe2a1"
        stroke="#674322"
        strokeWidth="2"
      />
    </g>
  );
}
export function Cue({ angle, track }: { angle: number; track: Track }) {
  let p = socket(track, 0, angle);
  for (let i = 1; i < 6; i++) {
    const next = socket(track, i, angle);
    if (next.front > p.front + 0.001) p = next;
  }
  return (
    <g
      data-box-cue="place"
      pointerEvents="none"
      strokeLinecap="round"
      fill="none"
    >
      {['#4e392b', '#ffe39b'].map((col, i) => (
        <g key={col} stroke={col} strokeWidth={i ? 3 : 6}>
          <path
            d={
              'M167 231Q' +
              (167 + p.x) / 2 +
              ' ' +
              (p.y - 37) +
              ' ' +
              (p.x - 14) +
              ' ' +
              (p.y - 5)
            }
            strokeDasharray="4 7"
          />
          <path d={'m' + (p.x - 22) + ' ' + (p.y - 11) + ' 10 7-12 2'} />
        </g>
      ))}
    </g>
  );
}
