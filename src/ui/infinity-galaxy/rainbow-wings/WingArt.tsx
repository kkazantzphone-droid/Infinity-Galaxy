import { useId } from 'react';
import {
  frontAt,
  lifted,
  paperHeight,
  waterLine,
  type Band,
  type Ink,
  type Point,
  type Print,
  type Sheet,
  type State,
} from './paper';
import round from './round.webp';
import tail from './tail.webp';
import berry from './berry.webp';
import leaf from './leaf.webp';
const papers = { round, tail },
  pens = { berry, leaf },
  mixed = { berry: '#734568', leaf: '#407b72' };
export function Sample({ name }: { name: Ink | Sheet }) {
  return (
    <img
      src={name === 'berry' || name === 'leaf' ? pens[name] : papers[name]}
      alt=""
      draggable={false}
    />
  );
}
function Butterfly({
  sheet,
  print,
  x,
  y,
  folded,
}: {
  sheet: Sheet;
  print: Print;
  x: number;
  y: number;
  folded: boolean;
}) {
  const mask = useId(),
    wash = useId();
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      data-wings-keepsake={sheet}
      data-front={print.front}
      data-depth={print.depth}
      data-folded={folded ? 'true' : 'false'}
    >
      <ellipse rx="108" ry="85" fill="transparent" />
      <g transform={'scale(' + (folded ? 0.29 : 1) + ' 1)'}>
        <defs>
          <mask
            id={mask}
            x="-100"
            y="-80"
            width="200"
            height="160"
            maskUnits="userSpaceOnUse"
            style={{ maskType: 'alpha' }}
          >
            <image
              href={papers[sheet]}
              x="-100"
              y="-80"
              width="200"
              height="160"
              preserveAspectRatio="none"
            />
          </mask>
          <filter id={wash} x="-35%" y="-70%" width="170%" height="240%">
            <feGaussianBlur stdDeviation="1.8" />
          </filter>
        </defs>
        <image
          href={papers[sheet]}
          x="-100"
          y="-80"
          width="200"
          height="160"
          preserveAspectRatio="none"
        />
        <g mask={'url(#' + mask + ')'}>
          {([-1, 1] as const).map((side) => (
            <g
              key={side}
              data-wing-print={side < 0 ? 'left' : 'right'}
              transform={'scale(' + side + ' 1)'}
            >
              {print.bands.map((b) => {
                const cx = 48 + b.x * 0.51,
                  cy = 33 - b.y * 0.53;
                return (
                  <g
                    key={b.index + b.id}
                    data-wing-band={b.id}
                    data-index={b.index}
                    data-source-x={b.x}
                    data-source-y={b.y}
                  >
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx={15 + Math.min(16, b.travel * 0.52)}
                      ry={4.6 + Math.min(4, b.travel * 0.13)}
                      fill={b.colour}
                      opacity=".82"
                      filter={'url(#' + wash + ')'}
                    />
                    <path
                      d={'M' + (cx - 10) + ' ' + (cy + 1) + 'q7-4 18-1'}
                      stroke={b.colour}
                      fill="none"
                      strokeWidth="2"
                      opacity=".8"
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      </g>
    </g>
  );
}
function Stripe({ b, glow }: { b: Band; glow: string }) {
  const rx = 4.8 + Math.min(12, b.travel * 0.24),
    ry = 3.7 + Math.min(3, b.travel * 0.09);
  return (
    <g
      data-wings-band={b.id}
      data-pigment={b.id}
      data-index={b.index}
      data-x={b.x}
      data-y={b.y}
      data-ratio={b.ratio}
      transform={'translate(' + b.x + ' ' + -b.y + ')'}
    >
      <ellipse
        rx={rx + 2}
        ry={ry + 1.6}
        fill={b.travel === 0 ? mixed[b.ink] : b.colour}
        opacity=".77"
        filter={'url(#' + glow + ')'}
      />
      <ellipse
        rx={rx * 0.73}
        ry={ry * 0.52}
        fill={b.travel === 0 ? mixed[b.ink] : b.colour}
        opacity=".72"
      />
    </g>
  );
}
export function WingArt({
  s,
  folded,
  carry,
}: {
  s: State;
  folded: Record<Sheet, boolean>;
  carry: Point | null;
}) {
  const glow = useId(),
    paperClip = useId();
  const dry = s.phase === 'mark',
    wet = ['wick', 'paused', 'washed'].includes(s.phase);
  const spots = s.drafts[s.sheet],
    print = lifted(spots, s.depth, s.time);
  if (s.phase === 'garden')
    return (
      <>
        {(['round', 'tail'] as const).map((sheet, i) => {
          const saved = s.earned[sheet];
          return (
            saved && (
              <Butterfly
                key={sheet}
                sheet={sheet}
                print={saved}
                x={i === 0 ? 260 : 467}
                y={i === 0 ? 138 : 211}
                folded={folded[sheet]}
              />
            )
          );
        })}
      </>
    );
  if (s.phase === 'kept')
    return (
      <Butterfly sheet={s.sheet} print={print} x={345} y={175} folded={false} />
    );
  const px = dry ? 232 + (carry?.x ?? 0) : 440,
    bottom = dry
      ? 277 + (carry?.y ?? 0)
      : s.phase === 'paused'
        ? waterLine - 21
        : waterLine + s.depth;
  const lost = wet ? spots.filter((p) => p.y <= s.depth) : [];
  return (
    <>
      <defs>
        <filter id={glow} x="-50%" y="-70%" width="200%" height="240%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        <clipPath id={paperClip}>
          <rect
            x="-55"
            y={-paperHeight}
            width="110"
            height={paperHeight}
            rx="2"
          />
        </clipPath>
      </defs>
      <path
        d="M354 190q86-18 172 0l-10 118q-3 15-76 16-71-1-77-16Z"
        fill="#d4f1e9"
        fillOpacity=".42"
        stroke="#70948a"
        strokeWidth="3.5"
      />
      <path
        d={'M359 ' + waterLine + 'q80-6 161 0l-7 65q-12 12-73 13-65-1-73-13Z'}
        fill={lost.length ? mixed[lost[0]?.ink ?? 'berry'] : '#77c8d0'}
        opacity={lost.length ? 0.5 : 0.58}
      />
      <ellipse
        cx="440"
        cy="190"
        rx="85"
        ry="9"
        stroke="#beddd2"
        strokeWidth="3"
        fill="none"
      />
      <g
        transform={'translate(' + px + ' ' + bottom + ')'}
        data-wings-paper=""
        data-bottom={bottom}
      >
        <rect
          x="-55"
          y={-paperHeight}
          width="110"
          height={paperHeight}
          rx="2"
          fill="#fff1d2"
          stroke="#ad9374"
          strokeWidth="2.5"
        />
        <path
          d="M.6-155q-3 80 .2 152"
          stroke="#dfcfac"
          fill="none"
          strokeWidth="1.5"
        />
        <g clipPath={'url(#' + paperClip + ')'}>
          {wet && s.phase !== 'washed' && (
            <g data-wings-front="" data-height={frontAt(s.depth, s.time)}>
              <rect
                x="-55"
                y={-print.front}
                width="110"
                height={print.front}
                fill="#b9dccb"
                opacity=".58"
              />
              <path
                d={'M-54 ' + -print.front + 'q23 -3 51 0t59 0'}
                stroke="#78b8b1"
                fill="none"
                strokeWidth="2.1"
              />
            </g>
          )}
          {wet
            ? print.bands.map((b) => (
                <Stripe key={b.index + b.id} b={b} glow={glow} />
              ))
            : spots.map((p, i) => (
                <g
                  key={i}
                  data-wings-mark={i}
                  data-x={p.x}
                  data-y={p.y}
                  data-ink={p.ink}
                >
                  <circle
                    cx={p.x}
                    cy={-p.y}
                    r="6"
                    fill={mixed[p.ink]}
                    filter={'url(#' + glow + ')'}
                  />
                  <circle cx={p.x} cy={-p.y} r="3.5" fill={mixed[p.ink]} />
                </g>
              ))}
          {dry && (
            <g
              data-wings-cue=""
              transform={'translate(' + s.cursor.x + ' ' + -s.cursor.y + ')'}
            >
              <circle
                r="13"
                fill="#fff"
                fillOpacity=".2"
                stroke={mixed[s.ink]}
                strokeWidth="2.5"
                strokeDasharray="3.7 3"
              />
              <circle r="2" fill={mixed[s.ink]} />
            </g>
          )}
        </g>
        <g
          data-wings-grip=""
          transform={'translate(0 ' + (-paperHeight - 3) + ')'}
        >
          <path
            d="M-19 8v-13q19-7 38 0V8Z"
            fill="#af8041"
            stroke="#78532b"
            strokeWidth="2"
          />
          <path
            d="M-10-4v-10a10 10 0 0 1 20 0v10"
            fill="none"
            stroke="#71624e"
            strokeWidth="3.5"
          />
          {s.phase === 'dip' && (
            <path
              d="M0-8v22m-6-6 6 6 6-6"
              fill="none"
              stroke="#fff1b6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      </g>
      {!dry && s.phase !== 'paused' && (
        <path
          d={'M359 ' + waterLine + 'q79 7 162 0'}
          stroke="#459da7"
          strokeWidth="2.5"
          opacity=".8"
          fill="none"
        />
      )}
      <path
        d="M362 196l8 102m146-102-6 98"
        fill="none"
        stroke="#e1fff0"
        strokeWidth="4"
        opacity=".8"
      />
      {dry &&
        (['berry', 'leaf'] as const).map((ink, i) => (
          <g
            key={ink}
            data-wings-pen={ink}
            transform={'translate(' + (i === 0 ? 90 : 137) + ' 226)'}
          >
            <ellipse
              cx="0"
              cy="46"
              rx="22"
              ry="5"
              fill="#ad865e"
              opacity=".5"
            />
            {s.ink === ink && (
              <ellipse
                cx="0"
                cy="45"
                rx="22"
                ry="6"
                fill="none"
                stroke="#bd8654"
                strokeWidth="3"
              />
            )}
            <image href={pens[ink]} x="-18" y="-55" width="36" height="100" />
          </g>
        ))}
      {s.phase === 'washed' &&
        lost.map((p, i) => (
          <ellipse
            key={i}
            data-wings-washed-dot=""
            cx={430 + p.x * 0.72}
            cy={272 + i * 8}
            rx="28"
            ry="7"
            fill={mixed[p.ink]}
            opacity=".4"
            filter={'url(#' + glow + ')'}
          />
        ))}
    </>
  );
}
