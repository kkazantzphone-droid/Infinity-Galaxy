import { StoryButton } from '../StoryButton';
import { useState, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { chainCopy } from './copy';
import { hang } from './chain';
import art from './willows.webp';
import './lanterns.css';
type Rig = { span: number; length: number; shape: string };
const initial = (second: boolean): Rig => ({
  span: 8,
  length: second ? 12 : 8,
  shape: '★',
});
const windowDepth = (second: boolean) => hang(second ? 10 : 8, 12)(0.5).y;
function Scene({
  rig,
  second,
  adjust,
}: {
  rig: Rig;
  second: boolean;
  adjust?: (length: number) => void;
}) {
  const line = hang(rig.span, rig.length),
    unit = 19;
  const point = (t: number) => {
    const p = line(t);
    return [160 + (p.x - rig.span / 2) * unit, 30 + p.y * unit];
  };
  const path = Array.from({ length: 51 }, (_, i) =>
    point(i / 50).join(','),
  ).join(' ');
  const target = 30 + windowDepth(second) * unit,
    drag = useRef<{ id: number; y: number; len: number } | null>(null);
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const height = e.currentTarget.getBoundingClientRect().height;
    adjust?.(g.len + Math.round(((e.clientY - g.y) * 165) / height / 10));
  }
  return (
    <svg
      viewBox="0 0 320 165"
      className="enid-scene"
      style={{ touchAction: adjust ? 'none' : 'auto' }}
      onPointerDown={(e) => {
        if (
          !adjust ||
          !(e.target instanceof Element) ||
          !e.target.closest('[data-chain-light]')
        )
          return;
        drag.current = { id: e.pointerId, y: e.clientY, len: rig.length };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={(e) => {
        move(e);
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      aria-hidden="true"
    >
      <rect width="320" height="165" rx="14" fill="#343650" />
      <circle cx="275" cy="27" r="13" fill="#ffeea2" />
      <rect
        x="144"
        y={target - 8}
        width="32"
        height="30"
        rx="10"
        stroke="#ffd889"
        strokeWidth="3"
        strokeDasharray="4 2"
        fill="#735557"
      />
      <text x="184" y={target + 12} fontSize="18">
        {second ? '🦉' : '🐌'}
      </text>
      {[0, 1].map((t) => (
        <path
          key={t}
          d={'M' + point(t)[0] + ' 155V25'}
          stroke="#ac774a"
          strokeWidth="9"
        />
      ))}
      <polyline points={path} fill="none" stroke="#efc970" strokeWidth="3" />
      {[0.15, 0.32, 0.5, 0.68, 0.85].map((t) => {
        const [x, y] = point(t);
        return (
          <g
            key={t}
            transform={'translate(' + x + ' ' + y + ')'}
            data-chain-light={t}
          >
            <ellipse
              cy="7"
              rx={t === 0.5 ? 11 : 7}
              ry={t === 0.5 ? 12 : 8}
              fill="#ffdb83"
              stroke="#b87738"
            />
            <text y="11" textAnchor="middle" fill="#7d4227" fontSize="12">
              {rig.shape}
            </text>
            <circle r="13" cy="5" fill="transparent" />
          </g>
        );
      })}
    </svg>
  );
}
export function LanternChain({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = chainCopy(locale),
    [saved, setSaved] = useState<Rig[]>([]),
    [rig, setRig] = useState(() => initial(false)),
    [hint, setHint] = useState(false),
    [open, setOpen] = useState(0);
  const stage = saved.length,
    shown = stage === 2 ? (saved[open] ?? rig) : rig;
  function length(n: number) {
    setRig({ ...rig, length: Math.min(14, Math.max(rig.span, n)) });
    setHint(false);
  }
  function span(n: number) {
    setRig({ ...rig, span: Math.max(6, Math.min(12, rig.length, n)) });
    setHint(false);
  }
  function light() {
    if (
      Math.abs(hang(rig.span, rig.length)(0.5).y - windowDepth(stage === 1)) >
      0.2
    ) {
      setHint(true);
      return;
    }
    setSaved([...saved, rig]);
    setRig(initial(true));
    setHint(false);
  }
  return (
    <section
      className="enid"
      data-lantern-chain=""
      data-stage={stage}
      data-rig={shown.span + ',' + shown.length}
      lang={locale}
    >
      <header
        style={{
          backgroundImage:
            'linear-gradient(0deg,#29251aee,transparent 65%),url(' + art + ')',
        }}
      >
        <h2>{c.title}</h2>
      </header>
      <p>{stage === 2 ? c.end : stage === 1 ? c.owl : c.snail}</p>
      <Scene
        rig={shown}
        second={stage === 1 || (stage === 2 && open === 1)}
        {...(stage < 2 ? { adjust: length } : {})}
      />
      {stage < 2 ? (
        <>
          <div>
            {['★', '✿', '♥'].map((shape) => (
              <StoryButton
                type="button"
                key={shape}
                data-shape={shape}
                aria-label={c.shape + ' ' + shape}
                aria-pressed={rig.shape === shape}
                press={() => setRig({ ...rig, shape })}
              >
                {shape}
              </StoryButton>
            ))}
          </div>
          <div>
            {(['less', 'more', 'narrow', 'wide'] as const).map((k, i) => (
              <StoryButton
                type="button"
                key={k}
                data-enid={k}
                aria-label={c[k]}
                press={() =>
                  i < 2
                    ? length(rig.length + (i === 0 ? -1 : 1))
                    : span(rig.span + (i === 2 ? -1 : 1))
                }
              >
                {['↑ 🧵', '↓ 🧵', '→│←', '←│→'][i]}
              </StoryButton>
            ))}
            <StoryButton
              type="button"
              data-light=""
              aria-label={c.light}
              press={light}
            >
              🕯 ✓
            </StoryButton>
          </div>
          <p role="status">{hint ? c.hint : ''}</p>
        </>
      ) : (
        <>
          <div>
            {saved.map((r, i) => (
              <StoryButton
                type="button"
                key={i}
                data-window={i}
                data-layout={[r.span, r.length, r.shape].join(',')}
                aria-pressed={open === i}
                aria-label={i ? c.owl : c.snail}
                press={() => setOpen(i)}
              >
                {i ? '🦉' : '🐌'} {r.shape}
              </StoryButton>
            ))}
          </div>
          <StoryButton
            type="button"
            data-enid-replay=""
            aria-label={c.again}
            press={() => {
              setSaved([]);
              setRig(initial(false));
              setHint(false);
              setOpen(0);
            }}
          >
            ↻
          </StoryButton>
        </>
      )}
      <StoryButton
        type="button"
        data-enid-home=""
        aria-label={c.home}
        press={onHome}
      >
        🏠
      </StoryButton>
    </section>
  );
}
