import { cups, handleX, mouth, pivot, type Flower, type Pump } from './water';
export function Paints() {
  return (
    <defs>
      <linearGradient id="lulu-brass" x2="0" y2="1">
        <stop stopColor="#ffe99c" />
        <stop offset=".44" stopColor="#f8c963" />
        <stop offset=".66" stopColor="#c4863b" />
        <stop offset="1" stopColor="#83532a" />
      </linearGradient>
      <linearGradient id="lulu-glass" x2=".8" y2="1">
        <stop stopColor="#dffff3" stopOpacity=".93" />
        <stop offset=".35" stopColor="#98dfd4" stopOpacity=".71" />
        <stop offset="1" stopColor="#4c9f9e" stopOpacity=".88" />
      </linearGradient>
      <linearGradient id="lulu-fold" x2="1" y2=".3">
        <stop stopColor="#174b43" />
        <stop offset=".5" stopColor="#549f78" />
        <stop offset=".65" stopColor="#81bf88" />
        <stop offset="1" stopColor="#245848" />
      </linearGradient>
      <radialGradient id="lulu-gold">
        <stop stopColor="#fff4b1" />
        <stop offset=".55" stopColor="#ffd451" />
        <stop offset="1" stopColor="#ed9e35" />
      </radialGradient>
      <radialGradient id="lulu-pink">
        <stop stopColor="#fff1df" />
        <stop offset=".57" stopColor="#f1a2c1" />
        <stop offset="1" stopColor="#bc588e" />
      </radialGradient>
      <clipPath id="lulu-glass-mask">
        <rect x="194" y="291" width="56" height="66" rx="14" />
      </clipPath>
    </defs>
  );
}
export function Bloom({
  flower,
  open,
  moon = false,
  badge = false,
}: {
  flower: Flower;
  open: boolean;
  moon?: boolean;
  badge?: boolean;
}) {
  const { x, rim } = cups[flower],
    gold = flower === 'buttercup',
    ink = gold ? '#765021' : '#773d63',
    p = gold ? 'url(#lulu-gold)' : 'url(#lulu-pink)',
    spread = open ? 1 : 0.52;
  return (
    <g
      transform={'translate(' + x + ' 264)'}
      data-fountain-cup={badge ? undefined : flower}
      data-open={open ? 'yes' : 'no'}
    >
      <ellipse cy="28" rx={gold ? 36 : 43} ry="6" fill="#204b44" opacity=".5" />
      <path
        d="M0 24q-25-24-40-10 12 13 40 10 24 11 39-2-22-12-39 2"
        fill="#498563"
        stroke="#264e44"
        strokeWidth="1.7"
      />
      <path d="M-1 22Q-3 13 0 7" fill="none" stroke="#527b43" strokeWidth="4" />
      <g transform={'scale(' + spread + ' 1)'}>
        {(gold ? [-55, -26, 0, 26, 55] : [-65, -44, -21, 0, 21, 44, 65]).map(
          (a, i) => (
            <g key={a} transform={'rotate(' + a + ' 0 7)'}>
              <path
                d={
                  gold
                    ? 'M0 9Q-19-2-13-15Q-8-22-2-17Q3-23 9-16Q14-5 0 9'
                    : 'M0 10Q-13-3-7-13L0-27Q16-9 0 10'
                }
                fill={p}
                stroke={ink}
                strokeWidth="1.5"
              />
              <path
                d="M0 6Q-3-3 0-13"
                fill="none"
                stroke={i % 2 ? '#f9deb1' : '#fff4cd'}
                opacity=".55"
              />
            </g>
          ),
        )}
      </g>
      <path
        d={'M-' + rim + ' 0Q0 22 ' + rim + ' 0'}
        fill={gold ? '#c08c37' : '#935480'}
        stroke={ink}
        strokeWidth="2"
      />
      <ellipse
        rx={rim}
        ry="3.3"
        fill={open ? '#c5fcf1' : '#314c50'}
        stroke={gold ? '#fff092' : '#ffbadd'}
        strokeWidth="2.2"
      />
      {open && (
        <g fill={moon ? '#fff3a1' : '#fdf8bb'}>
          <circle cx="-24" cy="-19" r="2" />
          <circle cx="23" cy="-28" r="2.6" />
          <path d="m-20-34 2-5 2 5 5 2-5 2-2 5-2-5-5-2z" />
        </g>
      )}
    </g>
  );
}
export function Tap({
  angle,
  active,
  interactive = true,
}: {
  angle: number;
  active: boolean;
  interactive?: boolean;
}) {
  const m = mouth(angle);
  return (
    <g>
      <path d="M220 308v-43" stroke="#754d31" strokeWidth="19" />
      <path d="M220 308v-43" stroke="url(#lulu-brass)" strokeWidth="14" />
      <g
        transform={
          'translate(' + pivot.x + ' ' + pivot.y + ') rotate(' + -angle + ')'
        }
        strokeLinejoin="round"
      >
        <path
          d="M-5-6 28-5 32-10 37-9 37 9 32 10 28 5-5 7z"
          fill="url(#lulu-brass)"
          stroke="#62472f"
          strokeWidth="2.4"
        />
        <path d="M1-3 28-3" stroke="#ffe59e" strokeWidth="2" />
      </g>
      <circle
        cx={m.x}
        cy={m.y}
        r="2.6"
        fill="#c6fff7"
        data-fountain-nozzle=""
      />
      <circle
        cx="220"
        cy="259"
        r="9"
        stroke="#795333"
        strokeWidth="2.5"
        fill="#e1a952"
      />
      <circle cx="220" cy="259" r="3" fill="#835b31" />
      {interactive && (
        <circle
          data-fountain-grip="angle"
          cx={m.x}
          cy={m.y}
          r="24"
          fill="transparent"
        />
      )}
      <g
        data-fountain-grip={interactive ? 'tap' : undefined}
        transform="translate(270 299)"
        data-fountain-tap={active ? 'open' : 'shut'}
      >
        <rect
          x="-18"
          y="9"
          width="35"
          height="8"
          rx="4"
          fill="url(#lulu-brass)"
          stroke="#6b4a2d"
          strokeWidth="2"
        />
        <path d="M0 9V0" stroke="#825634" strokeWidth="5" />
        <g
          transform={'rotate(' + (active ? -52 : 0) + ')'}
          fill="#c95a43"
          stroke="#593d32"
          strokeWidth="2"
        >
          <path d="M-14-6Q-21-9-19 0Q-16 7-9 3H9Q18 7 19 0Q20-7 12-6Q2-2-1-3z" />
          <circle r="3" fill="#f3c878" />
        </g>
        {interactive && (
          <rect x="-24" y="-20" width="48" height="45" fill="transparent" />
        )}
      </g>
    </g>
  );
}
function Valve({
  x,
  y,
  open,
  id,
}: {
  x: number;
  y: number;
  open: boolean;
  id: 'inlet' | 'outlet';
}) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      data-fountain-inlet={id === 'inlet' ? '' : undefined}
      data-fountain-outlet={id === 'outlet' ? '' : undefined}
      data-open={open ? 'yes' : 'no'}
    >
      <rect
        x="-13"
        y="-8"
        width="26"
        height="16"
        rx="6"
        fill="#384741"
        stroke="#d4ae72"
        strokeWidth="2"
      />
      <path
        d="M-3-5Q3-1-2 7Q-8 3-3-5z"
        fill={open ? '#bfee88' : '#68a877'}
        stroke="#d2ed9b"
        transform={'rotate(' + (open ? -69 : 0) + ' -3 -5)'}
      />
      {open && (
        <path
          d="M0 3h7l-3-3m3 3-3 3"
          fill="none"
          stroke="#fff3bf"
          strokeWidth="1.7"
        />
      )}
    </g>
  );
}
export function PumpPicture({
  pump,
  active,
  angle,
  cue,
}: {
  pump: Pump;
  active: boolean;
  angle: number;
  cue: boolean;
}) {
  const x = handleX(pump.opening),
    w = (x - 93) / 6,
    waterY = 306 + pump.charge * 10;
  return (
    <g>
      <path
        d="M88 350v21h135v-14"
        stroke="#6f5131"
        fill="none"
        strokeWidth="11"
        strokeLinejoin="round"
      />
      <path
        d="M88 350v21h135v-14"
        stroke="#d6b36d"
        fill="none"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M52 323h37v13" stroke="#a78b59" fill="none" strokeWidth="7" />
      <Valve id="inlet" x={68} y={323} open={pump.valve === 'inlet'} />
      <Valve id="outlet" x={159} y={371} open={pump.valve === 'outlet'} />
      <g data-fountain-bellows="">
        <path
          d={'M88 320L' + x + ' 322V358L88 361Z'}
          fill="#224935"
          stroke="#573f2b"
          strokeWidth="3.5"
        />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={
              'M' +
              (91 + i * w) +
              ' 322l' +
              w / 2 +
              ' -5 ' +
              w / 2 +
              ' 6v31l-' +
              w / 2 +
              ' 7 -' +
              w / 2 +
              ' -4z'
            }
            fill="url(#lulu-fold)"
            stroke="#37533e"
            strokeWidth="1.4"
          />
        ))}
        <rect
          x="83"
          y="317"
          width="10"
          height="47"
          rx="4"
          fill="url(#lulu-brass)"
          stroke="#694c2a"
          strokeWidth="2"
        />
      </g>
      <g data-fountain-grip="pump">
        <rect
          x={x - 5}
          y="315"
          width="10"
          height="49"
          rx="4"
          fill="url(#lulu-brass)"
          stroke="#62482e"
          strokeWidth="2"
        />
        <ellipse
          data-fountain-handle=""
          cx={x}
          cy="340"
          rx="13"
          ry="15"
          fill="#82c98c"
          stroke="#264c43"
          strokeWidth="3"
        />
        <path
          d={'M' + (x + 3) + ' 332q-7-3-9 4'}
          stroke="#dcf8b4"
          strokeWidth="3"
          fill="none"
        />
        <circle cx={x} cy="340" r="23" fill="transparent" />
      </g>
      <rect
        x="193"
        y="290"
        width="58"
        height="68"
        rx="15"
        fill="url(#lulu-glass)"
        stroke="#43594d"
        strokeWidth="3"
      />
      <g clipPath="url(#lulu-glass-mask)">
        <path d={'M194 ' + waterY + 'q14-5 28 0t29 0v55h-57z'} fill="#319da0" />
        <path
          d={'M194 ' + waterY + 'q14-5 28 0t29 0'}
          fill="none"
          stroke="#d0fff0"
          strokeWidth="2.7"
        />
        {Array.from({ length: Math.ceil(pump.charge * 4) }, (_, i) => (
          <circle
            key={i}
            cx={203 + (i % 4) * 11}
            cy={300 + Math.floor(i / 4) * 9}
            r={2.2 + (i % 3) * 0.65}
            fill="#ffefac"
            stroke="#648578"
          />
        ))}
      </g>
      <rect
        x="196"
        y="285"
        width="52"
        height="9"
        rx="4"
        fill="url(#lulu-brass)"
        stroke="#7c6337"
        strokeWidth="2"
      />
      <path d="M202 305v37" stroke="#eaffdd" strokeWidth="2.4" opacity=".65" />
      <g data-fountain-grip="vent" transform="translate(242 280)">
        <circle r="7" fill="#e5954a" stroke="#80512f" strokeWidth="2" />
        <circle r="12" fill="transparent" />
      </g>
      <Tap angle={angle} active={active} />
      {cue && (
        <g
          pointerEvents="none"
          data-fountain-cue="squeeze"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {['#274137', '#ffdf77'].map((col, i) => (
            <path
              key={col}
              d={'M' + x + ' 339Q150 323 120 337m8-11-9 12 15 1'}
              stroke={col}
              strokeWidth={i ? 4 : 8}
            />
          ))}
        </g>
      )}
    </g>
  );
}
