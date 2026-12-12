import { useId } from 'react';
import type { KeyboardEvent } from 'react';
import dial from './dial.webp';
import grip from './grip.webp';
import fly from './fly.webp';
import lantern from './lantern.webp';
import landscape from './workshop.webp';
import { driveAngle, mechanism, slotEnd, slotStart } from './movement';
import type { WheelSize } from './wheels';

export function CounterArt({
  angle,
  size,
  cue,
  label,
  onKey,
}: {
  angle: number;
  size: WheelSize;
  cue: boolean;
  label: string;
  onKey: (e: KeyboardEvent<SVGGElement>) => void;
}) {
  const mask = useId();
  const { pinX, pinY, output, engaged } = mechanism(angle);
  const slotAngles = [216, 288, 0, 72, 144];
  return (
    <>
      <image
        href={landscape}
        x="-50"
        y="-8"
        width="229"
        height="128"
        preserveAspectRatio="none"
      />
      <defs>
        <mask
          id={mask}
          maskUnits="userSpaceOnUse"
          x="68"
          y="12"
          width="104"
          height="102"
        >
          <circle cx="120" cy="63" r="49.5" fill="white" />
          {slotAngles.map((a) => (
            <g key={a} transform={`rotate(${a} 120 63)`}>
              <path
                d={`M${120 + slotStart},63h${slotEnd - slotStart + 5}`}
                fill="none"
                stroke="black"
                strokeWidth="5.2"
                strokeLinecap="round"
              />
              <circle
                transform="rotate(36 120 63)"
                cx="179"
                cy="63"
                r="24"
                fill="black"
              />
            </g>
          ))}
        </mask>
      </defs>
      <g
        data-asta-fast=""
        data-angle={angle}
        transform={`rotate(${angle} 61 63)`}
      >
        <image href={dial} x="25" y="27" width="72" height="72" />
        {Array.from({ length: size }, (_, i) => (
          <g key={i} transform={`rotate(${-driveAngle(i, size)} 61 63)`}>
            <image href={fly} x="55" y="30" width="12" height="11" />
          </g>
        ))}
        <circle
          cx="61"
          cy="63"
          r="5"
          fill="#432619"
          stroke="#ffe0a2"
          strokeWidth="1.5"
        />
      </g>
      <g
        data-asta-slow=""
        data-angle={output}
        transform={`rotate(${output} 120 63)`}
      >
        <image
          href={dial}
          x="69"
          y="12"
          width="102"
          height="102"
          mask={`url(#${mask})`}
        />
        {slotAngles.map((a) => (
          <g key={a} transform={`rotate(${a} 120 63)`}>
            <path
              data-asta-slot=""
              data-start={slotStart}
              data-end={slotEnd}
              d={`M${120 + slotStart},60h${slotEnd - slotStart}m-${slotEnd - slotStart},6h${slotEnd - slotStart}`}
              fill="none"
              stroke="#fff0b0"
              strokeWidth="1.2"
            />
            <image x="141" y="56" width="13" height="14" href={lantern} />
          </g>
        ))}
        <circle
          cx="120"
          cy="63"
          r="6"
          fill="#392f26"
          stroke="#f8c763"
          strokeWidth="2"
        />
      </g>
      <circle
        data-asta-peg=""
        data-engaged={engaged}
        cx={pinX}
        cy={pinY}
        r="2.35"
        fill="#fff099"
        stroke="#73451e"
        strokeWidth="1.3"
      />
      <path
        d="M56 21h10l-5 5zM116 9h8l-4 5z"
        fill="#fff8b6"
        stroke="#412d21"
        strokeWidth="1.2"
      />
      <circle data-asta-rim="" cx="61" cy="63" r="36" fill="transparent" />
      <g
        role="button"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKey}
        transform={`rotate(${angle} 61 63)`}
      >
        <image href={grip} x="85" y="54" width="18" height="18" />
        <circle data-asta-grip="" cx="94" cy="63" r="19" fill="transparent" />
      </g>
      {cue && (
        <path
          data-asta-cue=""
          d="M96 68 Q99 78 90 84m0-7v7l7-1"
          stroke="#fff3ba"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          pointerEvents="none"
          style={{ filter: 'drop-shadow(0 1px 1px #362b20)' }}
        />
      )}
    </>
  );
}
