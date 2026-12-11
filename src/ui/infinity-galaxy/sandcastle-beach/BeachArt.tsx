import { bond, clip, moisture, type Beach, type P, type Tower } from './sand';
import { pails, shells } from './materials';
import grain from './grain.webp';
import scoopArt from './scoop.webp';
import canArt from './can.webp';
import tamperArt from './tamper.webp';
export function Texture() {
  return (
    <defs>
      <pattern
        id="tamsin-grain"
        width="64"
        height="46"
        patternUnits="userSpaceOnUse"
      >
        <image href={grain} width="64" height="46" preserveAspectRatio="none" />
      </pattern>
      <linearGradient
        id="tamsin-sun"
        x1="0"
        x2="1"
        y1=".1"
        y2=".27"
        gradientUnits="objectBoundingBox"
      >
        <stop offset="0" stopColor="#714628" stopOpacity=".42" />
        <stop offset=".24" stopColor="#ffe7ad" stopOpacity=".36" />
        <stop offset=".56" stopColor="#ffde8a" stopOpacity=".04" />
        <stop offset="1" stopColor="#684329" stopOpacity=".5" />
      </linearGradient>
    </defs>
  );
}
export function SandTower({
  tower,
  x,
  y,
  scale = 1,
}: {
  tower: Tower;
  x: number;
  y: number;
  scale?: number;
}) {
  const { heights: h, retained, mould } = tower,
    lost = Math.max(0, tower.mix.sand / 90 - retained);
  const left = -73 + 9 * h[0],
    right = 73 - 9 * h[2],
    yl = -140 * h[0],
    ym = -140 * h[1],
    yr = -140 * h[2];
  const crown =
    mould === 'fort'
      ? [
          [left, yl],
          [left + 13, yl],
          [left + 13, yl + 19 * h[0]],
          [left + 25, yl + 19 * h[0]],
          [left + 25, yl + 2],
          [-8, ym],
          [-8, ym + 19 * h[1]],
          [7, ym + 19 * h[1]],
          [7, ym],
          [right - 24, yr + 2],
          [right - 24, yr + 19 * h[2]],
          [right - 12, yr + 19 * h[2]],
          [right - 12, yr],
          [right, yr],
        ]
          .map(([a, b]) => a + ',' + b)
          .join(' ')
      : '';
  const wall =
    mould === 'fort'
      ? 'M-77 0L' + crown.replaceAll(' ', 'L') + 'L77 0Z'
      : 'M-75 0L' +
        left +
        ' ' +
        yl +
        'Q-34 ' +
        (yl - 7) +
        ' 0 ' +
        ym +
        'Q38 ' +
        (yr - 7) +
        ' ' +
        right +
        ' ' +
        yr +
        'L75 0Q0 12 -75 0Z';
  const width = 72 + lost * 115,
    mound =
      'M' +
      -width +
      ' 5Q' +
      -width * 0.73 +
      ' ' +
      -lost * 39 +
      ' -47 ' +
      -lost * 22 +
      'Q-21 ' +
      -lost * 9 +
      ' 9 ' +
      -lost * 15 +
      'Q50 ' +
      -lost * 34 +
      ' ' +
      width +
      ' 4Q22 26 ' +
      -width +
      ' 5Z';
  const decoration = tower.ornament;
  const saturation = moisture(tower.mix);
  const looseGrains = saturation < 0.055 ? Math.round(lost * 68) : 0;
  const puddleWidth = Math.max(0, saturation - 0.17) * 520;
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}
      data-castle-shape={mould}
      data-castle-heights={h.map((v) => v.toFixed(5)).join(',')}
      data-castle-retained={retained.toFixed(5)}
    >
      <ellipse rx={width * 1.03} ry="17" cy="8" fill="#946245" opacity=".27" />
      {puddleWidth > 0 && (
        <g data-castle-puddle="">
          <ellipse
            rx={width + puddleWidth * 0.6}
            ry={13 + puddleWidth * 0.12}
            cy="10"
            fill="#80b7bc"
            opacity=".73"
          />
          <path
            d={
              'M' +
              (-width - 4) +
              ' 12q14 5 30 3m' +
              width * 1.35 +
              ' 3q17 2 28-3'
            }
            fill="none"
            stroke="#dcf2dc"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}
      <path
        d={mound}
        fill="url(#tamsin-grain)"
        stroke="#b4814e"
        strokeWidth="1.5"
      />
      <path
        d={wall}
        fill="url(#tamsin-grain)"
        stroke="#9e7042"
        strokeWidth="2"
      />
      <path
        d={wall}
        fill="#865737"
        opacity={0.05 + clip(moisture(tower.mix), 0, 0.28)}
      />
      <path d={wall} fill="url(#tamsin-sun)" />
      {Array.from({ length: looseGrains }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const spread = width * 0.6 + ((i * 37) % 57) * lost;
        return (
          <circle
            key={i}
            data-castle-loose=""
            cx={side * spread}
            cy={4 + ((i * 17) % 19)}
            r={1.2 + (i % 3) * 0.65}
            fill={i % 3 === 0 ? '#ab783f' : '#e6bb76'}
          />
        );
      })}
      {mould === 'round' && (
        <path
          d={
            'M' +
            left +
            ' ' +
            yl +
            'Q0 ' +
            (ym + 13 * h[1]) +
            ' ' +
            right +
            ' ' +
            yr
          }
          stroke="#b18453"
          fill="none"
          strokeWidth="2"
        />
      )}
      {[-42, 0, 42].map((cx, i) => {
        const hh = h[i] ?? 0;
        return (
          <path
            key={cx}
            d={
              'M' +
              cx +
              ' ' +
              -12 * hh +
              'q0 -17 9 ' +
              -22 * hh +
              'q9 2 9 ' +
              22 * hh
            }
            fill="#745332"
            stroke="#caa36b"
            strokeWidth="2"
            opacity={hh > 0.36 ? 0.94 : 0}
          />
        );
      })}
      {decoration && (
        <image
          data-castle-decoration={decoration.kind}
          data-castle-uv={decoration.u + ',' + decoration.v}
          href={shells[decoration.kind]}
          x={-70 + 140 * decoration.u - 18}
          y={-Math.max(0.18, retained) * 124 * decoration.v - 19}
          width="37"
          height="33"
        />
      )}
    </g>
  );
}
export function Tools({
  s,
  held,
}: {
  s: Beach;
  held: { piece: string; p: P } | null;
}) {
  const fill = s.mix.sand / 90,
    wet = clip(moisture(s.mix) * 3.1, 0, 0.75),
    packs = s.mix.packing;
  const potX = 351;
  const tamperX = held?.piece === 'tamper' ? clip(held.p.x, 279, 423) : 350,
    tamperY = held?.piece === 'tamper' ? clip(held.p.y, 82, 223) : 117;
  const scoop = held?.piece === 'scoop' ? held.p : { x: 140, y: 252 },
    can = held?.piece === 'can' ? held.p : { x: 506, y: 206 };
  return (
    <>
      {(s.note === 'start' || s.note === 'next') && (
        <path
          d="M183 222q30-42 71-35m-13-11 17 11-16 13"
          fill="none"
          stroke="#996326"
          strokeWidth="4"
          strokeDasharray="9 6"
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
      <g data-castle-part="pail">
        <image
          href={pails[s.mould]}
          x={potX - 102}
          y="160"
          width="204"
          height="170"
        />
        <path
          d="M288 204Q350 214 415 204L405 291Q349 308 298 290Z"
          fill="#74563d"
          stroke="#f8d7a4"
          strokeWidth="3"
        />
        {packs.map((packing, i) => {
          const xx = 294 + 40 * i,
            usable = 67 * fill * (1 - 0.18 * packing),
            yy = 288 - usable;
          return (
            <g key={xx} data-castle-packed={packing.toFixed(4)}>
              <rect
                x={xx}
                y={yy}
                width="40"
                height={usable}
                fill="url(#tamsin-grain)"
              />
              <rect
                x={xx}
                y={yy}
                width="40"
                height={usable}
                fill="#67462f"
                opacity={wet * 0.69}
              />
              {[0, 1, 2].map((n) => (
                <path
                  key={n}
                  d={
                    'M' +
                    (xx + 4) +
                    ' ' +
                    (yy + 4 + (1 - packing) * n * 6) +
                    'q10 -3 23 0'
                  }
                  stroke="#a27a48"
                  strokeWidth="1.3"
                  opacity={0.5 + packing * 0.32}
                />
              ))}
            </g>
          );
        })}
        {moisture(s.mix) > 0.18 && (
          <path
            d="M295 216q14-5 28 0t27 0t27 0t32 0"
            fill="none"
            stroke="#70bfc1"
            strokeWidth={3 + wet * 4}
          />
        )}
      </g>
      <g
        data-castle-part="tamper"
        transform={'translate(' + tamperX + ' ' + tamperY + ')'}
      >
        <image href={tamperArt} x="-35" y="-49" width="70" height="82" />
        <rect x="-32" y="-28" width="65" height="58" fill="transparent" />
      </g>
      <g
        data-castle-part="scoop"
        transform={'translate(' + scoop.x + ' ' + scoop.y + ')'}
      >
        <image href={scoopArt} x="-56" y="-58" width="105" height="110" />
        <rect x="-26" y="-46" width="56" height="87" fill="transparent" />
      </g>
      <g
        data-castle-part="can"
        transform={
          'translate(' +
          can.x +
          ' ' +
          can.y +
          ') rotate(' +
          (held?.piece === 'can' ? -25 : 0) +
          ')'
        }
      >
        <image href={canArt} x="-61" y="-49" width="117" height="103" />
        <rect x="-63" y="-32" width="105" height="75" fill="transparent" />
      </g>
      {bond(s.mix) > 0.66 && (
        <path
          d="M416 287q10 7 15-6"
          fill="none"
          stroke="#9ad7ba"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </>
  );
}
