import type { Frame, Point, Pose, Produce } from './trail';
import {
  direction,
  halfAxle,
  posts,
  postRadius,
  shaftLength,
  xy,
} from './trail';
import pony from './pony.webp';
import apples from './apples.webp';
import pumpkins from './pumpkins.webp';
const crateArt = { apple: apples, pumpkin: pumpkins };
export function ProducePicture({
  fruit,
  alt,
}: {
  fruit: Produce;
  alt: string;
}) {
  return <img src={crateArt[fruit]} alt={alt} />;
}
function rotation(from: Point, to: Point) {
  const d = direction(from, to);
  return (Math.atan2(d.y, d.x) * 180) / Math.PI;
}
export function Posts() {
  return (
    <>
      {posts.map((p, i) => (
        <g key={i} data-wagon-post={i} transform={xy(p)}>
          <ellipse cx="3" cy="5" rx="11" ry="7" fill="#6c8053" opacity=".42" />
          <circle
            data-wagon-solid=""
            r={postRadius}
            fill="#8e6648"
            stroke="#573c2b"
            strokeWidth="1.5"
          />
          <circle r="6.6" cy="-1" fill="#e1ae6d" />
          <path
            d="M-5-3q4-3 9 0M-4 0q3-2 7 0"
            fill="none"
            stroke="#9e6841"
            strokeWidth="1.4"
          />
          <path
            d="M-7 5q7 3 14-1"
            fill="none"
            stroke="#a83c46"
            strokeWidth="3"
          />
        </g>
      ))}
    </>
  );
}
export function Crate({ id, width }: { id: Produce; width: number }) {
  return (
    <image
      data-wagon-crate={id}
      href={crateArt[id]}
      x={-width / 2}
      y={-width * 0.43}
      width={width}
      height={width * 0.86}
    />
  );
}
function Tyre({ side, p }: { side: -1 | 1; p: Pose }) {
  const y = side * halfAxle,
    travel = p.odom[side === -1 ? 0 : 1],
    offset = ((travel % 5) + 5) % 5;
  return (
    <g
      transform={'translate(0 ' + y + ')'}
      data-wagon-wheel={side}
      data-wagon-odometer={travel}
    >
      <rect
        data-wagon-tyre=""
        x="-9"
        y="-3"
        width="18"
        height="6"
        fill="#453e35"
      />
      <clipPath id={'wagon-tyre-' + side}>
        <rect x="-9" y="-3" width="18" height="6" />
      </clipPath>
      <g clipPath={'url(#wagon-tyre-' + side + ')'}>
        <g data-wagon-tread="" transform={'translate(' + offset + ' 0)'}>
          {[-15, -10, -5, 0, 5, 10].map((k) => (
            <path
              key={k}
              d={'M' + k + '-3l1.5 6'}
              stroke="#d3ba87"
              strokeWidth="1.15"
            />
          ))}
        </g>
      </g>
      <circle r="2" fill="#a5844e" />
    </g>
  );
}
export function Rig({
  frame,
  hidden,
}: {
  frame: Frame;
  hidden?: Produce | undefined;
}) {
  const p = frame.pose,
    shaft = rotation(p.axle, p.hip),
    heading = rotation(p.hip, p.nose);
  return (
    <>
      <g data-wagon-axle="" transform={xy(p.axle) + ' rotate(' + shaft + ')'}>
        <line
          data-wagon-shaft=""
          x1="0"
          y1="0"
          x2={shaftLength}
          y2="0"
          stroke="#795133"
          strokeWidth="1.5"
        />
        {[-1, 1].map((side) => (
          <path
            key={side}
            d={'M13 ' + side * 6 + 'H48'}
            stroke="#825f3e"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}
        <path d="M48-6V6M0-19v38" stroke="#66513d" strokeWidth="3.3" />
        <Tyre p={p} side={-1} />
        <Tyre p={p} side={1} />
        <rect
          data-wagon-bed=""
          x="-17"
          y="-14"
          width="34"
          height="28"
          fill="#d39a55"
          stroke="#664932"
          strokeWidth="1.8"
        />
        {[-9, 0, 9].map((y) => (
          <path
            key={y}
            d={'M-15 ' + y + 'h30'}
            stroke="#98673f"
            strokeWidth="1.1"
          />
        ))}
        <path d="M-16-12v24m31-24v24" stroke="#eac88a" strokeWidth="2" />
        {frame.loads.map((id, i) => (
          <g
            key={id}
            data-wagon-load-bay={i}
            visibility={hidden === id ? 'hidden' : undefined}
            transform={'translate(' + (i ? -8.6 : 8.6) + ' 0)'}
          >
            <Crate id={id} width={17} />
          </g>
        ))}
      </g>
      <g data-wagon-hitch="" transform={xy(p.hip) + ' rotate(' + heading + ')'}>
        <g transform="scale(.0505) rotate(-1)">
          <image
            data-wagon-pony=""
            href={pony}
            x="-236"
            y="-231"
            width="938"
            height="476"
          />
        </g>
        <circle r="2.1" fill="#ffd572" stroke="#60452d" strokeWidth="1" />
      </g>
      <g data-wagon-nose="" transform={xy(p.nose) + ' rotate(' + heading + ')'}>
        <path d="M-4 0H0" stroke="#ad733c" strokeWidth="2.2" />
        <circle
          data-wagon-ring=""
          r="4.3"
          stroke="#68442b"
          strokeWidth="3.1"
          fill="none"
        />
        <circle r="4.3" stroke="#ffd679" strokeWidth="1.9" fill="none" />
      </g>
    </>
  );
}
