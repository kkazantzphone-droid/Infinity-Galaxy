import { useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { trailCopy } from './copy';
import { travel } from './trail';
import type { Spot, Ribbon } from './trail';
import { RibbonPicture } from './RibbonPicture';
import art from './workbench.webp';
import './ribbon.css';
type Print = Spot & { mark: string };
type Keepsake = { ribbon: Ribbon; prints: Print[] };
const start: Spot = { station: 0, reverse: false };
const same = (a: Spot, b: Spot) =>
  a.station === b.station && a.reverse === b.reverse;
const flowers = (second: boolean): Spot[] => [
  { station: 2, reverse: false },
  { station: 4, reverse: second },
];
export function RibbonTrails({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = trailCopy(locale),
    [saved, setSaved] = useState<Keepsake[]>([]),
    [spot, setSpot] = useState(start),
    [ribbon, setRibbon] = useState<Ribbon>('ring'),
    [prints, setPrints] = useState<Print[]>([]),
    [mark, setMark] = useState('✿'),
    [hint, setHint] = useState(false),
    [open, setOpen] = useState(0);
  const stage = saved.length,
    targets = flowers(stage === 1);
  function join(r: Ribbon) {
    setRibbon(r);
    setSpot(start);
    setPrints([]);
    setHint(false);
  }
  function walk(d: 1 | -1) {
    setSpot(travel(spot, ribbon, d));
    setHint(false);
  }
  function stamp() {
    setPrints([...prints.filter((p) => !same(p, spot)), { ...spot, mark }]);
    setHint(false);
  }
  function touchFlower(target: Spot) {
    if (same(target, spot)) {
      stamp();
      return;
    }
    const size = ribbon === 'ring' ? 6 : 12,
      index = (s: Spot) => s.station + (s.reverse ? 6 : 0);
    const distance = (index(target) - index(spot) + size) % size;
    const next = travel(spot, ribbon, distance <= size / 2 ? 1 : -1);
    setSpot(next);
    setHint(false);
    if (same(target, next))
      setPrints([...prints.filter((p) => !same(p, next)), { ...next, mark }]);
  }
  function keep() {
    if (
      ribbon !== (stage ? 'half-twist' : 'ring') ||
      !same(spot, start) ||
      !targets.every((t) => prints.some((p) => same(p, t)))
    ) {
      setHint(true);
      return;
    }
    setSaved([...saved, { ribbon, prints }]);
    join('ring');
  }
  const record = saved[open];
  const view = stage === 2 && record ? record : { ribbon, prints };
  const guides =
    stage === 2
      ? []
      : targets
          .filter((t) => !prints.some((p) => same(t, p)))
          .map((t) => ({ ...t, mark: '❀' }));
  return (
    <section
      className="marta"
      lang={locale}
      data-ribbon-trails=""
      data-stage={stage}
      data-spot={spot.station + ',' + Number(spot.reverse)}
    >
      <header
        style={{
          backgroundImage:
            'linear-gradient(0deg,#31251cee,transparent 65%),url(' + art + ')',
        }}
      >
        <h2>{c.title}</h2>
      </header>
      <p>{stage === 0 ? c.first : stage === 1 ? c.second : c.end}</p>
      {stage < 2 && (
        <div>
          {(['ring', 'half-twist'] as const).map((r, i) => (
            <button
              type="button"
              key={r}
              data-join={r}
              aria-label={i ? c.twist : c.ring}
              aria-pressed={ribbon === r}
              onClick={() => {
                if (r !== ribbon) join(r);
              }}
            >
              {i ? '∞' : '◯'}
            </button>
          ))}
        </div>
      )}
      <RibbonPicture
        ribbon={view.ribbon}
        prints={[...guides, ...view.prints]}
        spot={spot}
        onWalk={stage < 2 ? setSpot : undefined}
        onFlower={stage < 2 ? touchFlower : undefined}
      />
      {stage < 2 ? (
        <>
          <div className="marta-route">
            {[false, ...(ribbon === 'half-twist' ? [true] : [])].map((face) => (
              <div key={String(face)} data-face={face}>
                {Array.from({ length: 6 }, (_, station) => {
                  const s = { station, reverse: face };
                  return (
                    <span key={station} className={same(s, spot) ? 'here' : ''}>
                      {prints.find((p) => same(s, p))?.mark ??
                        (targets.some((t) => same(t, s))
                          ? '❀'
                          : station === 0 && !face
                            ? '⌂'
                            : '·')}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div>
            {['✿', '★', '♥'].map((m) => (
              <button
                type="button"
                key={m}
                data-mark={m}
                aria-label={c.choose + ' ' + m}
                aria-pressed={mark === m}
                onClick={() => setMark(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <div>
            <button
              type="button"
              data-back=""
              aria-label={c.back}
              onClick={() => walk(-1)}
            >
              ◀
            </button>
            <button
              type="button"
              data-stamp=""
              aria-label={c.stamp}
              onClick={stamp}
            >
              🖌 {mark}
            </button>
            <button
              type="button"
              data-next=""
              aria-label={c.next}
              onClick={() => walk(1)}
            >
              ▶
            </button>
            <button
              type="button"
              data-keep=""
              aria-label={c.keep}
              onClick={keep}
            >
              ⌂ ✓
            </button>
          </div>
          <p role="status">{hint ? c.hint : ''}</p>
        </>
      ) : (
        <>
          <div>
            {saved.map((r, i) => (
              <button
                type="button"
                key={i}
                data-record={r.ribbon}
                data-prints={r.prints.map((p) => p.mark).join('')}
                aria-label={c.open + ' ' + (i ? c.twist : c.ring)}
                aria-pressed={open === i}
                onClick={() => setOpen(i)}
              >
                {i ? '∞' : '◯'} {r.prints.map((p) => p.mark).join('')}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-marta-replay=""
            aria-label={c.again}
            onClick={() => {
              setSaved([]);
              setOpen(0);
              join('ring');
            }}
          >
            ↻
          </button>
        </>
      )}
      <button
        type="button"
        data-marta-home=""
        aria-label={c.home}
        onClick={onHome}
      >
        🏠
      </button>
    </section>
  );
}
