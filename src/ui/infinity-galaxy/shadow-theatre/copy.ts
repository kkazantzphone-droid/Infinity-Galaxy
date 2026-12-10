import type { PrototypeLocale } from '../../../presentation/localisation/locales';

const en = {
  title: 'Pip’s Shadow Theatre',
  home: 'Back to the map',
  puppets: { rabbit: 'Rabbit', leaf: 'Oak leaf', bird: 'Robin' },
  scenes: {
    rabbit: 'A rabbit peeks out of its burrow.',
    leaf: 'An oak leaf lands on its nose.',
    bird: 'A robin comes to sing to the rabbit.',
    curtain: 'Pip is ready for his curtain call.',
    applause: 'The woodland audience cheers for Pip!',
  },
  nearer: 'Move nearer',
  farther: 'Move farther',
  match: 'Set the scene',
  pull: 'Pull the cord',
  hints: {
    nearer: 'Bring the lantern closer to the puppet. Its shadow will grow.',
    farther: 'Move the lantern away from the puppet. Its shadow will shrink.',
    match: 'The shadow fits the outline. Tap the tick.',
  },
  retry: 'Try the lantern again.',
  small: 'small',
  medium: 'medium',
  large: 'large',
  sizes: (shadow: string, outline: string) =>
    `Shadow: ${shadow}. Outline: ${outline}.`,
  keyboard: 'Left and right arrows move the lantern.',
  finale: 'A bow for Pip',
};

const el: typeof en = {
  title: 'Το θέατρο σκιών του Πιπ',
  home: 'Πίσω στον χάρτη',
  puppets: {
    rabbit: 'Κουνέλι',
    leaf: 'Φύλλο βελανιδιάς',
    bird: 'Κοκκινολαίμης',
  },
  scenes: {
    rabbit: 'Ένα κουνέλι ξεπροβάλλει από τη φωλιά του.',
    leaf: 'Ένα φύλλο βελανιδιάς πέφτει στη μύτη του.',
    bird: 'Ένας κοκκινολαίμης έρχεται να του τραγουδήσει.',
    curtain: 'Ο Πιπ είναι έτοιμος να υποκλιθεί.',
    applause: 'Τα ζωάκια του δάσους χειροκροτούν τον Πιπ!',
  },
  nearer: 'Πιο κοντά',
  farther: 'Πιο μακριά',
  match: 'Έτοιμη η σκηνή',
  pull: 'Τράβηξε το σκοινί',
  hints: {
    nearer: 'Φέρε το φανάρι πιο κοντά στη φιγούρα. Η σκιά θα μεγαλώσει.',
    farther: 'Πήγαινε το φανάρι πιο μακριά από τη φιγούρα. Η σκιά θα μικρύνει.',
    match: 'Η σκιά ταιριάζει στο περίγραμμα. Πάτησε το ✓.',
  },
  retry: 'Δοκίμασε πάλι με το φανάρι.',
  small: 'μικρό μέγεθος',
  medium: 'μεσαίο μέγεθος',
  large: 'μεγάλο μέγεθος',
  sizes: (shadow, outline) => `Σκιά: ${shadow}. Περίγραμμα: ${outline}.`,
  keyboard: 'Μετακίνησε το φανάρι με το αριστερό και το δεξί βέλος.',
  finale: 'Η υπόκλιση του Πιπ',
};

const de: typeof en = {
  title: 'Pips Schattentheater',
  home: 'Zurück zur Karte',
  puppets: { rabbit: 'Kaninchen', leaf: 'Eichenblatt', bird: 'Rotkehlchen' },
  scenes: {
    rabbit: 'Ein Kaninchen schaut aus seinem Bau.',
    leaf: 'Ein Eichenblatt landet auf seiner Nase.',
    bird: 'Ein Rotkehlchen singt dem Kaninchen ein Lied.',
    curtain: 'Pip ist bereit für seine Verbeugung.',
    applause: 'Die Waldtiere klatschen für Pip!',
  },
  nearer: 'Lampe näher',
  farther: 'Lampe weiter weg',
  match: 'Szene fertig',
  pull: 'Am Seil ziehen',
  hints: {
    nearer: 'Schiebe die Lampe näher an die Figur. Ihr Schatten wird größer.',
    farther: 'Schiebe die Lampe von der Figur weg. Ihr Schatten wird kleiner.',
    match: 'Der Schatten passt in den Umriss. Tippe auf das Häkchen.',
  },
  retry: 'Versuch es noch einmal mit der Lampe.',
  small: 'klein',
  medium: 'mittelgroß',
  large: 'groß',
  sizes: (shadow, outline) => `Schatten: ${shadow}. Umriss: ${outline}.`,
  keyboard: 'Mit den Pfeiltasten nach links und rechts bewegst du die Lampe.',
  finale: 'Pip verbeugt sich',
};

const copy = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const theatreCopy = (locale: PrototypeLocale) => copy[locale];
