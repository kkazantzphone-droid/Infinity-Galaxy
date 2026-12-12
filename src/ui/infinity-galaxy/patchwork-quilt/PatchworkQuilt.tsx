import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { covered, footprint, place, type Patch, type Quilt } from './patch';
import { quiltCopy } from './copy';
import art from './workshop.webp';
import './workshop.css';
const pieces: Patch[] = ['leaf', 'berry', 'ray', 'rain'];
const motif = { leaf: '❧', berry: '✿', ray: '☀', rain: '♦' };
type Spot = { x: number; y: number };
function design(q: Quilt, x: number, y: number) {
  return q.find((p) => p.cells.some(([cx, cy]) => cx === x && cy === y))?.patch;
}
function Sample({ patch, turn }: { patch: Patch; turn: number }) {
  return (
    <svg viewBox="0 0 42 42" aria-hidden="true">
      {footprint(patch, turn).map(([x, y]) => (
        <g key={x + '-' + y}>
          <rect
            className={'ivy-' + patch}
            x={x * 13 + 1}
            y={y * 13 + 1}
            width="13"
            height="13"
            rx="2"
          />
          <text
            x={x * 13 + 7}
            y={y * 13 + 12}
            textAnchor="middle"
            fill="#fff5c8"
            fontSize="12"
          >
            {motif[patch]}
          </text>
        </g>
      ))}
    </svg>
  );
}
function Blanket({ q, width }: { q: Quilt; width: number }) {
  return (
    <div
      data-blanket={Array.from({ length: width * (width - 1) }, (_, i) =>
        design(q, i % width, Math.floor(i / width)),
      ).join(',')}
      className="ivy-blanket"
      style={{ gridTemplateColumns: 'repeat(' + width + ',1fr)' }}
    >
      {Array.from({ length: width * (width - 1) }, (_, i) => {
        const piece = design(q, i % width, Math.floor(i / width));
        return (
          <span key={i} className={'ivy-' + piece}>
            {piece && motif[piece]}
          </span>
        );
      })}
    </div>
  );
}
export function PatchworkQuilt({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = quiltCopy(locale),
    [saved, save] = useState<Quilt[]>([]),
    [q, setQ] = useState<Quilt>([]),
    [selected, select] = useState<Patch>('leaf'),
    [turn, rotate] = useState(0),
    [spot, aim] = useState<Spot | null>(null),
    [blocked, warn] = useState(false);
  const drag = useRef<{
    piece: Patch;
    turn: number;
    px: number;
    py: number;
    moved: boolean;
  } | null>(null);
  const first = useRef<HTMLButtonElement>(null),
    again = useRef<HTMLButtonElement>(null);
  const width = saved.length === 0 ? 3 : 4,
    height = width - 1,
    done = saved.length === 2,
    full = covered(q, width, height);
  useLayoutEffect(() => {
    (done ? again : first).current?.focus({ preventScroll: true });
  }, [done, saved.length]);
  function choose(p: Patch) {
    if (p !== selected) rotate(0);
    select(p);
    warn(false);
    aim(null);
  }
  function fit(p: Patch, t: number, s: Spot) {
    const next = place(q, p, t, s.x, s.y, width, height);
    setQ(next);
    warn(next === q);
    aim(s);
  }
  function cellAt(x: number, y: number) {
    const el = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>('[data-stitch]');
    return el ? { x: Number(el.dataset.x), y: Number(el.dataset.y) } : null;
  }
  function reset() {
    setQ([]);
    select('leaf');
    rotate(0);
    warn(false);
    aim(null);
  }
  const anchor = spot ?? (q.length === 0 ? { x: 0, y: 0 } : null);
  const preview = anchor
    ? footprint(selected, turn).map(([x, y]) => [x + anchor.x, y + anchor.y])
    : [];
  return (
    <section
      onTouchEnd={(event) => {
        const target =
          event.target instanceof Element
            ? event.target.closest('button')
            : null;
        const touch = event.changedTouches[0];
        if (
          !target ||
          target.hasAttribute('data-patch') ||
          target.disabled ||
          !touch ||
          event.touches.length ||
          !target.contains(
            document.elementFromPoint(touch.clientX, touch.clientY),
          )
        )
          return;
        event.preventDefault();
        target.click();
      }}
      className="ivy"
      lang={locale}
      data-patchwork-quilt=""
      data-stage={saved.length}
      style={{ backgroundImage: 'url(' + art + ')' }}
    >
      <header>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-ivy-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {done ? (
        <div className="ivy-finish">
          {saved.map((blanket, i) => (
            <Blanket q={blanket} width={i + 3} key={i} />
          ))}
        </div>
      ) : (
        <div className="ivy-work">
          <div
            className="ivy-grid"
            style={{ gridTemplateColumns: 'repeat(' + width + ',1fr)' }}
          >
            {Array.from({ length: width * height }, (_, i) => {
              const x = i % width,
                y = Math.floor(i / width),
                piece = design(q, x, y),
                over = preview.some(([cx, cy]) => cx === x && cy === y);
              return (
                <button
                  key={i}
                  data-stitch={x + '-' + y}
                  data-x={x}
                  data-y={y}
                  data-piece={piece ?? ''}
                  className={
                    'ivy-cell ' +
                    (piece ? 'ivy-' + piece : '') +
                    (over ? ' ivy-aim' : '')
                  }
                  onMouseEnter={() => aim({ x, y })}
                  onFocus={() => aim({ x, y })}
                  onClick={() => fit(selected, turn, { x, y })}
                  aria-label={
                    c.cell +
                    ' ' +
                    (x + 1) +
                    ', ' +
                    (y + 1) +
                    (piece ? ' ' + c[piece] : '')
                  }
                >
                  {piece ? (
                    motif[piece]
                  ) : over ? (
                    <span className="ivy-ghost">{motif[selected]}</span>
                  ) : (
                    ' '
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <footer>
        {!done && (
          <>
            <div className="ivy-pieces">
              {pieces.slice(0, width === 3 ? 2 : 4).map((p, i) => (
                <button
                  key={p}
                  ref={i === 0 ? first : undefined}
                  data-patch={p}
                  aria-pressed={selected === p}
                  aria-label={c[p]}
                  onClick={(e) => {
                    if (e.detail === 0) choose(p);
                  }}
                  onPointerDown={(e) => {
                    if (!e.isPrimary || e.button !== 0) return;
                    const t = p === selected ? turn : 0;
                    choose(p);
                    drag.current = {
                      piece: p,
                      turn: t,
                      px: e.clientX,
                      py: e.clientY,
                      moved: false,
                    };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (!d || !e.isPrimary) return;
                    if (Math.hypot(e.clientX - d.px, e.clientY - d.py) > 5)
                      d.moved = true;
                    if (d.moved) aim(cellAt(e.clientX, e.clientY));
                  }}
                  onPointerCancel={() => {
                    drag.current = null;
                    aim(null);
                  }}
                  onPointerUp={(e) => {
                    const d = drag.current;
                    drag.current = null;
                    if (!d || !d.moved) return;
                    const s = cellAt(e.clientX, e.clientY);
                    if (s) fit(d.piece, d.turn, s);
                    else aim(null);
                  }}
                >
                  <Sample patch={p} turn={selected === p ? turn : 0} />
                </button>
              ))}
            </div>
            <button
              data-rotate=""
              aria-label={c.turn}
              onClick={() => {
                rotate((turn + 1) % 4);
                warn(false);
              }}
            >
              ↻
            </button>
            <button
              data-lift=""
              aria-label={c.lift}
              disabled={!q.some((a) => a.patch === selected)}
              onClick={() => {
                setQ(q.filter((a) => a.patch !== selected));
                warn(false);
                aim(null);
              }}
            >
              🖐 ↑
            </button>
            <button
              data-tuck=""
              aria-label={c.sew}
              onClick={() => {
                if (!full) {
                  warn(true);
                  return;
                }
                save([...saved, q]);
                reset();
              }}
            >
              🧵 ➜ 🛏️
            </button>
          </>
        )}
        <p role="status">
          {done ? c.end : full ? c.full : blocked ? c.blocked : c.play}
        </p>
        {done && (
          <button
            ref={again}
            data-ivy-replay=""
            aria-label={c.again}
            onClick={() => {
              save([]);
              reset();
            }}
          >
            ↻
          </button>
        )}
      </footer>
    </section>
  );
}
