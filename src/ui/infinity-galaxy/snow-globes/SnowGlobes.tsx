import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { GlobeArt } from './GlobeArt';
import {
  caught,
  fall,
  goal,
  keep,
  shake,
  start,
  tilt,
  type Globe,
  type P,
  type Scene,
} from './flurry';
import { globesCopy } from './copy';
import house from './house.webp';
import tree from './tree.webp';
import workshop from './workshop.webp';
import sill from './sill.webp';
import mitten from './mitten.webp';
import './globes.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  left: 'M27 24Q22 6 5 9m5-5L4 9l5 8',
  right: 'M5 24Q10 6 27 9m-5-5 6 5-5 8',
  straight: 'M16 28V4m-7 8 7-8 7 8',
  snow: 'M16 3v26M5 9l22 14M5 23 27 9M12 5l4 4 4-4m-8 22 4-4 4 4',
  put: 'M4 23h24l-3 6H7Zm4-1a10 10 0 1 1 16 0M16 8v9m-4-5h8',
  zoom: 'M21 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 9 9',
  again: 'M5 18a11 11 0 1 1 3 8M3 9l2 9 9-3',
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
type E = PointerEvent<SVGSVGElement>;
type Part = 'rim' | 'drift' | 'mitten' | Scene;
type Grab = {
  id: number;
  piece: Part;
  origin: P;
  bearing: number;
  before: Globe;
  moved: boolean;
};
function pos(e: E): P {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: -1, y: -1 };
}
const bearing = (p: P) => (Math.atan2(p.x - 225, 151 - p.y) * 180) / Math.PI;
export function SnowGlobes({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [close, zoom] = useState(false),
    grip = useRef<Grab | null>(null),
    root = useRef<HTMLElement>(null),
    w = globesCopy(locale),
    final = s.phase === 'window',
    enough = caught(s) >= goal;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-globe-action="' +
          (final ? 'first' : s.scene === 0 ? 'right' : 'left') +
          '"]',
      )
      ?.focus({ preventScroll: true });
  }, [final, s.scene]);
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const node = e.target as Element,
      kept = node.closest<SVGElement>('[data-globe-kept]');
    let piece: Part;
    if (kept && final) piece = kept.dataset.globeKept === '0' ? 0 : 1;
    else if (!final && node.closest('[data-globe-mitten]')) piece = 'mitten';
    else if (!final && node.closest('[data-globe-rim]')) piece = 'rim';
    else if (!final && node.closest('[data-globe-drift]')) piece = 'drift';
    else return;
    const p = pos(e);
    grip.current = {
      id: e.pointerId,
      piece,
      origin: p,
      bearing: bearing(p),
      before: s,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (Math.hypot(p.x - g.origin.x, p.y - g.origin.y) > 4) g.moved = true;
    if (g.moved && (g.piece === 'rim' || g.piece === 'drift')) {
      const angle =
        g.piece === 'rim'
          ? ((bearing(p) - g.bearing + 540) % 360) - 180
          : (p.x - g.origin.x) * 0.55;
      set(tilt(g.before, g.before.angle + angle));
    }
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (p.x < 0 || p.x > 450 || p.y < 0 || p.y > 340) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    if (g.piece === 'mitten') set(shake(g.before));
    else if (!g.moved && typeof g.piece === 'number')
      set({ ...g.before, selected: g.piece });
    else if (!g.moved && (g.piece === 'drift' || g.piece === 'rim'))
      set(fall(g.before));
  }
  const icon = (
    name: keyof typeof paths,
    label: string,
    act: () => void,
    text = false,
    disabled = false,
  ) => (
    <StoryButton
      data-globe-action={name}
      title={label}
      aria-label={label}
      press={act}
      disabled={disabled}
    >
      <Icon name={name} />
      {text && label}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="sylvie-story"
      data-globe=""
      data-globe-phase={s.phase}
      data-globe-scene={s.scene}
      data-globe-angle={s.angle}
      data-globe-catching={caught(s)}
      data-globe-note={s.note}
      data-globe-selected={s.selected}
      data-globe-shakes={s.shakes}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !final &&
          (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
        ) {
          e.preventDefault();
          set(tilt(s, s.angle + (e.key === 'ArrowRight' ? 12 : -12)));
        }
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {icon('home', w.home, onHome)}
      </header>
      <div className="sylvie-stage">
        <img src={final ? sill : workshop} alt="" draggable={false} />
        <svg
          viewBox="0 0 450 340"
          role="img"
          aria-label={w.scene}
          data-globe-field=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <GlobeArt s={s} close={close} />
        </svg>
      </div>
      <div className="sylvie-controls">
        <div className="sylvie-row">
          {!final && (
            <>
              {icon('left', w.left, () => set(tilt(s, s.angle - 12)))}
              {icon('straight', w.straight, () => set(tilt(s, 0)))}
              {icon('right', w.right, () => set(tilt(s, s.angle + 12)))}
              {icon('snow', w.snow, () => set(fall(s)), true)}
            </>
          )}
          {final && (
            <>
              {s.kept.map((v) => (
                <StoryButton
                  key={v.scene}
                  data-globe-action={v.scene === 0 ? 'first' : 'second'}
                  aria-label={v.scene === 0 ? w.house : w.tree}
                  title={v.scene === 0 ? w.house : w.tree}
                  aria-pressed={s.selected === v.scene}
                  press={() => set({ ...s, selected: v.scene })}
                >
                  <img src={v.scene === 0 ? house : tree} alt="" />
                </StoryButton>
              ))}
              {icon('zoom', close ? w.both : w.close, () => zoom(!close))}
              {icon(
                'again',
                w.again,
                () => {
                  zoom(false);
                  set(start());
                },
                true,
              )}
            </>
          )}
        </div>
        {!final && (
          <div className="sylvie-row">
            <StoryButton
              data-globe-action="shake"
              aria-label={w.stir}
              title={w.stir}
              press={() => set(shake(s))}
            >
              <img src={mitten} alt="" />
            </StoryButton>
            {icon('put', w.put, () => set(keep(s)), true, !enough)}
          </div>
        )}
      </div>
      <div className="sylvie-hint">
        <p role="status">{w[s.note]}</p>
        {(
          [
            'first',
            'tilt',
            'fall',
            'caught',
            'more',
            'shake',
            'next',
            'window',
          ] as const
        ).map((k) => (
          <p aria-hidden="true" key={k}>
            {w[k]}
          </p>
        ))}
      </div>
    </section>
  );
}
