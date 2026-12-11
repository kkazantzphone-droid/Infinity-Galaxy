import { useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import dock from './dock.webp';
import festival from './festival.webp';
import './ferry.css';

const words = {
  'en-GB': [
    'The Lantern Ferry',
    'Move one lantern left',
    'Move one lantern right',
    'Cross the river',
    'Balance the raft first',
    'The lantern festival is ready!',
    'Back to the map',
    'Play again',
  ],
  'el-GR': [
    'Η σχεδία με τα φαναράκια',
    'Μετακίνησε ένα φαναράκι αριστερά',
    'Μετακίνησε ένα φαναράκι δεξιά',
    'Πέρασε το ποτάμι',
    'Ισορρόπησε πρώτα τη σχεδία',
    'Η γιορτή με τα φαναράκια ξεκινά!',
    'Πίσω στον χάρτη',
    'Παίξε ξανά',
  ],
  'de-DE': [
    'Die Laternenfähre',
    'Eine Laterne nach links',
    'Eine Laterne nach rechts',
    'Über den Fluss fahren',
    'Bring das Floß ins Gleichgewicht',
    'Das Laternenfest beginnt!',
    'Zurück zur Karte',
    'Noch einmal spielen',
  ],
} as const;
export const ferryTitle = (locale: PrototypeLocale) => words[locale][0];
const loads = [
  { total: 4, left: 3 },
  { total: 6, left: 1 },
  { total: 8, left: 6 },
] as const;
export function BeaverFerry({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [trip, setTrip] = useState(0);
  const [left, setLeft] = useState<number>(loads[0].left);
  const [retry, setRetry] = useState(false);
  const copy = words[locale];
  const load = loads[trip];
  const right = load ? load.total - left : 0;
  const cue = left === right ? 'cross' : left > right ? 'right' : 'left';
  function move(change: number) {
    setLeft(left + change);
    setRetry(false);
  }
  function cross() {
    if (left !== right) {
      setRetry(true);
      return;
    }
    const next = loads[trip + 1];
    if (next) setLeft(next.left);
    setTrip(trip + 1);
    setRetry(false);
  }
  return (
    <section className="beaver-ferry" data-ferry-trip={trip}>
      <h2>{copy[0]}</h2>
      <img className="ferry-scene" src={load ? dock : festival} alt="" />
      {load ? (
        <>
          <div
            className="ferry-deck"
            style={{ transform: 'rotate(' + (right - left) * 2 + 'deg)' }}
            aria-hidden="true"
          >
            <span>{'🏮'.repeat(left)}</span>
            <span>{'🏮'.repeat(right)}</span>
          </div>
          <div className="ferry-controls">
            <button
              aria-label={copy[1]}
              data-cue={cue === 'left'}
              disabled={right === 0}
              onClick={() => move(1)}
            >
              ⬅
            </button>
            <button
              aria-label={copy[3]}
              data-cue={cue === 'cross'}
              onClick={cross}
            >
              🛶
            </button>
            <button
              aria-label={copy[2]}
              data-cue={cue === 'right'}
              disabled={left === 0}
              onClick={() => move(-1)}
            >
              ➡
            </button>
          </div>
          <p role="status">
            {retry
              ? copy[4]
              : copy[cue === 'cross' ? 3 : cue === 'left' ? 1 : 2]}
          </p>
        </>
      ) : (
        <>
          <p role="status">{copy[5]}</p>
          <button
            aria-label={copy[7]}
            onClick={() => {
              setTrip(0);
              setLeft(loads[0].left);
            }}
          >
            ↺
          </button>
        </>
      )}
      <button onClick={onHome}>🗺️ {copy[6]}</button>
    </section>
  );
}
