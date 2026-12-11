import { useId } from 'react';
import {
  grips,
  parts,
  shapes,
  slide,
  tines,
  windowFor,
  type Bird,
  type Rig,
  type Part,
  type Contact,
  type Point,
} from './joinery';
import birds from './birds.webp';
const coords = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
const palette = {
  roof: ['#b97b4c', '#653f34', '#e4b47e'],
  fork: ['#e4b86e', '#795237', '#f9d99b'],
  perch: ['#54918b', '#345e60', '#abd1b7'],
} as const;
export function BirdArt({ bird, size }: { bird: Bird; size: number }) {
  const col = bird === 'gold' ? 0 : 1,
    foot =
      bird === 'gold' ? [170.5 / 320, 273 / 320] : [178.5 / 320, 259 / 320];
  return (
    <svg
      data-cuckoo-bird-art={bird}
      aria-hidden="true"
      x={-size * (foot[0] ?? 0.5)}
      y={-size * (foot[1] ?? 0.84)}
      width={size}
      height={size}
      overflow="hidden"
      viewBox={col * 100 + ' 0 100 100'}
    >
      <image href={birds} width="200" height="100" />
    </svg>
  );
}
export function Handle({ part }: { part: Part }) {
  return (
    <g strokeWidth="2" strokeLinejoin="round">
      {part === 'roof' ? (
        <>
          <path d="M-11 0-5-7H6l6 7-6 7H-5Z" fill="#cfd5b0" stroke="#5f5140" />
          <path d="M-5 0H6" stroke="#696452" />
        </>
      ) : part === 'fork' ? (
        <>
          <ellipse rx="9" ry="7" fill="#cfa354" stroke="#77593b" />
          <path d="m-4 0 4-4 4 4m-4-4v8" fill="none" stroke="#795b3b" />
        </>
      ) : (
        <>
          <path d="M-11 0q7-10 21-4Q8 7-2 7Z" fill="#f3d288" stroke="#635437" />
          <path d="m-7 4 13-6" fill="none" stroke="#817248" />
        </>
      )}
    </g>
  );
}
function Flower({ moon }: { moon: boolean }) {
  return moon ? (
    <g>
      <path
        d="M-7 4Q-9-3-3-7Q3-10 7-7Q0-8-1-2Q-2 5 5 7Q0 10-7 4"
        fill="#eacb8d"
        stroke="#775b58"
        strokeWidth="1.5"
      />
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          transform={'rotate(' + a + ')'}
          d="M0-7q-8-3-5-8 7-1 5 8"
          fill="#d5c9e8"
          stroke="#715e86"
          strokeWidth="1"
        />
      ))}
    </g>
  ) : (
    <g>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse
          key={a}
          cy="-8.5"
          rx="3.1"
          ry="6"
          transform={'rotate(' + a + ')'}
          fill="#f3c55d"
          stroke="#866533"
          strokeWidth="1"
        />
      ))}
      <circle r="6" fill="#835b3e" stroke="#5b453b" strokeWidth="1.5" />
    </g>
  );
}
function Window({
  side,
  lit,
  final,
}: {
  side: 'sun' | 'moon';
  lit: boolean;
  final: boolean;
}) {
  return (
    <g
      data-cuckoo-window={side}
      data-cuckoo-lit={lit}
      transform={'translate(' + (side === 'sun' ? 250 : 450) + ' 300)'}
    >
      <g
        transform={final ? (lit ? 'scale(1.7 1.7)' : 'scale(1.12)') : undefined}
      >
        <path
          d="M-28 15V-10a28 28 0 0 1 56 0V15Z"
          fill={side === 'sun' ? '#484f4b' : '#414e61'}
          stroke={lit ? '#ffe6a5' : '#9b7955'}
          strokeWidth={lit ? 5 : 3}
        />
        <path
          d="M-29 17h58"
          stroke="#b28558"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <g transform="translate(0 -35) scale(.8)">
          <Flower moon={side === 'moon'} />
        </g>
      </g>
    </g>
  );
}
function directedCue(bird: Bird, rig: Rig, c: Contact | null) {
  if (c?.moving === 'roof') return { part: 'fork' as const, dx: 0, dy: 1 };
  if (c?.moving === 'fork' && c.other === 'perch')
    return { part: 'perch' as const, dx: Math.sign(rig.perch) || 1, dy: 0 };
  const available = slide(bird, rig, 'fork', 55).rig.fork;
  if (c?.moving === 'perch' && c.other === 'fork') {
    const needed = tines(bird)[c.direction < 0 ? 0 : 1] - 218;
    if (available >= needed) return { part: 'fork' as const, dx: 0, dy: -1 };
    if (rig.fork > 0) return { part: 'fork' as const, dx: 0, dy: 1 };
    return { part: 'roof' as const, dx: needed > 28 ? -1 : 1, dy: 0 };
  }
  if (rig.fork >= 22)
    return { part: 'perch' as const, dx: bird === 'gold' ? -1 : 1, dy: 0 };
  if (available >= 22) return { part: 'fork' as const, dx: 0, dy: -1 };
  return { part: 'roof' as const, dx: rig.roof < 0 ? -1 : 1, dy: 0 };
}
function Cue({ at, dx, dy }: { at: Point; dx: number; dy: number }) {
  return (
    <g
      data-cuckoo-cue=""
      transform={
        coords(at) + ' rotate(' + (Math.atan2(dy, dx) * 180) / Math.PI + ')'
      }
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M10-10q15-9 37-1l-9-9m9 9-11 5"
        stroke="#4c423b"
        strokeWidth="6.8"
      />
      <path
        d="M10-10q15-9 37-1l-9-9m9 9-11 5"
        stroke="#ffdf95"
        strokeWidth="3.2"
      />
    </g>
  );
}
export function WoodenHouse({
  bird,
  rig,
  selected,
  contact,
  guide,
  singing = false,
  final = false,
}: {
  bird: Bird;
  rig: Rig;
  selected: Part | null;
  contact: Contact | null;
  guide: boolean;
  singing?: boolean;
  final?: boolean;
}) {
  const id = useId(),
    birdSize = final ? 138 : 64,
    beak = {
      x: 350 + rig.perch + ((bird === 'gold' ? 137.5 : 127.5) * birdSize) / 320,
      y: 309 + ((bird === 'gold' ? -171 : -151) * birdSize) / 320,
    },
    side = windowFor(rig),
    cue = directedCue(bird, rig, contact);
  const grip = (part: Part) => ({
    x: grips[part].x + (part === 'fork' ? 0 : rig[part]),
    y: grips[part].y - (part === 'fork' ? rig.fork : 0),
  });
  return (
    <>
      <Window side="sun" lit={side === 'sun'} final={final} />
      <Window side="moon" lit={side === 'moon'} final={final} />
      {!final && (
        <g fill="none" strokeLinecap="round" stroke="#77664d" opacity=".38">
          <path d="M173 69H531M350 119v90M219 269h262" strokeWidth="7" />
          <path
            d="M173 70h358M350 119v90M219 270h262"
            stroke="#f0ddba"
            strokeWidth="2"
          />
        </g>
      )}
      {parts.map((part) => {
        const [paint, dark, light] = palette[part],
          rects = shapes(bird, part);
        const d = rects
          .map(
            ([x, y, r, b]) =>
              'M' + x + ' ' + y + 'H' + r + 'V' + b + 'H' + x + 'Z',
          )
          .join(' ');
        const ref = id + '-' + part,
          shift =
            part === 'fork' ? { x: 0, y: -rig.fork } : { x: rig[part], y: 0 };
        return (
          <g key={part} data-cuckoo-piece={part} transform={coords(shift)}>
            <defs>
              <clipPath id={ref}>
                <path d={d} />
              </clipPath>
            </defs>
            <path d={d} transform="translate(0 2.2)" fill={dark} />
            <path data-cuckoo-outline={part} d={d} fill={paint} />
            <g clipPath={'url(#' + ref + ')'} fill="none">
              {rects.map(([x, y, r, b], j) => (
                <g key={j} strokeLinecap="round">
                  <path
                    d={'M' + (x + 2) + ' ' + (y + 2) + 'H' + (r - 2)}
                    stroke={light}
                    strokeWidth="2"
                    opacity=".83"
                  />
                  <path
                    d={'M' + (x + 1.5) + ' ' + (b - 2) + 'H' + (r - 1.5)}
                    stroke={dark}
                    strokeWidth="1.4"
                    opacity=".54"
                  />
                </g>
              ))}
              {[72, 98, 121, 147, 172, 196, 217, 238, 270, 302].map((y, i) => (
                <path
                  key={y}
                  d={
                    'M170 ' +
                    y +
                    'q45 ' +
                    (i % 2 ? 7 : -6) +
                    ' 91 0t89 -1t102 1t85 -2'
                  }
                  stroke={dark}
                  strokeWidth="1.5"
                  opacity=".24"
                />
              ))}
            </g>
            {part === 'perch' && (
              <g data-cuckoo-foot="" transform="translate(350 309)">
                <BirdArt bird={bird} size={birdSize} />
              </g>
            )}
            <g data-cuckoo-grip={part} transform={coords(grips[part])}>
              {selected === part && (
                <ellipse
                  rx="16"
                  ry="10"
                  fill="none"
                  stroke="#eff0c8"
                  strokeWidth="2"
                />
              )}
              <Handle part={part} />
            </g>
          </g>
        );
      })}
      {contact && (
        <g
          data-cuckoo-contact=""
          data-cuckoo-moving={contact.moving}
          data-cuckoo-other={contact.other}
          strokeLinecap="butt"
        >
          <line
            x1={contact.a.x}
            y1={contact.a.y}
            x2={contact.b.x}
            y2={contact.b.y}
            stroke="#6b4236"
            strokeWidth="7"
          />
          {[-1, 1].map((n) => (
            <line
              key={n}
              x1={contact.a.x}
              y1={contact.a.y}
              x2={contact.b.x}
              y2={contact.b.y}
              transform={
                'translate(' +
                (contact.vertical ? 0 : n * 1.6) +
                ' ' +
                (contact.vertical ? n * 1.6 : 0) +
                ')'
              }
              stroke={n === 1 ? '#ffcd70' : '#b8e4d7'}
              strokeWidth="2.7"
            />
          ))}
        </g>
      )}
      {guide && <Cue at={grip(cue.part)} dx={cue.dx} dy={cue.dy} />}
      {singing && (
        <g
          data-cuckoo-song={bird}
          transform={coords(beak) + (final ? ' scale(1.45)' : '')}
          fill="none"
          stroke={bird === 'gold' ? '#ffe6a1' : '#c7e9fd'}
          strokeWidth="3"
          strokeLinecap="round"
        >
          {(bird === 'gold'
            ? [
                [7, -7],
                [21, -2],
              ]
            : [
                [7, -3],
                [18, -12],
                [29, -21],
              ]
          ).map(([x, y], i) => (
            <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
              <path d="M0 6V-6l6 2" />
              <ellipse cx="-2" cy="6" rx="2.5" ry="1.6" fill="currentColor" />
            </g>
          ))}
        </g>
      )}
    </>
  );
}
