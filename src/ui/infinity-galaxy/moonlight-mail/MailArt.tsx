import type { Box, Flight, Point, State } from './orbit';
import { boxes, launch, line, arrowScale } from './orbit';
import moon from './moon.webp';
import nix from './nix.webp';
import blue from './star-box.webp';
import red from './flower-box.webp';

export function Parcel({
  p,
  frame,
  replay = false,
}: {
  p: Point;
  frame: number;
  replay?: boolean;
}) {
  return (
    <g
      transform={'translate(' + p.x + ' ' + p.y + ')'}
      data-mail-parcel={replay ? undefined : ''}
      data-mail-replay-parcel={replay ? '' : undefined}
      data-x={p.x}
      data-y={p.y}
      data-frame={frame}
      aria-hidden="true"
    >
      <g transform="rotate(-10)">
        <rect
          x="-16"
          y="-11"
          width="32"
          height="22"
          rx="3"
          fill="#fff1cb"
          stroke="#794953"
          strokeWidth="2"
        />
        <path
          d="m-15-9 15 13 15-13"
          fill="none"
          stroke="#8b5a58"
          strokeWidth="2"
        />
        <circle cy="3" r="3.5" fill="#db6666" />
      </g>
    </g>
  );
}
function BoxArt({ box, stamped }: { box: Box; stamped: boolean }) {
  const p = boxes[box];
  return (
    <g data-mail-box={box} transform={'translate(' + p.x + ' ' + p.y + ')'}>
      <ellipse cx="0" cy="33" rx="41" ry="7" fill="#badcfc" opacity=".22" />
      <image
        href={box === 'star' ? blue : red}
        x="-35"
        y="-42"
        width="70"
        height="78"
      />
      {stamped && (
        <g transform="translate(24 -28)">
          <circle r="13" fill="#264653" stroke="#ffe5a0" strokeWidth="2" />
          <path
            d="m-7 0 5 5 9-11"
            fill="none"
            stroke="#ffe5a0"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}
export function MailArt({
  s,
  hint,
  forecast,
  replay,
}: {
  s: State;
  hint: Point | null;
  forecast: Flight | null;
  replay: { box: Box; frame: number } | null;
}) {
  const end = s.phase === 'chart',
    aim = s.phase === 'aim';
  const display = end && replay ? s.book[replay.box] : s.run;
  const frame = end ? (replay?.frame ?? 0) : s.frame;
  const tip = {
    x: launch.x + s.push.x * arrowScale,
    y: launch.y + s.push.y * arrowScale,
  };
  const angle = (Math.atan2(s.push.y, s.push.x) * 180) / Math.PI;
  return (
    <>
      <image
        href={moon}
        x="247"
        y="147"
        width="106"
        height="106"
        opacity={end ? 0.85 : 1}
      />
      {(['star', 'flower'] as const).map((box) => (
        <BoxArt key={box} box={box} stamped={!!s.book[box]} />
      ))}
      {!end && <image href={nix} x="39" y="147" width="120" height="99" />}
      {end &&
        (['star', 'flower'] as const).map((box) => {
          const flight = s.book[box];
          return (
            flight && (
              <polyline
                key={box}
                data-mail-track={box}
                points={line(flight.points)}
                fill="none"
                stroke={box === 'star' ? '#86def9' : '#ffb498'}
                strokeWidth="4"
                strokeDasharray={box === 'flower' ? '3 7' : undefined}
                strokeLinecap="round"
              />
            )
          );
        })}
      {aim && forecast && (
        <polyline
          data-mail-preview=""
          points={line(forecast.points.slice(0, 22))}
          fill="none"
          stroke="#fff1ad"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="1 9"
        />
      )}
      {aim && hint && (
        <g
          data-mail-guide=""
          stroke="#a9ecf7"
          fill="none"
          strokeWidth="3"
          strokeDasharray="4 5"
        >
          <line x1={launch.x} y1={launch.y} x2={hint.x} y2={hint.y} />
          <circle cx={hint.x} cy={hint.y} r="18" />
        </g>
      )}
      {aim && (
        <g data-mail-arrow="" aria-hidden="true">
          <line
            x1={launch.x}
            y1={launch.y}
            x2={tip.x}
            y2={tip.y}
            stroke="#062839"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <line
            x1={launch.x}
            y1={launch.y}
            x2={tip.x}
            y2={tip.y}
            stroke="#ffdc84"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx={tip.x}
            cy={tip.y}
            r="21"
            fill="#12394a"
            stroke="#ffeab0"
            strokeWidth="3"
          />
          <path
            d="M-11 0h19m-7-8 9 8-9 8"
            transform={
              'translate(' + tip.x + ' ' + tip.y + ') rotate(' + angle + ')'
            }
            fill="none"
            stroke="#ffe69a"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            data-mail-handle=""
            cx={tip.x}
            cy={tip.y}
            r="27"
            fill="transparent"
          />
          <Parcel p={launch} frame={0} />
        </g>
      )}
      {s.run && !aim && !end && (
        <polyline
          data-mail-flying-path=""
          points={line(s.run.points.slice(0, s.frame + 1))}
          fill="none"
          stroke="#ffe1a0"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      {display && (!end || replay) && (
        <Parcel
          p={display.points[frame] ?? launch}
          frame={frame}
          replay={end}
        />
      )}
    </>
  );
}
