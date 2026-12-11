import type { PrototypeLocale } from './locales';

const copy = {
  'el-GR': {
    title: 'Ο κήπος της φεγγαρόπτερας',
    play: 'Παίξε με τη φεγγαρόπτερα',
    clue: 'Το ένα φτερό καθρεφτίζει το άλλο.',
    retry: 'Κοίτα πού λάμπει το σημάδι. Δοκίμασε ξανά.',
    finished: 'Τα φτερά άνοιξαν. Ο κήπος άνθισε!',
    garden: 'Η φεγγαρόπτερα πετά πάνω από τα ολάνθιστα νυχτολούλουδα.',
    back: 'Πίσω στον χάρτη',
    replay: 'Παίξε ξανά',
    wings: 'Τα δύο φτερά',
    row: 'Σειρά',
    column: 'στήλη',
    star: 'αστέρι',
    moon: 'φεγγάρι',
    flower: 'λουλούδι',
  },
  'en-GB': {
    title: 'The Moon Moth’s Mirror Garden',
    play: 'Play with the moon moth',
    clue: 'One wing is a mirror of the other.',
    retry: 'Look where the mark glows. Try again.',
    finished: 'The wings open. The moon garden blooms!',
    garden: 'The moon moth flies above the flowering night garden.',
    back: 'Back to the map',
    replay: 'Play again',
    wings: 'The two wings',
    row: 'Row',
    column: 'column',
    star: 'star',
    moon: 'moon',
    flower: 'flower',
  },
  'de-DE': {
    title: 'Der Spiegelgarten des Mondfalters',
    play: 'Spiel mit dem Mondfalter',
    clue: 'Ein Flügel ist das Spiegelbild des anderen.',
    retry: 'Schau, wo das Zeichen leuchtet. Versuch es noch einmal.',
    finished: 'Die Flügel öffnen sich. Der Mondgarten blüht!',
    garden: 'Der Mondfalter fliegt über dem blühenden Nachtgarten.',
    back: 'Zurück zur Karte',
    replay: 'Noch einmal spielen',
    wings: 'Die beiden Flügel',
    row: 'Reihe',
    column: 'Spalte',
    star: 'Stern',
    moon: 'Mond',
    flower: 'Blume',
  },
} as const;

export function moonMothCopy(locale: PrototypeLocale) {
  return copy[locale];
}
