import { useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { layTable, serve, undoServing } from './servings';
import type { Table, Guest } from './servings';
import { supperCopy } from './copy';
import art from './picnic.webp';
import './supper.css';
const face: Record<Guest, string> = { rabbit: '🐇', robin: '🐦' };
function Berry({ gold = false }: { gold?: boolean }) {
  return (
    <span aria-hidden="true" className={'vilma-berry' + (gold ? ' gold' : '')}>
      ✶
    </span>
  );
}
function Plates({ table }: { table: Table }) {
  return (
    <div className="vilma-plates">
      {table.servings.map((s, i) => (
        <span className="vilma-dish" key={i}>
          {face[s.guest]}
          {Array.from({ length: s.amount }, (_, j) => (
            <Berry
              key={j}
              gold={
                table.remaining === 0 &&
                i === table.servings.length - 1 &&
                j === s.amount - 1
              }
            />
          ))}
        </span>
      ))}
    </div>
  );
}
export function BerrySupper({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = supperCopy(locale),
    [table, setTable] = useState(() => layTable(5)),
    [saved, setSaved] = useState<Table[]>([]),
    [hint, setHint] = useState(false),
    [open, setOpen] = useState(0);
  const stage = saved.length,
    target = stage === 0 ? 'rabbit' : 'robin',
    next = table.servings.length % 2 === 0 ? 'rabbit' : 'robin';
  function give(n: 1 | 2) {
    const t = serve(table, n);
    setTable(t);
    setHint(
      t === table || (t.remaining === 0 && t.servings.at(-1)?.guest !== target),
    );
  }
  function undo() {
    setTable(undoServing(table));
    setHint(false);
  }
  function keep() {
    if (table.remaining || table.servings.at(-1)?.guest !== target) {
      setHint(true);
      return;
    }
    setSaved([...saved, table]);
    setTable(layTable(7));
    setHint(false);
  }
  return (
    <section
      className="vilma"
      data-berry-supper=""
      data-stage={stage}
      data-left={table.remaining}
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
      {stage < 2 ? (
        <>
          <p>
            {c.aim}{' '}
            <strong>
              {face[target]} {c[target]}
            </strong>{' '}
            <Berry gold />
          </p>
          <div className="vilma-lane">
            {Array.from({ length: table.remaining }, (_, i) =>
              i < 2 ? (
                <button
                  key={i}
                  type="button"
                  className="vilma-pick"
                  data-pick={i + 1}
                  aria-label={i === 0 ? c.one : c.two}
                  onClick={() => give(i === 0 ? 1 : 2)}
                >
                  <Berry gold={i === table.remaining - 1} />
                </button>
              ) : (
                <Berry key={i} gold={i === table.remaining - 1} />
              ),
            )}
          </div>
          {table.remaining > 0 && (
            <p>
              {c.turn}{' '}
              <strong>
                {face[next]} {c[next]}
              </strong>
            </p>
          )}
          <Plates table={table} />
          <div className="vilma-actions">
            {([1, 2] as const).map((n) => (
              <button
                type="button"
                key={n}
                data-helping={n}
                aria-label={n === 1 ? c.one : c.two}
                onClick={() => give(n)}
              >
                {face[next]}{' '}
                {Array.from({ length: n }, (_, i) => (
                  <Berry key={i} />
                ))}
              </button>
            ))}
            <button
              type="button"
              data-undo=""
              aria-label={c.undo}
              onClick={undo}
            >
              ↶
            </button>
            <button
              type="button"
              data-keep=""
              aria-label={c.keep}
              onClick={keep}
            >
              🍽 ✓
            </button>
          </div>
          <p role="status">{hint ? c.hint : ''}</p>
        </>
      ) : (
        <>
          <p>{c.end}</p>
          <div>
            {saved.map((t, i) => (
              <button
                type="button"
                key={i}
                data-supper={i}
                data-portions={t.servings.map((s) => s.amount).join('')}
                aria-label={c[i === 0 ? 'rabbit' : 'robin']}
                aria-pressed={i === open}
                onClick={() => setOpen(i)}
              >
                {face[i === 0 ? 'rabbit' : 'robin']} <Berry gold />
              </button>
            ))}
          </div>
          {saved[open] && <Plates table={saved[open]} />}
          <button
            type="button"
            data-vilma-replay=""
            aria-label={c.again}
            onClick={() => {
              setTable(layTable(5));
              setSaved([]);
              setOpen(0);
              setHint(false);
            }}
          >
            ↻ 🍽
          </button>
        </>
      )}
      <button
        type="button"
        data-vilma-home=""
        aria-label={c.home}
        onClick={onHome}
      >
        🏠
      </button>
    </section>
  );
}
