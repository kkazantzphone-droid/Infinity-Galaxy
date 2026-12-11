import type { PrototypeLocale } from '../../../presentation/localisation/locales';

const en = {
  title: 'Rowan’s Pinecone Alley',
  ending: 'The woodland fair is open!',
  home: 'Back to the map',
  replay: 'Play again',
  lane: 'Aim on the lane. Use the left and right arrows to aim and Space to roll.',
  left: 'Aim left',
  right: 'Aim right',
  roll: 'Roll',
  bell: 'Ring the bell',
  start: 'Tap the lane to aim, then roll the chestnut.',
  aim: 'Follow the dotted line. Roll when you’re ready!',
  rolling: 'The chestnut is rolling…',
  hit: 'Down it goes! Aim for a cone that’s still standing.',
  several: 'Two in one roll! Aim for another cone.',
  miss: 'The chestnut rolled past. Try pointing it at a standing cone.',
  ready: 'All five cones are down! Ring the bell to open the fair.',
  fair: 'Rowan rings the bell. The woodland fair is open!',
  remaining: (n: number) =>
    n === 1 ? 'One cone standing.' : `${n} cones standing.`,
  bearing: (n: number) => `Aim ${n} percent from the left.`,
};
const el: typeof en = {
  title: 'Τα κουκουνάρια του Ρόουαν',
  ending: 'Άνοιξε το πανηγύρι!',
  home: 'Πίσω στον χάρτη',
  replay: 'Παίξε ξανά',
  lane: 'Σημάδεψε στον ξύλινο διάδρομο. Με τα βέλη στρίβεις και με το διάστημα κυλάς το κάστανο.',
  left: 'Στρίψε αριστερά',
  right: 'Στρίψε δεξιά',
  roll: 'Κύλησε',
  bell: 'Χτύπα το καμπανάκι',
  start: 'Άγγιξε τον διάδρομο για να σημαδέψεις. Μετά κύλησε το κάστανο.',
  aim: 'Κοίτα τη γραμμούλα με τις τελείες. Έτοιμο; Κύλησε το κάστανο!',
  rolling: 'Το κάστανο κυλάει…',
  hit: 'Έπεσε! Σημάδεψε ένα κουκουνάρι που στέκεται ακόμα.',
  several: 'Δύο με μία! Σημάδεψε κι άλλο κουκουνάρι.',
  miss: 'Το κάστανο πέρασε δίπλα. Σημάδεψε ένα όρθιο κουκουνάρι και ξαναδοκίμασε.',
  ready: 'Έπεσαν και τα πέντε! Χτύπα το καμπανάκι να ανοίξει το πανηγύρι.',
  fair: 'Ο Ρόουαν χτυπά το καμπανάκι. Το πανηγύρι του δάσους άνοιξε!',
  remaining: (n) =>
    n === 1
      ? 'Ένα κουκουνάρι στέκεται ακόμα.'
      : `Μένουν ${n} όρθια κουκουνάρια.`,
  bearing: (n) => `Στόχος στο ${n} τοις εκατό από αριστερά.`,
};
const de: typeof en = {
  title: 'Rowans Zapfenkegeln',
  ending: 'Das Waldfest beginnt!',
  home: 'Zurück zur Karte',
  replay: 'Noch einmal',
  lane: 'Auf der Bahn zielen. Mit den Pfeiltasten zielst du, mit der Leertaste rollst du die Kastanie.',
  left: 'Nach links zielen',
  right: 'Nach rechts zielen',
  roll: 'Rollen',
  bell: 'Glocke läuten',
  start: 'Tippe zum Zielen auf die Bahn. Dann lass die Kastanie rollen.',
  aim: 'Schau auf die gepunktete Linie. Bist du bereit? Dann los!',
  rolling: 'Die Kastanie rollt…',
  hit: 'Der Zapfen ist umgekippt! Ziele auf einen, der noch steht.',
  several: 'Zwei auf einmal! Ziele auf den nächsten Zapfen.',
  miss: 'Die Kastanie ist vorbeigerollt. Ziele noch einmal auf einen Zapfen.',
  ready: 'Alle fünf Zapfen liegen! Läute die Glocke für das Waldfest.',
  fair: 'Rowan läutet die Glocke. Das Waldfest ist eröffnet!',
  remaining: (n) =>
    n === 1 ? 'Ein Zapfen steht noch.' : `Noch ${n} Zapfen stehen.`,
  bearing: (n) => `Ziel bei ${n} Prozent von links.`,
};
const copies = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const pineconeCopy = (locale: PrototypeLocale) => copies[locale];
