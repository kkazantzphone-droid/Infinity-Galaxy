import { useRef, type PointerEventHandler } from 'react';
import {
  crankCentre,
  footHalfWidth,
  geometry,
  type Toy,
  type Wheel,
} from './cams';
import workshop from './workshop.webp';
import henBody from './hen-body.webp';
import henHead from './hen-head.webp';
import henTail from './hen-tail.webp';
import peckerBody from './pecker-body.webp';
import peckerHead from './pecker-head.webp';
import peckerTail from './pecker-tail.webp';
type PointerHandler = PointerEventHandler<SVGGElement>;
interface Props {
  toy: Toy;
  sceneLabel: string;
  labels: { spin: string; head: string; tail: string };
  selected: Wheel;
  onAxle: (wheel: Wheel) => void;
  cue: 'head' | 'tail' | 'crank' | null;
  onNudge: () => void;
  onDown: PointerHandler;
  onMove: PointerHandler;
  onUp: PointerHandler;
  onCancel: PointerHandler;
  locked: boolean;
}
const axleY = 268;
export function ToyBench({
  toy,
  sceneLabel,
  labels,
  selected,
  onAxle,
  cue,
  onNudge,
  onDown,
  onMove,
  onUp,
  onCancel,
  locked,
}: Props) {
  const axleFinger = useRef<number | null>(null);
  const hen = toy.bird === 'hen',
    a = geometry(toy.head, toy.angle),
    b = geometry(toy.tail, toy.angle);
  const headDrop = -a.lift * 1.65,
    tailDrop = -b.lift * 1.5;
  const crankRad = (toy.angle * Math.PI) / 180;
  const handle = {
    x: crankCentre.x + 39 * Math.cos(crankRad),
    y: crankCentre.y + 39 * Math.sin(crankRad),
  };
  return (
    <svg
      className="moa-scene"
      data-moa-scene=""
      viewBox="0 0 532 346"
      aria-label={sceneLabel}
    >
      <defs>
        <linearGradient id="moa-oak" x2=".15" y2="1">
          <stop stopColor="#ffe7a4" />
          <stop offset=".48" stopColor="#cb8a42" />
          <stop offset="1" stopColor="#965325" />
        </linearGradient>
        <linearGradient id="moa-iron" x2="1" y2=".1">
          <stop stopColor="#3e5960" />
          <stop offset=".42" stopColor="#c2d0bd" />
          <stop offset="1" stopColor="#506569" />
        </linearGradient>
        <linearGradient id="moa-red" x2=".3" y2="1">
          <stop stopColor="#ffba7d" />
          <stop offset=".37" stopColor="#dc5c42" />
          <stop offset="1" stopColor="#8e302a" />
        </linearGradient>
      </defs>
      <image
        href={workshop}
        width="532"
        height="346"
        preserveAspectRatio="xMidYMid slice"
      />
      <g strokeLinejoin="round">
        <path
          d="M66 180H362L381 166H86Z"
          fill="#edc191"
          stroke="#795535"
          strokeWidth="3"
        />
        <path
          d="M65 177H366V322H65ZM82 196V308H349V196Z"
          fill="url(#moa-oak)"
          fillRule="evenodd"
          stroke="#74462c"
          strokeWidth="3"
        />
        <path
          d="M60 316Q145 309 236 315L375 313L390 325V334H56Z"
          fill="url(#moa-oak)"
          stroke="#75482c"
          strokeWidth="3"
        />
        <path
          d="M74 182Q198 186 359 182M89 323Q174 318 268 324M280 181l55 1"
          fill="none"
          stroke="#986037"
          strokeWidth="2"
        />
        <path d="M89 267H415" fill="none" stroke="#4d4334" strokeWidth="9" />
        <path d="M89 265H415" fill="none" stroke="#ddba78" strokeWidth="3" />
        {(['head', 'tail'] as const).map((w) => {
          const cx = w === 'head' ? 160 : 286,
            g = w === 'head' ? a : b,
            cam = toy[w],
            footY = axleY + g.y;
          const animalY = w === 'head' ? 91 + headDrop : 104 + tailDrop;
          return (
            <g
              key={w}
              data-moa-cam={w}
              data-shape={cam.shape}
              data-hole={cam.hole}
              data-phase={cam.phase}
            >
              <path
                data-moa-rod={w}
                d={'M' + cx + ' ' + animalY + 'V' + (footY - 3)}
                fill="none"
                stroke="#65503c"
                strokeWidth="7"
              />
              <path
                d={'M' + (cx - 1.2) + ' ' + animalY + 'V' + (footY - 5)}
                fill="none"
                stroke="#e2bc82"
                strokeWidth="2.5"
              />
              <rect
                data-moa-foot={w}
                x={cx - footHalfWidth}
                y={footY - 6}
                width={footHalfWidth * 2}
                height="6"
                rx="2"
                fill="url(#moa-iron)"
                stroke="#3b514e"
                strokeWidth="1.4"
              />
              <g
                data-moa-profile={w}
                transform={
                  'translate(' + cx + ' ' + axleY + ') rotate(' + g.angle + ')'
                }
              >
                <ellipse
                  cx={g.bias}
                  rx={g.a}
                  ry={g.b}
                  fill={w === 'head' ? '#dca04f' : '#5f9a9e'}
                  stroke={w === 'head' ? '#90582f' : '#3e6971'}
                  strokeWidth="4"
                />
                <ellipse
                  cx={g.bias}
                  rx={g.a - 6}
                  ry={g.b - 6}
                  fill="none"
                  stroke={w === 'head' ? '#f8cb7d' : '#94c2b9'}
                  strokeWidth="2"
                />
                {[0, 1, 2].map((h) => (
                  <circle
                    key={h}
                    cx={g.bias - h * 7.5}
                    cy="0"
                    r="2.6"
                    fill="#433e32"
                  />
                ))}
                <circle
                  cx={g.bias + g.a - 9}
                  cy="0"
                  r="4"
                  fill={w === 'head' ? '#933c32' : '#efdfb6'}
                />
              </g>
              <circle
                cx={cx}
                cy={axleY}
                r="5.2"
                fill="#f3d16f"
                stroke="#64502d"
                strokeWidth="2"
              />
              <circle
                data-moa-contact={w}
                cx={cx + g.x}
                cy={footY}
                r="2.5"
                fill="#f8de90"
              />
              <rect
                x={cx - 8}
                y="187"
                width="16"
                height="12"
                rx="3"
                fill="url(#moa-iron)"
                stroke="#595a46"
              />
              {!locked && (
                <circle
                  data-moa-axle={w}
                  aria-label={labels[w]}
                  role="button"
                  tabIndex={0}
                  cx={cx}
                  cy={axleY}
                  r="46"
                  fill="transparent"
                  onPointerDown={(e) => {
                    if (e.button === 0 && axleFinger.current === null) {
                      axleFinger.current = e.pointerId;
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }
                  }}
                  onPointerCancel={() => {
                    axleFinger.current = null;
                  }}
                  onLostPointerCapture={() => {
                    axleFinger.current = null;
                  }}
                  onPointerUp={(e) => {
                    if (axleFinger.current !== e.pointerId) return;
                    axleFinger.current = null;
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    if (
                      document.elementFromPoint(e.clientX, e.clientY) ===
                      e.currentTarget
                    )
                      onAxle(w);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) onAxle(w);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      onAxle(w);
                    }
                  }}
                />
              )}
              {cue === w && (
                <g
                  pointerEvents="none"
                  fill="none"
                  stroke="#fff1a4"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx={cx} cy={axleY} r="12" strokeDasharray="3 4" />
                  <path
                    d={
                      'M' +
                      (cx + 39) +
                      ' ' +
                      (axleY - 35) +
                      'q-13 1-24 18m0-10-1 12 12-3'
                    }
                  />
                </g>
              )}
              {!locked && w === selected && (
                <path
                  d={'M' + (cx - 14) + ' 306q14 6 28 0'}
                  stroke="#ffe293"
                  strokeWidth="3"
                  fill="none"
                  pointerEvents="none"
                />
              )}
            </g>
          );
        })}
        <g pointerEvents="none">
          {hen ? (
            <g>
              <path
                d="M87 176v-57h8v57M69 110h46q-9 24-23 23t-23-23Z"
                fill="#c69e66"
                stroke="#875e38"
                strokeWidth="2"
              />
              {[0, 1, 2, 3, 4].map((n) => (
                <ellipse
                  key={n}
                  cx={83 + 6 * n}
                  cy={108 + (n % 2) * 2 + (a.lift <= -10 ? -4 * (n % 3) : 0)}
                  rx="3.3"
                  ry="1.7"
                  fill="#efbb53"
                  stroke="#9e612f"
                />
              ))}
              <ellipse
                cx="104"
                cy="101"
                rx="3.6"
                ry="3.1"
                fill="#edb34d"
                stroke="#996331"
              />
              <ellipse
                cx="103"
                cy="106"
                rx="3.6"
                ry="3.1"
                fill="#f3c26c"
                stroke="#996331"
              />
            </g>
          ) : (
            <g>
              <path
                d="M45 176q13-30 14-51l1-21q0-12-8-21L36 68l5-5 15 11-8-28 10-3q6 27 12 40 6 11 8 18l-1 11q-7 21-10 64Z"
                fill="#9d7757"
                stroke="#695745"
                strokeWidth="3"
              />
              <path
                d="m58 151 6-20m2-11 5-20m-7-11-7-21"
                stroke="#dbc8a7"
                strokeWidth="3"
              />
              <ellipse cx="74" cy="105" rx="4.3" ry="7.5" fill="#6a4832" />
              <path
                d="M51 79q-21-19-24-8 3 12 24 8m5-24q17-19 20-12-2 13-20 12"
                fill="#658569"
              />
            </g>
          )}
          <image
            data-moa-tail=""
            href={hen ? henTail : peckerTail}
            x="264"
            y={49 + tailDrop}
            width="82"
            height="83"
            transform={
              'rotate(' + -b.lift * 0.27 + ' 273 ' + (113 + tailDrop) + ')'
            }
          />
          <image
            data-moa-body=""
            href={hen ? henBody : peckerBody}
            x="143"
            y="58"
            width="153"
            height="122"
            preserveAspectRatio="none"
          />
          <image
            data-moa-head=""
            href={hen ? henHead : peckerHead}
            x={hen ? 99 : 70}
            y={39 + headDrop}
            width={hen ? 88 : 117}
            height="86"
            transform={
              'rotate(' +
              Math.min(12, a.lift * 0.55) +
              ' 166 ' +
              (104 + headDrop) +
              ')'
            }
          />
          <circle cx="181" cy="111" r="4" fill="#9d6834" stroke="#e9c384" />
        </g>
        <g
          data-moa-crank=""
          role="button"
          tabIndex={0}
          aria-label={labels.spin}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              onNudge();
            }
          }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
          onLostPointerCapture={onCancel}
          onClick={(event) => {
            if (event.detail === 0) onNudge();
          }}
        >
          <circle
            cx={crankCentre.x}
            cy={crankCentre.y}
            r="36"
            fill="#c68e56"
            stroke="#744c2e"
            strokeWidth="4"
          />
          <circle
            cx={crankCentre.x}
            cy={crankCentre.y}
            r="27"
            fill="none"
            stroke="#e8bd7a"
            strokeWidth="3"
          />
          <path
            d={'M419 258L' + handle.x + ' ' + handle.y}
            stroke="#663d2c"
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={'M419 255L' + handle.x + ' ' + (handle.y - 3)}
            stroke="#eec595"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx="419"
            cy="258"
            r="6"
            fill="#dac27f"
            stroke="#85603e"
            strokeWidth="2"
          />
          <circle
            cx={handle.x}
            cy={handle.y}
            r="15"
            fill="url(#moa-red)"
            stroke="#8c4835"
            strokeWidth="3"
          />
          <path
            d={'M' + (handle.x - 8) + ' ' + (handle.y - 3) + 'q3-7 9-7'}
            fill="none"
            stroke="#ffc79b"
            strokeWidth="2.5"
          />
          <circle
            data-moa-grip=""
            aria-label={labels.spin}
            cx={handle.x}
            cy={handle.y}
            r="47"
            fill="transparent"
          />
          {cue === 'crank' && (
            <path
              d="M383 237q15-24 41-24m-7-7 9 7-9 8"
              pointerEvents="none"
              fill="none"
              stroke="#fff1ac"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      </g>
    </svg>
  );
}
