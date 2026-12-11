import { useId, useRef } from 'react';
import type { PointerEvent } from 'react';
import { asTrail, cups, fern } from './rolling';
import type { Acorn, Delivery, Friend, Point } from './rolling';
import type { useRollingTray } from './useRollingTray';
import meadow from './meadow.webp';
import home from './home.webp';
import nuts from './acorns.webp';

function Nut({ kind, size }: { kind: Acorn; size: number }) {
  return (
    <svg
      x={-size / 2}
      y={-size / 2}
      width={size}
      height={size}
      viewBox={kind === 'gold' ? '0 0 280 280' : '280 0 280 280'}
      overflow="hidden"
    >
      <image href={nuts} width="560" height="280" />
    </svg>
  );
}
function Trace({ kind, points }: { kind: Acorn; points: Point[] }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline
        points={asTrail(points)}
        stroke="#4d3628"
        opacity=".8"
        strokeWidth="7.5"
      />
      <polyline
        data-acorn-trail={kind}
        points={asTrail(points)}
        stroke={kind === 'gold' ? '#ffcd52' : '#f8a5a0'}
        strokeWidth="4.3"
        strokeDasharray={kind === 'rose' ? '8 3' : undefined}
      />
    </g>
  );
}
function Cup({ who, sent }: { who: Friend; sent: Acorn | undefined }) {
  const pos = cups[who];
  const clip = useId();
  return (
    <g
      transform={'translate(' + pos.x + ' ' + pos.y + ')'}
      data-acorn-cup={who}
    >
      <defs>
        <clipPath id={clip}>
          <ellipse cx="0" cy="0" rx="26.5" ry="24" />
        </clipPath>
      </defs>
      <ellipse
        cx="0"
        cy="2"
        rx="32"
        ry="29"
        fill="#62452c"
        stroke="#ad803f"
        strokeWidth="4"
      />
      <g clipPath={'url(#' + clip + ')'}>
        <svg
          x="-27"
          y="-25"
          width="54"
          height="50"
          viewBox={who === 'wren' ? '41 31 105 102' : '466 140 70 70'}
          preserveAspectRatio="xMidYMid slice"
        >
          <image href={home} width="600" height="400" />
        </svg>
      </g>
      <ellipse rx="27" ry="24.5" fill="none" stroke="#ffe0a2" strokeWidth="2" />
      {sent && (
        <g transform="translate(22 16)">
          <Nut kind={sent} size={23} />
        </g>
      )}
    </g>
  );
}
function Gate() {
  return (
    <g data-acorn-fence="" strokeLinejoin="round">
      <rect
        x="220"
        y="185"
        width="160"
        height="16"
        rx="7.5"
        fill="#9d593c"
        stroke="#7f5039"
        strokeWidth="2.5"
      />
      <path
        d="M225 191q68-3 151 0"
        fill="none"
        stroke="#dd9c65"
        strokeWidth="2"
      />
      {[223, 251, 280, 310, 341, 377].map((x, i) => (
        <g key={x}>
          <path
            d={'M' + (x - 3) + ' 193v-12l3-4 4 4v13q-4 3-7-1Z'}
            fill={i % 2 ? '#bc7943' : '#d69a58'}
            stroke="#70482d"
            strokeWidth="1.5"
          />
          <path d={'M' + x + ' 182v7'} stroke="#ffdda0" strokeWidth="1.25" />
        </g>
      ))}
    </g>
  );
}
function Moss() {
  return (
    <g
      transform={'translate(' + fern.x + ' ' + fern.y + ')'}
      data-acorn-moss=""
    >
      <path
        d="M-25 7Q-32-3-22-9q-2-9 10-10 7-8 15-3 11-4 16 6 13 1 11 12 9 9-5 16-6 7-18 4-18 5-24-3Z"
        fill="#647747"
        stroke="#4d5939"
        strokeWidth="2"
      />
      <ellipse rx="14" ry="9" fill="#43543a" />
      <path
        d="m-20-4 4 4-1-8m26-3-4 6 8-2M-14 8l2 4 3-4m24 0 3-4"
        fill="none"
        stroke="#acb46b"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}
type Controls = ReturnType<typeof useRollingTray>;
export function RollBoard({
  controls,
  kind,
  sent,
}: {
  controls: Controls;
  kind: Acorn;
  sent: Delivery[];
}) {
  const { ball, tilt } = controls;
  const id = useId(),
    grip = useRef<number | null>(null);
  function coords(e: PointerEvent<SVGSVGElement>) {
    const ctm = e.currentTarget.getScreenCTM();
    const p = new DOMPoint(e.clientX, e.clientY);
    return ctm ? p.matrixTransform(ctm.inverse()) : p;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      grip.current !== null ||
      ball.goal ||
      (e.pointerType === 'mouse' && e.button !== 0)
    )
      return;
    const pos = coords(e);
    if (pos.x < 48 || pos.x > 552 || pos.y < 64 || pos.y > 359) return;
    grip.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    controls.grab(pos);
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    if (grip.current !== e.pointerId) return;
    grip.current = null;
    if (e.type === 'pointerup') controls.steer(coords(e));
    controls.release(e.type !== 'pointerup');
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  const bank =
    'translate(300 212) matrix(' +
    (1 - 0.018 * Math.abs(tilt.x)) +
    ' ' +
    tilt.y * 0.024 +
    ' ' +
    tilt.x * 0.024 +
    ' ' +
    (1 - 0.024 * Math.abs(tilt.y)) +
    ' ' +
    tilt.x * 4 +
    ' ' +
    tilt.y * 4 +
    ') translate(-300 -212)';
  return (
    <div className="acorn-art">
      <img src={meadow} alt="" draggable={false} />
      <svg
        aria-hidden="true"
        data-acorn-table=""
        viewBox="0 0 600 400"
        onPointerDown={down}
        onPointerMove={(e) => {
          if (grip.current === e.pointerId) controls.steer(coords(e));
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <defs>
          <clipPath id={id}>
            <rect x="68" y="82" width="464" height="254" rx="19" />
          </clipPath>
        </defs>
        <rect
          x="49"
          y="74"
          width="504"
          height="285"
          rx="31"
          fill="#372f28"
          opacity=".50"
        />
        <g data-acorn-tilted="" transform={bank}>
          <rect
            x="52"
            y="67"
            width="496"
            height="285"
            rx="29"
            fill="#996b45"
            stroke="#593e2c"
            strokeWidth="4"
          />
          <rect
            x="56"
            y="68"
            width="488"
            height="276"
            rx="25"
            fill="#c99a61"
            stroke="#edd09b"
            strokeWidth="3"
          />
          <rect
            x="66"
            y="80"
            width="468"
            height="258"
            rx="21"
            fill="#af8658"
            stroke="#825f41"
            strokeWidth="3"
          />
          <g clipPath={'url(#' + id + ')'}>
            <svg
              x="68"
              y="82"
              width="464"
              height="254"
              viewBox="118 121 348 172"
              preserveAspectRatio="xMidYMid slice"
            >
              <image href={meadow} width="600" height="400" />
            </svg>
            <rect
              x="68"
              y="82"
              width="464"
              height="254"
              fill="#f3d9a1"
              opacity=".39"
            />
          </g>
          <path
            d="M256 71h88m-88 275h88"
            stroke="#956948"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Gate />
          <Moss />
          {sent.map((d) => (
            <Trace key={d.kind} kind={d.kind} points={d.trail} />
          ))}
          <Trace kind={kind} points={ball.trace} />
          <Cup who="wren" sent={sent.find((d) => d.friend === 'wren')?.kind} />
          <Cup
            who="shrew"
            sent={sent.find((d) => d.friend === 'shrew')?.kind}
          />
          <g
            data-acorn-ball=""
            transform={'translate(' + ball.x + ' ' + ball.y + ')'}
          >
            <ellipse rx="12.5" ry="6" cy="10" fill="#403128" opacity=".35" />
            <g transform={'rotate(' + ball.spin + ')'}>
              <Nut kind={kind} size={32} />
            </g>
          </g>
          {!ball.goal && ball.trace.length === 1 && (
            <g
              data-acorn-cue=""
              fill="#ffe89b"
              stroke="#795333"
              strokeWidth="2.8"
              strokeLinejoin="round"
            >
              <path d="M280 255h-23v-7l-14 12 14 12v-8h23ZM320 255h23v-7l14 12-14 12v-8h-23Z" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
export function AtHome({ sent }: { sent: Delivery[] }) {
  return (
    <div className="acorn-art">
      <img src={home} alt="" draggable={false} />
      <svg viewBox="0 0 600 400" aria-hidden="true" data-acorn-homes="">
        {sent.map((d) => {
          const ledge =
            d.friend === 'wren' ? { x: 163, y: 179 } : { x: 467, y: 249 };
          const gift = {
            x: ledge.x - (d.kind === 'gold' ? 0.4607 - 0.5 : 0.4843 - 0.5) * 39,
            y: ledge.y - (d.kind === 'gold' ? 0.9571 - 0.5 : 0.9536 - 0.5) * 39,
          };
          return (
            <g
              data-acorn-gift={d.kind}
              data-recipient={d.friend}
              key={d.kind}
              transform={'translate(' + gift.x + ' ' + gift.y + ')'}
            >
              <ellipse
                cx="0"
                cy="15"
                rx="15"
                ry="4.5"
                fill="#302b20"
                opacity=".45"
              />
              <Nut kind={d.kind} size={39} />
            </g>
          );
        })}
        {sent.map((d, i) => (
          <g
            key={d.kind}
            transform={
              'translate(' + (i === 0 ? 119 : 307) + ' 266) scale(.34)'
            }
          >
            <rect
              x="56"
              y="71"
              width="487"
              height="275"
              rx="23"
              fill="#e1c59a"
              stroke="#705740"
              strokeWidth="6"
            />
            <path
              d="M221 193h158"
              stroke="#8d7453"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <Trace kind={d.kind} points={d.trail} />
            <g
              transform={
                'translate(' + cups[d.friend].x + ' ' + cups[d.friend].y + ')'
              }
            >
              <Nut kind={d.kind} size={39} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
