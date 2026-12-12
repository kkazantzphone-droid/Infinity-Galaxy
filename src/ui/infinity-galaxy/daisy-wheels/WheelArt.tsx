import {
  bore,
  circle,
  geometry,
  holes,
  inks,
  path,
  period,
  requested,
  ring,
  radius,
  teeth,
  type Paper,
  type Stroke,
  type Studio,
  type Wheel,
} from './wheels';
import bee from './bee.webp';
import butterfly from './butterfly.webp';
import grain from './beech.webp';
function teethPath(r: number, n: number, inward = false) {
  const coords: string[] = [];
  for (let i = 0; i < n; i++)
    for (const [part, bump] of [
      [0, -1],
      [0.22, -1],
      [0.29, 1],
      [0.6, 1],
      [0.69, -1],
      [0.91, -1],
    ] as const) {
      const a = (circle * (i + part)) / n,
        rr = r + (inward ? -1 : 1) * bump * 1.65;
      coords.push(
        (coords.length ? 'L' : 'M') +
          (rr * Math.cos(a)).toFixed(2) +
          ' ' +
          (rr * Math.sin(a)).toFixed(2),
      );
    }
  return coords.join(' ') + 'Z';
}
const ringPath =
  'M100 0A100 100 0 1 1-100 0A100 100 0 1 1 100 0Z ' +
  teethPath(ring, 60, true);
function carvedWheel(w: Wheel) {
  const r = radius(w);
  const windows = [2.5, 4.0, 5.25].map((angle) => {
    const x = r * 0.54 * Math.cos(angle),
      y = r * 0.54 * Math.sin(angle),
      hole = r * 0.235;
    return (
      'M' +
      (x + hole) +
      ' ' +
      y +
      'a' +
      hole +
      ' ' +
      hole +
      ' 0 1 1 ' +
      -2 * hole +
      ' 0a' +
      hole +
      ' ' +
      hole +
      ' 0 1 1 ' +
      2 * hole +
      ' 0Z'
    );
  });
  return [teethPath(r, teeth[w]), ...windows].join(' ');
}
const wheelPaths = {
  clover: carvedWheel('clover'),
  aster: carvedWheel('aster'),
};
function petalPicture(wheel: Wheel) {
  return path({
    wheel,
    hole: 'middle',
    ink: 'rose',
    lo: 0,
    hi: period(wheel),
  });
}
const petalPictures = {
  clover: petalPicture('clover'),
  aster: petalPicture('aster'),
};
export function PetalIcon({ wheel }: { wheel: Wheel }) {
  return (
    <path
      d={petalPictures[wheel]}
      transform="translate(16 16) scale(.15)"
      fill="none"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
function InkLines({ strokes }: { strokes: Stroke[] }) {
  return (
    <g>
      {strokes.map((line, i) => (
        <path
          key={i}
          data-daisy-stroke={i}
          data-daisy-line-hole={line.hole}
          data-daisy-line-gear={line.wheel}
          d={path(line)}
          stroke={inks[line.ink]}
          fill="none"
          strokeWidth="2.05"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}
export function Table({ s }: { s: Studio }) {
  const g = geometry(s.wheel, s.theta),
    b = bore(g.r, s.hole),
    photo = s.guest === 'bee' ? bee : butterfly;
  return (
    <>
      <defs>
        <pattern
          id="rosa-wood"
          patternUnits="userSpaceOnUse"
          width="72"
          height="42"
        >
          <image
            href={grain}
            width="72"
            height="42"
            preserveAspectRatio="none"
          />
        </pattern>
      </defs>
      <g transform="translate(307 176) scale(1.50)">
        <circle r="99" fill="#fff1d2" fillOpacity=".90" />
        <g data-daisy-paper="">
          <InkLines strokes={s.strokes} />
        </g>
        <path
          d={ringPath}
          fill="url(#rosa-wood)"
          fillRule="evenodd"
          stroke="#67472d"
          strokeWidth="1.25"
        />
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={i}
            cx={95 * Math.cos(((i + 0.5) * circle) / 4)}
            cy={95 * Math.sin(((i + 0.5) * circle) / 4)}
            r="1.8"
            fill="#725a3c"
            stroke="#e9c686"
            strokeWidth=".7"
          />
        ))}
        <g
          data-daisy-wheel={s.wheel}
          data-daisy-spin={g.spin}
          transform={
            'translate(' +
            g.x +
            ' ' +
            g.y +
            ') rotate(' +
            (g.spin * 180) / Math.PI +
            ')'
          }
        >
          <path
            data-daisy-handle=""
            d={wheelPaths[s.wheel]}
            fillRule="evenodd"
            fill="url(#rosa-wood)"
            stroke="#715135"
            strokeWidth="1.5"
          />
          <circle r={g.r - 5} fill="none" stroke="#ae7742" strokeWidth="1.5" />
          {holes.map((h) => {
            const p = bore(g.r, h);
            return (
              <g
                key={h}
                data-daisy-hole={h}
                transform={'translate(' + p.x + ' ' + p.y + ')'}
              >
                <circle
                  r={s.hole === h ? 4.7 : 3.7}
                  fill="#68472d"
                  stroke={s.hole === h ? '#ffe388' : '#eec18b'}
                  strokeWidth="1.8"
                />
                <circle r="5.6" fill="transparent" />
              </g>
            );
          })}
          <g
            data-daisy-tip=""
            pointerEvents="none"
            transform={
              'translate(' +
              b.x +
              ' ' +
              b.y +
              ') rotate(' +
              (-g.spin * 180) / Math.PI +
              ')'
            }
            opacity={s.pen ? 1 : 0.58}
          >
            <path
              d="m0 0 1-9 13-27 4 2-13 28Z"
              fill={inks[s.ink]}
              stroke="#5a4535"
              strokeWidth="1"
            />
            <path d="m0 0 1-9 4 3Z" fill="#eaca99" />
            <path d="m0 0 .4-3.5 2 1.2Z" fill="#423c39" />
          </g>
        </g>
      </g>
      <g transform="translate(510 162)">
        <circle r="33" fill="#fff1d2" stroke="#aa8050" strokeWidth="2" />
        <svg
          x="-24"
          y="-25"
          width="48"
          height="48"
          viewBox="0 0 32 32"
          color="#9b3b58"
        >
          <PetalIcon wheel={requested(s.guest)} />
        </svg>
        <image href={photo} x="2" y="12" width="49" height="51" />
      </g>
    </>
  );
}
export function Framed({
  paper,
  index,
  selected,
}: {
  paper: Paper;
  index: number;
  selected: boolean;
}) {
  const x = index === 0 ? 142 : 499,
    y = 179;
  return (
    <g data-daisy-frame={paper.guest} data-daisy-viewed={String(selected)}>
      <ellipse cx={x} cy={y} rx="91" ry="62" fill="#ffeac1" fillOpacity=".3" />
      <g transform={'translate(' + x + ' ' + y + ') scale(.63)'}>
        <InkLines strokes={paper.strokes} />
      </g>
      {selected && (
        <path
          d={'M' + (x - 12) + ' ' + (y + 65) + 'q12 9 24 0l-12 11Z'}
          fill="#f3ce78"
          stroke="#895b33"
          strokeWidth="2"
        />
      )}
      <ellipse cx={x} cy={y} rx="94" ry="73" fill="transparent" />
    </g>
  );
}
