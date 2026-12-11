import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Della’s Dew Garden',
    home: 'Back to the map',
    replay: 'Grow again',
    pick: 'Pick up a vessel. Its drops travel together.',
    pour: 'Choose where to pour. Match the drops under a flower.',
    retry: 'The dew is safe. Match the drops or pour into another vessel.',
    end: 'Five drops, three flowering pots!',
    vessels: ['Rain barrel', 'Tall pitcher', 'Little cup'],
    beds: ['Daisies', 'Marigolds', 'Bluebells'],
    drops: 'drops',
  },
  'el-GR': {
    title: 'Ο δροσερός κήπος της Ντέλας',
    home: 'Πίσω στον χάρτη',
    replay: 'Ξανά από την αρχή',
    pick: 'Διάλεξε ένα δοχείο. Οι σταγόνες του ταξιδεύουν μαζί.',
    pour: 'Πού θα ρίξεις το νερό; Κοίτα τις σταγόνες κάτω από κάθε γλάστρα.',
    retry:
      'Το νερό είναι ασφαλές. Ταίριαξε τις σταγόνες ή μετάγγισε σε άλλο δοχείο.',
    end: 'Πέντε σταγόνες, τρεις ανθισμένες γλάστρες!',
    vessels: ['Βαρέλι βροχής', 'Μεγάλη κανάτα', 'Μικρή κούπα'],
    beds: ['Μαργαρίτες', 'Κατιφέδες', 'Καμπανούλες'],
    drops: 'σταγόνες',
  },
  'de-DE': {
    title: 'Dellas Taugarten',
    home: 'Zurück zur Karte',
    replay: 'Noch einmal gießen',
    pick: 'Wähle ein Gefäß. Seine Tropfen fließen zusammen.',
    pour: 'Wohin soll das Wasser? Schau auf die Tropfen unter den Blumen.',
    retry:
      'Dein Tau ist sicher. Vergleiche die Tropfen oder gieße in ein anderes Gefäß.',
    end: 'Fünf Tropfen und drei blühende Töpfe!',
    vessels: ['Regentonne', 'Großer Krug', 'Kleine Tasse'],
    beds: ['Margeriten', 'Ringelblumen', 'Glockenblumen'],
    drops: 'Tropfen',
  },
} as const;
export const dewCopy = (locale: PrototypeLocale) => words[locale];
