import {
  flags,
  height,
  peg,
  stock,
  type Flag,
  type Kind,
  type Point,
} from './paper';
export function Inks() {
  return (
    <defs>
      <radialGradient id="nori-balloon" cx=".35" cy=".24" r=".82">
        <stop stopColor="#ffba99" />
        <stop offset=".27" stopColor="#fc775c" />
        <stop offset=".66" stopColor="#de4a38" />
        <stop offset="1" stopColor="#982c3c" />
      </radialGradient>
      <linearGradient id="nori-felt" x2="1" y2="1">
        <stop stopColor="#91b894" />
        <stop offset=".5" stopColor="#58957f" />
        <stop offset="1" stopColor="#346f64" />
      </linearGradient>
      <linearGradient id="nori-sun" x2="1" y2="1">
        <stop stopColor="#2b9ba0" />
        <stop offset=".55" stopColor="#276d83" />
        <stop offset="1" stopColor="#22465f" />
      </linearGradient>
      <linearGradient id="nori-moon" x2="1" y2="1">
        <stop stopColor="#a05c75" />
        <stop offset=".5" stopColor="#824e74" />
        <stop offset="1" stopColor="#493956" />
      </linearGradient>
      <linearGradient id="nori-leaf" x2=".7" y2="1">
        <stop stopColor="#fff6a6" />
        <stop offset=".48" stopColor="#e9b957" />
        <stop offset="1" stopColor="#9b6829" />
      </linearGradient>
      <pattern
        id="nori-fuzz"
        width="12"
        height="9"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="m1 4 3-2m3 6 3-2"
          stroke="#eaf4c8"
          opacity=".37"
          strokeWidth="1.5"
        />
      </pattern>
    </defs>
  );
}
export function Felt() {
  const border = 'M90 116Q154 108 250 112l8 3-4 49q-71 6-159 1l-9-5z';
  return (
    <g data-confetti-felt="">
      <path d={border} fill="#3d5646" transform="translate(0 4)" />
      <path
        d={border}
        fill="url(#nori-felt)"
        stroke="#486750"
        strokeWidth="2"
      />
      <path d={border} fill="url(#nori-fuzz)" />
      <path
        d="M92 121q81-6 153-5l-2 44q-83 5-145 1z"
        fill="none"
        stroke="#b8d2a4"
        strokeDasharray="3 4"
        strokeWidth="2"
      />
    </g>
  );
}
export function Tissue({ kind }: { kind: Kind }) {
  const art = stock[kind];
  return (
    <g transform="scale(1.13)">
      <path
        data-confetti-paint=""
        d={art.shape}
        fill={art.ink}
        stroke="#674c59"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d={art.mark}
        stroke={art.accent}
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Banner({
  flag,
  children,
  final = false,
  shear = 0,
}: {
  flag: Flag;
  children?: React.ReactNode;
  final?: boolean;
  shear?: number;
}) {
  const place = final ? { x: flag === 'sun' ? 218 : 436, y: 72 } : flags[flag],
    scale = final ? 1.35 : 1,
    cloth = 'M0 0h91v106l-45.5 25L0 106Z',
    gold = flag === 'sun';
  return (
    <g
      transform={
        'translate(' + place.x + ' ' + place.y + ') scale(' + scale + ')'
      }
      data-confetti-flag={flag}
      data-final={final ? 'yes' : 'no'}
    >
      {final && (
        <g fill="none" stroke="#f8d67c" strokeWidth="2.3">
          {[15, 76].map((x) => (
            <path key={x} d={'M' + (x - 2) + ' 2v-7q2-6 5-1v8'} />
          ))}
        </g>
      )}
      <g
        transform={'matrix(1 0 ' + shear + ' 1 0 0)'}
        data-confetti-cloth={flag}
      >
        <path
          d={cloth}
          transform="translate(1 3)"
          fill="#503c39"
          opacity=".5"
        />
        <path
          d={cloth}
          fill={'url(#nori-' + flag + ')'}
          stroke={gold ? '#275260' : '#5c3a57'}
          strokeWidth="2.2"
        />
        <path
          d="M4 3h83v100l-41.5 23L4 103Z"
          stroke={gold ? '#a6dbb7' : '#d7adbf'}
          strokeDasharray="3 3"
          fill="none"
          strokeWidth="1.3"
        />
        <path d="M0 0h91v8H0Z" fill={gold ? '#bb9c55' : '#a97c79'} />
        {[8, 83].map((x) => (
          <circle key={x} cx={x} cy="4" r="2" fill="#534631" />
        ))}
        <g
          transform={'translate(45.5 ' + (height - 16) + ')'}
          fill="#f3d48f"
          stroke="#ecca7b"
          strokeWidth="1.2"
        >
          {gold ? (
            <>
              <circle r="3.5" />
              {[0, 60, 120].map((a) => (
                <path
                  key={a}
                  transform={'rotate(' + a + ')'}
                  d="M0-8v2M0 6v2"
                />
              ))}
            </>
          ) : (
            <path d="M3-6q-8-2-9 5-1 7 6 7 5 0 7-5-7 3-9-2-1-3 5-5Z" />
          )}
        </g>
        {children}
      </g>
    </g>
  );
}
export function Balloon({ b, q, cue }: { b: Point; q: number; cue: boolean }) {
  return (
    <g
      transform={'translate(' + b.x + ' ' + b.y + ')'}
      data-confetti-balloon=""
      data-x={b.x}
      data-y={b.y}
    >
      <path
        d="M0 31q9 11 2 17t6 17"
        stroke="#735244"
        strokeWidth="1.6"
        fill="none"
      />
      <path
        d="M-2 28l-3 7 10-1-3-7"
        fill="#b73e32"
        stroke="#792f35"
        strokeWidth="1.3"
      />
      <ellipse
        data-confetti-skin=""
        rx="26"
        ry="32"
        fill="url(#nori-balloon)"
        stroke="#963c39"
        strokeWidth="2.1"
      />
      <path
        d="M-17-10q0-12 11-14"
        stroke="#ffe0bd"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      {Array.from({ length: Math.floor(q * 8 + 0.001) }, (_, i) => (
        <path
          key={i}
          d="m0-31 4-5-4 0 3-6"
          fill="none"
          stroke="#ffe277"
          strokeWidth="2.6"
          strokeLinejoin="round"
          transform={'rotate(' + (28 + i * 43) + ')'}
        />
      ))}
      <ellipse rx="29" ry="35" fill="transparent" />
      {cue && (
        <g pointerEvents="none" data-confetti-cue="rub">
          {['#594632', '#ffe7a2'].map((col, i) => (
            <path
              key={col}
              d="M3 9Q29 19 52 12l-6-4m6 4-4 6M44 21Q19 29-8 21m7-5-7 5 6 5"
              fill="none"
              stroke={col}
              strokeWidth={i ? 3.2 : 6.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      )}
    </g>
  );
}
export function BrassLeaf({
  position,
  connected,
}: {
  position: Point;
  connected: boolean;
}) {
  return (
    <g>
      <path
        d={
          'M' +
          (peg.x - 19) +
          ' ' +
          (peg.y + 22) +
          'q-20 17 2 16t29-7Q' +
          (position.x + peg.x) / 2 +
          ' ' +
          (Math.max(position.y, peg.y) + 32) +
          ' ' +
          position.x +
          ' ' +
          position.y
        }
        stroke="#6c513a"
        fill="none"
        strokeWidth="3.7"
      />
      <path
        d={
          'M' +
          (peg.x - 19) +
          ' ' +
          (peg.y + 22) +
          'q-20 17 2 16t29-7Q' +
          (position.x + peg.x) / 2 +
          ' ' +
          (Math.max(position.y, peg.y) + 32) +
          ' ' +
          position.x +
          ' ' +
          position.y
        }
        stroke="#cf9564"
        fill="none"
        strokeWidth="1.8"
      />
      <circle
        cx={peg.x - 19}
        cy={peg.y + 22}
        r="5"
        fill="#977343"
        stroke="#584631"
        strokeWidth="2"
      />
      <g
        transform={'translate(' + position.x + ' ' + position.y + ')'}
        data-confetti-ground=""
        data-x={position.x}
        data-y={position.y}
        data-contact={connected ? 'yes' : 'no'}
      >
        <path d="M-12 12 0 0" fill="none" stroke="#794e2e" strokeWidth="4" />
        <path
          d="M-9 8Q-15-7 11-16 20-2 5 9q-8 6-14-1Z"
          fill="url(#nori-leaf)"
          stroke="#70542f"
          strokeWidth="2.4"
        />
        <path
          d="M-8 8 9-12m-9 9 0-5m3 2 6-1"
          fill="none"
          stroke="#fff1a7"
          strokeWidth="1.7"
        />
        <circle r="23" fill="transparent" />
        {connected && (
          <path
            d="m14-14 3-7m0 12 8-2m-13-7-1-8"
            stroke="#fff7ae"
            strokeWidth="2.7"
          />
        )}
      </g>
    </g>
  );
}
export function ContactShadow({
  x,
  y,
  z,
}: {
  x: number;
  y: number;
  z: number;
}) {
  return (
    <ellipse
      cx={x}
      cy={y + 2}
      rx={11 + z * 0.098}
      ry={3.5 + z * 0.052}
      fill="#514341"
      opacity={0.27 - z * 0.002}
      pointerEvents="none"
    />
  );
}
