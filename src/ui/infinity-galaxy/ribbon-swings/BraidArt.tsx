import type { Band, Braid, Colour, Drag, Guest, Row, Side } from './braid';
import {
  fan,
  inks,
  loose,
  order,
  path,
  rowHeight,
  swingAngle,
  target,
} from './braid';
import guestArt from './guests.webp';
import coral from './coral.webp';
import river from './river.webp';
import gold from './gold.webp';

const textures: Record<Colour, string> = { coral, river, gold };
export function Fabric() {
  return (
    <defs>
      {(['coral', 'river', 'gold'] as const).map((colour) => (
        <pattern
          key={colour}
          id={'swings-weave-' + colour}
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <rect width="22" height="22" fill={inks[colour]} />
          <image width="22" height="22" href={textures[colour]} />
        </pattern>
      ))}
    </defs>
  );
}
function Ribbon({ band }: { band: Band }) {
  const d = path(band.curve);
  return (
    <g
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-swing-band={band.colour}
      data-role={band.role}
    >
      <path d={d} stroke="#402e31" strokeWidth="19" />
      <path d={d} stroke={inks[band.colour]} strokeWidth="16.4" />
      <path
        d={d}
        stroke={'url(#swings-weave-' + band.colour + ')'}
        strokeWidth="15.3"
        data-swing-path=""
      />
    </g>
  );
}
function Seam({
  row,
  index,
  live = false,
}: {
  row: Row;
  index: number;
  live?: boolean;
}) {
  return (
    <g
      data-swing-row={live ? undefined : index}
      data-swing-live-row={live ? '' : undefined}
      data-side={row.side}
      data-before={row.before.join(',')}
      data-after={row.after.join(',')}
    >
      {row.bands.map((b) => (
        <Ribbon key={b.colour} band={b} />
      ))}
    </g>
  );
}
function Rows({ braid }: { braid: Braid }) {
  return (
    <g data-swing-rope="" data-start={braid.start.join(',')}>
      {braid.rows.map((r, i) => (
        <Seam key={i} index={i} row={r} />
      ))}
    </g>
  );
}
export function GuestArt({
  guest,
  x,
  y,
  size,
}: {
  guest: Guest;
  x: number;
  y: number;
  size: number;
}) {
  return (
    <svg
      data-swing-guest-art={guest}
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={guest === 'mouse' ? '0 0 240 240' : '240 0 240 240'}
      style={{ overflow: 'hidden' }}
    >
      <image href={guestArt} width="480" height="240" />
    </svg>
  );
}
function Arrow({ side }: { side: Side }) {
  const flip = side === 'left' ? 1 : -1;
  return (
    <g
      pointerEvents="none"
      data-swing-cue={side}
      transform={'scale(' + flip + ' 1)'}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M-101 243 Q-66 188 13 216 m-12 -13 14 14 -19 6"
        stroke="#283530"
        strokeWidth="10"
      />
      <path
        d="M-101 243 Q-66 188 13 216 m-12 -13 14 14 -19 6"
        stroke="#fff1a7"
        strokeWidth="4.3"
        strokeDasharray="7 5"
      />
      <path d="m1 203 14 14 -19 6" stroke="#fff1a7" strokeWidth="5" />
    </g>
  );
}
export function Working({
  braid,
  drag,
  cue,
  guest,
  active,
}: {
  braid: Braid;
  drag: Drag | null;
  cue: Side | null;
  guest: Guest;
  active: boolean;
}) {
  const current = order(braid),
    spread = fan(braid, drag);
  const dock = target(drag?.side ?? cue ?? 'left');
  return (
    <g transform="translate(350 66)" data-swing-work="" data-guest={guest}>
      <g pointerEvents="none">
        <circle
          cx="145"
          cy="24"
          r="32"
          fill="#263e30"
          stroke="#dbb465"
          strokeWidth="2"
        />
        <GuestArt guest={guest} size={60} x={115} y={-7} />
      </g>
      <Rows braid={braid} />
      {spread.partial && (
        <Seam row={spread.partial} index={braid.rows.length} live />
      )}
      {spread.bands.map((b) => (
        <g key={b.colour} data-swing-free={b.colour}>
          <Ribbon band={b} />
        </g>
      ))}
      <g pointerEvents="none">
        <path
          d="M-40 -10 Q-38 -18 -27 -18 H27 Q40 -17 40 -10 V1 Q35 5 28 5 H-28 Q-40 5 -40 -1Z"
          fill="#af7633"
          stroke="#523520"
          strokeWidth="3"
        />
        <path d="M-30 -9 H30" stroke="#efcc78" strokeWidth="3" />
        <circle cx="-31" cy="-4" r="2.6" fill="#3c3724" />
        <circle cx="31" cy="-4" r="2.6" fill="#3c3724" />
      </g>
      {(cue || drag) && active && (
        <ellipse
          data-swing-dock=""
          cx={dock.x}
          cy={dock.y}
          rx="14"
          ry="9"
          stroke="#ffec96"
          strokeDasharray="6 4"
          strokeWidth="2.6"
          fill="#254c3b"
          fillOpacity=".42"
          pointerEvents="none"
        />
      )}
      {spread.bands.map((b) => {
        const i = current.indexOf(b.colour),
          p = b.curve.d;
        return (
          <g
            key={b.colour}
            data-swing-tip={i}
            data-colour={b.colour}
            data-x={p.x}
            data-y={p.y}
            transform={'translate(' + p.x + ' ' + p.y + ')'}
          >
            <path
              d="M-8 -7 Q0 -11 8 -7 L8 8 L0 4 L-8 9Z"
              fill={'url(#swings-weave-' + b.colour + ')'}
              stroke="#493021"
              strokeWidth="2"
            />
            <path
              d="M-7 -4 Q0 -7 7 -4"
              fill="none"
              stroke="#fff0bd"
              strokeWidth="2"
            />
            {active && <circle r="45" fill="transparent" data-swing-grip={i} />}
          </g>
        );
      })}
      {cue && !drag && active && <Arrow side={cue} />}
      {loose(braid) && (
        <g
          data-swing-kink=""
          pointerEvents="none"
          transform={
            'translate(0 ' + (braid.rows.length - 0.5) * rowHeight + ')'
          }
        >
          <path
            d="M-26 -13h-7v26h7 M26 -13h7v26h-7"
            fill="none"
            stroke="#ffd28b"
            strokeWidth="3.5"
          />
        </g>
      )}
    </g>
  );
}
export function Ride({
  guest,
  braid,
  index,
  phase,
}: {
  guest: Guest;
  braid: Braid;
  index: number;
  phase: number;
}) {
  const x = index === 0 ? 263 : 455,
    y = 78,
    h = braid.rows.length * rowHeight,
    seat = h + 103,
    size = 90;
  return (
    <g data-swing-mount={guest} transform={'translate(' + x + ' ' + y + ')'}>
      <g
        data-swing-rig={guest}
        data-phase={phase}
        transform={'rotate(' + swingAngle(phase) + ')'}
      >
        <path
          d="M-17 1 Q-15 -4 0 -7 Q15 -4 17 1"
          stroke="#a57f41"
          fill="none"
          strokeWidth="5"
        />
        <Rows braid={braid} />
        <path
          d={'M-18 ' + (h - 1) + ' Q0 ' + (h + 11) + ' 18 ' + (h - 1)}
          stroke="#9e702e"
          strokeWidth="5"
          fill="none"
        />
        <path
          d={
            'M-8 ' +
            (h + 4) +
            ' L-52 ' +
            seat +
            ' M8 ' +
            (h + 4) +
            ' L52 ' +
            seat
          }
          stroke="#4d3424"
          strokeWidth="7"
          fill="none"
        />
        <path
          d={
            'M-8 ' +
            (h + 4) +
            ' L-52 ' +
            seat +
            ' M8 ' +
            (h + 4) +
            ' L52 ' +
            seat
          }
          stroke="#ddb771"
          strokeWidth="3.7"
          fill="none"
        />
        <path
          d={'M-57 ' + seat + ' q55 3 114 0 v8 q-49 10 -114 0Z'}
          fill="#ad6737"
          stroke="#56331e"
          strokeWidth="3"
        />
        <GuestArt
          guest={guest}
          x={-size / 2}
          y={seat - (size * 230) / 240}
          size={size}
        />
        <rect
          data-swing-ride={guest}
          x="-57"
          y={seat - 89}
          width="114"
          height="98"
          rx="18"
          fill="transparent"
        />
      </g>
    </g>
  );
}
export function CrossIcon({ side, colour }: { side: Side; colour: Colour }) {
  return (
    <svg viewBox="0 0 38 30" aria-hidden="true">
      <g
        transform={side === 'right' ? 'translate(38 0) scale(-1 1)' : undefined}
        strokeLinecap="round"
        fill="none"
      >
        <path d="M19 3 C19 13 14 20 8 26" stroke="#c5ba9d" strokeWidth="5" />
        <path d="M4 23 Q10 13 26 9" stroke={inks[colour]} strokeWidth="7" />
        <path d="m23 4 8 4 -5 7" stroke="#ffefc0" strokeWidth="3" />
      </g>
    </svg>
  );
}
