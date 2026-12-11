import {
  ground,
  landing,
  last,
  initialFrame,
  type Meadow,
  type Frame,
  type Flight,
  type Cloth,
} from './fall';
import coral from './coral.webp';
import teal from './teal.webp';
import gift from './gift.webp';
import bag from './bag.webp';
import daisies from './daisies.webp';
import bluebells from './bluebells.webp';
const clothArt = { teal, coral },
  parcels = { daisies: gift, bluebells: bag };
export function Canopy({ cloth }: { cloth: Cloth }) {
  return (
    <image
      href={clothArt[cloth]}
      x="-18"
      y="-13"
      width="36"
      height="27"
      preserveAspectRatio="xMidYMid meet"
    />
  );
}
export function Trail({ frames }: { frames: Frame[] }) {
  const final = frames.at(-1);
  const samples = frames.filter((_, i) => i % 5 === 0);
  if (final && samples.at(-1) !== final) samples.push(final);
  return (
    <path
      data-para-trail=""
      d={samples
        .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2))
        .join(' ')}
      fill="none"
      stroke="#fff4b8"
      strokeWidth="3.3"
      strokeDasharray="4 5"
      strokeLinecap="round"
      pointerEvents="none"
    />
  );
}
export function Blanket({ who }: { who: Meadow }) {
  const { x, r } = landing(who),
    c = who === 'daisies' ? '#f4cb73' : '#a2bcd5';
  return (
    <g transform={`translate(${x} ${ground + 21})`} pointerEvents="none">
      <ellipse rx={r + 12} ry="13" fill="#354a37" opacity=".27" />
      <path
        d={`M${-r + 7}-12 ${r - 9}-12 ${r + 5} 9 ${-r - 7} 11Z`}
        fill={c}
        stroke="#695644"
        strokeWidth="3"
      />
      {[-24, -8, 8, 24].map((offset) => (
        <path
          key={offset}
          d={`M${offset}-10l5 18m-15 0 42-1`}
          stroke="#fff1d2"
          strokeWidth="2"
          opacity=".8"
        />
      ))}
      <g transform="translate(0 -3)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse
            key={a}
            cx="0"
            cy="-4"
            rx="2.4"
            ry="4"
            transform={`rotate(${a})`}
            fill={who === 'daisies' ? '#fff5cf' : '#607dad'}
          />
        ))}
        <circle r="2.7" fill="#c69446" />
      </g>
    </g>
  );
}
function Wind({ who }: { who: Meadow }) {
  const right = who === 'daisies',
    x = right ? 46 : 574;
  return (
    <g
      transform={`translate(${x} 135) scale(${right ? 1 : -1} 1)`}
      pointerEvents="none"
    >
      <path d="M1 27v-47" stroke="#69543d" strokeWidth="3" />
      <path
        d="M0-20q12-7 27 0l17-4-3 10-19 2q-15-6-21-2Z"
        fill="#f3bd75"
        stroke="#705336"
        strokeWidth="2"
      />
      <path d="M11-22v9m11-7v9m12-11-3 10" stroke="#bd745b" strokeWidth="4" />
    </g>
  );
}
export function MovingParcel({
  who,
  cloth,
  f,
  opened,
  interactive = false,
  ring = false,
  pull = 0,
  setup = false,
}: {
  who: Meadow;
  cloth: Cloth;
  f: Frame;
  opened: boolean;
  interactive?: boolean;
  ring?: boolean;
  pull?: number;
  setup?: boolean;
}) {
  const fill = f.fill,
    width = opened ? 32 + (cloth === 'teal' ? 134 : 106) * fill : 34;
  const canopyBottom = f.y - 12 - fill * 39,
    canopyTop = Math.max(2, canopyBottom - (opened ? 12 + fill * 30 : 8));
  return (
    <>
      {opened && (
        <g data-para-canopy="" data-fill={fill} pointerEvents="none">
          {[-0.45, -0.18, 0.18, 0.45].map((t) => (
            <line
              key={t}
              x1={f.x + width * t}
              y1={canopyBottom - 5}
              x2={f.x + (t < 0 ? -14 : 14)}
              y2={f.y - 6}
              stroke="#655d51"
              strokeWidth="1.8"
            />
          ))}
          <image
            href={clothArt[cloth]}
            x={f.x - width / 2}
            y={canopyTop}
            width={width}
            height={Math.max(7, canopyBottom - canopyTop)}
            preserveAspectRatio="none"
          />
        </g>
      )}
      <g
        data-para-part={interactive ? 'parcel' : undefined}
        transform={`translate(${f.x} ${f.y})`}
      >
        {!opened && (
          <path
            d="M-18-9q1-18 17-11 13-9 24 6l-7 9Z"
            fill={cloth === 'teal' ? '#609ca2' : '#df9472'}
            stroke="#675040"
            strokeWidth="2"
          />
        )}
        <image href={parcels[who]} x="-29" y="-23" width="58" height="47" />
        {setup && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {['#594c37', '#fff0ad'].map((c, i) => (
              <path
                key={c}
                stroke={c}
                strokeWidth={i ? 3 : 6}
                d="M-37 0h-14l5-6m-5 6 5 6M37 0h14l-5-6m5 6-5 6"
              />
            ))}
          </g>
        )}
        {interactive && (
          <path
            d="M-6 0H6"
            fill="none"
            stroke="transparent"
            strokeWidth="44"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
          />
        )}
      </g>
      {ring && (
        <g
          data-para-part="ring"
          transform={`translate(${f.x + 47} ${f.y + 9 + pull})`}
        >
          <path
            d={`M-8 -3Q-14 -14 -29 ${-10 - pull}`}
            fill="none"
            stroke="#816235"
            strokeWidth="3"
          />
          <ellipse
            rx="12"
            ry="14"
            fill="#fff4bd"
            fillOpacity=".42"
            stroke="#6e502e"
            strokeWidth="6"
          />
          <ellipse
            rx="12"
            ry="14"
            fill="none"
            stroke="#ffd574"
            strokeWidth="3"
          />
          <path
            d="M0 19v13m-5-5 5 6 5-6"
            fill="none"
            stroke="#735131"
            strokeWidth="3.5"
          />
          <path
            d="M-.1 0h.2"
            stroke="transparent"
            strokeWidth="44"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
          />
        </g>
      )}
    </>
  );
}
export function Field({
  who,
  flight,
  f,
  setup,
  fall,
  pull,
  success,
}: {
  who: Meadow;
  flight: Flight;
  f: Frame;
  setup: boolean;
  fall: boolean;
  pull: number;
  success: boolean;
}) {
  return (
    <>
      <Wind who={who} />
      <Blanket who={who} />
      {!setup && <Trail frames={flight.frames} />}
      {success && (
        <g
          transform={`translate(${f.x + 30} ${f.y - 22})`}
          fill="#fff0a7"
          stroke="#a36a32"
          strokeWidth="1.7"
        >
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d="m0-7 2 5 6 1-5 3 1 5-5-2-4 3 1-6-4-3 6-1Z"
              transform={`translate(${i * 13} ${(i % 2) * 8})`}
            />
          ))}
        </g>
      )}
      <MovingParcel
        who={who}
        cloth={flight.cloth}
        f={f}
        opened={!setup && flight.opened !== null}
        ring={fall && flight.opened === null}
        pull={pull}
        setup={setup}
        interactive={setup}
      />
    </>
  );
}
export function Keepsake({
  who,
  flight,
  cursor,
  playing,
}: {
  who: Meadow;
  flight: Flight;
  cursor: number;
  playing: boolean;
}) {
  const x = who === 'daisies' ? 17 : 316,
    y = who === 'daisies' ? 91 : 124,
    at = flight.frames[cursor] ?? initialFrame(flight.start);
  return (
    <g
      data-para-keepsake={who}
      data-start={flight.start}
      data-cloth={flight.cloth}
      data-opened={flight.opened ?? ''}
      data-landed={last(flight).x}
      data-frame={cursor}
      data-playing={playing}
      transform={`translate(${x} ${y}) scale(.46)`}
    >
      <rect
        x="-5"
        y="-5"
        width="630"
        height="375"
        rx="16"
        stroke="#8a6e46"
        strokeWidth="5"
        fill="#f4d8ac"
      />
      <image
        href={who === 'daisies' ? daisies : bluebells}
        width="620"
        height="365"
        preserveAspectRatio="none"
      />
      <Blanket who={who} />
      <Trail frames={flight.frames} />
      <MovingParcel
        who={who}
        cloth={flight.cloth}
        f={at}
        opened={flight.opened !== null && at.y >= flight.opened}
      />
      <rect width="620" height="365" fill="transparent" />
    </g>
  );
}
