import type { PrototypeLocale } from '../../../presentation/localisation/locales';

const words = {
  'en-GB': {
    title: 'Hedgehog’s Floating Bookshop',
    scene: 'A boat full of books, two wooden gates and a village landing.',
    home: 'Back to the harbour',
    replay: 'Play again',
    low: 'Lower gate',
    high: 'Upper gate',
    lower: 'Let water out',
    raise: 'Let water in',
    sail: 'Sail on',
    open: 'Open',
    close: 'Close',
    introduction:
      'The village is waiting for its books. Let a little water out first.',
    matchLow: 'Make the middle water meet the boat’s water.',
    matchHigh: 'Bring the boat up to the village water.',
    openLow: 'The water meets! Open the lower gate.',
    openHigh: 'The water meets! Open the upper gate.',
    shut: 'Close the open gate to hold the water.',
    through: 'The way is clear. Sail through!',
    retry: 'Try the tool with the little star.',
    ending: 'The books have arrived! Hedgehog opens the floating bookshop.',
  },
  'el-GR': {
    title: 'Το πλωτό βιβλιοπωλείο του Σκαντζόχοιρου',
    scene:
      'Μια βάρκα γεμάτη βιβλία, δύο ξύλινες πύλες και μια αποβάθρα στο χωριό.',
    home: 'Πίσω στο λιμάνι',
    replay: 'Παίξε ξανά',
    low: 'Κάτω πύλη',
    high: 'Πάνω πύλη',
    lower: 'Άδειασε νερό',
    raise: 'Πρόσθεσε νερό',
    sail: 'Προχώρα',
    open: 'Άνοιξε',
    close: 'Κλείσε',
    introduction:
      'Το χωριό περιμένει τα βιβλία του. Άφησε πρώτα λίγο νερό να φύγει.',
    matchLow: 'Κατέβασε το νερό στη μέση ώσπου να φτάσει στο ύψος της βάρκας.',
    matchHigh: 'Ανέβασε τη βάρκα στο ύψος της αποβάθρας του χωριού.',
    openLow: 'Το νερό είναι στο ίδιο ύψος! Άνοιξε την κάτω πύλη.',
    openHigh: 'Το νερό είναι στο ίδιο ύψος! Άνοιξε την πάνω πύλη.',
    shut: 'Κλείσε την ανοιχτή πύλη για να κρατήσεις το νερό.',
    through: 'Ο δρόμος άνοιξε. Πέρνα με τη βάρκα!',
    retry: 'Δοκίμασε το εργαλείο με το αστεράκι.',
    ending: 'Τα βιβλία έφτασαν! Ο Σκαντζόχοιρος ανοίγει το πλωτό βιβλιοπωλείο.',
  },
  'de-DE': {
    title: 'Igels schwimmende Buchhandlung',
    scene: 'Ein Boot voller Bücher, zwei Holztore und ein Anleger beim Dorf.',
    home: 'Zurück zum Hafen',
    replay: 'Noch einmal spielen',
    low: 'Unteres Tor',
    high: 'Oberes Tor',
    lower: 'Wasser ablassen',
    raise: 'Wasser einlassen',
    sail: 'Weiterfahren',
    open: 'Öffnen',
    close: 'Schließen',
    introduction:
      'Das Dorf wartet auf seine Bücher. Lass zuerst ein wenig Wasser ab.',
    matchLow: 'Senke das Wasser in der Mitte bis zum Wasserstand beim Boot.',
    matchHigh: 'Hebe das Boot bis zum Wasserstand beim Dorf.',
    openLow: 'Gleiche Höhe! Öffne das untere Tor.',
    openHigh: 'Gleiche Höhe! Öffne das obere Tor.',
    shut: 'Schließe das offene Tor, um das Wasser zu halten.',
    through: 'Der Weg ist frei. Fahr hindurch!',
    retry: 'Probiere das Werkzeug mit dem kleinen Stern.',
    ending: 'Die Bücher sind da! Igel öffnet seine schwimmende Buchhandlung.',
  },
} as const;

export function canalCopy(locale: PrototypeLocale) {
  return words[locale];
}
