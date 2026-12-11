import { useId } from 'react';
import {
  dimensions,
  pieces,
  seam,
  sizeAngle,
  type Pattern,
  type Piece,
} from './glass';
import { cuts } from './pictures';

const radius = 69;
export function Rosette({
  pattern,
  editable = false,
  active = 0,
  spin = 0,
}: {
  pattern: Pattern;
  editable?: boolean;
  active?: Piece;
  spin?: number;
}) {
  const id = useId(),
    wedgeId = id + 'w',
    diskId = id + 'd',
    glaze = id + 'g',
    rim = id + 'r';
  const n = pattern.sectors,
    half = sizeAngle(n) / 2;
  const x = radius * Math.cos(half),
    dy = radius * Math.sin(half);
  const sector = `M0 0 L${x} ${-dy} A${radius} ${radius} 0 0 1 ${x} ${dy}Z`;
  const join = seam(pattern),
    gapTip = join.tip,
    nextTip = join.twin;
  return (
    <g
      data-scope-rosette=""
      data-scope-sectors={n}
      data-scope-spin={spin}
      data-scope-gap={join.gap}
      data-scope-joined={join.joined}
      transform={`rotate(${spin})`}
    >
      <defs>
        <clipPath id={wedgeId}>
          <path d={sector} />
        </clipPath>
        <clipPath id={diskId}>
          <circle r={radius} />
        </clipPath>
        <radialGradient id={glaze} cx=".36" cy=".35" r=".75">
          <stop stopColor="#fff9cd" />
          <stop offset=".71" stopColor="#dfecdb" />
          <stop offset="1" stopColor="#87aaaa" />
        </radialGradient>
        <linearGradient id={rim} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#764728" />
          <stop offset=".27" stopColor="#fae8a9" />
          <stop offset=".48" stopColor="#a06831" />
          <stop offset=".77" stopColor="#efc775" />
          <stop offset="1" stopColor="#784d30" />
        </linearGradient>
      </defs>
      <circle r="75" fill={`url(#${rim})`} stroke="#67472f" strokeWidth="1.7" />
      <circle
        r={radius + 1}
        fill={`url(#${glaze})`}
        stroke="#655340"
        strokeWidth="1.5"
      />
      <g clipPath={`url(#${diskId})`}>
        {Array.from({ length: n }, (_, k) => {
          const sign = k % 2 ? -1 : 1;
          return (
            <g
              key={k}
              transform={`rotate(${(360 * k) / n}) scale(1 ${sign})`}
              clipPath={`url(#${wedgeId})`}
              data-scope-reflection={k}
              data-scope-sign={sign}
            >
              <path
                d={sector}
                fill={k % 2 ? '#fce5b5' : '#e0f2e8'}
                fillOpacity=".37"
                stroke={editable && k === 0 ? '#ab783d' : '#7d9390'}
                strokeWidth={editable && k === 0 ? 1.15 : 0.45}
              />
              {pieces.map((i) => {
                const part = pattern.glass[i],
                  { w, h } = dimensions(part, i);
                return (
                  <g
                    key={i}
                    data-scope-piece={i}
                    data-scope-cut={part.cut}
                    transform={`translate(${part.x} ${part.y}) rotate(${part.tilt})`}
                  >
                    <image
                      href={cuts[part.cut]}
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                    />
                    {editable && (
                      <rect
                        data-scope-grip={i}
                        data-scope-copy={k}
                        x={-w / 2 - 2}
                        y={-h / 2 - 3}
                        width={w + 4}
                        height={h + 6}
                        rx="4"
                        fill="transparent"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        <circle r="5.1" fill="#dbb367" stroke="#997143" strokeWidth=".8" />
        <circle r="2" fill="#fbe8b6" />
        {editable && (
          <g pointerEvents="none">
            <path
              d={`M${gapTip.x} ${gapTip.y}L${nextTip.x} ${nextTip.y}`}
              fill="none"
              stroke="#5b4135"
              strokeWidth="1.35"
              strokeDasharray="1.6 1.8"
            />
            {[gapTip, nextTip].map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={join.joined ? 2.45 : 1.75}
                fill={join.joined ? '#ffe787' : '#fff7cd'}
                stroke="#85592a"
                strokeWidth=".85"
              />
            ))}
            {!join.joined && active === 0 && (
              <g
                transform={`translate(${pattern.glass[0].x - 6} ${pattern.glass[0].y + join.side * 9}) rotate(${join.side * 90})`}
              >
                <path
                  d="M-10 0H0l-3.3 -2.7M0 0l-3.3 2.7"
                  fill="none"
                  stroke="#67472f"
                  strokeWidth="3.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M-10 0H0l-3.3 -2.7M0 0l-3.3 2.7"
                  fill="none"
                  stroke="#fff094"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
          </g>
        )}
      </g>
      {editable && (
        <g
          data-scope-collar=""
          fill="none"
          stroke="transparent"
          strokeWidth="10"
        >
          <circle r="74" />
          <path
            d="M-16 -71Q-7 -74 5-74m-4-3 5 3-4 3"
            fill="none"
            stroke="#544126"
            strokeWidth="1.6"
          />
        </g>
      )}
    </g>
  );
}
