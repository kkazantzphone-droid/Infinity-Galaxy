import {
  along,
  sender,
  twig,
  type Neighbour,
  type Line,
  type Route,
  type Point,
} from './cord';
const chain = (points: Point[]) =>
  points
    .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2))
    .join(' ');
export function Cup({ p, blue = false }: { p: Point; blue?: boolean }) {
  const facing = blue ? -1 : 1;
  return (
    <g
      transform={`translate(${p.x} ${p.y}) scale(${facing} 1)`}
      stroke="#423e37"
      strokeWidth="2.8"
      strokeLinejoin="round"
    >
      <path
        d="M-1 -12 Q13 -18 44 -26 L44 25 Q17 17 -1 12 Q-8 0 -1 -12Z"
        fill={blue ? '#5195b9' : '#8ebf72'}
      />
      <path
        d="M10 -16 Q14 0 10 16 M17 -18 Q22 0 17 18 M26 -21 Q31 -1 26 20"
        fill="none"
        stroke={blue ? '#c2e5e9' : '#dae5a7'}
        strokeWidth="2.6"
      />
      <ellipse
        cx="43"
        cy="0"
        rx="9"
        ry="25"
        fill={blue ? '#345e76' : '#486e55'}
      />
      <ellipse cx="44" cy="0" rx="7" ry="22" fill="none" stroke="#f7e4a5" />
      <circle r="3" fill="#573e2f" />
    </g>
  );
}
function Twigs({ who }: { who: Neighbour }) {
  const [a, b, c] = twig(who),
    s = who === 'robin' ? 1 : -1;
  return (
    <g aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <path
        d={chain([a!, b!, c!])}
        stroke="#543a28"
        strokeWidth="16"
        fill="none"
      />
      <path
        d={chain([{ x: a!.x - 2, y: a!.y }, { x: b!.x - 2, y: b!.y }, c!])}
        stroke="#998052"
        strokeWidth="7"
        fill="none"
      />
      <g transform={`translate(${c!.x},${c!.y + s * 1}) scale(1,${s})`}>
        <path
          d="M1 1Q-17 -13 -18 -3Q-14 8 0 6M2 4Q13 -16 21 -10Q23 3 2 7"
          fill="#7fa548"
          stroke="#495e33"
          strokeWidth="2"
        />
      </g>
    </g>
  );
}
export function Ripples({
  cord,
  beats,
  progress,
}: {
  cord: Route;
  beats: number;
  progress: number;
}) {
  return (
    <g fill="none" strokeLinecap="round" pointerEvents="none">
      {Array.from({ length: beats }, (_, i) => {
        const f = progress - i * 0.17;
        if (f < 0 || f > cord.stop + 0.002) return null;
        const p = along(cord, f),
          amp =
            11 *
            (cord.outcome === 'slack' ? Math.max(0.18, 1 - f / cord.stop) : 1);
        return (
          <g
            key={i}
            data-phone-pulse={i}
            transform={`translate(${p.x} ${p.y})`}
          >
            <path
              d={`M-12 0Q-7 ${-amp * 2} 0 0T12 0`}
              stroke="#4c422f"
              strokeWidth="7"
            />
            <path
              d={`M-12 0Q-7 ${-amp * 2} 0 0T12 0`}
              stroke="#ffdf72"
              strokeWidth="4"
            />
            <circle r="3.5" fill="#fff3aa" stroke="none" />
          </g>
        );
      })}
    </g>
  );
}
export const reelCentre = { x: 142, y: 285 };
export function PhoneLine({
  who,
  line,
  cord,
  progress,
  result,
}: {
  who: Neighbour;
  line: Line;
  cord: Route;
  progress: number | null;
  result: string;
}) {
  const path = chain(cord.points),
    end = line.end,
    rc = reelCentre,
    hit = along(cord, cord.stop);
  return (
    <>
      <Twigs who={who} />
      <path
        d={path}
        fill="none"
        stroke="#493a29"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        data-phone-cord=""
        d={path}
        fill="none"
        stroke="#f5d894"
        strokeWidth="3.4"
        strokeDasharray="9 3"
      />
      {progress !== null && (
        <Ripples cord={cord} beats={line.beats} progress={progress} />
      )}
      {result === 'slack' || result === 'twig' ? (
        <g
          data-phone-stop={result}
          transform={`translate(${hit.x} ${hit.y})`}
          fill="none"
          stroke="#fce399"
          strokeWidth="4"
        >
          <circle r="13" />
          <path d="M-22 0h5m34 0h5M0 -22v5" />
        </g>
      ) : null}
      <g data-phone-part="sender">
        {progress === null && result === '' && (
          <g
            aria-hidden="true"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {['#594c37', '#fff0a7'].map((colour, i) => (
              <path
                key={colour}
                stroke={colour}
                strokeWidth={i ? 3.5 : 7}
                d="M56 133l8 13m-21-3 13 8m16-24 0 15"
              />
            ))}
          </g>
        )}
        <Cup p={sender} blue />
        <rect
          x={sender.x - 78}
          y={sender.y - 49}
          width="103"
          height="98"
          rx="34"
          fill="transparent"
        />
      </g>
      <g data-phone-part="receiver">
        {result === 'twig' && (
          <g
            aria-hidden="true"
            transform={`translate(${end.x + 62} ${end.y}) scale(1 ${who === 'robin' ? 1 : -1})`}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            {['#594c37', '#ffe991'].map((colour, i) => (
              <path
                key={colour}
                d="M0 10v-39m-9 10 9-11 9 11"
                stroke={colour}
                strokeWidth={i ? 3.5 : 7}
              />
            ))}
          </g>
        )}
        {result === 'heard' && (
          <g
            data-phone-answer=""
            aria-hidden="true"
            transform={`translate(${end.x + 10} ${end.y - 58})`}
          >
            <path
              d="M-23 -17q27 -9 55 0v23q-15 5-24 4l-10 10v-11q-15 1-21-5Z"
              fill="#fff1bc"
              stroke="#674938"
              strokeWidth="2.8"
            />
            {Array.from({ length: line.beats }, (_, i) => (
              <circle
                key={i}
                cx={4 + (i - (line.beats - 1) / 2) * 12}
                cy="-4"
                r="4"
                fill="#826237"
              />
            ))}
          </g>
        )}
        <Cup p={end} />
        <path
          d={`M${end.x + 21} ${end.y - 32}v-11m-5 5 5-6 5 6m-5 56v11m-5-5 5 6 5-6`}
          fill="none"
          stroke="#fff4c2"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect
          x={end.x - 24}
          y={end.y - 50}
          width="104"
          height="100"
          rx="32"
          fill="transparent"
        />
      </g>
      <g data-phone-part="reel" transform={`translate(${rc.x} ${rc.y})`}>
        {result === 'slack' && (
          <g
            aria-hidden="true"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {['#584832', '#ffe991'].map((colour, i) => (
              <path
                key={colour}
                d="M-35-23a42 42 0 0 1 71 4m-12-3 14 6 2-14"
                stroke={colour}
                strokeWidth={i ? 3.5 : 7}
              />
            ))}
          </g>
        )}
        <circle r="33" fill="#866039" stroke="#503729" strokeWidth="4" />
        <circle r="24" fill="#d7a364" stroke="#553928" strokeWidth="3" />
        <g transform={`rotate(${(411 - line.length) * 2})`}>
          <path d="M-17 1h34M0 -17v34" stroke="#9e7042" strokeWidth="3" />
          <path d="M0 0L17 -13" stroke="#523c2c" strokeWidth="6" />
          <circle
            cx="18"
            cy="-14"
            r="6"
            fill="#a0cba5"
            stroke="#443f2e"
            strokeWidth="2"
          />
        </g>
        <circle r="48" fill="transparent" />
      </g>
    </>
  );
}
export function MemoryLine({
  who,
  line,
  cord,
  progress,
  selected,
}: {
  who: Neighbour;
  line: Line;
  cord: Route;
  progress: number | null;
  selected: boolean;
}) {
  const y = who === 'robin' ? 4 : 166,
    scale = 0.67,
    d = chain(cord.points);
  return (
    <g
      data-phone-keepsake={who}
      data-x={line.end.x}
      data-y={line.end.y}
      data-length={line.length}
      data-beats={line.beats}
      data-playing={selected}
      transform={`translate(58 ${y - 32}) scale(${scale})`}
    >
      <path d={d} fill="none" stroke="#473728" strokeWidth="8" />
      <path d={d} fill="none" stroke="#ffe2a3" strokeWidth="4" />
      <Cup p={sender} blue />
      <Cup p={line.end} />
      {progress !== null && (
        <Ripples cord={cord} beats={line.beats} progress={progress} />
      )}
      {Array.from({ length: line.beats }, (_, i) => (
        <circle
          key={i}
          cx={sender.x - 30 + i * 12}
          cy={sender.y + 39}
          r="4.3"
          fill="#ffd46a"
          stroke="#5b482f"
          strokeWidth="2"
        />
      ))}
      <path
        d={d}
        fill="none"
        stroke="transparent"
        strokeWidth="44"
        vectorEffect="non-scaling-stroke"
      />
      <rect
        x={sender.x - 69}
        y={sender.y - 40}
        width="97"
        height="85"
        fill="transparent"
      />
      <rect
        x={line.end.x - 17}
        y={line.end.y - 40}
        width="86"
        height="85"
        fill="transparent"
      />
    </g>
  );
}
