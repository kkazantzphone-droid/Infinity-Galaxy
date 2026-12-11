import { useId } from 'react';
import {
  highWindow,
  pitchHeight,
  reachesWindow,
  waterY,
  type Note,
  type Voice,
  type Scene,
} from './pitches';
import { pondPictures, animalPictures } from './pictures';
const singingY = (note: Note) => 115 - pitchHeight(note) * 64;
const voices: readonly Voice[] = ['whistle', 'chime'];

export function Pond({
  scene,
  water,
  notes,
  last,
}: {
  scene: Scene;
  water: number;
  notes: Partial<Record<Voice, Note>>;
  last: Note | null;
}) {
  const id = useId();
  const waterline = waterY(water);
  const shape =
    'M77 26H93V42Q93 47 102 53Q110 58 110 67V120Q110 127 103 127H67Q60 127 60 120V67Q60 58 68 53Q77 47 77 42Z';
  return (
    <svg className="duet-pond" aria-hidden="true" viewBox="0 0 250 148">
      <defs>
        <clipPath id={id + '-bottle'}>
          <path d={shape} />
        </clipPath>
        <linearGradient
          id={id + '-water'}
          x2="0.85"
          y2="1"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor="#90e7dd" />
          <stop offset="1" stopColor="#269da7" />
        </linearGradient>
      </defs>
      <image
        href={pondPictures[scene]}
        width="250"
        height="148"
        preserveAspectRatio="xMidYMid slice"
      />
      <ellipse cx="85" cy="128" rx="29" ry="3" fill="#523b32" opacity=".37" />
      <path
        d={shape}
        fill="#b7e5df"
        fillOpacity=".42"
        stroke="#326571"
        strokeWidth="1.7"
      />
      <g clipPath={'url(#' + id + '-bottle)'}>
        <rect
          data-duet-water-paint=""
          x="58"
          y={waterline}
          width="54"
          height={130 - waterline}
          fill={'url(#' + id + '-water)'}
          fillOpacity=".86"
        />
        <path
          d={`M60 ${waterline}q12 -1.6 25 0t25 0`}
          fill="none"
          stroke="#dcfff1"
          strokeWidth="1.35"
        />
        <path
          d="M66 70v40m3-46 6-7m29 19v41"
          fill="none"
          stroke="#f4fff4"
          opacity=".79"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
      </g>
      <rect
        x="75.8"
        y="24.8"
        width="18.4"
        height="4.3"
        rx="1.4"
        stroke="#31525b"
        fill="#b6dcd0"
        strokeWidth="1.25"
      />
      <path
        d="M78 26h14"
        stroke="#315d64"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {voices.map((voice, index) => {
        const x = index ? 220 : 167,
          note = notes[voice],
          high = highWindow(scene, voice),
          top = high ? 50 : 90,
          bottom = high ? 76 : 116;
        const feet = note ? singingY(note) : 119,
          reached = note && reachesWindow(note, scene);
        return (
          <g
            key={voice}
            data-duet-perch={voice}
            data-duet-feet={feet}
            data-duet-match={!!reached}
          >
            <path
              d={`M${x} 129V42`}
              stroke="#695135"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path d={`M${x + 0.4} 128V43`} stroke="#f0c482" strokeWidth=".55" />
            <rect
              data-duet-window={voice}
              x={x - 19}
              y={top}
              width="38"
              height={bottom - top}
              rx="8"
              fill={reached ? '#ffe786' : '#fff4c2'}
              fillOpacity={reached ? 0.47 : 0.21}
              stroke="#fff1a7"
              strokeWidth={reached ? 1.8 : 1.2}
              strokeDasharray={reached ? undefined : '3 1.7'}
            />
            {!reached && (
              <image
                data-duet-target-picture={voice}
                x={x - 9}
                y={top + 2}
                width="18"
                height="16"
                opacity=".54"
                preserveAspectRatio="xMidYMax meet"
                href={animalPictures[voice]}
              />
            )}
            <path
              d={`M${x - 12} ${feet + 0.5}q12 2.4 24 -.4`}
              stroke={voice === 'whistle' ? '#9a6037' : '#4b7f55'}
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
            />
            <image
              data-duet-animal={voice}
              x={x - 18}
              y={feet - 27}
              width="36"
              height="27"
              preserveAspectRatio="xMidYMax meet"
              href={animalPictures[voice]}
            />
            {reached && (
              <path
                d={`M${x + 12} ${feet - 1}l2 2 4-5`}
                stroke="#ffef91"
                fill="none"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      {last && (
        <g
          fill="none"
          strokeLinecap="round"
          data-duet-wave={last.voice}
          data-duet-hz={last.hz}
        >
          {last.voice === 'whistle' ? (
            <path
              d="M73 23q9-7 18-3t16-2m-26 4q6-3 11-1"
              stroke="#fff1a9"
              strokeWidth="1.55"
            />
          ) : (
            <path
              d="M56 77q-5 5 0 10m-3-15q-10 10-1 20"
              stroke="#ffe0a6"
              strokeWidth="1.6"
            />
          )}
          <path
            d={Array.from(
              { length: 83 },
              (_, i) =>
                (i ? 'L' : 'M') +
                (116 + i * 0.47).toFixed(2) +
                ' ' +
                (
                  34 -
                  3 * Math.sin((i / 82) * Math.PI * 2 * (last.hz / 132))
                ).toFixed(2),
            ).join(' ')}
            stroke={last.voice === 'whistle' ? '#ffe891' : '#b8f1ee'}
            strokeWidth="1.4"
          />
        </g>
      )}
    </svg>
  );
}
