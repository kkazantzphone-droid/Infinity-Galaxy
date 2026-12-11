import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Mina’s Crumb Trail',
    home: 'Back to the map',
    scene:
      'Rub mint or wipe dew along a path. Left and right choose a path. Enter rubs it.',
    mint: 'Mint leaf',
    dew: 'Dew sponge',
    prev: 'Previous path',
    next: 'Next path',
    brush: 'Rub the path',
    wipe: 'Wipe the path',
    walk: 'Send an ant',
    step: 'Take a step',
    feast: 'Picnic time',
    replay: 'Play again',
    berry: 'Berry crumb',
    oat: 'Oat crumb',
    start:
      'Rub the mint leaf along a path. At a fork, the ant follows the stronger smell.',
    edit: 'The little dots show where the mint smells strongest.',
    wiped: 'The dew washed away the smell. Try mint on another path.',
    walking: 'Watch the antennae at each fork. Which way will they turn?',
    carrying:
      'A crumb! Follow the ant home. It leaves more scent along the way.',
    miss: 'An empty path! Wipe its smell with the dew sponge, then rub a fresh path.',
    known:
      'That crumb is already home. Wipe the last fork and lead the ant to the other one.',
    one: 'One crumb for the picnic! Try a path to the other crumb.',
    both: 'Both crumbs are home. Take your trails to the picnic!',
    ending: 'Choose a crumb to see your ant walk its own trail again.',
  },
  'el-GR': {
    title: 'Η Μίνα στα μονοπάτια με τα ψίχουλα',
    home: 'Πίσω στον χάρτη',
    scene:
      'Τρίψε το φύλλο ή σκούπισε με το σφουγγάρι. Τα βελάκια διαλέγουν μονοπάτι. Πάτησε Enter για να το τρίψεις.',
    mint: 'Φύλλο μέντας',
    dew: 'Υγρό σφουγγάρι',
    prev: 'Προηγούμενο μονοπάτι',
    next: 'Επόμενο μονοπάτι',
    brush: 'Τρίψε το μονοπάτι',
    wipe: 'Σκούπισε το μονοπάτι',
    walk: 'Πάμε, μυρμήγκι!',
    step: 'Ένα βήμα',
    feast: 'Ώρα για πικνίκ',
    replay: 'Παίξε ξανά',
    berry: 'Ψίχουλο με μούρο',
    oat: 'Ψίχουλο βρόμης',
    start:
      'Τρίψε τη μέντα στο μονοπάτι. Στις διχάλες το μυρμήγκι ακολουθεί την πιο δυνατή μυρωδιά.',
    edit: 'Οι φωτεινές τελίτσες δείχνουν πού μυρίζει πιο πολύ η μέντα.',
    wiped: 'Το σφουγγάρι έσβησε τη μυρωδιά. Τρίψε μέντα σε άλλο μονοπάτι.',
    walking: 'Κοίτα τις κεραίες στη διχάλα! Πού θα στρίψει;',
    carrying:
      'Ένα ψίχουλο! Στον γυρισμό το μυρμήγκι αφήνει πιο δυνατή μυρωδιά.',
    miss: 'Εδώ δεν έχει ψίχουλο! Σκούπισε το μονοπάτι με το σφουγγάρι και τρίψε μέντα σε άλλο.',
    known:
      'Αυτό το ψίχουλο είναι ήδη στο σπίτι. Άλλαξε τη μυρωδιά στην τελευταία διχάλα.',
    one: 'Ένα ψίχουλο για το πικνίκ! Βρες μονοπάτι για το άλλο.',
    both: 'Έφτασαν και τα δύο ψίχουλα. Πάμε για πικνίκ!',
    ending: 'Διάλεξε ένα ψίχουλο για να ξαναδείς τη δική σου διαδρομή.',
  },
  'de-DE': {
    title: 'Minas Krümelpfade',
    home: 'Zurück zur Karte',
    scene:
      'Reibe Minze auf den Weg oder wische ihn mit dem Schwamm. Die Pfeiltasten wählen den Weg. Mit Enter reibst du.',
    mint: 'Minzblatt',
    dew: 'Tauschwamm',
    prev: 'Voriger Weg',
    next: 'Nächster Weg',
    brush: 'Weg einreiben',
    wipe: 'Weg abwischen',
    walk: 'Ameise los!',
    step: 'Ein Schritt',
    feast: 'Zum Picknick',
    replay: 'Noch einmal',
    berry: 'Beerenkrümel',
    oat: 'Haferkrümel',
    start:
      'Reibe Minze auf einen Weg. An der Gabel folgt die Ameise dem stärkeren Duft.',
    edit: 'Die hellen Punkte zeigen, wo die Minze stark duftet.',
    wiped:
      'Der Tau hat den Duft abgewaschen. Reibe Minze auf einen anderen Weg.',
    walking: 'Schau an der Gabel auf die Fühler. Wohin geht die Ameise?',
    carrying: 'Ein Krümel! Auf dem Heimweg verstärkt die Ameise ihre Duftspur.',
    miss: 'Hier fehlt ein Krümel! Wische den Duft mit dem Schwamm ab und bedufte einen anderen Weg.',
    known:
      'Dieser Krümel ist schon zu Hause. Wische an der letzten Gabel und zeige den anderen Weg.',
    one: 'Ein Krümel fürs Picknick! Finde einen Weg zum anderen.',
    both: 'Beide Krümel sind zu Hause. Auf zum Picknick!',
    ending:
      'Wähle einen Krümel. Die Ameise läuft deinen eigenen Weg noch einmal.',
  },
} as const;
export const crumbCopy = (locale: PrototypeLocale) => words[locale];
