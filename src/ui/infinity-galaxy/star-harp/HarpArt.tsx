import { useId } from 'react';
import { bridge, strings, tones, type Harp, type Tone } from './strings';

export function Mark({ tone }: { tone: Tone }) {
  const d =
    tone === 'moon'
      ? 'M4 -10A10.5 10.5 0 1 0 11 4Q-4 9 4 -10Z'
      : tone === 'leaf'
        ? 'M-10 9Q-14 -7 11 -10Q13 8 -10 9Zm0 0 14 -14'
        : 'M0 -12 3.8 -4 12 -3 6 3 7 11 0 7 -8 11 -6 3 -12 -3 -4 -4Z';
  return (
    <path
      d={d}
      fill={strings[tone].ink}
      stroke="#594d55"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  );
}
export function HarpArt({
  s,
  pull,
  motion,
}: {
  s: Harp;
  pull: { tone: Tone; dx: number; y: number } | null;
  motion: boolean;
}) {
  const wood = useId();
  const active = s.phase === 'concert' ? s.notes[s.current] : s.sounded;
  return (
    <>
      <defs>
        <linearGradient
          id={wood}
          x2=".65"
          y2="1"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor="#edc68d" />
          <stop offset=".27" stopColor="#aa7149" />
          <stop offset=".55" stopColor="#be8754" />
          <stop offset=".84" stopColor="#774334" />
          <stop offset="1" stopColor="#d2a36a" />
        </linearGradient>
      </defs>
      <ellipse cx="352" cy="312" rx="157" ry="9" fill="#171d2d" opacity=".47" />
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M190 293Q203 261 207 214L213 70Q200 67 204 48Q209 30 233 40Q262 56 280 66L454 154Q478 164 494 181Q505 191 510 222L520 277Q522 300 500 309L210 310Q189 310 190 293ZM237 78 231 280 487 280 475 205Q473 187 451 177Z"
          fill={'url(#' + wood + ')'}
          fillRule="evenodd"
          stroke="#573d38"
          strokeWidth="5"
        />
        <path
          d="M213 54Q214 40 234 49L456 162Q484 175 491 193M202 293 222 287 488 287M217 270 226 80"
          fill="none"
          stroke="#f4d197"
          strokeWidth="3"
          opacity=".82"
        />
        <path
          d="M209 300q86 -6 157 -3t139 -3"
          fill="none"
          stroke="#784736"
          strokeWidth="2"
        />
        {tones.map((tone) => {
          const { x, y, ink } = strings[tone],
            selected = s.selected === tone && s.phase !== 'concert',
            plucked = active?.tone === tone;
          const dy = pull?.tone === tone ? pull.y : (bridge + y) / 2,
            dx = pull?.tone === tone ? pull.dx : plucked ? 3.5 : 0;
          const line = (n: number) =>
            'M' +
            x +
            ' ' +
            (y + 5) +
            ' L' +
            (x + n) +
            ' ' +
            dy +
            ' L' +
            x +
            ' ' +
            bridge;
          return (
            <g key={tone}>
              <path
                d={line(dx)}
                fill="none"
                stroke="#382f39"
                strokeWidth={plucked ? 8 : 6}
              />
              <path
                data-harp-string={tone}
                d={line(dx)}
                fill="none"
                stroke={ink}
                strokeWidth={plucked ? 4.4 : 3}
              >
                {motion && plucked && !pull && (
                  <animate
                    key={s.take}
                    attributeName="d"
                    values={[11, -7, 4, -2, dx].map(line).join(';')}
                    dur=".42s"
                    repeatCount="1"
                  />
                )}
              </path>
              <circle
                cx={x}
                cy={bridge}
                r="5"
                fill="#d5aa64"
                stroke="#714b38"
                strokeWidth="2"
              />
              <g
                data-harp-peg={tone}
                data-harp-tension={s.tension[tone]}
                data-harp-tuned={s.tuned[tone]}
                transform={'translate(' + x + ' ' + y + ')'}
              >
                {selected && (
                  <circle
                    r="21.5"
                    fill="none"
                    stroke="#fce4a4"
                    strokeWidth="2"
                    strokeDasharray="3 4"
                  />
                )}
                <circle
                  r="16.5"
                  fill="#644932"
                  stroke="#f3c788"
                  strokeWidth="2"
                />
                <g
                  data-harp-dial={tone}
                  transform={'rotate(' + (s.tension[tone] - 2) * 48 + ')'}
                >
                  <rect
                    x="-20"
                    y="-6.5"
                    width="40"
                    height="13"
                    rx="6"
                    fill="#d5ae6a"
                    stroke="#664531"
                    strokeWidth="2"
                  />
                  <circle cx="14" cy="0" r="2" fill="#fff1ba" />
                </g>
                <g transform="scale(.68)">
                  <Mark tone={tone} />
                </g>
                {s.tuned[tone] && (
                  <path
                    d="m8 13 5 5 10 -12"
                    stroke="#bbf6ba"
                    strokeWidth="4"
                    fill="none"
                  />
                )}
              </g>
              <g transform={'translate(' + x + ' 297) scale(.67)'}>
                <Mark tone={tone} />
              </g>
              {plucked && (
                <g
                  data-harp-ringing={tone}
                  transform={'translate(' + (x + 13) + ' ' + dy + ')'}
                  stroke={ink}
                  fill="none"
                  strokeWidth="2.7"
                >
                  <path d="M0 -11q7 11 0 22m7 -29q12 18 0 36" />
                </g>
              )}
            </g>
          );
        })}
        {!s.touched && (
          <g
            data-harp-cue="turn"
            transform="translate(272 90)"
            fill="none"
            strokeLinecap="round"
          >
            <path
              d="M22 -23A33 33 0 0 0 -29 -14l-2 -10m2 10 10 -1"
              stroke="#493d42"
              strokeWidth="8"
            />
            <path
              d="M22 -23A33 33 0 0 0 -29 -14l-2 -10m2 10 10 -1"
              stroke="#ffe8a6"
              strokeWidth="4.3"
            />
          </g>
        )}
      </g>
    </>
  );
}
