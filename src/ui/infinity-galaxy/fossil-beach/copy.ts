import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Bramble’s Fossil Beach',
  ending: 'A shore long ago',
  home: 'Back to the map',
  replay: 'Play again',
  brush: 'Brush',
  shore: 'Visit the ancient shore',
  ammonite: 'Spiral shell',
  fern: 'Fern leaf',
  left: 'Move left',
  up: 'Move up',
  down: 'Move down',
  right: 'Move right',
  board:
    'Fossil slab. There is sand on the left and right. Tap or drag to brush. Use arrows to move, Space or Enter to dab, or hold Space and move to sweep.',
  start: 'Sweep the sand off the stones with Bramble’s brush.',
  digging: 'Brush a fresh patch of sand. What is hiding underneath?',
  miss: 'This spot is already bare. Try the sandy part of a stone.',
  shellFound: 'A curled shell! An ammonite once lived inside it.',
  fernFound: 'A fern leaf! Even its little leaflets left a print.',
  ready: 'Both fossils are clear! Let’s visit their shore long ago.',
  ancient:
    'The ammonite swims past green ferns. This is how Bramble’s beach once looked!',
};
const el: typeof en = {
  title: 'Ο Μπραμπλ ψάχνει απολιθώματα',
  ending: 'Μια ακτή πριν από πολύ καιρό',
  home: 'Πίσω στον χάρτη',
  replay: 'Παίξε ξανά',
  brush: 'Βούρτσισε',
  shore: 'Στην αρχαία ακτή',
  ammonite: 'Κουλουριαστό κέλυφος',
  fern: 'Φύλλο φτέρης',
  left: 'Πήγαινε αριστερά',
  up: 'Πήγαινε πάνω',
  down: 'Πήγαινε κάτω',
  right: 'Πήγαινε δεξιά',
  board:
    'Πέτρα με απολιθώματα. Έχει άμμο αριστερά και δεξιά. Άγγιξε ή σύρε για να βουρτσίσεις. Μετακινήσου με τα βελάκια. Πάτα διάστημα ή Enter για μια βουρτσιά ή κράτα πατημένο το διάστημα καθώς κινείσαι.',
  start: 'Διώξε την άμμο από τις πέτρες με το πινέλο του Μπραμπλ.',
  digging: 'Βούρτσισε λίγη ακόμη άμμο. Τι να κρύβεται από κάτω;',
  miss: 'Εδώ δεν έχει πια άμμο. Δοκίμασε εκεί που η πέτρα είναι σκεπασμένη.',
  shellFound: 'Ένα κουλουριαστό κέλυφος! Κάποτε μέσα του ζούσε ένας αμμωνίτης.',
  fernFound: 'Μια φτέρη! Φαίνονται ακόμη και τα μικρά της φυλλαράκια.',
  ready:
    'Βρήκες και τα δύο! Πάμε να δούμε πώς ήταν η ακτή πριν από πολύ καιρό.',
  ancient:
    'Ο αμμωνίτης κολυμπά δίπλα στις πράσινες φτέρες. Έτσι ήταν κάποτε η ακτή του Μπραμπλ!',
};
const de: typeof en = {
  title: 'Brambles Fossilienstrand',
  ending: 'Eine Küste vor langer Zeit',
  home: 'Zurück zur Karte',
  replay: 'Noch einmal',
  brush: 'Pinseln',
  shore: 'Zur Küste von damals',
  ammonite: 'Spiralige Schale',
  fern: 'Farnblatt',
  left: 'Nach links',
  up: 'Nach oben',
  down: 'Nach unten',
  right: 'Nach rechts',
  board:
    'Fossilplatte. Links und rechts liegt Sand. Tippe oder streiche darüber. Die Pfeiltasten bewegen den Pinsel. Leertaste oder Enter tupft. Halte die Leertaste und bewege den Pinsel zum Wischen.',
  start: 'Feg mit Brambles Pinsel den Sand von den Steinen.',
  digging: 'Pinsel noch etwas Sand weg. Was versteckt sich darunter?',
  miss: 'Hier ist der Stein schon frei. Versuch es auf dem Sand.',
  shellFound: 'Eine aufgerollte Schale! Darin lebte einmal ein Ammonit.',
  fernFound: 'Ein Farnblatt! Sogar seine kleinen Blättchen sind zu sehen.',
  ready: 'Beide Fossilien sind frei! Komm mit an die Küste von damals.',
  ancient:
    'Der Ammonit schwimmt an grünen Farnen vorbei. So sah Brambles Strand einmal aus!',
};
const translations = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const fossilCopy = (locale: PrototypeLocale) => translations[locale];
