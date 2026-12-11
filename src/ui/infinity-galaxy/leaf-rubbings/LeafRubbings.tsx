import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { leafCopy } from './copy';
import {
  across,
  file,
  onPaper,
  peek,
  rubbed,
  start,
  sweep,
  tuck,
  type Field,
  type P,
} from './field';
import { BookPage, FlatWax, Ink, Leaf } from './LeafArt';
import { crayons, leaves } from './materials';
import table from './table.webp';
import album from './album.webp';
import './leaves.css';

type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  kind: 'leaf' | 'wax' | 'page';
  last: P;
  origin: P;
  original: Field;
  page: number;
  changed: boolean;
};
const paths = {
  home: 'M3 8l8-4 9 4 9-4v21l-9 4-9-4-8 4Zm8-4v21m9-17v21',
  tuck: 'M2 23q9-13 25-13m-7-6 7 6-7 6',
  across: 'M2 12h26l-6-5m6 5-6 5M30 24H4l6-5m-6 5 6 5',
  lift: 'M3 7h24l-9 11v9H3Zm24 0q1 10-9 11',
  keep: 'M3 7l12-3 14 3v21l-14-3-12 3ZM15 4v21',
  again: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function pos(e: E): P {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
export function LeafRubbings({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [drag, setDrag] = useState<P | null>(null),
    [nib, setNib] = useState<P | null>(null),
    [large, zoom] = useState(false);
  const live = useRef(s),
    grip = useRef<Grip | null>(null),
    holder = useRef<HTMLElement>(null);
  const ui = leafCopy(locale),
    sheet = s.sheet,
    end = s.phase === 'book';
  function apply(next: Field) {
    live.current = next;
    set(next);
  }
  useLayoutEffect(() => {
    holder.current
      ?.querySelector<HTMLButtonElement>(
        '[data-leaf-action="' +
          (s.phase === 'place'
            ? 'tuck'
            : s.phase === 'rub'
              ? 'across'
              : 'maple') +
          '"]',
      )
      ?.focus({ preventScroll: true });
  }, [s.phase]);
  function show(index: number) {
    apply({ ...live.current, selected: index });
    zoom(true);
  }
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current) return;
    const p = pos(e),
      node = (e.target as Element).closest<SVGElement>(
        '[data-leaf-piece], [data-leaf-page]',
      );
    const kind =
      s.phase === 'place' && node?.dataset.leafPiece === 'leaf'
        ? 'leaf'
        : s.phase === 'rub' && !s.lifted && onPaper(p)
          ? 'wax'
          : end && node?.dataset.leafPage
            ? 'page'
            : null;
    if (!kind) return;
    grip.current = {
      id: e.pointerId,
      kind,
      origin: p,
      last: p,
      original: live.current,
      page: node?.dataset.leafPage === 'beech' ? 1 : 0,
      changed: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    if (kind === 'wax') {
      setNib(p);
      apply(sweep(live.current, p, p));
    }
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    g.changed ||= Math.hypot(p.x - g.origin.x, p.y - g.origin.y) > 3;
    if (g.kind === 'leaf') setDrag(p);
    if (g.kind === 'wax') {
      if (onPaper(p)) {
        setNib(p);
        if (onPaper(g.last)) apply(sweep(live.current, g.last, p));
      } else setNib(null);
    }
    g.last = p;
  }
  function clear() {
    grip.current = null;
    setDrag(null);
    setNib(null);
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    apply(g.original);
    clear();
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 400) {
      cancel(e);
      return;
    }
    if (Math.hypot(g.last.x - p.x, g.last.y - p.y) > 0.2) move(e);
    if (g.kind === 'leaf')
      apply(tuck(live.current, g.changed ? p : { x: 285, y: 216 }));
    if (g.kind === 'page' && !g.changed) {
      if (large) zoom(false);
      else show(g.page);
    }
    clear();
  }
  const notes = [
    ui.place,
    ui.miss,
    ui.rub,
    ui.bare,
    ui.tip,
    ui.trail,
    ui.peek,
    ui.enough,
    ui.more,
    ui.second,
    ui.book,
  ];
  return (
    <section
      ref={holder}
      className="iris-leaves"
      data-leaf-field=""
      data-leaf-phase={s.phase}
      data-leaf-kind={sheet.leaf}
      data-leaf-wax={s.wax}
      data-leaf-tool={s.tool}
      data-leaf-note={s.note}
      data-leaf-lifted={String(s.lifted)}
      data-leaf-filed={s.pages.length}
      data-leaf-wide={String(large)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (large) zoom(false);
          else onHome();
        }
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        <StoryButton
          data-leaf-action="home"
          press={onHome}
          aria-label={ui.home}
          title={ui.home}
        >
          <Icon name="home" />
        </StoryButton>
      </header>
      <div className="leaf-stage">
        <img src={end ? album : table} alt="" draggable={false} />
        <svg
          viewBox="0 0 600 400"
          data-leaf-scene=""
          aria-label={ui.scene}
          role="img"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {end ? (
            s.pages.map(
              (page, i) =>
                (!large || i === s.selected) && (
                  <BookPage
                    key={page.leaf}
                    sheet={page}
                    index={i}
                    large={large}
                  />
                ),
            )
          ) : s.phase === 'place' ? (
            <>
              <path
                d="M142 257q43-56 106-54m-17-12 20 12-17 14"
                stroke="#996128"
                strokeWidth="4"
                fill="none"
                strokeDasharray="9 6"
                strokeLinecap="round"
              />
              <g opacity=".15">
                <Leaf
                  leaf={sheet.leaf}
                  centre={{ x: 304, y: 210 }}
                  width={167}
                />
              </g>
              <g data-leaf-piece="leaf">
                <Leaf
                  leaf={sheet.leaf}
                  centre={drag ?? { x: 101, y: 290 }}
                  width={155}
                />
                <ellipse
                  cx={drag?.x ?? 101}
                  cy={drag?.y ?? 290}
                  rx="78"
                  ry="66"
                  fill="transparent"
                />
              </g>
            </>
          ) : (
            <>
              <g opacity={s.lifted ? 0.96 : 0.105}>
                <Leaf leaf={sheet.leaf} centre={sheet.centre} />
              </g>
              {!s.lifted && (
                <>
                  <FlatWax sheet={sheet} />
                  <g
                    transform={
                      'translate(' +
                      (sheet.centre.x - 100) +
                      ' ' +
                      (sheet.centre.y - 85) +
                      ')'
                    }
                    data-leaf-centre={sheet.centre.x + ',' + sheet.centre.y}
                  >
                    <Ink sheet={sheet} />
                  </g>
                </>
              )}
              {s.lifted && (
                <path
                  d="M70 111Q84 89 108 82l12 51q-32-3-50-22"
                  fill="#ffffdd"
                  stroke="#ba985e"
                  strokeWidth="2"
                />
              )}
              {!s.lifted && (
                <image
                  href={crayons[s.wax]}
                  x={(nib?.x ?? 464) - 4}
                  y={(nib?.y ?? 313) - 37}
                  width="77"
                  height="43"
                  pointerEvents="none"
                />
              )}
            </>
          )}
        </svg>
      </div>
      {s.phase === 'place' ? (
        <div className="leaf-controls">
          <StoryButton
            data-leaf-action="tuck"
            className="leaf-lead"
            press={() => apply(tuck(s, { x: 285, y: 216 }))}
          >
            <img src={leaves[sheet.leaf]} alt="" />
            <span>{ui.tuck}</span>
          </StoryButton>
        </div>
      ) : end ? (
        <div className="leaf-controls">
          {(['maple', 'beech'] as const).map((leaf, i) => (
            <StoryButton
              key={leaf}
              data-leaf-action={leaf}
              press={() => show(i)}
              aria-label={ui[leaf]}
              title={ui[leaf]}
              aria-pressed={large && s.selected === i}
            >
              <img src={leaves[leaf]} alt="" />
            </StoryButton>
          ))}
          {large && (
            <StoryButton
              data-leaf-action="whole"
              press={() => zoom(false)}
              aria-label={ui.whole}
              title={ui.whole}
            >
              <Icon name="keep" />
            </StoryButton>
          )}
          <StoryButton
            data-leaf-action="again"
            press={() => {
              zoom(false);
              apply(start());
            }}
          >
            <Icon name="again" />
            {ui.again}
          </StoryButton>
        </div>
      ) : (
        <>
          <div className="leaf-controls">
            {(['side', 'tip'] as const).map((tool) => (
              <StoryButton
                key={tool}
                data-leaf-action={tool}
                aria-label={tool === 'side' ? ui.side : ui.point}
                title={tool === 'side' ? ui.side : ui.point}
                aria-pressed={s.tool === tool}
                press={() => apply({ ...s, tool })}
              >
                <svg aria-hidden="true" viewBox="0 0 40 30">
                  <path
                    d={
                      tool === 'side'
                        ? 'M4 14l24-7 6 8-24 8Z'
                        : 'M12 25l4-10L29 2l6 5-15 14Z'
                    }
                    fill="#b46685"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d={tool === 'side' ? 'M6 26l28-8' : 'M7 28l10-4'}
                    stroke="currentColor"
                    strokeWidth={tool === 'side' ? 4 : 1.5}
                  />
                </svg>
              </StoryButton>
            ))}
            {(['plum', 'teal'] as const).map((wax) => (
              <StoryButton
                key={wax}
                data-leaf-action={wax}
                press={() => apply({ ...s, wax })}
                aria-pressed={s.wax === wax}
                aria-label={ui[wax]}
                title={ui[wax]}
              >
                <img src={crayons[wax]} alt="" />
                <span aria-hidden="true" className="leaf-wax-symbol">
                  {wax === 'plum' ? '●' : '◆'}
                </span>
              </StoryButton>
            ))}
          </div>
          <div className="leaf-controls">
            <StoryButton
              data-leaf-action="across"
              className={!rubbed(sheet) && !s.lifted ? 'leaf-lead' : undefined}
              press={() => apply(across(s))}
            >
              <Icon name="across" />
              {ui.across}
            </StoryButton>
            <StoryButton
              data-leaf-action="peek"
              aria-pressed={s.lifted}
              press={() => apply(peek(s))}
              title={s.lifted ? ui.cover : ui.lift}
              aria-label={s.lifted ? ui.cover : ui.lift}
            >
              <Icon name="lift" />
            </StoryButton>
            <StoryButton
              data-leaf-action="keep"
              className={rubbed(sheet) ? 'leaf-lead' : undefined}
              press={() => apply(file(s))}
              aria-label={ui.keep}
              title={ui.keep}
            >
              <Icon name="keep" />
            </StoryButton>
          </div>
        </>
      )}
      <div className="leaf-hint">
        <p aria-live="polite">{ui[s.note]}</p>
        {notes.map((note) => (
          <p aria-hidden="true" key={note}>
            {note}
          </p>
        ))}
      </div>
    </section>
  );
}
