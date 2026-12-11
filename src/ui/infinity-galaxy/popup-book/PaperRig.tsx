import {
  dir,
  eyeAt,
  eyes,
  handle,
  looseStrip,
  mechanism,
  slots,
  tab,
  type Page,
  type Point,
  type Rig,
} from './linkage';
import art from './figures.webp';
const at = (p: Point) => `translate(${p.x} ${p.y})`;
const holes = {
  bird: [
    { x: 0.44, y: 0.423 },
    { x: 0.123, y: 0.54 },
  ],
  bear: [
    { x: 0.68, y: 0.515 },
    { x: 0.269, y: 0.772 },
  ],
} as const;
export function Figure({
  page,
  limb,
  size,
}: {
  page: Page;
  limb: boolean;
  size: number;
}) {
  const root = holes[page][limb ? 1 : 0];
  return (
    <svg
      data-pop-part={page + (limb ? '-limb' : '-body')}
      x={-root.x * size}
      y={-root.y * size}
      width={size}
      height={size}
      viewBox={`${limb ? 320 : 0} ${page === 'bird' ? 0 : 320} 320 320`}
      overflow="hidden"
      aria-hidden="true"
    >
      <image href={art} width="640" height="640" preserveAspectRatio="none" />
    </svg>
  );
}
export function SlotMark({ slot }: { slot: 'moon' | 'sun' }) {
  return slot === 'moon' ? (
    <path d="M2 -5a5 5 0 1 0 4 7Q0 3 2 -5Z" fill="#624c58" />
  ) : (
    <g fill="#685041" stroke="#685041" strokeWidth="1.1">
      <circle r="2.6" />
      <path d="M0 -6v2m0 8v2m-6-6h2m8 0h2m-10-4 1.5 1.5m5 5 1.5 1.5m0-8-1.5 1.5m-5 5-1.5 1.5" />
    </g>
  );
}
function Strip({
  a,
  b,
  connected,
}: {
  a: Point;
  b: Point;
  connected: boolean;
}) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy),
    angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g>
      <g transform={at(a) + ' rotate(' + angle + ')'}>
        <rect
          x="-6.5"
          y="-4.8"
          width={len + 13}
          height="9.6"
          rx="4.3"
          fill="#e1c28a"
          stroke="#715e4b"
          strokeWidth="1.7"
        />
        <path
          d={'M1 -2.2h' + Math.max(0, len - 2)}
          stroke="#f8e7bd"
          strokeWidth="1.4"
        />
        {len > 21 && (
          <path
            d={'M9 1h' + (len - 18)}
            fill="none"
            stroke="#ac895f"
            strokeWidth="1.4"
            strokeDasharray="1 4"
          />
        )}
      </g>
      <line
        data-pop-rod={connected ? 'fixed' : 'loose'}
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke="#a57f54"
        strokeWidth="1.25"
        opacity=".75"
      />
      {!connected && (
        <circle
          cx={b.x}
          cy={b.y}
          r="3"
          fill="#78634c"
          stroke="#f0ddba"
          strokeWidth="1.2"
        />
      )}
    </g>
  );
}
export function PaperRig({
  page,
  rig,
  workspace,
  ghost,
  weak,
}: {
  page: Page;
  rig: Rig;
  workspace: boolean;
  ghost: { a: Point; b: Point } | null;
  weak: boolean;
}) {
  const geometry = mechanism(page, rig),
    turn = geometry.turn,
    armTip = eyeAt(page, 'far', turn),
    knob = handle(page, rig.t),
    hand = dir(page),
    joined = !!rig.slot && !!rig.eye;
  const loose = ghost ?? (workspace ? looseStrip(page, rig) : null);
  return (
    <>
      <path
        d="M-89 68q89-3 181 0l1 17q-90 4-185 0Z"
        fill="#a28d75"
        stroke="#796b63"
        strokeWidth="1.9"
      />
      <path
        d="M-85 76H89"
        stroke="#61554f"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <g
        data-pop-tab=""
        transform={
          'translate(' + hand * 80 * rig.t + ' 0) scale(' + hand + ' 1)'
        }
      >
        <path
          d="M-77 65H21q11 0 13 7l1 7q-2 7-11 7h-103Z"
          fill="#9dc7bc"
          stroke="#4d736e"
          strokeWidth="2"
        />
        <path d="M-73 68H16M-71 82H15" stroke="#d9e8d0" strokeWidth="1.6" />
      </g>
      <g data-pop-body={page}>
        <Figure page={page} limb={false} size={120} />
      </g>
      {weak && (
        <g opacity=".26" transform={'rotate(' + -hand * 38 + ')'}>
          <Figure page={page} limb size={page === 'bird' ? 111 : 103} />
        </g>
      )}
      <g data-pop-limb={page} transform={'rotate(' + turn + ')'}>
        <Figure page={page} limb size={page === 'bird' ? 111 : 103} />
      </g>
      <line
        x1="0"
        y1="0"
        x2={armTip.x}
        y2={armTip.y}
        stroke="#6b5750"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <line
        data-pop-lever=""
        x1="0"
        y1="0"
        x2={armTip.x}
        y2={armTip.y}
        stroke={page === 'bird' ? '#86acac' : '#c3a372'}
        strokeWidth="8"
        strokeLinecap="round"
      />
      {loose ? (
        <Strip a={loose.a} b={loose.b} connected={false} />
      ) : geometry.a && geometry.b ? (
        <Strip a={geometry.a} b={geometry.b} connected />
      ) : null}
      <g data-pop-hinge="">
        <circle r="7" fill="#e0b666" stroke="#795747" strokeWidth="2" />
        <circle r="2" fill="#9b7756" />
      </g>
      {eyes.map((eye) => {
        const p = eyeAt(page, eye, turn),
          fixed = rig.eye === eye;
        return (
          <g key={eye} data-pop-arm-pin={eye} transform={at(p)}>
            <circle
              r={fixed ? 5.8 : 5}
              fill="#e4bf79"
              stroke="#755743"
              strokeWidth="1.6"
            />
            <circle
              r={fixed ? 2.2 : 2.9}
              fill={fixed ? '#f4dda9' : '#665846'}
            />
          </g>
        );
      })}
      {slots.map((slot) => {
        const p = tab(page, slot, rig.t);
        return (
          <g key={slot} data-pop-slider-pin={slot} transform={at(p)}>
            <circle
              r={rig.slot === slot ? 8 : 7}
              fill="#e8c585"
              stroke="#78634b"
              strokeWidth="1.8"
            />
            <SlotMark slot={slot} />
          </g>
        );
      })}
      <g data-pop-handle="" transform={at(knob)}>
        <path
          d="M-10-9h19l5 8-5 10h-19l-4-10Z"
          fill="#bc7661"
          stroke="#77534b"
          strokeWidth="1.8"
        />
        <path
          d={hand > 0 ? 'M-6 0H6m-4-4 4 4-4 4' : 'M6 0H-6m4-4-4 4 4 4'}
          stroke="#ffeed2"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {workspace && !joined && !rig.slot && !rig.eye && !ghost && (
        <g
          data-pop-cue="join"
          transform={'scale(' + hand + ' 1)'}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M-39 103Q-35 93 -39 84" stroke="#6b5b54" strokeWidth="5.6" />
          <path
            d="M-39 103Q-35 93 -39 84"
            stroke="#fff0b5"
            strokeWidth="2.4"
            strokeDasharray="2.7 4"
          />
          <path d="m-43 90 4-6 5 5" stroke="#755d48" strokeWidth="2.6" />
        </g>
      )}
      {rig.kept && (
        <g data-pop-seal="" transform="translate(78 105)">
          <path
            d="m0-8 3 5 6 1-4 4 1 6-6-3-5 3 1-6-4-4 5-1Z"
            fill="#f3c06d"
            stroke="#997246"
            strokeWidth="1.5"
          />
        </g>
      )}
    </>
  );
}
