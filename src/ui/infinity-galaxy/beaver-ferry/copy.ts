import type { PrototypeLocale } from '../../../presentation/localisation/locales';
export const words = {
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
