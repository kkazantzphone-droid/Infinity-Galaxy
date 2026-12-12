import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import './picture-book.css';

const topics = [
  {
    id: 'craft',
    cover: 'pottery-wheel',
    'en-GB': 'Make and draw',
    'de-DE': 'Malen & Basteln',
    'el-GR': 'Ζωγραφική και κατασκευές',
  },
  {
    id: 'garden',
    cover: 'pollen-garden',
    'en-GB': 'Gardens and picnics',
    'de-DE': 'Garten & Picknick',
    'el-GR': 'Κήπος και πικνίκ',
  },
  {
    id: 'music',
    cover: 'firefly-choir',
    'en-GB': 'Music and shows',
    'de-DE': 'Musik & Bühne',
    'el-GR': 'Μουσική και θέατρο',
  },
  {
    id: 'water',
    cover: 'duckling-canoe',
    'en-GB': 'Water and boats',
    'de-DE': 'Wasser & Boote',
    'el-GR': 'Νερό και βαρκάκια',
  },
  {
    id: 'journey',
    cover: 'clockwork-carousel',
    'en-GB': 'Wheels and journeys',
    'de-DE': 'Räder & Reisen',
    'el-GR': 'Ρόδες και ταξίδια',
  },
  {
    id: 'sky',
    cover: 'pocket-planetarium',
    'en-GB': 'Sky and light',
    'de-DE': 'Himmel & Licht',
    'el-GR': 'Ουρανός και φως',
  },
  {
    id: 'new',
    cover: '',
    'en-GB': 'New pictures',
    'de-DE': 'Neue Bilder',
    'el-GR': 'Νέες εικόνες',
  },
] as const;
type Topic = (typeof topics)[number]['id'];

const bookWords = {
  'en-GB': {
    open: 'Choose by picture',
    back: 'All pictures',
    close: 'Close book',
  },
  'de-DE': {
    open: 'Mit Bildern wählen',
    back: 'Alle Bilder',
    close: 'Buch schließen',
  },
  'el-GR': {
    open: 'Διάλεξε με εικόνες',
    back: 'Όλες οι εικόνες',
    close: 'Κλείσε το βιβλίο',
  },
};

const topicsByStory = new Map<string, Topic>();
for (const id of [
  'ribbon-loom',
  'skate-bows',
  'button-market',
  'popup-book',
  'reef-sketcher',
  'rockpool-printshop',
  'sand-pendulum',
  'marbling-pond',
  'snowflake-studio',
  'candle-cottage',
  'wool-spindle',
  'patchwork-quilt',
  'paper-fox',
  'pottery-wheel',
  'woodland-camera',
  'fossil-beach',
  'daisy-wheels',
  'balloon-animals',
  'leaf-rubbings',
  'walking-colours',
  'blanket-fort',
  'pony-brushes',
  'star-pockets',
  'paper-beads',
  'snow-globes',
  'picture-cubes',
  'drawing-arm',
  'pin-pictures',
  'tangram-parade',
  'paper-bridges',
  'ribbon-swings',
  'wax-fish',
  'painted-rollers',
  'striped-parade',
  'lace-up-cards',
  'ticket-press',
  'suction-signs',
  'nesting-families',
  'woven-sleeves',
  'paper-loop-garlands',
  'hidden-flower-clay',
  'folding-market-stalls',
  'tumbling-picture-ladder',
  'peg-knit-caterpillars',
  'clothesline-parade',
  'stretchy-shape-board',
])
  topicsByStory.set(id, 'craft');
for (const id of [
  'dew-garden',
  'waggle-dance',
  'moon-bakery',
  'acorn-run',
  'rain-garden',
  'meadow-fences',
  'canopy-climb',
  'cuckoo-house',
  'pumpkin-wagon',
  'pollen-garden',
  'crumb-trail',
  'comet-orchard',
  'picnic-baskets',
  'grain-mill',
  'meadow-roundup',
  'peekaboo-picnic',
  'snow-hares',
  'parallax-perch',
  'window-sprouts',
  'leapfrog-picnic',
  'flower-trailer',
  'wobbly-tables',
  'whisker-tunnel',
  'pebble-paths',
  'picnic-flatbreads',
  'spinning-basket',
  'picnic-butter-churn',
  'trampoline-garden',
  'neighbour-gardens',
  'sandglass-tea-room',
  'dumpling-basket',
])
  topicsByStory.set(id, 'garden');
for (const id of [
  'flipbook-cinema',
  'star-harp',
  'echo-canyon',
  'bell-tower',
  'tumbling-tiles',
  'music-box',
  'magic-lantern',
  'treetop-telephone',
  'firefly-choir',
  'harbour-chimes',
  'shadow-theatre',
  'puddle-band',
  'string-puppets',
  'rising-stage',
  'dancing-seeds',
  'two-voice-bottles',
  'bobbing-birds',
  'listening-loops',
])
  topicsByStory.set(id, 'music');
for (const id of [
  'canal-bookshop',
  'bubble-garden',
  'ripple-pond',
  'shore-sieves',
  'duckling-canoe',
  'pebble-spring',
  'bubble-patch',
  'lily-fountain',
  'foil-boat-pond',
  'beaver-ferry',
  'rainwheel',
  'sail-loft',
  'sandcastle-beach',
  'siphon-pools',
  'skipping-pond',
  'bottle-divers',
  'curling-pond',
  'spiral-brook',
  'mooring-post',
  'soap-skiffs',
])
  topicsByStory.set(id, 'water');
