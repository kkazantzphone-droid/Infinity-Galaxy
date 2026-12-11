import {
  friends,
  home,
  homes,
  nextStep,
  powder,
  trees,
  width,
  type Point,
  type Print,
  type Trail,
} from './trail';
import lio from './lio.webp';
import { friendPictures } from './friend-pictures';
import willow from './willow.webp';
const p = (at: Point) => 'translate(' + at.x + ' ' + at.y + ')';
export function Bun({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      stroke="#86572a"
      strokeWidth="2"
    >
      <path
        d="M-11 0Q-12-10-2-12Q10-13 13-2Q15 6 1 7Q-11 8-11 0Z"
        fill="#edb967"
      />
      <path d="M-6-4l4-5m1 6 4-6" fill="none" stroke="#fff2b7" />
    </g>
  );
}
function Trace({
  v,
  index,
  marked,
}: {
  v: Print;
  index: number;
  marked: boolean;
}) {
  const w = width(v.spread);
  return (
    <g
      data-trail-print={index}
      data-trail-depth={v.depth}
      data-trail-spread={v.spread}
      data-trail-sunk={String(v.sunk)}
      transform={
        p(v.at) + ' rotate(' + v.heading + ') translate(0 ' + 3 * v.foot + ')'
      }
    >
      {marked && (
        <ellipse
          rx="20"
          ry={w / 2 + 5}
          fill="none"
          stroke="#e88627"
          strokeWidth="3"
        />
      )}
      {v.sunk && (
        <g aria-hidden="true">
          <path
            d="M-19 2q-4-10 5-13 3-9 12-4 10-5 16 1 11 2 7 12 5 7-5 11-7 6-16 0-13 3-19-7Z"
            fill="#effaff"
            stroke="#7195b4"
            strokeWidth="2"
          />
          <ellipse rx="16" ry={w / 2 + 4} fill="#567894" />
          <circle cx="-19" cy="-12" r="3" fill="#f3faff" stroke="#8fa9c1" />
          <circle cx="17" cy="-15" r="2.8" fill="#f3faff" stroke="#8fa9c1" />
        </g>
      )}
      <ellipse
        rx={v.sunk ? 12 : 15}
        ry={w / 2}
        fill={v.sunk ? '#476582' : '#82a9c5'}
        stroke="#ebf6f7"
        strokeWidth="2"
      />
      <ellipse
        cx="-1"
        rx="10"
        ry={Math.max(1.7, w / 2 - 2)}
        fill="#365571"
        opacity={0.12 + v.depth / 65}
      />
      {!v.sunk && (
        <path
          d={'M-7 ' + -w / 4 + 'l9 ' + w / 2 + 'm-5 ' + -w / 2 + 'l7 ' + w / 2}
          stroke="#deedf0"
          strokeWidth="1.5"
        />
      )}
    </g>
  );
}
function Tree({ at }: { at: Point }) {
  return (
    <g transform={p(at)}>
      <ellipse cx="4" cy="5" rx="17" ry="8" fill="#8aabc2" />
      <path
        d="M-9-11Q-14-13-15-20L-12-22Q-10-15-7-16M8-9l7-9 3 2-9 13"
        fill="#936c4c"
        stroke="#624b40"
        strokeWidth="2"
      />
      <path
        d="M-10-14q9-6 20 0L9 2q-8 9-18 0Z"
        fill="#986947"
        stroke="#634c40"
        strokeWidth="2"
      />
      <path
        d="M-5-10l1 13m7-13L2 3"
        fill="none"
        stroke="#c69d6e"
        strokeWidth="2"
      />
      <ellipse
        cy="-14"
        rx="10"
        ry="6"
        fill="#f3e5c4"
        stroke="#765c48"
        strokeWidth="1.6"
      />
      <path
        d="M-6-14q4-5 10-1m-8 3q4-4 8-1"
        fill="none"
        stroke="#a27e61"
        strokeWidth="1.3"
      />
    </g>
  );
}
export function TrailArt({ s, ghost }: { s: Trail; ghost: Point | null }) {
  const end = s.phase === 'fireside',
    marker = s.tracks[s.marked],
    pos = end ? (marker?.at ?? home) : s.at;
  return (
    <>
      <defs>
        <radialGradient id="lio-soft">
          <stop offset="0" stopColor="#edf9ff" stopOpacity=".76" />
          <stop offset=".68" stopColor="#dbeaf8" stopOpacity=".68" />
          <stop offset="1" stopColor="#c0d7e8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g pointerEvents="none">
        {powder.map((d) => (
          <g key={d.x}>
            <ellipse
              cx={d.x}
              cy={d.y}
              rx={d.rx * 1.35}
              ry={d.ry * 1.55}
              fill="url(#lio-soft)"
            />
            <path
              d={
                'M' +
                (d.x - d.rx * 0.75) +
                ' ' +
                (d.y + 9) +
                'q12-9 24-5t20-2m-13-10q10-6 18-3'
              }
              fill="none"
              stroke="#a2c2d9"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      {trees.map((t) => (
        <Tree key={t.x + '-' + t.y} at={t} />
      ))}
      {s.tracks.map((v, i) => (
        <Trace key={i} index={i} v={v} marked={end && s.marked === i} />
      ))}
      {friends.map((f) => {
        const a = homes[f],
          got = s.delivered.includes(f);
        return (
          <g
            key={f}
            transform={p(a)}
            data-trail-friend={f}
            data-trail-fed={String(got)}
          >
            <ellipse cy="7" rx="33" ry="9" fill="#8298ad" opacity=".48" />
            <image
              href={friendPictures[f]}
              x="-33"
              y="-63"
              width="65"
              height="66"
            />
            {got && <Bun x={16} y={2} />}
            <circle r="38" fill="transparent" cy="-19" />
          </g>
        );
      })}
      {!end &&
        friends
          .filter((f) => !s.delivered.includes(f))
          .map((f) => {
            const q = nextStep(s, f);
            const showPrint = s.tracks.some(
              (mark) =>
                mark.sunk && Math.hypot(mark.at.x - q.x, mark.at.y - q.y) < 8,
            );
            return (
              <g key={f} data-trail-hint={f} transform={p(q)}>
                {showPrint && (
                  <path
                    d="M0-12l0-12"
                    fill="none"
                    stroke="#394e67"
                    strokeWidth="2"
                  />
                )}
                <g transform={showPrint ? 'translate(0 -38)' : undefined}>
                  <circle
                    r="15"
                    fill="#e1f3fc"
                    fillOpacity=".75"
                    stroke="#3b6373"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                  />
                  <image
                    href={friendPictures[f]}
                    x="-9"
                    y="-11"
                    width="18"
                    height="20"
                  />
                  <circle r="21" fill="transparent" />
                </g>
                {showPrint && <ellipse rx="22" ry="18" fill="transparent" />}
              </g>
            );
          })}
      {ghost && (
        <path
          d={'M' + s.at.x + ' ' + s.at.y + 'L' + ghost.x + ' ' + ghost.y}
          fill="none"
          stroke="#315979"
          strokeWidth="3.5"
          strokeDasharray="5 6"
          pointerEvents="none"
        />
      )}
      <g data-trail-hare="" transform={p(pos)}>
        <ellipse
          rx={5 + s.spread * 7}
          ry="4"
          cx="-7"
          cy="0"
          fill="#f3cb8b"
          stroke="#775534"
          strokeWidth="2"
        />
        <ellipse
          rx={5 + s.spread * 7}
          ry="4"
          cx="8"
          cy="1"
          fill="#f3cb8b"
          stroke="#775534"
          strokeWidth="2"
        />
        <image href={lio} x="-28" y="-63" width="57" height="65" />
        <ellipse rx="34" ry="40" cy="-24" fill="transparent" />
      </g>
      {!end && (
        <g data-trail-lace="">
          <rect
            x="187"
            y="306"
            width="245"
            height="49"
            rx="22"
            fill="#17384b"
            fillOpacity=".92"
            stroke="#f4d396"
            strokeWidth="2"
          />
          <path
            d="M265 332h144m-9-6 9 6-9 6"
            fill="none"
            stroke="#d3e2e2"
            strokeWidth="2.75"
          />
          <image
            href={willow}
            x="195"
            y={318 - 9 * s.spread}
            width="82"
            height={28 + 17 * s.spread}
            preserveAspectRatio="none"
          />
          <g
            transform={'translate(' + (280 + 115 * s.spread) + ' 332)'}
            data-trail-grip=""
          >
            <circle r="16" fill="#f8c56d" stroke="#62421f" strokeWidth="3" />
            <circle r="8" fill="#725239" />
            <circle r="23" fill="transparent" />
          </g>
        </g>
      )}
    </>
  );
}
