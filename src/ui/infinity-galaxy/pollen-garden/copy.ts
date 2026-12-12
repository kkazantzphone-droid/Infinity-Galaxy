import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Aya’s Pollen Garden',
  ending: 'Two little seedpods',
  home: 'Back to the map',
  start: 'Brush Aya’s fuzzy coat against the dusty tips of a bell flower.',
  brushed:
    'Pollen is sticking to Aya! Touch it to the smooth centre of the other flower.',
  empty: 'Aya’s coat is empty. Brush the little dusty tips first.',
  own: 'These grains came from this flower. Take them to the other bell.',
  grew: 'Your pollen helped a seed grow. Carry some pollen back the other way.',
  ready: 'Both flowers have seeds! You can carry more, or visit the seedpods.',
  keep: 'Each flower is waiting for three little seeds. Try the dusty tips and then the other bell.',
  nursery:
    'Touch either pod to open or close it. The seeds grew from the visits you made.',
  amberDust: 'Brush the gold bell',
  roseDust: 'Brush the pink bell',
  amberCentre: 'Visit the gold centre',
  roseCentre: 'Visit the pink centre',
  show: 'See the seedpods',
  replay: 'Visit the bells again',
  podAmber: 'Open or close the gold pod',
  podRose: 'Open or close the pink pod',
  scene:
    'Drag the bee across the pollen and the sticky flower centres, or tap a flower part to visit it. Arrow keys move the bee and Enter brushes the nearest part.',
};
const el: typeof en = {
  title: 'Ο κήπος της γύρης της Άγια',
  ending: 'Δυο μικροί λοβοί',
  home: 'Πίσω στον χάρτη',
  start:
    'Πέρασε τη χνουδωτή Άγια πάνω από τις σκονισμένες άκρες ενός λουλουδιού.',
  brushed:
    'Η γύρη κόλλησε στο χνούδι της! Άγγιξε με τη γύρη το λείο κέντρο του άλλου λουλουδιού.',
  empty:
    'Το χνούδι της Άγια είναι καθαρό. Τρίψ’ το πρώτα στις σκονισμένες άκρες.',
  own: 'Αυτή η γύρη είναι από το ίδιο λουλούδι. Πήγαινέ τη στο άλλο.',
  grew: 'Η γύρη σου βοήθησε να μεγαλώσει ένα σποράκι. Πήγαινε τώρα λίγη γύρη προς την άλλη μεριά.',
  ready:
    'Και τα δυο λουλούδια έχουν σποράκια! Φέρε κι άλλη γύρη ή πήγαινε να δεις τους λοβούς.',
  keep: 'Κάθε λουλούδι περιμένει τρία σποράκια. Άγγιξε τις σκονισμένες άκρες κι έπειτα το άλλο λουλούδι.',
  nursery:
    'Πάτησε έναν λοβό για να τον ανοίξεις ή να τον κλείσεις. Τα σποράκια μεγάλωσαν με τις επισκέψεις σου.',
  amberDust: 'Πάρε γύρη από το χρυσό',
  roseDust: 'Πάρε γύρη από το ροζ',
  amberCentre: 'Στο χρυσό κέντρο',
  roseCentre: 'Στο ροζ κέντρο',
  show: 'Δες τους λοβούς',
  replay: 'Ξανά στα λουλούδια',
  podAmber: 'Ανοιγόκλεισε τον χρυσό λοβό',
  podRose: 'Ανοιγόκλεισε τον ροζ λοβό',
  scene:
    'Σύρε τη μέλισσα στη γύρη και στα κέντρα των λουλουδιών ή πάτησε ένα σημείο για να πάει εκεί. Τα βελάκια μετακινούν τη μέλισσα και το Enter αγγίζει το πιο κοντινό σημείο.',
};
const de: typeof en = {
  title: 'Ayas Blütengarten',
  ending: 'Zwei kleine Samenkapseln',
  home: 'Zurück zur Karte',
  start:
    'Streife mit Ayas weichem Pelz über die staubigen Spitzen einer Glockenblüte.',
  brushed:
    'Pollen klebt an Aya! Streife damit über die glatte Mitte der anderen Blüte.',
  empty: 'Ayas Pelz ist leer. Streife zuerst über die staubigen Spitzen.',
  own: 'Diese Körner kommen von derselben Blüte. Bring sie zur anderen Glocke.',
  grew: 'Dein Pollen hat einem Samen beim Wachsen geholfen. Bring etwas Pollen auf dem Rückweg mit.',
  ready:
    'Beide Blüten haben Samen! Bring noch mehr Pollen oder schau in die Kapseln.',
  keep: 'Jede Glocke wartet auf drei kleine Samen. Streife erst die staubigen Spitzen und dann die andere Blüte.',
  nursery:
    'Tippe auf eine Kapsel, um sie zu öffnen oder zu schließen. Deine Besuche haben diese Samen wachsen lassen.',
  amberDust: 'Goldene Blüte streifen',
  roseDust: 'Rosa Blüte streifen',
  amberCentre: 'Zur goldenen Mitte',
  roseCentre: 'Zur rosa Mitte',
  show: 'Samenkapseln ansehen',
  replay: 'Wieder zu den Blüten',
  podAmber: 'Goldene Kapsel auf oder zu',
  podRose: 'Rosa Kapsel auf oder zu',
  scene:
    'Zieh die Hummel über den Pollen und die klebrigen Blütenmitten, oder tippe ein Blütenteil an. Die Pfeiltasten bewegen Aya. Enter streift die nächste Stelle.',
};
export const pollenCopy = (locale: PrototypeLocale) =>
  locale === 'el-GR' ? el : locale === 'de-DE' ? de : en;
