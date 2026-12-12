import { useId } from 'react';
import {
  CX,
  CY,
  DEPTH,
  RIM,
  SLACK,
  LEADER,
  project,
  depthFor,
  angleFor,
  hole,
  ports,
  last,
  spans,
  activeFace,
  phase,
  cordPath,
  type Card,
  type Face,
  type Ink,
  type Point,
} from './lace';
import butterfly from './butterfly.webp';
import turtle from './turtle.webp';
const pigments: Record<Ink, [string, string, string]> = {
  berry: ['#572535', '#b83557', '#ffc4bf'],
  gold: ['#654119', '#d69b28', '#fff0a8'],
  teal: ['#173f43', '#147e82', '#a9f5d6'],
};
export function CardIcon({ animal }: { animal: Card['animal'] }) {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true">
      <image
        href={animal === 'butterfly' ? butterfly : turtle}
        width="64"
        height="44"
        preserveAspectRatio="xMidYMid slice"
      />
    </svg>
  );
}
export function Thread({ d, ink }: { d: string; ink: Ink }) {
  const [edge, body, glint] = pigments[ink];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={edge} strokeWidth="8" />
      <path data-lace-ink="" d={d} stroke={body} strokeWidth="6.3" />
      <path d={d} stroke={glint} strokeWidth="2" strokeDasharray="1.1 5.5" />
    </g>
  );
}
export function Guide({ a, b }: { a: Point; b: Point }) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d < 8) return null;
  const t = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return (
    <g
      pointerEvents="none"
      data-lace-guide=""
      transform={'translate(' + a.x + ' ' + a.y + ') rotate(' + t + ')'}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={'M0 0H' + d + 'm-9-6 10 6-10 6'}
        stroke="#514328"
        strokeWidth="7.5"
      />
      <path
        d={'M0 0H' + d}
        stroke="#fff1a7"
        strokeWidth="3.6"
        strokeDasharray="1.8 6"
      />
      <path
        d={'M' + (d - 9) + '-6l10 6-10 6'}
        stroke="#fff1a7"
        strokeWidth="3.6"
      />
    </g>
  );
}
export function LaceCard({
  card,
  angle = angleFor(card.face),
  work = false,
  cue = false,
  chosen = -1,
  held = false,
  finished = false,
}: {
  card: Card;
  angle?: number;
  work?: boolean;
  cue?: boolean;
  chosen?: number;
  held?: boolean;
  finished?: boolean;
}) {
  const mask = useId(),
    clip = useId(),
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    visible: Face = cos >= 0 ? 'front' : 'back',
    z = depthFor(visible),
    holes = ports[card.animal],
    ink = pigments[card.ink],
    pending = card.pending,
    source = hole(card.animal, pending?.to ?? last(card)),
    tip = card.tip;
  const h = phase(card),
    flat = Math.abs(cos) > 0.98,
    bodyFace = activeFace(card);
  const rimPoint = project({ x: RIM, y: 0 }, angle, 0),
    shift = (f: Face) =>
      'matrix(' +
      cos +
      ' 0 0 1 ' +
      (CX + Math.sin(angle) * depthFor(f)) +
      ' ' +
      CY +
      ')';
  return (
    <g
      data-lace-instance=""
      data-animal={card.animal}
      data-side={visible}
      data-angle={angle}
      data-route={card.route.join(',')}
      data-ink={card.ink}
    >
      <defs>
        <clipPath id={clip}>
          <rect x="-165" y="-110" width="330" height="220" rx="17" />
        </clipPath>
        <mask
          id={mask}
          maskUnits="userSpaceOnUse"
          x="-172"
          y="-117"
          width="344"
          height="234"
        >
          <rect
            x="-165"
            y="-110"
            width="330"
            height="220"
            rx="17"
            fill="white"
          />
          {holes.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="6.3" fill="black" />
          ))}
        </mask>
      </defs>
      <g transform={'translate(' + CX + ' ' + CY + ')'}>
        {Array.from({ length: 9 }, (_, i) => {
          const j = visible === 'front' ? i - 4 : 4 - i;
          return (
            <rect
              key={i}
              x="-165"
              y="-110"
              width="330"
              height="220"
              rx="17"
              fill={i % 3 === 0 ? '#97613a' : '#bd8958'}
              transform={'matrix(' + cos + ' 0 0 1 ' + sin * j + ' 0)'}
            />
          );
        })}
      </g>
      {card.route.concat(pending ? [pending.to] : []).map((id, i) => {
        const pt = hole(card.animal, id),
          a = project(pt, angle, -DEPTH / 2),
          b = project(pt, angle, DEPTH / 2);
        return (
          <line
            key={i}
            data-lace-bore={id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={ink[1]}
            strokeWidth="5"
          />
        );
      })}
      <g data-lace-plane={visible} transform={shift(visible)}>
        <g mask={'url(#' + mask + ')'}>
          <rect
            x="-165"
            y="-110"
            width="330"
            height="220"
            rx="17"
            fill="#d5aa73"
          />
          {visible === 'front' ? (
            <image
              href={card.animal === 'butterfly' ? butterfly : turtle}
              x="-162"
              y="-107"
              width="324"
              height="214"
              preserveAspectRatio="xMidYMid slice"
              clipPath={'url(#' + clip + ')'}
            />
          ) : (
            <g clipPath={'url(#' + clip + ')'}>
              <rect x="-161" y="-106" width="322" height="212" fill="#deb880" />
              {Array.from({ length: 14 }, (_, i) => (
                <path
                  key={i}
                  d={'M-165 ' + (-125 + i * 22) + 'q60-21 124 3t210 3'}
                  stroke={i % 3 === 0 ? '#c29863' : '#e8c99a'}
                  strokeWidth={i % 3 === 0 ? 1 : 1.9}
                  fill="none"
                />
              ))}
              <path
                d="M-145 76q12-19 27-16-3 15-24 19l17-14"
                fill="#a0824f"
                stroke="#8b713f"
                strokeWidth="1.1"
              />
            </g>
          )}
          <rect
            x="-163"
            y="-108"
            width="326"
            height="216"
            rx="16"
            stroke="#855c39"
            strokeWidth="3.6"
            fill="none"
          />
        </g>
        {holes.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r="8"
              fill="#d7a45e"
              stroke="#805733"
              strokeWidth="1.2"
            />
            <circle
              data-lace-hole={i}
              cx={p.x}
              cy={p.y}
              r="5.6"
              fill="#513e2e"
              stroke="#ffe0a2"
              strokeWidth="1.1"
            />
            {work && flat && h === 'thread' && i === chosen && (
              <circle
                data-lace-selected={i}
                cx={p.x}
                cy={p.y}
                r="13"
                fill="none"
                stroke="#fff2b0"
                strokeWidth="3"
                strokeDasharray="4 3"
              />
            )}
          </g>
        ))}
        {spans(card).map(
          (s, i) =>
            s.face === visible && (
              <g
                key={i}
                data-lace-span={i}
                data-from={s.from}
                data-to={s.to}
                data-face={s.face}
              >
                <Thread
                  d={cordPath(
                    hole(card.animal, s.from),
                    hole(card.animal, s.to),
                  )}
                  ink={card.ink}
                />
              </g>
            ),
        )}
        {pending && pending.face === visible && (
          <g
            data-lace-loop=""
            data-slack={SLACK - pending.pull}
            data-from={pending.from}
            data-to={pending.to}
          >
            <Thread
              d={cordPath(
                hole(card.animal, pending.from),
                hole(card.animal, pending.to),
                SLACK - pending.pull,
              )}
              ink={card.ink}
            />
          </g>
        )}
        {visible === 'back' && (
          <g transform={'translate(' + holes[0]?.x + ' ' + holes[0]?.y + ')'}>
            <ellipse
              rx="8"
              ry="5"
              fill={ink[1]}
              stroke={ink[0]}
              strokeWidth="2"
            />
            <path
              d="m-4-3 4 6 4-6"
              fill="none"
              stroke={ink[2]}
              strokeWidth="1.8"
            />
          </g>
        )}
        {(work || finished) && bodyFace === visible && (
          <g data-lace-tail={finished ? '' : undefined}>
            <g data-lace-leader="">
              <Thread
                d={cordPath(source, tip, pending ? 0 : 5)}
                ink={card.ink}
              />
            </g>
            <g
              data-lace-tip=""
              data-x={tip.x}
              data-y={tip.y}
              transform={'translate(' + tip.x + ' ' + tip.y + ')'}
            >
              <g
                transform={
                  'rotate(' +
                  (Math.atan2(tip.y - source.y, tip.x - source.x) * 180) /
                    Math.PI +
                  ')'
                }
              >
                <path
                  d="M0 0Q-2-5-13-5l-8 1q-3 4 0 8l8 1Q-2 5 0 0Z"
                  fill="#d7a363"
                  stroke="#61452f"
                  strokeWidth="1.9"
                />
                <path
                  d="m-15-2 9 1"
                  stroke="#ffe0a3"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </g>
        )}
        {work &&
          flat &&
          h === 'thread' &&
          holes.map((p, i) => (
            <circle
              data-lace-pick={i}
              key={i}
              cx={p.x}
              cy={p.y}
              r="46"
              pointerEvents="all"
              fill="transparent"
            />
          ))}
        {work && visible === bodyFace && flat && (
          <circle
            data-lace-grip="tip"
            cx={tip.x}
            cy={tip.y}
            r="46"
            fill="transparent"
          />
        )}
      </g>
      {work && (
        <g
          data-lace-rim=""
          transform={'translate(' + rimPoint.x + ' ' + rimPoint.y + ')'}
        >
          <rect
            x="-6"
            y="-21"
            width="12"
            height="42"
            rx="5"
            fill="#e1ae62"
            stroke="#6b4c32"
            strokeWidth="2"
          />
          <path
            d="M-2-12H3m-5 6H3m-5 6H3m-5 6H3m-5 6H3"
            stroke="#916438"
            strokeWidth="1.6"
          />
          <rect
            data-lace-grip="rim"
            x="-45"
            y="-46"
            width="90"
            height="92"
            rx="22"
            fill="transparent"
          />
        </g>
      )}
      {work && flat && cue && !held && h === 'thread' && chosen >= 0 && (
        <Guide
          a={project(tip, angle, z)}
          b={project(hole(card.animal, chosen), angle, z)}
        />
      )}
      {work && flat && cue && !held && h === 'turn' && (
        <Guide
          a={rimPoint}
          b={{
            x: rimPoint.x - (card.face === 'front' ? 106 : -106),
            y: rimPoint.y - 12,
          }}
        />
      )}
      {work && flat && cue && !held && h === 'pull' && (
        <Guide
          a={project(tip, angle, z)}
          b={project(
            {
              x: source.x + (source.x > 55 ? -1 : 1) * (LEADER + SLACK + 3),
              y: source.y,
            },
            angle,
            z,
          )}
        />
      )}
    </g>
  );
}
