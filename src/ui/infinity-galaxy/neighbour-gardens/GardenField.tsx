import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import type { gardenCopy } from './copy';
import type { Flower, GardenMap } from './plan';
import {
  cells,
  cellAt,
  clamp,
  flowers,
  idleBee,
  kinds,
  packet,
  plot,
  type Garden,
  type Point,
} from './planting';
import { Bee, Plots, Sprite, Sprig } from './Plots';
type Hand = {
  id: number;
  type: 'seed' | 'bed' | 'bee';
  kind: Flower;
  from: Point;
  origin: Point;
  position: Point;
  cell: number | null;
  moved: boolean;
};
type Props = {
  map: GardenMap;
  garden: Garden;
  labels: ReturnType<typeof gardenCopy>;
  selected: Flower;
  twilight: boolean;
  choose: (k: Flower) => void;
  plant: (cell: number, kind: Flower, where?: Point) => void;
  onHandled: () => void;
  tour?: boolean;
  bee?: Point;
  facing?: number;
  search?: Flower | null;
  route?: Point[];
  onVisit?: (at: Point) => void;
  advance?: () => void;
  hold?: (value: boolean) => void;
};
const cssBox = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: x / 6 + '%',
  top: y / 5.1 + '%',
  width: w / 6 + '%',
  height: h / 5.1 + '%',
});
export function GardenField({
  map,
  garden,
  labels,
  selected,
  twilight,
  choose,
  plant,
  onHandled,
  tour = false,
  bee = idleBee,
  facing = 1,
  search = null,
  route = [],
  onVisit,
  advance,
  hold,
}: Props) {
  const svg = useRef<SVGSVGElement>(null),
    hand = useRef<Hand | null>(null),
    [drawing, setDrawing] = useState<Hand | null>(null);
  const all = cells(map),
    blossoms = flowers(map, garden),
    alive = drawing?.type === 'bee' && drawing.moved ? drawing.position : bee;
  const body = {
    x: alive.x - (facing * (204 - 128) * 69) / 256,
    y: alive.y - ((140 - 126) * 69) / 256,
  };
  const unplanted = all
    .slice()
    .reverse()
    .filter((c) => !garden.plants[c.id])
    .sort(
      (a, b) =>
        Math.hypot(
          a.x + 53 - packet(kinds.indexOf(selected)).x,
          a.y + 65 - 450,
        ) -
        Math.hypot(
          b.x + 53 - packet(kinds.indexOf(selected)).x,
          b.y + 65 - 450,
        ),
    )[0];
  function world(e: PointerEvent<HTMLDivElement>) {
    const matrix = svg.current?.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const q = world(e),
      hit = (e.target as Element).closest<HTMLElement>('button');
    if (!q || !hit) return;
    const type = hit.hasAttribute('data-kind')
      ? 'seed'
      : hit.hasAttribute('data-tuva-bee-grip')
        ? 'bee'
        : hit.hasAttribute('data-cell-target')
          ? 'bed'
          : null;
    if (!type) return;
    const cell =
        hit.dataset.cellTarget === undefined
          ? null
          : Number(hit.dataset.cellTarget),
      kind = (hit.dataset.kind as Flower | undefined) ?? selected;
    const h: Hand = {
      id: e.pointerId,
      type,
      kind,
      cell,
      from: q,
      origin:
        type === 'seed'
          ? packet(kinds.indexOf(kind))
          : type === 'bee'
            ? bee
            : q,
      position:
        type === 'seed'
          ? packet(kinds.indexOf(kind))
          : type === 'bee'
            ? bee
            : q,
      moved: false,
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = h;
    setDrawing({ ...h });
    if (tour) hold?.(true);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current,
      q = world(e);
    if (!h || !q || h.id !== e.pointerId) return;
    const x = q.x - h.from.x,
      y = q.y - h.from.y;
    h.moved ||= Math.hypot(x, y) > 4;
    h.position = {
      x: clamp(h.origin.x + x, 0, 600),
      y: clamp(h.origin.y + y, 0, 510),
    };
    h.cell = cellAt(q);
    setDrawing({ ...h });
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel: boolean) {
    const h = hand.current,
      q = world(e);
    if (!h || !q || h.id !== e.pointerId) return;
    if (!cancel) move(e);
    hand.current = null;
    setDrawing(null);
    if (tour) hold?.(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    onHandled();
    if (cancel) return;
    if (h.type === 'seed') {
      if (h.moved) {
        const dest = cellAt(q);
        if (dest !== null) {
          choose(h.kind);
          plant(dest, h.kind, { x: h.position.x, y: h.position.y + 14 });
        }
      } else choose(h.kind);
    } else if (h.type === 'bee') {
      if (h.moved) onVisit?.(h.position);
      else advance?.();
    } else if (!h.moved) {
      const cell = cellAt(q);
      if (cell !== null) {
        if (tour) {
          const f = blossoms.find((b) => b.cell === cell);
          if (f) onVisit?.(f.head);
        } else plant(cell, selected);
      }
    }
  }
  const over =
      drawing?.type === 'seed' && drawing.moved && drawing.cell !== null
        ? all[drawing.cell]?.id
        : null,
    source = packet(kinds.indexOf(selected));
  const seen = new Set<number>();
  return (
    <div
      className="tuva-canvas"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
    >
      <svg
        ref={svg}
        data-tuva-field=""
        viewBox="0 0 600 510"
        aria-hidden="true"
      >
        <Plots
          map={map}
          garden={garden}
          twilight={twilight}
          search={search}
          hover={over ?? null}
        />
        {!tour &&
          kinds.map((k, i) => {
            const a = packet(i);
            return (
              <g
                key={k}
                data-tuva-packet={k}
                data-x={a.x}
                data-y={a.y}
                data-stock-empty={
                  drawing?.type === 'seed' &&
                  drawing.kind === k &&
                  drawing.moved
                }
              >
                {selected === k && (
                  <ellipse
                    cx={a.x}
                    cy={a.y + 29}
                    rx="38"
                    ry="12"
                    fill="#604129"
                    stroke="#feeba9"
                    strokeWidth="4"
                  />
                )}
                <Sprite
                  index={5}
                  at={{ x: a.x, y: a.y + 14 }}
                  size={60}
                  anchor={{ x: 129, y: 59 }}
                />
                {!(
                  drawing?.type === 'seed' &&
                  drawing.kind === k &&
                  drawing.moved
                ) && <Sprig kind={k} root={{ x: a.x, y: a.y + 14 }} />}
              </g>
            );
          })}
        {!tour && !blossoms.length && unplanted && !drawing && (
          <g
            data-tuva-first-cue=""
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {['#503027', '#ffeda3'].map((stroke, i) => {
              const x = unplanted.x + plot.w / 2,
                y = unplanted.y + plot.h * 0.65;
              return (
                <path
                  key={stroke}
                  d={`M${source.x + 10} ${source.y - 12} Q${source.x + 35} ${(source.y + y) / 2} ${x} ${y + 6}m-3 15 3-15 12 9`}
                  stroke={stroke}
                  strokeWidth={i ? 4.5 : 9}
                />
              );
            })}
          </g>
        )}
        {drawing?.type === 'seed' && drawing.moved && (
          <g
            data-tuva-carry={drawing.kind}
            data-x={drawing.position.x}
            data-y={drawing.position.y}
            data-root-x={drawing.position.x}
            data-root-y={drawing.position.y + 14}
          >
            <ellipse
              cx={drawing.position.x}
              cy={drawing.position.y + 17}
              rx="12"
              ry="5"
              fill="#554330"
            />
            <Sprig
              kind={drawing.kind}
              root={{ x: drawing.position.x, y: drawing.position.y + 14 }}
            />
          </g>
        )}
        {tour && (
          <>
            {route.length > 1 && (
              <polyline
                data-tuva-tour-trail=""
                points={route.map((pt) => pt.x + ',' + pt.y).join(' ')}
                fill="none"
                stroke="#ffe3a3"
                opacity=".8"
                strokeWidth="2.4"
                strokeDasharray="3 7"
                strokeLinecap="round"
              />
            )}
            <Bee head={alive} held={drawing?.type === 'bee'} facing={facing} />
          </>
        )}
      </svg>
      {!tour &&
        kinds.map((k, i) => {
          const a = packet(i);
          return (
            <button
              key={k}
              className="tuva-hit"
              data-kind={k}
              aria-label={labels[k]}
              aria-pressed={k === selected}
              style={cssBox(a.x - 49, 400, 98, 110)}
              onClick={() => choose(k)}
            />
          );
        })}
      {all.map((t) => {
        const first = !seen.has(t.id);
        seen.add(t.id);
        const kind = garden.plants[t.id];
        return (
          <button
            key={t.cell}
            className="tuva-hit"
            data-bed={tour ? undefined : t.id}
            data-cell-target={t.cell}
            data-flower={kind ?? ''}
            tabIndex={first ? 0 : -1}
            aria-label={
              labels.bed + ' ' + (t.id + 1) + (kind ? ', ' + labels[kind] : '')
            }
            style={cssBox(t.x, t.y, plot.w, plot.h)}
            onClick={() => {
              if (!tour) plant(t.cell, selected);
              else {
                const f = blossoms.find((b) => b.cell === t.cell);
                if (f) onVisit?.(f.head);
              }
            }}
          />
        );
      })}
      {tour && (
        <button
          className="tuva-hit tuva-bee-hit"
          data-tuva-bee-grip=""
          aria-label={labels.visit}
          style={{ left: body.x / 6 + '%', top: body.y / 5.1 + '%' }}
          onClick={advance}
        />
      )}
    </div>
  );
}
