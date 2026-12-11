import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { Basket, Beach, Mesh, Piece } from './sifting';
import { apertures, rowY, reverse, span } from './sifting';
import blue from './glass-blue.webp';
import green from './glass-green.webp';
import pearl from './shell-pearl.webp';
import coral from './shell-coral.webp';
import sand from './sand.webp';
import beachArt from './beach.webp';
import castleArt from './castle.webp';
import { StoryButton } from '../StoryButton';
import type { sieveCopy } from './copy';

type Words = ReturnType<typeof sieveCopy>;
const pictures = {
  pearl: { shell: pearl, glass: blue, sand },
  coral: { shell: coral, glass: green, sand },
};
function Jewel({ p, beach, width }: { p: Piece; beach: Beach; width: number }) {
  const size = (width * 224) / 204;
  return (
    <image
      href={pictures[beach][p.kind]}
      x={-size / 2}
      y={-size / 2}
      width={size}
      height={size}
    />
  );
}
function meshBars(mesh: Mesh, row: 0 | 1, offset: number) {
  const holes = apertures(offset, row),
    width = span(mesh);
  let start = 108 + offset;
  const bars = holes.map((center) => {
    const end = center - width / 2,
      bar = { x: start, width: end - start };
    start = center + width / 2;
    return bar;
  });
  return {
    holes,
    width,
    bars: [...bars, { x: start, width: 518 + offset - start }],
  };
}
function Frame({
  row,
  offset,
  mesh,
  dragY,
}: {
  row: 0 | 1;
  offset: number;
  mesh: Mesh;
  dragY: number;
}) {
  const y = rowY(row),
    { holes, width, bars } = meshBars(mesh, row, offset);
  return (
    <g data-sieve-frame={row} transform={'translate(0 ' + dragY + ')'}>
      <path
        d={
          'M' +
          (offset + 99) +
          ' ' +
          (y - 12) +
          'q-12-10-12 5t15 5 M' +
          (offset + 524) +
          ' ' +
          (y - 12) +
          'q12-10 12 5t-15 5'
        }
        fill="none"
        stroke="#674530"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {bars.map((bar) => (
        <g key={bar.x - offset}>
          <rect
            x={bar.x}
            y={y - 3.5}
            width={Math.max(0, bar.width)}
            height="8"
            rx="1.5"
            fill="#795236"
          />
          <path
            d={'M' + bar.x + ' ' + (y - 2) + 'h' + bar.width}
            stroke={mesh === 'coarse' ? '#f2c07d' : '#d9b792'}
            strokeWidth="2.6"
          />
        </g>
      ))}
      {holes.map((center, i) => (
        <rect
          key={i}
          data-sieve-opening=""
          data-row={row}
          data-span={width}
          x={center - width / 2}
          y={y - 4}
          width={width}
          height="8"
          fill="transparent"
        />
      ))}
      <path
        d={
          'M' +
          (102 + offset) +
          ' ' +
          (y - 11) +
          'v14q0 12 18 13 M' +
          (525 + offset) +
          ' ' +
          (y - 11) +
          'v14q0 12-18 13'
        }
        fill="none"
        stroke="#936339"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g
        data-sieve-handle={row === 0 ? 'top' : 'bottom'}
        transform={'translate(' + (310 + offset) + ' ' + (y + 19) + ')'}
      >
        <rect x="-205" y="-62" width="410" height="93" fill="transparent" />
        <path
          d="M-50-4h100q1 14-50 13T-50-4"
          fill="#af7848"
          stroke="#77482f"
          strokeWidth="3"
        />
        <path
          d="M-14 3h28m-23-4-5 4 5 4m18-8 5 4-5 4"
          stroke="#fff1bc"
          strokeWidth="3.3"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
function xy(e: PointerEvent<SVGSVGElement>) {
  const matrix = e.currentTarget.getScreenCTM();
  if (!matrix) return null;
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
}
function Working({
  b,
  shift,
  swap,
  mixed,
  restore,
}: {
  b: Basket;
  shift: (offset: number) => void;
  swap: () => void;
  mixed: boolean;
  restore: (basket: Basket) => void;
}) {
  const drag = useRef<{
      id: number;
      row: 0 | 1;
      x: number;
      y: number;
      offset: number;
      axis: 'x' | 'y' | null;
      original: Basket;
    } | null>(null),
    [lift, setLift] = useState<{ row: 0 | 1; amount: number } | null>(null);
  function start(e: PointerEvent<SVGSVGElement>) {
    if (
      e.button !== 0 ||
      !e.isPrimary ||
      drag.current ||
      !(e.target instanceof Element)
    )
      return;
    const row =
      e.target.closest<SVGGElement>('[data-sieve-frame]')?.dataset.sieveFrame;
    const p = xy(e);
    if (!p || (row !== '0' && row !== '1')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      row: row === '0' ? 0 : 1,
      x: p.x,
      y: p.y,
      offset: b.offset,
      axis: null,
      original: b,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current,
      p = xy(e);
    if (g?.id !== e.pointerId || !p) return;
    const dx = p.x - g.x,
      dy = p.y - g.y;
    if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 5)
      g.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    if (g.axis === 'x') shift(g.offset + dx);
    if (g.axis === 'y')
      setLift({ row: g.row, amount: Math.min(110, Math.max(-110, dy)) });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const g = drag.current,
      p = xy(e);
    if (g?.id !== e.pointerId) return;
    drag.current = null;
    setLift(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel || !p) {
      restore(g.original);
      return;
    }
    if (g.axis === 'y' && (g.row === 0 ? p.y - g.y : g.y - p.y) > 60) swap();
    else if (g.axis === 'x') shift(g.offset + p.x - g.x);
  }
  return (
    <svg
      viewBox="0 0 600 400"
      className="sieve-overlay"
      data-sieve-field=""
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => {
        if (drag.current?.id === e.pointerId) {
          restore(drag.current.original);
          drag.current = null;
          setLift(null);
        }
      }}
    >
      <defs>
        <linearGradient id="cleo-tray-wash">
          <stop offset="0" stopColor="#fff5da" stopOpacity=".14" />
          <stop offset=".18" stopColor="#fff5da" stopOpacity=".82" />
          <stop offset="1" stopColor="#fff5da" stopOpacity=".79" />
        </linearGradient>
      </defs>
      <rect
        x="95"
        y="75"
        width="440"
        height="270"
        rx="22"
        fill="url(#cleo-tray-wash)"
        stroke="#ac8b60"
        strokeWidth="3"
      />
      <path
        d="M104 330q13 24 48 25h337q30-1 35-25Z"
        fill="#c59859"
        stroke="#8f693e"
        strokeWidth="4"
      />
      <path d="M97 103v221m434-221v221" stroke="#bc9869" strokeWidth="6" />
      <Frame
        row={0}
        offset={b.offset}
        mesh={b.top}
        dragY={lift?.row === 0 ? lift.amount : 0}
      />
      <Frame
        row={1}
        offset={b.offset}
        mesh={reverse(b.top)}
        dragY={lift?.row === 1 ? lift.amount : 0}
      />
      {b.pieces.map((p) => (
        <g
          key={p.id}
          data-sieve-piece={p.id}
          data-kind={p.kind}
          data-size={p.size}
          data-level={p.level}
          transform={
            'translate(' +
            p.x +
            ' ' +
            (rowY(p.level) -
              3.5 -
              (p.level === 2 ? 11 : p.size / 2) +
              (lift?.row === p.level ? lift.amount : 0)) +
            ')'
          }
          pointerEvents="none"
        >
          <g
            key={p.level}
            className={p.level > 0 ? 'sieve-dropped' : undefined}
          >
            {p.level === 2 && (
              <ellipse cy="4" rx="11" ry="3" fill="#795d3a" opacity=".55" />
            )}
            <Jewel p={p} beach={b.beach} width={p.level === 2 ? 26 : p.size} />
          </g>
          {mixed && p.kind === 'glass' && p.level === 0 && (
            <circle
              r={p.size / 2 + 5}
              stroke="#c07736"
              fill="none"
              strokeWidth="3"
              strokeDasharray="4 4"
            />
          )}
        </g>
      ))}
    </svg>
  );
}
function Turret({ b, index }: { b: Basket; index: number }) {
  const x = index === 0 ? 192 : 431;
  return (
    <g data-sieve-turret={index} data-source={b.beach}>
      {b.pieces.map((p) => {
        const y = p.kind === 'shell' ? 203 : p.kind === 'glass' ? 235 : 264;
        const xPlaced = x + (p.x - 311) * 0.34,
          rotation = (p.x - (149 + p.id * 40)) * 0.7;
        return (
          <g
            key={p.id}
            data-sieve-jewel={p.id}
            data-source={b.beach}
            data-kind={p.kind}
            data-size={p.size}
            data-sieve-x={p.x}
            transform={
              'translate(' + xPlaced + ' ' + y + ') rotate(' + rotation + ')'
            }
          >
            {p.kind === 'sand' && (
              <ellipse cy="3" rx="10" ry="3" fill="#836039" opacity=".57" />
            )}
            <Jewel
              p={p}
              beach={b.beach}
              width={p.kind === 'sand' ? 25 : p.size * 1.12}
            />
          </g>
        );
      })}
    </g>
  );
}
interface Props {
  basket: Basket | null;
  kept: Basket[];
  c: Words;
  choose: (beach: Beach) => void;
  shift: (x: number) => void;
  swap: () => void;
  mixed: boolean;
  restore: (b: Basket) => void;
}
export function SieveBench({
  basket,
  kept,
  c,
  choose,
  shift,
  swap,
  mixed,
  restore,
}: Props) {
  const castle = kept.length === 2;
  return (
    <div className="sieve-scene">
      <img
        src={castle ? castleArt : beachArt}
        alt={castle ? c.towers : c.beach}
        className="sieve-background"
        draggable={false}
      />
      {castle ? (
        <svg viewBox="0 0 600 400" className="sieve-overlay">
          {kept.map((b, index) => (
            <Turret key={index} index={index} b={b} />
          ))}
        </svg>
      ) : basket ? (
        <Working
          b={basket}
          shift={shift}
          swap={swap}
          mixed={mixed}
          restore={restore}
        />
      ) : (
        <div className="sieve-buckets">
          {(['pearl', 'coral'] as const).map((source) => (
            <StoryButton
              key={source}
              data-sieve-beach={source}
              data-sieve-cue="pick"
              aria-label={c[source]}
              title={c[source]}
              press={() => choose(source)}
            >
              <svg viewBox="0 0 110 83" aria-hidden="true">
                <path
                  d="M11 46q7 31 16 32h59q9-2 14-32"
                  fill={source === 'pearl' ? '#72a5ac' : '#e9a47e'}
                  stroke="#6b4c39"
                  strokeWidth="4"
                />
                <ellipse
                  cx="55"
                  cy="45"
                  rx="46"
                  ry="12"
                  fill="#e4bd8e"
                  stroke="#765338"
                  strokeWidth="3"
                />
                <image
                  href={pictures[source].shell}
                  x="16"
                  y="0"
                  width="55"
                  height="55"
                />
                <image
                  href={pictures[source].glass}
                  x="65"
                  y="21"
                  width="33"
                  height="33"
                />
              </svg>
            </StoryButton>
          ))}
        </div>
      )}
    </div>
  );
}
