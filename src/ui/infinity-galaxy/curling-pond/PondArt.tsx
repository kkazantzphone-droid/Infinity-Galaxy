import type { Frame, Ice, Lane, Point, Stroke, Throw } from './ice';
import { defaultAngles, defaultPower, houses, position, tee } from './ice';
import stone from './stone.webp';
import broom from './broom.webp';
export function Badge({ lane }: { lane: Lane }) {
  return lane === 0 ? (
    <g fill="#bf7730" stroke="#67411c" strokeWidth="1.5">
      <path d="M-7 0Q-7 8 0 10Q7 7 7 0Z" />
      <path d="M-9 0Q-7-8 0-7Q8-7 9 0Z" fill="#79582e" />
      <path d="M0-6Q0-10 4-11" fill="none" />
    </g>
  ) : (
    <path
      d="m0-10 2.9 6.8 7.3.8-5.5 4.9 1.6 7.3L0 6l-6.3 3.8L-5 2.3-10-2.4l7.2-.8Z"
      fill="#ffdc72"
      stroke="#765321"
      strokeWidth="1.4"
    />
  );
}
function House({ lane }: { lane: Lane }) {
  const p = houses[lane];
  return (
    <g transform={'translate(' + p.x + ' ' + p.y + ')'} data-curl-house={lane}>
      <circle
        r="35"
        fill={lane === 0 ? '#b7533d' : '#43588a'}
        stroke="#fff1cd"
        strokeWidth="2"
      />
      <circle r="26" fill="#ffedc8" />
      <circle r="18" fill={lane === 0 ? '#e78256' : '#708bbc'} />
      <circle r="11" fill="#fff1c8" />
      <Badge lane={lane} />
    </g>
  );
}
function Polished({ strokes }: { strokes: Stroke[] }) {
  return (
    <g
      fill="none"
      strokeLinecap="round"
      pointerEvents="none"
      data-curl-polish=""
    >
      {strokes.map(({ a, b }, i) => (
        <path
          key={i}
          d={'M' + a.x + ' ' + a.y + ' L' + (b.x + 0.001) + ' ' + b.y}
          stroke="#9fe6e9"
          strokeWidth="40"
          opacity=".58"
        />
      ))}
      {strokes.map(({ a, b }, i) => (
        <path
          key={i}
          d={
            'M' + a.x + ' ' + (a.y - 6) + ' L' + (b.x + 0.001) + ' ' + (b.y - 6)
          }
          stroke="#edffff"
          strokeWidth="1.25"
          opacity=".74"
        />
      ))}
    </g>
  );
}
const points = (trail: Frame[]) =>
  trail.map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ');
function Trail({ path, ghost = false }: { path: Frame[]; ghost?: boolean }) {
  return (
    <polyline
      data-curl-trail={ghost ? 'previous' : 'current'}
      points={points(path)}
      fill="none"
      stroke={ghost ? '#6c7378' : '#fff4ba'}
      opacity={ghost ? 0.65 : 0.95}
      strokeDasharray={ghost ? '4 5' : undefined}
      strokeWidth={ghost ? 2 : 3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
function Stone({ p, live }: { p: Frame; live: boolean }) {
  return (
    <g data-curl-stone="" transform={'translate(' + p.x + ' ' + p.y + ')'}>
      <ellipse cx="2" cy="4" rx="19" ry="17" fill="#1b414b" opacity=".55" />
      <image
        href={stone}
        x="-20"
        y="-20"
        width="40"
        height="40"
        transform={'rotate(' + p.spin + ')'}
      />
      {live && <circle data-curl-stone-grip="" r="34" fill="transparent" />}
    </g>
  );
}
function Broom({ p, invite }: { p: Point; invite: boolean }) {
  return (
    <g transform={'translate(' + p.x + ' ' + p.y + ')'} data-curl-broom="">
      {invite && (
        <g data-curl-sweep-cue="" pointerEvents="none">
          <ellipse cx="0" cy="12" rx="43" ry="15" fill="#18494c" opacity=".8" />
          <path
            d="M-34 11l9-7v5h48V4l10 7-10 7v-5h-48v5Z"
            fill="#ffe59b"
            stroke="#573d22"
            strokeWidth="1.3"
          />
          <path
            d="m-12 0-5-4m9 2-1-6m7 4 3-5"
            fill="none"
            stroke="#fdf2d1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )}
      <image
        href={broom}
        x="-11"
        y="-44"
        width="88"
        height="49"
        pointerEvents="none"
      />
      <rect
        data-curl-broom-grip=""
        x="-22"
        y="-49"
        width="103"
        height="70"
        rx="20"
        fill="transparent"
      />
    </g>
  );
}
export function Postcard({ record }: { record: Throw }) {
  const last = record.trail.at(-1);
  return (
    <svg viewBox="0 50 436 195" aria-hidden="true" data-curl-card={record.lane}>
      <rect
        x="2"
        y="52"
        width="432"
        height="191"
        rx="18"
        fill="#28737b"
        stroke="#f1d59d"
        strokeWidth="5"
      />
      <Polished strokes={record.strokes} />
      <House lane={record.lane} />
      <Trail path={record.trail} />
      {last && <Stone p={last} live={false} />}
    </svg>
  );
}
export function PondArt({ s }: { s: Ice }) {
  const record = s.kept[s.selected],
    lodge = s.phase === 'lodge' && record;
  const trail = lodge ? record.trail.slice(0, s.at) : s.trail;
  const p = lodge ? (trail.at(-1) ?? position(s)) : position(s);
  const angle = (s.angle * Math.PI) / 180,
    arrow = 29 + 8 * (s.power - 5);
  const lane = lodge ? s.selected : s.lane;
  const sweepFirst =
    s.phase === 'ready' &&
    !s.strokes.length &&
    s.angle === defaultAngles[s.lane] &&
    s.power === defaultPower;
  return (
    <g>
      <rect
        data-curl-ice=""
        x="12"
        y="12"
        width="426"
        height="244"
        rx="18"
        fill={lodge ? '#28627599' : 'transparent'}
      />
      <Polished strokes={lodge ? record.strokes : s.strokes} />
      <House lane={lane} />
      <path
        d={'M' + (tee.x - 13) + ' ' + (tee.y + 24) + 'h26'}
        stroke="#fff1c9"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {!lodge && s.previous.length > 0 && <Trail path={s.previous} ghost />}
      <Trail path={trail} />
      {s.phase === 'ready' && !sweepFirst && (
        <g
          transform={
            'translate(' + tee.x + ' ' + tee.y + ') rotate(' + s.angle + ')'
          }
          fill="#f3c35e"
          stroke="#6b4928"
          strokeWidth="1.4"
        >
          <path d={'M19 -3H' + arrow + 'v-6l12 9-12 9v-6H19Z'} />
        </g>
      )}
      {lodge && (
        <g transform={'translate(25 36)'}>
          <circle r="17" fill="#fff0c8" stroke="#865b34" strokeWidth="2" />
          <Badge lane={lane} />
        </g>
      )}
      <Stone p={p} live={s.phase === 'ready'} />
      {(s.phase === 'ready' || s.phase === 'gliding') && (
        <Broom p={s.cursor} invite={sweepFirst} />
      )}
      {!lodge && s.phase === 'ready' && !sweepFirst && (
        <circle
          cx={tee.x + Math.cos(angle) * (arrow + 21)}
          cy={tee.y + Math.sin(angle) * (arrow + 21)}
          r="2"
          fill="#fff1cc"
        />
      )}
    </g>
  );
}
