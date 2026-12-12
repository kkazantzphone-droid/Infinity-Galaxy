import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Asta’s Firefly Counter',
    start:
      'Choose a swarm. Turn the wheel once for each light, then keep your pond.',
    miss: 'Compare the loose lights and the lights inside each lantern. Turn forwards or back.',
    end: 'Open the lanterns to see all the lights you counted.',
    home: 'Back to the map',
    again: 'Count another night',
    left: 'Turn back one notch',
    right: 'Turn forward one notch',
    keep: 'Keep this pond',
    open: 'Open or close the lanterns',
    choose: 'Choose this swarm',
  },
  'el-GR': {
    title: 'Ο μετρητής πυγολαμπίδων της Άστα',
    start:
      'Διάλεξε ένα σμήνος. Γύρισε τον τροχό μία θέση για κάθε φωτάκι και κράτησε τη λιμνούλα σου.',
    miss: 'Μέτρα τα ελεύθερα φωτάκια και όσα είναι στα φανάρια. Γύρισε μπροστά ή πίσω.',
    end: 'Άνοιξε τα φανάρια για να δεις όλα τα φωτάκια που μέτρησες.',
    home: 'Πίσω στον χάρτη',
    again: 'Μέτρησε ξανά',
    left: 'Μία θέση πίσω',
    right: 'Μία θέση μπροστά',
    keep: 'Κράτησε τη λιμνούλα',
    open: 'Άνοιξε ή κλείσε τα φανάρια',
    choose: 'Διάλεξε αυτό το σμήνος',
  },
  'de-DE': {
    title: 'Astas Glühwürmchenzähler',
    start:
      'Wähle einen Schwarm. Drehe das Rad für jedes Licht eine Kerbe weiter und bewahre deinen Teich auf.',
    miss: 'Zähle die freien Lichter und die Lichter in jeder Laterne. Drehe vor oder zurück.',
    end: 'Öffne die Laternen und entdecke alle gezählten Lichter.',
    home: 'Zurück zur Karte',
    again: 'Noch eine Nacht zählen',
    left: 'Eine Kerbe zurück',
    right: 'Eine Kerbe weiter',
    keep: 'Teich aufbewahren',
    open: 'Laternen öffnen oder schließen',
    choose: 'Diesen Schwarm wählen',
  },
};
export const counterCopy = (locale: PrototypeLocale) => words[locale];
