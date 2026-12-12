import type { PointerEvent } from 'react';
import { height, windows, type StageLift } from './hydraulics';
import room from './workshop.webp';
import songbird from './songbird.webp';
import whale from './whale.webp';
import grip from './handle.webp';

type HandleEvents = {
  start: (e: PointerEvent<SVGGElement>) => void;
  move: (e: PointerEvent<SVGGElement>) => void;
  end: (e: PointerEvent<SVGGElement>) => void;
  cancel: (e: PointerEvent<SVGGElement>) => void;
};

export function Theatre({
  lift,
  round,
  bow = false,
  cue = false,
  handle,
}: {
  lift: StageLift;
  round: number;
  bow?: boolean | undefined;
  cue?: boolean;
  handle?: HandleEvents;
}) {
  const input = 15 + lift.stroke * 2;
  const platform = 27 - height(lift) * 4;
  const width = 4.1 * Math.sqrt(lift.area);
  const [low, high] = windows[round === 0 ? 0 : 1];
  const top = 27 - high * 4;
  const bottom = 27 - low * 4;
  const bird = round === 0;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 38"
      data-stroke={lift.stroke}
      data-area={lift.area}
    >
      <image href={room} width="64" height="38" preserveAspectRatio="none" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M29 30V32.5Q29 35 31.5 35H51Q54 35 54 32.5V30"
          stroke="#674a2d"
          strokeWidth="2.4"
        />
        <path
          d="M29 30V32.5Q29 35 31.5 35H51Q54 35 54 32.5V30"
          stroke="#a9e4dc"
          strokeWidth="1.85"
        />
        <path
          d="M29 30V32.5Q29 35 31.5 35H51Q54 35 54 32.5V30"
          stroke="#3b96aa"
          strokeWidth=".95"
        />
      </g>
      <g strokeLinejoin="round">
        <rect
          x="26.4"
          y="12"
          width="5.2"
          height="19"
          rx=".65"
          fill="#cee7da"
          fillOpacity=".63"
          stroke="#416d71"
          strokeWidth=".48"
        />
        <rect
          x="26.7"
          y={input}
          width="4.6"
          height={31 - input}
          fill="#62c6cd"
        />
        <path
          d="M27.2 13v16.9"
          opacity=".8"
          stroke="#f6fff1"
          strokeWidth=".4"
        />
        <path d="M26.4 30.7h5.2" stroke="#946738" strokeWidth=".85" />
        <rect
          x={54 - width / 2}
          y="9.8"
          width={width}
          height="21.2"
          rx=".55"
          fill="#b2dfd8"
          fillOpacity=".48"
          stroke="#527b80"
          strokeWidth=".45"
        />
        <rect
          x={54 - width / 2 + 0.24}
          y={platform}
          width={width - 0.48}
          height={31 - platform}
          fill="#58bac8"
        />
        <path
          d={`M${54 - width / 2 + 0.72} 11v18.6`}
          stroke="#e8fff9"
          strokeWidth=".36"
        />
        <path
          d={`M${54 - width / 2} 30.8h${width}`}
          stroke="#99723e"
          strokeWidth=".9"
        />
      </g>
      <g data-tilda-window="" fill="none" stroke="#ffdc72" strokeWidth=".42">
        <path d={`M46 ${top}H44.5V${bottom}H46M61 ${top}h1.4V${bottom}H61`} />
        <path d={`M45 ${bottom}H62`} strokeDasharray=".6 .6" opacity=".85" />
      </g>
      <rect
        x={54 - width / 2 + 0.12}
        y={platform}
        width={width - 0.24}
        height=".8"
        rx=".17"
        fill="#453e42"
      />
      <rect
        x="48.2"
        y={platform - 1.1}
        width="11.6"
        height="1.15"
        rx=".35"
        fill="#bd6847"
        stroke="#5d4334"
        strokeWidth=".27"
      />
      <path
        d={`M48.8 ${platform - 0.8}h10.3`}
        stroke="#f6b97b"
        strokeWidth=".24"
      />
      <g
        transform={bow ? `rotate(-12 54 ${platform - 1.1})` : undefined}
        data-tilda-bowing={bow}
      >
        <image
          data-tilda-puppet={bird ? 'songbird' : 'whale'}
          href={bird ? songbird : whale}
          x={bird ? 48.8 : 46.5}
          y={platform - 1.1 - (bird ? 9.2 : 8.6)}
          width={bird ? 10.4 : 15}
          height={bird ? 9.2 : 8.6}
          preserveAspectRatio="xMidYMax meet"
        />
      </g>
      <g
        data-handle=""
        onPointerDown={handle?.start}
        onPointerMove={handle?.move}
        onPointerUp={handle?.end}
        onPointerCancel={handle?.cancel}
      >
        <rect
          x="23.5"
          y={input - 8}
          width="11"
          height="11"
          rx="1"
          fill="transparent"
        />
        <path d={`M29 ${input - 4}v4`} stroke="#9e703c" strokeWidth="1.3" />
        <rect
          x="26.65"
          y={input - 0.55}
          width="4.7"
          height=".95"
          rx=".2"
          fill="#5b655b"
          stroke="#463e35"
          strokeWidth=".2"
        />
        <image
          href={grip}
          x="24.8"
          y={input - 7.3}
          width="8.4"
          height="6.9"
          preserveAspectRatio="xMidYMid meet"
        />
        {cue && (
          <path
            d={`M35 ${input - 6.8}v3.3m-1.45-1.35L35 ${input - 3.5}l1.45-1.35`}
            fill="none"
            stroke="#ffe597"
            strokeWidth=".7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>
    </svg>
  );
}
