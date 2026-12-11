import { useId, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { columns, heightAt, roots, spring } from './terrain';
import type { Garden, Runoff, Tree } from './terrain';
import type { rainCopy } from './copy';
import gardenImage from './garden.webp';
import trees from './trees.webp';

const left = 40,
  top = 112,
  cellWidth = 104,
  cellHeight = 80;
function surface(id: number, h: number) {
  return {
    x: left + ((id % columns) + 0.5) * cellWidth,
    y: top + (Math.floor(id / columns) + 0.5) * cellHeight + (3 - h) * 4.5,
  };
}
function flowPath(route: Runoff, land: number[]) {
  const points = route.path.map((id) => surface(id, heightAt(land, id)));
  let d = 'M293 94';
  for (const [i, p] of points.entries()) {
    const next = points[i + 1];
    if (next)
      d +=
        ' Q' +
        p.x +
        ' ' +
        p.y +
        ' ' +
        (p.x + next.x) / 2 +
        ' ' +
        (p.y + next.y) / 2;
    else d += ' L' + p.x + ' ' + p.y;
  }
  return d;
}
function Scoop({
  x,
  y,
  clod = false,
}: {
  x: number;
  y: number;
  clod?: boolean;
}) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') rotate(25)'}
      pointerEvents="none"
    >
      <g stroke="#68442b" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M-3-4v-18q3-5 6 0v18" fill="#dbb575" />
        <path d="M-10-4q10-4 20 0l-2 12-8 9-9-9Z" fill="#ce915c" />
        {clod && <path d="m-9 3 3-6 7-2 7 6-2 7-9 2Z" fill="#805134" />}
      </g>
      <path d="M-6 1-4 8" stroke="#ffe0a6" strokeWidth="2" />
    </g>
  );
}
function Earth({
  id,
  h,
  initial,
  texture,
  marked,
}: {
  id: number;
  h: number;
  initial: number;
  texture: string;
  marked: boolean;
}) {
  const c = surface(id, h),
    x = c.x - 49,
    y = c.y - 34;
  const depth = 5 + h * 4.5;
  const rim =
    'M' +
    (x + 3) +
    ' ' +
    (y + 5) +
    ' Q' +
    (x + 18) +
    ' ' +
    (y - 2) +
    ' ' +
    (x + 37) +
    ' ' +
    (y + 1) +
    ' L' +
    (x + 91) +
    ' ' +
    y +
    ' Q' +
    (x + 99) +
    ' ' +
    (y + 3) +
    ' ' +
    (x + 98) +
    ' ' +
    (y + 12) +
    ' L' +
    (x + 95) +
    ' ' +
    (y + 56) +
    ' Q' +
    (x + 87) +
    ' ' +
    (y + 64) +
    ' ' +
    (x + 71) +
    ' ' +
    (y + 60) +
    ' L' +
    (x + 12) +
    ' ' +
    (y + 63) +
    ' Q' +
    (x - 1) +
    ' ' +
    (y + 63) +
    ' ' +
    x +
    ' ' +
    (y + 52) +
    'Z';
  return (
    <g data-garden-patch={id} data-height={h}>
      <path
        d={rim}
        transform={'translate(0 ' + depth + ')'}
        fill={h < initial ? '#684733' : '#7d4d31'}
        stroke="#613b2b"
        strokeWidth="2"
      />
      <path
        d={rim}
        fill={'url(#' + texture + ')'}
        stroke={marked ? '#fff0ad' : '#ae7a50'}
        strokeWidth={marked ? 4 : 2}
      />
      <path
        d={rim}
        fill={h < initial ? '#6c4a43' : '#e5bd76'}
        opacity={h < initial ? 0.22 : Math.max(0.06, h * 0.065)}
      />
      <path
        d={'M' + (x + 12) + ' ' + (y + 13) + 'q15-4 30-2m24 37q12 2 21-4'}
        fill="none"
        stroke="#f0c48b"
        opacity=".58"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {h > 0 && (
        <path
          d={'M' + (x + 17) + ' ' + (y + 65) + 'q20 1 43-2'}
          fill="none"
          stroke="#d8a46f"
          opacity=".6"
          strokeWidth="1.7"
        />
      )}
    </g>
  );
}
function Sapling({
  id,
  land,
  bloom,
}: {
  id: Tree;
  land: number[];
  bloom: boolean;
}) {
  const c = surface(id, heightAt(land, id)),
    index = (id === 10 ? 0 : 2) + (bloom ? 1 : 0),
    s = bloom ? 0.52 : 0.32;
  return (
    <g
      data-garden-tree={id}
      data-blooming={bloom}
      data-root-x={c.x}
      data-root-y={c.y}
      transform={'translate(' + c.x + ' ' + c.y + ')'}
    >
      <ellipse rx={bloom ? 25 : 14} ry="6" fill="#513b2c" opacity=".5" />
      <g transform={'scale(' + s + ') translate(-120 -210)'}>
        <svg
          width="240"
          height="220"
          viewBox={index * 240 + ' 0 240 220'}
          overflow="hidden"
        >
          <image href={trees} width="960" height="220" />
        </svg>
      </g>
    </g>
  );
}
function Water({
  channel,
  land,
  live,
  motion,
}: {
  channel: Runoff;
  land: number[];
  live: boolean;
  motion: boolean;
}) {
  const d = flowPath(channel, land),
    p = surface(channel.sink, heightAt(land, channel.sink));
  return (
    <g
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={live ? 1 : 0.7}
    >
      <path
        d={d}
        stroke={live ? '#456955' : '#6c5441'}
        strokeWidth={live ? 13 : 10}
      />
      <path
        data-garden-flow={live ? '' : undefined}
        data-garden-earned={live ? undefined : ''}
        data-path={channel.path.join(',')}
        data-sink={channel.sink}
        d={d}
        stroke={live ? '#6bc6d5' : '#88acad'}
        strokeWidth={live ? 8 : 4.7}
        pathLength="1"
      >
        {live && motion && (
          <animate
            attributeName="stroke-dasharray"
            values="0 1;1 1"
            dur=".55s"
            fill="freeze"
          />
        )}
      </path>
      {live && (
        <>
          <ellipse
            cx={p.x}
            cy={p.y}
            rx={roots.includes(channel.sink as Tree) ? 13 : 24}
            ry="7"
            stroke="#7ed9dd"
            strokeWidth="3"
            fill="#4297aa"
          />
          <path
            d={'M' + (p.x - 8) + ' ' + p.y + 'q5-2 12 0'}
            stroke="#e1fbef"
            strokeWidth="2"
          />
        </>
      )}
    </g>
  );
}
interface Contact {
  id: number;
  source: number;
  x: number;
  y: number;
}
type Position = { x: number; y: number };
export function GardenArt({
  s,
  c,
  initial,
  motion,
  showerNo,
  marks,
  moveSoil,
}: {
  s: Garden;
  c: ReturnType<typeof rainCopy>;
  initial: readonly number[];
  motion: boolean;
  showerNo: number;
  marks: number[];
  moveSoil: (from: number, to: number) => void;
}) {
  const picture = useRef<HTMLDivElement>(null),
    hand = useRef<Contact | null>(null);
  const [following, follow] = useState<Position | null>(null);
  const texture = useId();
  function coords(x: number, y: number) {
    const r = picture.current?.getBoundingClientRect();
    if (!r) return null;
    return {
      x: ((x - r.left) * 600) / r.width,
      y: ((y - r.top) * 400) / r.height,
    };
  }
  function down(e: PointerEvent<HTMLButtonElement>, cell: number) {
    if (hand.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    hand.current = {
      id: e.pointerId,
      source: cell,
      x: e.clientX,
      y: e.clientY,
    };
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = hand.current;
    if (
      g?.id !== e.pointerId ||
      Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5
    )
      return;
    follow(coords(e.clientX, e.clientY));
  }
  function up(e: PointerEvent<HTMLButtonElement>) {
    const g = hand.current;
    if (g?.id !== e.pointerId) return;
    hand.current = null;
    follow(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (e.type !== 'pointerup') return;
    const point = coords(e.clientX, e.clientY);
    if (!point) return;
    const col = Math.floor((point.x - left) / cellWidth),
      row = Math.floor((point.y - top) / cellHeight);
    if (row < 0 || row >= 3 || col < 0 || col >= 5) return;
    const to = row * columns + col;
    moveSoil(g.source, to);
  }
  return (
    <div className="garden-art" ref={picture}>
      <img src={gardenImage} alt="" draggable={false} />
      <svg
        viewBox="0 0 600 400"
        preserveAspectRatio="none"
        aria-hidden="true"
        data-garden-art=""
      >
        <defs>
          <pattern
            id={texture}
            width="99"
            height="77"
            patternUnits="userSpaceOnUse"
          >
            <svg width="99" height="77" viewBox="173 167 119 92">
              <image href={gardenImage} width="600" height="400" />
            </svg>
          </pattern>
        </defs>
        {s.land.map((h, id) => (
          <Earth
            key={id}
            id={id}
            h={h}
            initial={heightAt(initial, id)}
            texture={texture}
            marked={marks.includes(id)}
          />
        ))}
        <g data-garden-spring="">
          <path
            d="M289 91q13 17 10 38"
            fill="none"
            stroke="#8acacd"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <ellipse
            cx="300"
            cy={surface(spring, heightAt(s.land, spring)).y}
            rx="17"
            ry="7"
            fill="#55acb6"
            stroke="#a9e3dd"
            strokeWidth="2"
          />
        </g>
        {s.courses.map((r) => (
          <Water
            key={r.path.join(',')}
            channel={r}
            land={s.land}
            live={false}
            motion={false}
          />
        ))}
        {s.last.map((r) => (
          <Water
            key={showerNo + ':' + r.path.join(',')}
            channel={r}
            land={s.land}
            live
            motion={motion}
          />
        ))}
        {roots.map((id) => (
          <Sapling
            key={id}
            id={id}
            land={s.land}
            bloom={s.watered.includes(id)}
          />
        ))}
        {marks.map((id) => {
          const p = surface(id, heightAt(s.land, id));
          return (
            <g key={id} data-garden-cue={id}>
              <Scoop x={p.x + 19} y={p.y - 6} clod={s.heldFrom !== null} />
            </g>
          );
        })}
        {s.heldFrom !== null && (
          <g data-garden-barrow="">
            <path
              d="m473 47 7-10 10-1 4-6 13 3 11 8 6 9-36 11Z"
              fill="#775034"
              stroke="#553927"
              strokeWidth="2"
            />
            <path
              d="m484 43 7-2 3 1m10-4 4 2"
              stroke="#bb8a55"
              strokeWidth="2"
            />
          </g>
        )}
        {following && (
          <g data-garden-drag="">
            <Scoop x={following.x} y={following.y} clod />
          </g>
        )}
      </svg>
      {!s.finished && (
        <div className="garden-cells" role="group" aria-label={c.soil}>
          {s.land.map((h, id) => {
            const label =
              id === spring
                ? c.source
                : id === 10
                  ? c.apple
                  : id === 14
                    ? c.peach
                    : c.soil;
            return (
              <button
                type="button"
                key={id}
                data-garden-cell={id}
                aria-label={
                  label +
                  ' · ' +
                  c.row +
                  ' ' +
                  (Math.floor(id / 5) + 1) +
                  ' · ' +
                  c.column +
                  ' ' +
                  ((id % 5) + 1) +
                  ' · ' +
                  c.height +
                  ' ' +
                  h
                }
                onPointerDown={(e) => down(e, id)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onLostPointerCapture={up}
                onClick={(e) => {
                  if (e.detail === 0) moveSoil(id, id);
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
