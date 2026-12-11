import {
  base,
  body,
  endOf,
  high,
  low,
  lobe,
  palettes,
  path,
  phase,
  prefix,
  rootAt,
  sides,
  signedDepth,
  total,
  type Build,
  type Point,
  type Side,
  type Toy,
} from './shapes';
export function Badge({ toy }: { toy: Toy }) {
  return (
    <svg className="toy-badge" viewBox="-22 -22 44 44" aria-hidden="true">
      {toy === 'rabbit' ? (
        <g stroke="#9c4754" strokeWidth="1.7">
          <ellipse
            cx="-5.5"
            cy="-9"
            rx="4"
            ry="12"
            transform="rotate(-15 -5.5 -9)"
            fill="#f3a5a1"
          />
          <ellipse
            cx="6"
            cy="-9"
            rx="4"
            ry="12"
            transform="rotate(15 6 -9)"
            fill="#f3a5a1"
          />
          <ellipse cy="7" rx="12" ry="10" fill="#f1a199" />
          <circle cx="-4" cy="5" r="1.2" />
          <circle cx="4" cy="5" r="1.2" />
          <path d="m-2 9 2 2 2-2" fill="#945b58" />
        </g>
      ) : (
        <g stroke="#397477" strokeWidth="1.7">
          <ellipse
            cx="-10"
            cy="-4"
            rx="9"
            ry="12"
            transform="rotate(-48 -10 -4)"
            fill="#68c7c7"
          />
          <ellipse
            cx="10"
            cy="-4"
            rx="9"
            ry="12"
            transform="rotate(48 10 -4)"
            fill="#68c7c7"
          />
          <path d="M-2-2-6-14m8 12 6-14" fill="none" />
          <ellipse rx="4" ry="12" cy="6" fill="#edc26b" />
        </g>
      )}
    </svg>
  );
}
export function Tube({
  points,
  tone,
  width,
  tag,
}: {
  points: Point[];
  tone: Build['ink'];
  width: number;
  tag: string;
}) {
  const d = path(points),
    [dark, mid, light] = palettes[tone];
  return (
    <g className="puppet-material">
      <path
        d={d}
        fill="none"
        stroke={dark}
        strokeWidth={width + 2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        data-balloon-line={tag}
        d={d}
        fill="none"
        stroke={mid}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        transform={'translate(-1 ' + -width * 0.18 + ')'}
        fill="none"
        stroke={light}
        strokeWidth={Math.max(1, width * 0.15)}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".8"
      />
    </g>
  );
}
export function Puppet({
  b,
  hand,
  stage,
}: {
  b: Build;
  hand?: { side: Side; p: Point } | null;
  stage: boolean;
}) {
  const fold = phase(b),
    left = endOf(b, 'left', hand),
    right = endOf(b, 'right', hand),
    tail = body(b, right),
    tip = tail.at(-1) ?? right,
    showFace = fold === 'twist' || fold === 'locked',
    cos = Math.cos((b.twist * Math.PI) / 180),
    sin = Math.sin((b.twist * Math.PI) / 180),
    sorted = [...sides].sort(
      (a, c) => signedDepth(a, b.twist) - signedDepth(c, b.twist),
    ),
    colors = palettes[b.ink];
  return (
    <g
      data-balloon-puppet={b.toy}
      data-ink={b.ink}
      data-lengths={b.pinches.join(',')}
      data-twist={b.twist}
    >
      <Tube
        points={tail}
        tone={b.ink}
        width={b.toy === 'rabbit' ? 17 : 13}
        tag="body"
      />
      {showFace && b.toy === 'rabbit' ? (
        <g transform={'translate(' + tip.x + ' ' + tip.y + ')'}>
          <circle r="9" fill={colors[1]} stroke={colors[0]} strokeWidth="2" />
          <ellipse cx="-2" cy="-3" rx="3.5" ry="1.8" fill={colors[2]} />
        </g>
      ) : (
        !showFace && (
          <path
            d={'M' + tip.x + ' ' + tip.y + 'l8-5 1 11-9-3z'}
            fill={colors[1]}
            stroke={colors[0]}
            strokeWidth="1.6"
          />
        )
      )}
      {sorted.map((side) => {
        const endpoint = side === 'left' ? left : right,
          curve = lobe(b, side, endpoint),
          sign = side === 'left' ? -1 : 1;
        return (
          <g
            key={side}
            data-balloon-lobe={side}
            transform={'matrix(' + cos + ' 0 ' + -sign * 0.09 * sin + ' 1 0 0)'}
          >
            <Tube
              points={curve}
              tone={b.ink}
              width={b.toy === 'rabbit' ? 9.5 : 11.5}
              tag={side}
            />
          </g>
        );
      })}
      {showFace && (
        <g data-balloon-face={b.toy}>
          {b.toy === 'rabbit' ? (
            <>
              <ellipse
                cy="13"
                rx="23"
                ry="18.5"
                fill={colors[1]}
                stroke={colors[0]}
                strokeWidth="2.5"
              />
              <path
                d="M-16 7q4-7 11-6"
                fill="none"
                stroke={colors[2]}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <g fill="#4a373a">
                <ellipse cx="-8" cy="11" rx="2.2" ry="3.1" />
                <ellipse cx="8" cy="11" rx="2.2" ry="3.1" />
                <path d="M-3 15q3-3 6 0l-3 3z" />
              </g>
              <path
                d="M0 18q-3 5-6 2m6-2q3 5 6 2m-20-4-10-2m10 5-9 2m27-5 10-2m-10 5 9 2"
                fill="none"
                stroke="#755056"
                strokeWidth="1.2"
              />
            </>
          ) : (
            <>
              <path
                d="M-3 2q-5-17-12-17m18 17q5-17 13-16"
                fill="none"
                stroke="#e8b952"
                strokeWidth="2.8"
              />
              <circle cx="-15" cy="-15" r="3" fill="#e7b956" />
              <circle cx="16" cy="-14" r="3" fill="#e7b956" />
              <ellipse
                cy="7"
                rx="11"
                ry="10"
                fill="#f3c874"
                stroke="#a6773e"
                strokeWidth="2"
              />
              <circle cx="-4" cy="5" r="1.4" fill="#483c38" />
              <circle cx="4" cy="5" r="1.4" fill="#483c38" />
              <path
                d="M-3 9q3 4 6 0"
                fill="none"
                stroke="#85513b"
                strokeWidth="1.2"
              />
            </>
          )}
        </g>
      )}
      {showFace && (
        <g data-balloon-stitch={Math.sign(b.twist)}>
          <path
            d={b.twist < 0 ? 'M-6 2 1-3m-1 6 6-4' : 'M-6-2 1 3m-1-6 6 4'}
            stroke="#78598a"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}
      {stage &&
        fold === 'bend' &&
        sides.map((side) => {
          if (b.joined.includes(side)) return null;
          const p = side === 'left' ? left : right;
          return (
            <g
              key={side}
              data-balloon-grip={side}
              data-x={p.x}
              data-y={p.y}
              transform={'translate(' + p.x + ' ' + p.y + ')'}
            >
              <circle
                r="10.5"
                fill="#f8d68b"
                stroke="#765c42"
                strokeWidth="2"
              />
              <path
                d={side === 'left' ? 'M-5 0 0-5v10' : 'M5 0 0-5v10'}
                fill="none"
                stroke="#78584b"
                strokeWidth="2"
              />
              <foreignObject
                x="-22"
                y="-22"
                width="44"
                height="44"
                pointerEvents="none"
              >
                <div className="balloon-touch-spot balloon-round-spot" />
              </foreignObject>
            </g>
          );
        })}
    </g>
  );
}
export function Bench({
  b,
  pinchAt,
  hand,
  spring,
}: {
  b: Build;
  pinchAt: number;
  hand: { side: Side; p: Point } | null;
  spring: number | null;
}) {
  const f = phase(b),
    r = rootAt(b),
    from = prefix(b),
    a = ((spring ?? b.twist) * Math.PI) / 180,
    photo = { ...b, twist: spring ?? b.twist };
  return (
    <>
      <g transform="translate(506 98) rotate(5)">
        <rect
          x="-32"
          y="-35"
          width="64"
          height="70"
          rx="4"
          fill="#eee2be"
          stroke="#ae9668"
          strokeWidth="2"
        />
        <svg x="-24" y="-25" width="48" height="50">
          <Badge toy={b.toy} />
        </svg>
        <circle cy="-29" r="3" fill="#ab8956" />
      </g>
      {f === 'pinch' ? (
        <>
          <Tube
            points={[base, { x: base.x + total, y: base.y }]}
            tone={b.ink}
            width={18}
            tag="whole"
          />
          <path
            d="m152 209-9-7v13z"
            fill={palettes[b.ink][1]}
            stroke={palettes[b.ink][0]}
            strokeWidth="1.8"
          />
          {b.pinches.length > 0 && (
            <path
              d={'M' + (r.x - 4) + ' 200q5 10 0 20m7-20q-5 10 0 20'}
              stroke="#8a686a"
              strokeWidth="2.5"
              fill="none"
            />
          )}
          <g data-balloon-range="" pointerEvents="none">
            <path
              d={'M' + (from + low) + ' 226v6h' + (high - low) + 'v-6'}
              fill="none"
              stroke="#775f44"
              strokeWidth="4"
            />
            <path
              d={'M' + (from + low) + ' 226v6h' + (high - low) + 'v-6'}
              fill="none"
              stroke="#ffe59b"
              strokeWidth="2.2"
            />
          </g>
          <g
            data-balloon-indicator=""
            transform={'translate(' + (from + pinchAt) + ' 210)'}
            pointerEvents="none"
          >
            <path
              d="m-8-24 8 11 8-11m-16 49 8-11 8 11"
              fill="none"
              stroke="#654856"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="m-8-24 8 11 8-11m-16 49 8-11 8 11"
              fill="none"
              stroke="#ffe896"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <foreignObject
            x={base.x - 5}
            y={base.y - 19}
            width={total + 10}
            height="38"
            data-balloon-pinch=""
          >
            <div className="balloon-touch-spot" />
          </foreignObject>
        </>
      ) : (
        <g transform={'translate(' + r.x + ' ' + r.y + ')'}>
          <circle
            data-balloon-join=""
            r="15"
            fill="#ccae69"
            stroke="#795e3f"
            strokeWidth="2"
          />
          <circle r="9" fill="#9c875b" stroke="#ffe3a2" strokeWidth="2" />
          <Puppet b={photo} hand={hand} stage={!spring} />
          {f === 'bend' && !hand && (
            <g data-balloon-cue="bend" pointerEvents="none">
              {(() => {
                const side = b.joined.includes('left') ? 'right' : 'left',
                  start = endOf(b, side),
                  sg = side === 'left' ? -1 : 1;
                return (
                  <>
                    <path
                      d={
                        'M' +
                        start.x +
                        ' -13Q' +
                        start.x * 0.64 +
                        ' -44 ' +
                        sg * 12 +
                        ' -16m' +
                        sg * 8 +
                        ' -5 ' +
                        -sg * 9 +
                        ' 6 ' +
                        sg * 3 +
                        ' -12'
                      }
                      fill="none"
                      stroke="#775f49"
                      strokeWidth="5"
                    />
                    <path
                      d={
                        'M' +
                        start.x +
                        ' -13Q' +
                        start.x * 0.64 +
                        ' -44 ' +
                        sg * 12 +
                        ' -16m' +
                        sg * 8 +
                        ' -5 ' +
                        -sg * 9 +
                        ' 6 ' +
                        sg * 3 +
                        ' -12'
                      }
                      fill="none"
                      stroke="#ffe59b"
                      strokeWidth="2.5"
                    />
                  </>
                );
              })()}
            </g>
          )}
          {f === 'twist' && (
            <g data-balloon-wheel="">
              <circle r="35" stroke="#675767" strokeWidth="5" fill="none" />
              <circle
                r="35"
                stroke="#e6cde9"
                strokeWidth="2"
                fill="none"
                strokeDasharray="2 7"
              />
              <path
                d="m-36-5 5 5-5 5"
                fill="none"
                stroke="#ffe299"
                strokeWidth="4"
              />
              <path
                d={'M0 0 ' + 35 * Math.cos(a) + ' ' + 35 * Math.sin(a)}
                stroke="#9a71a0"
                strokeWidth="3"
              />
              <g
                data-balloon-crank=""
                transform={
                  'translate(' + 35 * Math.cos(a) + ' ' + 35 * Math.sin(a) + ')'
                }
              >
                <circle r="8" fill="#be8fc1" stroke="#604869" strokeWidth="2" />
                <foreignObject
                  x="-20"
                  y="-20"
                  width="40"
                  height="40"
                  pointerEvents="none"
                >
                  <div className="balloon-touch-spot balloon-round-spot" />
                </foreignObject>
              </g>
              <foreignObject
                x="-48"
                y="-48"
                width="96"
                height="96"
                pointerEvents="none"
              >
                <div
                  className="balloon-touch-spot balloon-ring-spot"
                  data-balloon-turn-grip=""
                />
              </foreignObject>
            </g>
          )}
        </g>
      )}
    </>
  );
}
