import { useId } from 'react';
import {
  xs,
  elevations,
  line,
  pathAt,
  radius,
  trace,
  type Bed,
  type Heights,
  type Post,
  type Trip,
} from './rolling';
import marbles from './marbles.webp';
import cups from './cups.webp';
export function Cup({
  bed,
  x,
  y,
  w = 78,
}: {
  bed: Bed;
  x: number;
  y: number;
  w?: number;
}) {
  return (
    <svg
      x={x - w / 2}
      y={y}
      width={w}
      height={(w * 5) / 6}
      viewBox={(bed === 'tulip' ? 0 : 240) + ' 0 240 200'}
      overflow="hidden"
      pointerEvents="none"
    >
      <image href={cups} width="480" height="200" />
    </svg>
  );
}
export function Marble({
  bed,
  x,
  y,
  angle,
  r = radius,
}: {
  bed: Bed;
  x: number;
  y: number;
  angle: number;
  r?: number;
}) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
      data-hill-ball={bed}
      data-cx={x}
      data-cy={y}
      data-angle={angle}
    >
      <svg
        x={-r}
        y={-r}
        width={2 * r}
        height={2 * r}
        viewBox={(bed === 'tulip' ? 0 : 200) + ' 0 200 200'}
        overflow="hidden"
        pointerEvents="none"
      >
        <image href={marbles} width="400" height="200" />
      </svg>
    </g>
  );
}
export function Railway({
  bed,
  heights,
  selected = 1,
  trip,
  frame,
  ghost = '',
  active = false,
  cue = false,
}: {
  bed: Bed;
  heights: Heights;
  selected?: Post;
  trip: Trip | null;
  frame: number;
  ghost?: string;
  active?: boolean;
  cue?: boolean;
}) {
  const ys = elevations(bed, heights),
    d = line(ys),
    sample = trip?.frames[frame],
    start = pathAt(ys, xs[0]);
  const end = ys[4],
    clip = useId(),
    railClip = useId(),
    fill = bed === 'tulip' ? '#f7ac69' : '#8ad6dc';
  return (
    <g
      data-hill-profile={bed}
      data-heights={heights.join(',')}
      data-frame={frame}
    >
      <path
        d="M37 326H573"
        stroke="#674b35"
        strokeWidth="11"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = xs[i] ?? 0,
          y = ys[i] ?? 200;
        return (
          <g key={i}>
            <path
              d={
                'M' +
                (x - 8) +
                ' 324V' +
                (y + 3) +
                'Q' +
                x +
                ' ' +
                (y - 2) +
                ' ' +
                (x + 8) +
                ' ' +
                (y + 3) +
                'V324Z'
              }
              fill="#b88551"
              stroke="#5b422f"
              strokeWidth="2"
            />
            <path
              d={'M' + (x - 3) + ' 315q5-45 0-' + Math.max(3, 305 - y)}
              fill="none"
              stroke="#d7a773"
              strokeWidth="2"
              opacity=".8"
            />
            <rect
              x={x - 16}
              y="316"
              width="32"
              height="10"
              rx="3"
              fill="#806045"
              stroke="#553e30"
              strokeWidth="2"
            />
          </g>
        );
      })}
      <defs>
        <clipPath id={railClip}>
          <path d={d + ' V337 H58 Z'} />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + railClip + ')'}>
        <path
          d={d}
          transform="translate(0 5)"
          fill="none"
          stroke="#70482d"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d={d}
          data-hill-track=""
          fill="none"
          stroke="#d29758"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d={d} fill="none" stroke="#ffdfa1" strokeWidth="1.2" />
      </g>
      {ghost && (
        <path
          data-hill-ghost=""
          d={ghost}
          fill="none"
          stroke="#936e73"
          strokeWidth="1.6"
          strokeDasharray="4 4"
          opacity=".82"
        />
      )}
      {trip && (
        <path
          data-hill-trail=""
          d={trace(trip, frame)}
          fill="none"
          stroke={bed === 'tulip' ? '#ab4550' : '#286e85'}
          strokeWidth="2.4"
          strokeDasharray="4 2"
          strokeLinecap="round"
        />
      )}
      <g data-hill-receiver={bed} data-x={xs[4]} data-y={end}>
        <Cup bed={bed} x={xs[4]} y={end - 31} />
      </g>
      <Marble
        bed={bed}
        x={sample?.cx ?? start.cx}
        y={sample?.cy ?? start.cy}
        angle={sample?.angle ?? 0}
      />
      <defs>
        <clipPath id={clip}>
          <rect
            x="510"
            y={end - (bed === 'tulip' ? 2 : 7)}
            width="90"
            height="68"
          />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + clip + ')'} pointerEvents="none">
        <Cup bed={bed} x={xs[4]} y={end - 31} />
      </g>
      {sample && (
        <circle
          data-hill-contact=""
          cx={sample.x}
          cy={sample.floor}
          r="1.15"
          fill="#fbe8b6"
          pointerEvents="none"
        />
      )}
      {heights.map((h, i) => {
        const x = xs[i + 1];
        if (x === undefined) return null;
        return (
          <g
            key={i}
            data-hill-post={i}
            data-hill-grip={active ? i : undefined}
            data-y={h}
            transform={'translate(' + x + ' ' + (h + 23) + ')'}
          >
            <circle
              r="12"
              fill={i === selected && active ? '#ffe9a4' : fill}
              stroke="#614432"
              strokeWidth="2.4"
            />
            {i === 0 ? (
              <path d="M-5 4 0-5 5 4Z" fill="#945431" />
            ) : i === 1 ? (
              <path d="M0-6 6 0 0 6-6 0Z" fill="#935b30" />
            ) : (
              <circle r="4.3" fill="#896649" />
            )}
            {active && <circle r="46" fill="transparent" />}
          </g>
        );
      })}
      {cue && (
        <g
          transform={'translate(300 ' + (heights[1] + 23) + ')'}
          pointerEvents="none"
        >
          {['#4d3e2d', '#ffeaaa'].map((stroke, i) => (
            <path
              key={stroke}
              d="M0 0 Q16 13 8 44m-5-9 5 10 8-7"
              fill="none"
              stroke={stroke}
              strokeWidth={i ? 3 : 7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      )}
      {active && (
        <circle
          data-hill-launch=""
          cx={start.cx}
          cy={start.cy}
          r="45"
          fill="transparent"
        />
      )}
    </g>
  );
}
