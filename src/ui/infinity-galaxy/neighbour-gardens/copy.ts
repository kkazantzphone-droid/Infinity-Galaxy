import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    garden: 'Garden',
    corner: 'These two beds touch at just one corner. Their flowers can match.',
    title: 'Tuva’s Neighbour Gardens',
    start:
      'Choose a flower and plant a bed. Across each stone wall, plant a different flower.',
    clash: 'The striped border joins two matching flowers. Replant either bed.',
    empty: 'Some beds are still empty.',
    end: 'Visit both gardens. Look for each kind of flower with the bee.',
    home: 'Back to the map',
    again: 'Plant new gardens',
    finish: 'Open the garden gate',
    bed: 'Garden bed',
    visit: 'Find the next flower',
    star: 'Golden star',
    bell: 'Coral bell',
    daisy: 'Blue daisy',
    pearl: 'Ivory pearl',
  },
  'el-GR': {
    garden: 'Κήπος',
    corner:
      'Αυτά τα παρτέρια αγγίζονται μόνο σε μια γωνία. Εκεί χωρούν ίδια λουλούδια.',
    title: 'Τα γειτονικά παρτέρια της Τούβα',
    start:
      'Διάλεξε λουλούδι και φύτεψε ένα παρτέρι. Στην άλλη πλευρά κάθε τοίχου βάλε διαφορετικό λουλούδι.',
    clash: 'Η ριγέ γραμμή ενώνει δύο ίδια λουλούδια. Άλλαξε το ένα παρτέρι.',
    empty: 'Κάποια παρτέρια είναι ακόμη άδεια.',
    end: 'Επισκέψου τους δύο κήπους. Βρες με τη μέλισσα κάθε είδος λουλουδιού.',
    home: 'Πίσω στον χάρτη',
    again: 'Φύτεψε νέους κήπους',
    finish: 'Άνοιξε την αυλόπορτα',
    bed: 'Παρτέρι',
    visit: 'Βρες το επόμενο λουλούδι',
    star: 'Χρυσό αστέρι',
    bell: 'Κοραλλί καμπανούλα',
    daisy: 'Μπλε μαργαρίτα',
    pearl: 'Λευκό μαργαριτάρι',
  },
  'de-DE': {
    garden: 'Garten',
    corner:
      'Diese Beete berühren sich nur an einer Ecke. Dort dürfen die gleichen Blumen wachsen.',
    title: 'Tuvas Nachbargärten',
    start:
      'Wähle eine Blume und bepflanze ein Beet. Jenseits jeder Steinmauer soll eine andere Blume wachsen.',
    clash:
      'Am gestreiften Rand stehen gleiche Blumen. Bepflanze eines der Beete neu.',
    empty: 'Einige Beete sind noch leer.',
    end: 'Besuche beide Gärten. Suche mit der Biene nach jeder Blumenart.',
    home: 'Zurück zur Karte',
    again: 'Neue Gärten pflanzen',
    finish: 'Gartentor öffnen',
    bed: 'Beet',
    visit: 'Nächste Blume suchen',
    star: 'Goldstern',
    bell: 'Korallenglocke',
    daisy: 'Blaue Margerite',
    pearl: 'Weiße Perle',
  },
};
export const gardenCopy = (locale: PrototypeLocale) => words[locale];
