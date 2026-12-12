import { useState, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { prime, turn } from './pump';
import type { Pump } from './pump';
import { pumpCopy } from './copy';
import art from './flowers.webp';
import './roller.css';
type Keepsake = { p: Pump; flower: string; goal: number };
const goals = [3, 5] as const;
function Rig({
  p,
  goal,
  flower,
  roll,
}: {
  p: Pump;
  goal: number;
  flower: string;
  roll: ((d: 1 | -1) => void) | undefined;
}) {
  const grip = useRef<{ id: number; angle: number; rest: number } | null>(null);
  function angle(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return 0;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    return Math.atan2(at.y - 68, at.x - 156);
  }
  function sweep(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const a = angle(e);
    g.rest += Math.atan2(Math.sin(a - g.angle), Math.cos(a - g.angle));
    g.angle = a;
    while (Math.abs(g.rest) >= (Math.PI * 2) / 3) {
      const d = g.rest > 0 ? 1 : -1;
      roll?.(d);
      g.rest -= (d * Math.PI * 2) / 3;
    }
  }
  return (
    <svg
      className="aino-rig"
      viewBox="0 0 320 155"
      aria-hidden="true"
      style={{ touchAction: roll ? 'none' : 'auto' }}
      onPointerDown={(e) => {
        if (roll && (e.target as Element).closest('[data-rotor]')) {
          grip.current = { id: e.pointerId, angle: angle(e), rest: 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={sweep}
      onPointerUp={(e) => {
        sweep(e);
        grip.current = null;
      }}
      onPointerCancel={() => {
        grip.current = null;
      }}
    >
      <rect width="320" height="155" rx="14" fill="#eee0bf" />
      <path
        d="M25 42H80V132H25Z M243 42H297V132H243Z"
        fill="#e1f4ec"
        stroke="#719687"
        strokeWidth="3"
      />
      <rect
        x="27"
        y={130 - p.jug * 6}
        width="51"
        height={p.jug * 6}
        fill="#64aaba"
      />
      <rect
        x="245"
        y={130 - p.vase * 6}
        width="50"
        height={p.vase * 6}
        fill="#64aaba"
      />
      <path
        d={'M241 ' + (130 - goal * 6) + 'h57'}
        stroke="#a24437"
        strokeWidth="3"
        strokeDasharray="4 3"
      />
      <text x="298" y={134 - goal * 6} fill="#963c42">
        {flower}
      </text>
      <path
        d="M53 120V38Q53 25 68 25H110Q119 25 119 43V68A37 37 0 0 0 193 68V42Q193 25 211 25H256Q270 25 270 42V53"
        fill="none"
        stroke="#769893"
        strokeWidth="11"
      />
      {p.tube.map((wet, i) => (
        <circle
          key={i}
          cx={[120, 156, 192][i]}
          cy={[80, 105, 80][i]}
          r="6"
          fill={wet ? '#367fba' : '#faf2d9'}
          stroke="#617c7c"
        />
      ))}
      <g data-rotor="" transform={'rotate(' + p.phase * 120 + ' 156 68)'}>
        <circle
          cx="156"
          cy="68"
          r="32"
          fill="#bd8355"
          stroke="#734827"
          strokeWidth="3"
        />
        {[0, 120, 240].map((a) => (
          <g key={a} transform={'rotate(' + a + ' 156 68)'}>
            <circle
              cx="156"
              cy="40"
              r="9"
              fill="#eac88a"
              stroke="#875730"
              strokeWidth="2"
            />
          </g>
        ))}
        <path d="M156 68h24" stroke="#543d2a" strokeWidth="5" />
        <circle cx="180" cy="68" r="8" fill="#c74e39" />
      </g>
    </svg>
  );
}
export function RollerPump({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = pumpCopy(locale),
    [p, setPump] = useState(prime),
    [saved, setSaved] = useState<Keepsake[]>([]),
    [flower, setFlower] = useState('✿'),
    [hint, setHint] = useState(false),
    [open, setOpen] = useState(0);
  const stage = saved.length,
    goal = goals[stage === 0 ? 0 : 1],
    view = stage === 2 ? saved[open] : undefined;
  function roll(d: 1 | -1) {
    setPump((prev) => turn(prev, d));
    setHint(false);
  }
  function keep() {
    if (p.vase !== goal) {
      setHint(true);
      return;
    }
    setSaved([...saved, { p, goal, flower }]);
    setPump(prime());
    setHint(false);
  }
  return (
    <section
      className="aino"
      data-roller-pump=""
      data-stage={stage}
      data-water={[p.jug, p.tube.map(Number).join(''), p.vase].join(',')}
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
      <p>{stage === 2 ? c.end : stage === 1 ? c.second : c.first}</p>
      <Rig
        p={view?.p ?? p}
        goal={view?.goal ?? goal}
        flower={view?.flower ?? flower}
        roll={stage < 2 ? roll : undefined}
      />
      {stage < 2 ? (
        <>
          <div>
            {['✿', '❀', '✾'].map((s) => (
              <StoryButton
                key={s}
                data-petal={s}
                aria-label={c.choose + ' ' + s}
                aria-pressed={flower === s}
                press={() => setFlower(s)}
              >
                {s}
              </StoryButton>
            ))}
          </div>
          <div>
            <StoryButton
              data-back=""
              aria-label={c.back}
              press={() => roll(-1)}
            >
              ◀ 💧
            </StoryButton>
            <StoryButton
              data-next=""
              aria-label={c.forward}
              press={() => roll(1)}
            >
              💧 ▶
            </StoryButton>
            <StoryButton data-keep="" aria-label={c.keep} press={keep}>
              🌷 ✓
            </StoryButton>
          </div>
          <p role="status">{hint ? c.hint : ''}</p>
        </>
      ) : (
        <>
          <div>
            {saved.map((r, i) => (
              <StoryButton
                key={i}
                data-vase={i}
                data-kept={r.p.vase + ',' + r.flower}
                aria-pressed={open === i}
                aria-label={i ? c.second : c.first}
                press={() => setOpen(i)}
              >
                {i ? '🌷' : '🌼'} {r.flower}
              </StoryButton>
            ))}
          </div>
          <StoryButton
            data-aino-replay=""
            aria-label={c.again}
            press={() => {
              setSaved([]);
              setPump(prime());
              setFlower('✿');
              setOpen(0);
              setHint(false);
            }}
          >
            ↻
          </StoryButton>
        </>
      )}
      <StoryButton data-aino-home="" aria-label={c.home} press={onHome}>
        🏠
      </StoryButton>
    </section>
  );
}
