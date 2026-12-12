import { useId } from 'react';
import { caught, goal, radius, roof, type Globe, type Winter } from './flurry';
import house from './house.webp';
import tree from './tree.webp';
import stand from './stand.webp';
import mitten from './mitten.webp';
function Spark({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ')'}
      d="M0-6 2-1 6 0 2 2 0 6-2 2-6 0-2-1Z"
      fill="#fff1a7"
      stroke="#ad843d"
      strokeWidth="1.1"
    />
  );
}
function Glass({ w, active }: { w: Winter; active: boolean }) {
  const shine = useId(),
    clip = useId(),
    cottage = w.scene === 0;
  return (
    <g data-globe-drawing={w.scene} data-globe-drawing-angle={w.angle}>
      <defs>
        <radialGradient id={shine} cx=".38" cy=".27" r=".8">
          <stop offset="0" stopColor="#92ccd2" />
          <stop offset=".6" stopColor="#5394a8" />
          <stop offset="1" stopColor="#336577" />
        </radialGradient>
        <clipPath id={clip}>
          <circle r={radius} />
        </clipPath>
      </defs>
      <g transform={'rotate(' + w.angle + ')'} data-globe-rotation="">
        <circle
          r={radius + 3}
          fill={'url(#' + shine + ')'}
          stroke="#e4edda"
          strokeWidth="4"
        />
        <g clipPath={'url(#' + clip + ')'}>
          <path
            d="M-145 127Q-85 90-35 104Q18 89 56 105T148 91V148H-145Z"
            fill="#c6dad6"
          />
          <path
            d="M-138 129Q-69 99-12 116Q65 100 149 124V147H-138Z"
            fill="#e1e9dd"
          />
          <image
            data-globe-miniature={cottage ? 'house' : 'tree'}
            href={cottage ? house : tree}
            x={cottage ? -68 : -70}
            y={cottage ? -21 : -44}
            width={cottage ? 136 : 140}
            height={cottage ? 121 : 149}
            preserveAspectRatio="none"
          />
          {active &&
            (cottage ? [22, 42, 60] : [-26, -41, -53]).map((x) => (
              <Spark key={x} x={x} y={(roof(w.scene, x) ?? 0) - 10} />
            ))}
          {w.snow.map((f) => (
            <g
              key={f.id}
              data-globe-flake={f.id}
              data-rest={f.rest}
              data-x={f.x.toFixed(5)}
              data-y={f.y.toFixed(5)}
              transform={'translate(' + f.x + ' ' + f.y + ')'}
            >
              {f.id % 4 === 0 ? (
                <path
                  d={
                    'M-' +
                    f.size +
                    ' 0H' +
                    f.size +
                    'M0 -' +
                    f.size +
                    'V' +
                    f.size +
                    'M-' +
                    0.68 * f.size +
                    ' -' +
                    0.68 * f.size +
                    'L' +
                    0.68 * f.size +
                    ' ' +
                    0.68 * f.size
                  }
                  stroke="#f8fcff"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              ) : (
                <circle
                  r={f.size}
                  fill={f.id % 3 === 0 ? '#d9f3ff' : '#fffdf3'}
                  stroke="#cee5e4"
                  strokeWidth=".55"
                />
              )}
            </g>
          ))}
        </g>
        <path
          d="M-102-67Q-78-109-38-120M-112-45l-4 12M98 64q10-14 15-35"
          fill="none"
          stroke="#ecffff"
          strokeOpacity=".7"
          strokeWidth="4.3"
          strokeLinecap="round"
        />
        <image
          href={stand}
          x="-90"
          y="116"
          width="180"
          height="57"
          preserveAspectRatio="none"
        />
      </g>
      {active && (
        <>
          <circle data-globe-drift="" r={radius - 21} fill="transparent" />
          <circle
            data-globe-rim=""
            r={radius - 2}
            fill="none"
            stroke="transparent"
            strokeWidth="65"
          />
        </>
      )}
    </g>
  );
}
export function GlobeArt({ s, close }: { s: Globe; close: boolean }) {
  if (s.phase === 'window')
    return (
      <>
        {s.kept
          .filter((w) => !close || w.scene === s.selected)
          .map((w) => {
            const a = close ? 1.02 : 0.6,
              x = close ? 233 : w.scene === 0 ? 146 : 335,
              y = close ? 156 : 205;
            return (
              <g
                key={w.scene}
                data-globe-kept={w.scene}
                transform={'translate(' + x + ' ' + y + ') scale(' + a + ')'}
              >
                <Glass w={w} active={false} />
                {w.scene === s.selected && (
                  <ellipse cx="0" cy="177" rx="66" ry="3" fill="#f3cf86" />
                )}
                <circle r="149" fill="transparent" />
              </g>
            );
          })}
      </>
    );
  const n = caught(s);
  return (
    <>
      <g transform="translate(225 151)">
        <Glass w={s} active />
      </g>
      {s.steps === 0 && s.angle === 0 && (
        <path
          data-globe-cue=""
          d={
            s.scene === 0
              ? 'M311 27Q347 35 360 65m-3-17 3 17-17-4'
              : 'M139 27Q103 35 90 65m3-17-3 17 17-4'
          }
          fill="none"
          stroke="#ffdb85"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}
      <g data-globe-mitten="" transform="translate(387 254)">
        <image href={mitten} x="-28" y="-32" width="56" height="65" />
        <rect
          x="-38"
          y="-41"
          width="76"
          height="82"
          rx="19"
          fill="transparent"
        />
      </g>
      <g aria-hidden="true" transform="translate(30 290)" pointerEvents="none">
        {Array.from({ length: goal }, (_, i) => (
          <g
            key={i}
            transform={
              'translate(' + (i % 2) * 17 + ' ' + Math.floor(i / 2) * 17 + ')'
            }
          >
            <circle
              r="6"
              fill={i < n ? '#fff5ce' : '#325b67'}
              stroke="#e9e9cc"
              strokeWidth="1.6"
            />
            {i < n && (
              <path d="M-3 0H3m-3-3v6" stroke="#9c7d41" strokeWidth="1.5" />
            )}
          </g>
        ))}
      </g>
    </>
  );
}
