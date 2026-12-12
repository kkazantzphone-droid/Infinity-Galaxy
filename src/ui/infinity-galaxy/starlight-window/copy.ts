import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Sorrel’s Starlight Window',
    home: 'Back to the map',
    play: 'Slide a pane into the empty space.',
    retry: 'That pane is too far away. Try the shining arrow.',
    lamp: 'Choose a lantern for the window.',
    end: 'The cottage window shines for the night travellers!',
    again: 'Make the window again',
    pieces: ['Moon', 'Sorrel', 'Berries', 'Cottage', 'Lantern', 'River'],
    lights: ['Golden sun', 'Blue moon', 'Pink blossom'],
  },
  'el-GR': {
    title: 'Το φωτεινό παράθυρο της Σόρελ',
    home: 'Πίσω στον χάρτη',
    play: 'Σύρε ένα τζαμάκι στην κενή θέση.',
    retry: 'Αυτό είναι μακριά. Δοκίμασε το φωτεινό βέλος.',
    lamp: 'Διάλεξε ένα φαναράκι για το παράθυρο.',
    end: 'Το παράθυρο φωτίζει τον δρόμο για τους νυχτερινούς ταξιδιώτες!',
    again: 'Φτιάξε ξανά το παράθυρο',
    pieces: ['Φεγγάρι', 'Σόρελ', 'Μούρα', 'Σπιτάκι', 'Φανάρι', 'Ποτάμι'],
    lights: ['Χρυσός ήλιος', 'Γαλάζιο φεγγάρι', 'Ροζ άνθος'],
  },
  'de-DE': {
    title: 'Sorrels Sternenfenster',
    home: 'Zurück zur Karte',
    play: 'Schiebe eine Scheibe in die Lücke.',
    retry: 'Diese Scheibe ist zu weit weg. Folge dem leuchtenden Pfeil.',
    lamp: 'Wähle ein Licht für das Fenster.',
    end: 'Das Fenster leuchtet den Reisenden durch die Nacht!',
    again: 'Noch ein Fenster bauen',
    pieces: ['Mond', 'Sorrel', 'Beeren', 'Häuschen', 'Laterne', 'Fluss'],
    lights: ['Goldene Sonne', 'Blauer Mond', 'Rosa Blüte'],
  },
};
export const windowCopy = (locale: PrototypeLocale) => words[locale];
