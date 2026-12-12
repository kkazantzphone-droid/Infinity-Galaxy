import { useId } from 'react';
import {
  goods,
  matches,
  nextPiece,
  proposal,
  ribbonGood,
  sorted,
  type Good,
  type Market,
} from './barter';
import {
  cloth,
  lapel,
  onCard,
  onCloth,
  onOffer,
  shelf,
  type Point,
} from './layout';
import atlas from './goods.webp';
export function GoodPicture({
  id,
  size,
  pin = false,
}: {
  id: Good;
  size: number;
  pin?: boolean;
}) {
  const i = goods.indexOf(id),
    x = (i % 3) * 240,
    y = Math.floor(i / 3) * 240;
  const u = 0.5,
    v = pin && ribbonGood(id) ? 0.35 : 0.5;
  return (
    <svg
      data-market-good={id}
      x={-size * u}
      y={-size * v}
      width={size}
      height={size}
      viewBox={x + ' ' + y + ' 240 240'}
      overflow="hidden"
      aria-hidden="true"
    >
      <image href={atlas} width="720" height="720" preserveAspectRatio="none" />
    </svg>
  );
}
export type Hold = { id: Good; p: Point };
const at = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
export function MarketArt({
  s,
  pull,
  motion,
  arrived,
}: {
  s: Market;
  pull: Hold | null;
  motion: boolean;
  arrived: readonly Good[];
}) {
  const gid = useId(),
    trading = s.phase === 'trade',
    offer = proposal(s),
    all = sorted([...s.bag, ...s.cloth, ...s.pinned]);
  const owned = s.bag.filter((id) => !s.pinned.includes(id));
  const guide = nextPiece(s);
  const from = guide
    ? guide.remove
      ? onCloth(s, guide.id)
      : shelf(s, guide.id)
    : cloth;
  const to = guide?.remove ? shelf(s, guide.id) : cloth;
  const angle = Math.atan2(to.y - from.y, to.x - from.x),
    ux = Math.cos(angle),
    uy = Math.sin(angle);
  const tip = { x: to.x - ux * 23, y: to.y - uy * 23 };
  const line = `M${from.x + ux * 26} ${from.y + uy * 26} L${tip.x} ${tip.y}`;
  const good = (id: Good, origin: Point, placed: boolean) => {
    const actual = pull?.id === id ? pull.p : origin,
      hook = placed
        ? { 'data-market-placed': id }
        : { 'data-market-owned': id };
    const n = arrived.indexOf(id),
      from = onOffer(n, arrived.length),
      moving = motion && s.result === 'swapped' && n >= 0 && !pull;
    return (
      <g key={id} {...hook} transform={at(actual)}>
        <g>
          {moving && (
            <animateTransform
              attributeName="transform"
              type="translate"
              from={from.x - origin.x + ' ' + (from.y - origin.y)}
              to="0 0"
              dur=".36s"
              repeatCount="1"
            />
          )}
          <ellipse rx="23" ry="5" cy="21" fill="#303839" opacity=".23" />
          <GoodPicture id={id} size={trading ? 63 : 69} />
        </g>
      </g>
    );
  };
  return (
    <>
      <defs>
        <linearGradient id={gid} x2="0" y2="1">
          <stop stopColor="#f4dcaa" />
          <stop offset="1" stopColor="#ceb98e" />
        </linearGradient>
      </defs>
      {trading && (
        <>
          <path
            d="M202 60Q279 51 346 58L514 55Q523 55 525 63L526 115Q522 121 514 121L202 124q-10 -2-10 -9l-2 -42q0-12 12-13Z"
            fill={'url(#' + gid + ')'}
            stroke="#806c56"
            strokeWidth="3.3"
          />
          <path
            d="M202 66Q342 58 512 63M204 118l306-3"
            stroke="#fff1cd"
            strokeWidth="2"
            fill="none"
          />
          {offer.want.map((id, i) => (
            <g
              key={id}
              data-market-wants={id}
              transform={at(onCard(i, offer.want.length))}
            >
              <GoodPicture id={id} size={53} />
              {s.cloth.includes(id) && (
                <path
                  d="m12 13 3 4 9-10"
                  stroke="#39705a"
                  fill="none"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              )}
            </g>
          ))}
          <path
            d="M352 91h43m-12-9 12 9-12 9"
            stroke="#665847"
            strokeWidth="4.3"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {offer.give.map((id, i) => (
            <g
              key={id}
              transform={at({
                x: 456 + (i - (offer.give.length - 1) / 2) * 47,
                y: 91,
              })}
            >
              <GoodPicture id={id} size={53} />
            </g>
          ))}
          <g data-market-cloth="" transform={at(cloth)}>
            <path
              d="M-112 -52q70 -10 107 -3t103 -1l9 109q-61 8 -109 3t-123 3Z"
              fill="#467a75"
              fillOpacity=".85"
              stroke="#d4ae76"
              strokeWidth="3.5"
            />
            <path
              d="M-104 -45q72 -7 104 0t91 -3l8 91q-65 7 -108 3t-105 4Z"
              fill="none"
              stroke={matches(s) ? '#ffe3a0' : '#b0c7a8'}
              strokeWidth={matches(s) ? 3.6 : 2}
              strokeDasharray="5 6"
            />
            {!s.cloth.length && (
              <ellipse
                rx="27"
                ry="16"
                stroke="#c1d7bc"
                fill="none"
                opacity=".72"
                strokeDasharray="3 5"
                strokeWidth="2"
              />
            )}
          </g>
          <ellipse
            cx="499"
            cy="226"
            rx="49"
            ry="10"
            fill="#765e48"
            stroke="#d4ae78"
            strokeWidth="2.5"
          />
          <ellipse cx="499" cy="222" rx="47" ry="8" fill="#bd986a" />
          {offer.give.map((id, i) => (
            <g
              key={id}
              data-market-gives={id}
              transform={at(onOffer(i, offer.give.length))}
            >
              <GoodPicture id={id} size={offer.give.length === 1 ? 73 : 55} />
            </g>
          ))}
        </>
      )}
      {!trading && (
        <g data-market-lapel="" transform={at(lapel)}>
          {s.phase === 'dress' && (
            <>
              <circle
                r="23"
                fill="#2b4052"
                fillOpacity=".34"
                stroke="#fff0b5"
                strokeDasharray="4.2 4"
                strokeWidth="3"
              />
              <path d="M-7 0H7M0 -7V7" stroke="#edd598" strokeWidth="2" />
            </>
          )}
        </g>
      )}
      {s.phase !== 'trade' && (
        <g data-market-decoration="" transform={at(lapel)}>
          {[...s.pinned]
            .sort((a, b) => Number(ribbonGood(b)) - Number(ribbonGood(a)))
            .map((id) => (
              <g
                key={id}
                data-market-pinned={id}
                data-market-layer={ribbonGood(id) ? 'ribbon' : 'button'}
                data-market-pin-order={s.pinned.indexOf(id)}
              >
                <GoodPicture id={id} size={ribbonGood(id) ? 102 : 42} pin />
              </g>
            ))}
          {s.phase === 'show' && (
            <g fill="#ffe1a3" stroke="#986c4c" strokeWidth="1.1">
              <path d="m-42 9 2-7 3 7 6 1-6 2-3 7-2-7-6-2Z" />
              <path d="m38 37 2-6 2 6 5 1-5 2-2 5-2-5-4-2Z" />
            </g>
          )}
        </g>
      )}
      {s.phase !== 'show' && (
        <>
          <g data-market-shelf="" opacity={trading ? 0.8 : 0.93}>
            {all.map((id) => {
              const p = shelf(s, id);
              return (
                <ellipse
                  key={id}
                  cx={p.x}
                  cy={p.y + 11}
                  rx="39"
                  ry="24"
                  fill={trading ? '#c5a77f' : '#e5cda4'}
                  fillOpacity={trading ? 0.3 : 0.9}
                  stroke="#cdaf89"
                  strokeWidth="1.8"
                />
              );
            })}
          </g>
          {owned
            .filter((id) => id !== pull?.id)
            .map((id) => good(id, shelf(s, id), false))}
          {s.cloth
            .filter((id) => id !== pull?.id)
            .map((id) => good(id, onCloth(s, id), true))}
          {guide && !pull && (
            <g
              data-market-cue={guide.remove ? 'return' : 'offer'}
              data-market-cue-item={guide.id}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={line} stroke="#585247" strokeWidth="7.5" />
              <path
                d={line}
                stroke="#ffedac"
                strokeWidth="3.6"
                strokeDasharray="3 6"
              />
              <g
                transform={at(tip) + ' rotate(' + (angle * 180) / Math.PI + ')'}
              >
                <path
                  d="m-11 -7 11 7-11 7"
                  stroke="#585247"
                  strokeWidth="7.5"
                />
                <path
                  d="m-11 -7 11 7-11 7"
                  stroke="#ffedac"
                  strokeWidth="3.6"
                />
              </g>
            </g>
          )}
          {pull && good(pull.id, pull.p, s.cloth.includes(pull.id))}
        </>
      )}
    </>
  );
}