for (const id of [
  'wind-post',
  'snowplough',
  'picnic-railway',
  'clockwork-carousel',
  'compass-meadow',
  'spinning-tops',
  'keystone-crossing',
  'snowshoe-trail',
  'pulley-loft',
  'pinecone-alley',
  'balancing-stones',
  'marble-hills',
  'tin-can-walk',
  'bumper-carts',
  'bridge-lantern-walk',
  'ice-skating-friends',
  'ribbon-reels',
  'picnic-cable-car',
  'toy-wheel-workshop',
])
  topicsByStory.set(id, 'journey');
for (const id of [
  'lantern-cavern',
  'starlight-window',
  'pocket-planetarium',
  'glider-fair',
  'star-mobile',
  'sundial-picnic',
  'moonlight-mail',
  'rainbow-wings',
  'glowing-postcards',
  'parcel-parachutes',
  'confetti-parade',
  'cloudwhale-post',
  'moon-moth',
  'kite-meadow',
  'comet-ribbons',
  'glass-kaleidoscope',
  'secret-light-pictures',
  'rainbow-lanterns',
  'spinning-colour-discs',
  'firefly-counter',
])
  topicsByStory.set(id, 'sky');

type Cover<T extends string> = {
  readonly id: T;
  readonly title: string;
  readonly image: string;
};

export function PictureBook<T extends string>({
  locale,
  stories,
  disabled,
  openStory,
}: {
  locale: PrototypeLocale;
  stories: readonly Cover<T>[];
  disabled: boolean;
  openStory: (id: T) => void;
}) {
  const book = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState(false);
  const [topic, setTopic] = useState<Topic | null>(null);
  const lastTopic = useRef<Topic | null>(null);
  const words = bookWords[locale];
  const current = topics.find((t) => t.id === topic);
  const forTopic = (id: Topic) => {
    const members = stories.filter(
      (s) => (topicsByStory.get(s.id) ?? 'new') === id,
    );
    const coverId = topics.find((t) => t.id === id)?.cover;
    const cover = members.find((s) => s.id === coverId);
    return cover ? [cover, ...members.filter((s) => s !== cover)] : members;
  };
  useLayoutEffect(() => {
    if (!opened) return;
    const box = book.current;
    if (!box) return;
    if (!box.open) box.showModal();
    const target =
      topic === null && lastTopic.current
        ? box.querySelector<HTMLButtonElement>(
            '[data-book-topic="' + lastTopic.current + '"]',
          )
        : box.querySelector<HTMLHeadingElement>('h2');
    target?.focus({ preventScroll: true });
    const scroller = box.querySelector('.picture-book-pages');
    if (scroller) scroller.scrollTop = 0;
    target?.scrollIntoView({ block: 'nearest' });
  }, [opened, topic]);
  function resetBook() {
    setOpened(false);
    setTopic(null);
    lastTopic.current = null;
    const active = document.activeElement;
    if (!active || active === document.body || book.current?.contains(active))
      trigger.current?.focus({ preventScroll: true });
  }
  function close() {
    book.current?.close();
    resetBook();
  }
  function back() {
    if (topic !== null) setTopic(null);
    else close();
  }
  return (
    <>
      <button
        ref={trigger}
        className="picture-book-open"
        type="button"
        disabled={disabled}
        data-picture-book=""
        aria-haspopup="dialog"
        onClick={() => setOpened(true)}
      >
        <span className="picture-book-glyph" aria-hidden="true">
          📖
        </span>{' '}
        {words.open}
      </button>
      <dialog
        className="picture-book"
        ref={book}
        aria-label={words.open}
        onClose={() => {
          if (!book.current?.open) resetBook();
        }}
        onCancel={(event) => {
          event.preventDefault();
          back();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (!event.repeat) back();
          }
          if (event.key !== 'Tab') return;
          const buttons =
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
              'button:not(:disabled)',
            );
          const first = buttons[0];
          const last = buttons[buttons.length - 1];
          if (!first || !last) return;
          if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          }
        }}
      >
        {opened && (
          <>
            <header className="picture-book-head">
              <h2 tabIndex={-1}>{current?.[locale] ?? words.open}</h2>
              <button
                type="button"
                data-book-close=""
                aria-label={words.close}
                title={words.close}
                onClick={close}
              >
                ×
              </button>
            </header>
            {topic !== null && (
              <button
                className="picture-book-back"
                type="button"
                data-book-back=""
                onClick={() => setTopic(null)}
              >
                ← {words.back}
              </button>
            )}
            <div className="picture-book-pages">
              {topic === null
                ? topics.map((t) => {
                    const cover = forTopic(t.id)[0];
                    return (
                      cover && (
                        <button
                          key={t.id}
                          type="button"
                          data-book-topic={t.id}
                          onClick={() => {
                            lastTopic.current = t.id;
                            setTopic(t.id);
                          }}
                        >
                          <img src={cover.image} alt="" draggable={false} />
                          <strong>{t[locale]}</strong>
                        </button>
                      )
                    );
                  })
                : forTopic(topic).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      data-book-story={s.id}
                      onClick={(event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        openStory(s.id);
                      }}
                    >
                      <img src={s.image} alt="" draggable={false} />
                      <strong>{s.title}</strong>
                    </button>
                  ))}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
