import type { PrototypeLocale } from './locales';

const copy = {
  'en-GB': {
    title: 'Cloudwhale Post Office',
    home: 'Back to the map',
    undo: 'Lift the last stamp',
    replay: 'Deliver the letters again',
    letters: [
      'A letter for Violet',
      'A letter for Bluebell',
      'A letter for Sunny',
    ],
    recipients: [
      'Violet, the purple whale',
      'Bluebell, the blue calf',
      'Sunny, the golden calf',
    ],
    first: 'Fill the strip with two stamps.',
    next: 'Find the piece that fits the gap.',
    retry: 'Try a different size.',
    sealed: 'Your letter can fly!',
    send: 'Send the letter',
    end: 'Three letters brought the cloudwhales home together!',
    piece: (n: number) => `Stamp covering ${n} squares`,
    strip: (filled: number, total: number) =>
      `${filled} of ${total} postage squares filled`,
  },
  'el-GR': {
    title: 'Το ταχυδρομείο των συννεφοφαλαινών',
    home: 'Πίσω στον χάρτη',
    undo: 'Βγάλε το τελευταίο γραμματόσημο',
    replay: 'Στείλε ξανά τα γράμματα',
    letters: [
      'Ένα γράμμα για τη Βιολέτα',
      'Ένα γράμμα για τον Γαλάζιο',
      'Ένα γράμμα για τη Λιακάδα',
    ],
    recipients: [
      'Η Βιολέτα, η μοβ φάλαινα',
      'Ο Γαλάζιος, το γαλάζιο φαλαινάκι',
      'Η Λιακάδα, το χρυσαφένιο φαλαινάκι',
    ],
    first: 'Γέμισε τη λωρίδα με δύο γραμματόσημα.',
    next: 'Ποιο γραμματόσημο χωράει στο κενό;',
    retry: 'Δοκίμασε άλλο μέγεθος.',
    sealed: 'Το γράμμα σου μπορεί να πετάξει!',
    send: 'Στείλε το γράμμα',
    end: 'Τρία γράμματα έφεραν ξανά κοντά τις συννεφοφάλαινες!',
    piece: (n: number) => `Γραμματόσημο που καλύπτει ${n} τετράγωνα`,
    strip: (filled: number, total: number) =>
      `Γεμάτα τετράγωνα: ${filled} από ${total}`,
  },
  'de-DE': {
    title: 'Das Wolkenwal-Postamt',
    home: 'Zurück zur Karte',
    undo: 'Letzte Briefmarke abheben',
    replay: 'Die Briefe noch einmal zustellen',
    letters: [
      'Ein Brief für Violetta',
      'Ein Brief für Bläuling',
      'Ein Brief für Sonnchen',
    ],
    recipients: [
      'Violetta, der lilafarbene Wal',
      'Bläuling, das blaue Walkalb',
      'Sonnchen, das goldene Walkalb',
    ],
    first: 'Fülle den Streifen mit zwei Briefmarken.',
    next: 'Welche Marke passt in die Lücke?',
    retry: 'Versuche eine andere Größe.',
    sealed: 'Dein Brief kann fliegen!',
    send: 'Brief abschicken',
    end: 'Drei Briefe haben die Wolkenwale wieder zusammengebracht!',
    piece: (n: number) => `Briefmarke für ${n} Felder`,
    strip: (filled: number, total: number) =>
      `${filled} von ${total} Briefmarkenfeldern belegt`,
  },
} as const;

export function cloudwhalePostCopy(locale: PrototypeLocale) {
  return copy[locale];
}
