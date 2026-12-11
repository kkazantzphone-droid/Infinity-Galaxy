import type { Beat, Cue, Lead, Point, Voice } from './conduct';
import { audible } from './conduct';
import players from './players.webp';
export function PlayerPicture({ player }: { player: Lead }) {
  return (
    <svg
      data-band-paint={player}
      viewBox={player === 'frog' ? '0 0 320 320' : '320 0 320 320'}
      width="100%"
      height="100%"
      overflow="hidden"
    >
      <image href={players} width="640" height="320" />
    </svg>
  );
}
export function Mark({ voice }: { voice: Voice }) {
  return (
    <svg viewBox="0 0 40 34" className="band-mark" aria-hidden="true">
      {voice === 'rest' ? (
        <>
          <circle
            cx="20"
            cy="17"
            r="13"
            fill="#e1e9d9"
            stroke="#698384"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
          <path
            d="M15 17h10"
            stroke="#6b8181"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </>
      ) : voice === 'both' ? (
        <>
          <svg x="0" y="0" width="22" height="31">
            <PlayerPicture player="frog" />
          </svg>
          <svg x="18" y="3" width="22" height="30">
            <PlayerPicture player="bird" />
          </svg>
        </>
      ) : (
        <PlayerPicture player={voice} />
      )}
    </svg>
  );
}
export function BandArt({
  beat,
  tip,
  prepared,
  aim,
  first,
  picnic,
}: {
  beat: Beat | null;
  tip: Point;
  prepared: boolean;
  aim: Cue;
  first: Lead | null;
  picnic: boolean;
}) {
  const force = (p: Lead) =>
      beat && audible(beat, p) && !prepared ? beat.amplitude : 0,
    waitingFor = (p: Lead) => prepared && (aim === p || aim === 'both');
  const frog = force('frog'),
    bird = force('bird'),
    foot = {
      x: 219,
      y: 197 + (frog ? frog * 0.066 : waitingFor('frog') ? -13 : -4),
    },
    angle = bird ? -(6 + bird * 0.095) : waitingFor('bird') ? 8 : 0,
    rad = (angle * Math.PI) / 180;
  const beak = {
    x: 450 - 44.8 * Math.cos(rad) + 92.4 * Math.sin(rad),
    y: 198 - 44.8 * Math.sin(rad) - 92.4 * Math.cos(rad),
  };
  const boardY = bird ? beak.y : 112;
  return (
    <>
      <defs>
        <linearGradient id="pia-leaf" x2=".1" y2="1">
          <stop stopColor="#9abc65" />
          <stop offset="1" stopColor="#557b48" />
        </linearGradient>
        <linearGradient id="pia-wood" x2=".1" y2="1">
          <stop stopColor="#f4ce79" />
          <stop offset=".6" stopColor="#c49151" />
          <stop offset="1" stopColor="#845c36" />
        </linearGradient>
      </defs>
      <ellipse cx="221" cy="220" rx="74" ry="12" fill="#3c6348" opacity=".36" />
      <ellipse cx="448" cy="219" rx="68" ry="11" fill="#3c6348" opacity=".36" />
      <path
        d="M145 203q66-23 143-2-2 17-64 20-55-1-79-18z"
        fill="url(#pia-leaf)"
        stroke="#577749"
        strokeWidth="2.4"
      />
      <path
        d="M157 197q58-16 120 0l-7 12q-48 18-102 0z"
        fill="#bf9258"
        stroke="#805d40"
        strokeWidth="2"
      />
      <path
        data-band-membrane=""
        d={'M158 197Q219 ' + (197 + frog * 0.132) + ' 278 197Q219 179 158 197Z'}
        fill="#c1cc7d"
        stroke="#71894c"
        strokeWidth="2"
      />
      {[171, 187, 207, 230, 251, 265].map((x, i) => (
        <path
          key={x}
          d={'M' + x + ' 199l' + (i % 2 ? -4 : 4) + ' 12'}
          stroke="#e7ce81"
          strokeWidth="2"
        />
      ))}
      <g
        data-band-player="frog"
        data-strength={frog}
        transform={
          'translate(' +
          foot.x +
          ' ' +
          foot.y +
          ') scale(1 ' +
          (1 - frog * 0.00105) +
          ')'
        }
      >
        <svg x="-60" y="-114.5" width="120" height="120">
          <PlayerPicture player="frog" />
        </svg>
        <circle r="0" data-band-foot="frog" />
      </g>
      <path
        d="M378 202q52-22 136-1-7 18-70 20-45 0-66-19z"
        fill="url(#pia-leaf)"
        stroke="#5d8050"
        strokeWidth="2.6"
      />
      <path
        d="M364 116l8 84 11 1-7-84z"
        fill="url(#pia-wood)"
        stroke="#80603b"
        strokeWidth="2"
      />
      <path
        data-band-reed=""
        d={
          'M358 112Q377 109 ' +
          (bird ? beak.x : 407) +
          ' ' +
          boardY +
          'l6 1-1 6q-31 2-55-2Z'
        }
        fill="url(#pia-wood)"
        stroke="#80603b"
        strokeWidth="2.2"
      />
      <path
        d="m368 130 10-1m-7 21 9-1m-5 25 8-1"
        stroke="#b48b52"
        strokeWidth="2.5"
      />
      <g
        data-band-player="bird"
        data-strength={bird}
        data-angle={angle}
        transform={'translate(450 198) rotate(' + angle + ')'}
      >
        <svg x="-50" y="-112" width="120" height="120">
          <PlayerPicture player="bird" />
        </svg>
        <circle cx="-44.8" cy="-92.4" r="0" data-band-bill="" />
      </g>
      {(['frog', 'bird'] as const).map((p) => {
        const f = force(p),
          x = p === 'frog' ? 219 : 448;
        return f > 0 ? (
          <g
            key={p}
            data-band-rings={p}
            data-level={f}
            fill="none"
            stroke={p === 'frog' ? '#d9f3ad' : '#ffe6aa'}
            strokeWidth="2.6"
          >
            {[0, 1, 2].map((n) => (
              <ellipse
                key={n}
                cx={x}
                cy={218 + n * 4}
                rx={14 + f * 0.23 + n * 8}
                ry={3.5 + n * 2.7 + f * 0.025}
                opacity={1 - n * 0.18}
              />
            ))}
          </g>
        ) : null;
      })}
      {beat?.voice === 'rest' && !prepared && (
        <g data-band-silence="" transform="translate(331 147)">
          <circle
            r="22"
            fill="#dbeddf"
            opacity=".89"
            stroke="#789796"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path
            d="M-9 0H9"
            stroke="#627e80"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      )}
      {!picnic && (
        <>
          <path
            d="M142 280Q315 280 503 280"
            data-band-line=""
            fill="none"
            stroke="#3b5f59"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M142 280H503"
            stroke="#ffd681"
            strokeWidth="3"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />
          {first && !prepared && (
            <g data-band-cue="lift" pointerEvents="none">
              {['#344c48', '#ffde82'].map((stroke, i) => {
                const a = first === 'frog' ? 242 : 412,
                  sign = first === 'frog' ? -1 : 1;
                return (
                  <path
                    key={stroke}
                    d={
                      'M' +
                      tip.x +
                      ' ' +
                      tip.y +
                      'Q' +
                      (tip.x + sign * 16) +
                      ' ' +
                      (tip.y - 46) +
                      ' ' +
                      a +
                      ' 213m' +
                      -sign * 12 +
                      ' 2 ' +
                      sign * 13 +
                      ' -3 ' +
                      -sign * 1 +
                      ' 13'
                    }
                    fill="none"
                    stroke={stroke}
                    strokeWidth={i ? 3.5 : 7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}
            </g>
          )}
          {prepared && (
            <g data-band-cue="down" pointerEvents="none">
              <path
                d={'M' + tip.x + ' ' + (tip.y + 12) + 'V277m-6-8 6 8 6-8'}
                fill="none"
                stroke="#ffdc77"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          )}
        </>
      )}
      {
        <g
          data-band-baton=""
          data-x={tip.x}
          data-y={tip.y}
          transform={'translate(' + tip.x + ' ' + tip.y + ')'}
        >
          <path
            d="M-32 31-2-1 1 1-29 34z"
            fill="#f2d492"
            stroke="#7d6646"
            strokeWidth="1.7"
          />
          <path
            d="m-33 32 12-11"
            stroke="#664839"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="m-33 30 10-9"
            stroke="#cc9c61"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle data-band-tip="" r="3" fill="#fff1c1" stroke="#89734f" />
          <path
            data-band-grip=""
            d="M-32 32 0 0"
            fill="none"
            stroke="transparent"
            strokeWidth="58"
            strokeLinecap="round"
          />
        </g>
      }
    </>
  );
}
