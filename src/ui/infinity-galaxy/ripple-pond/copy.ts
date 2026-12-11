import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Rhea’s Ripple Pond',
  ending: 'A duet on the pond',
  home: 'Back to the map',
  drop: 'Drop an acorn',
  step: 'Watch the ripple',
  sing: 'Sing together',
  replay: 'Play again',
  field:
    'Pond. Choose where the acorn splashes. Use the arrow buttons or tap the water.',
  left: 'Left',
  right: 'Right',
  up: 'Up',
  down: 'Down',
  start: 'Drop an acorn beside a frog. Which way will its lily pad float?',
  wave: 'Watch the ring reach each lily pad.',
  aim: 'Bring the frogs to the bells or the lanterns. Tap the water behind a frog.',
  apart:
    'They drifted apart. Try dropping an acorn on the other side of a frog.',
  ready: 'The frogs have found each other. Let them sing!',
  bells: 'The frogs sing among the bluebells.',
  lanterns: 'The frogs sing under the golden lanterns.',
};
const el: typeof en = {
  title: 'Η λιμνούλα της Ρέας',
  ending: 'Δυο φωνές στη λιμνούλα',
  home: 'Πίσω στον χάρτη',
  drop: 'Ρίξε βελανίδι',
  step: 'Δες το κύμα',
  sing: 'Πάμε για τραγούδι',
  replay: 'Παίξε ξανά',
  field:
    'Λιμνούλα. Διάλεξε πού θα πέσει το βελανίδι. Πάτησε το νερό ή τα βελάκια.',
  left: 'Αριστερά',
  right: 'Δεξιά',
  up: 'Πάνω',
  down: 'Κάτω',
  start: 'Ρίξε ένα βελανίδι δίπλα στο βατραχάκι. Πού θα πάει το νούφαρό του;',
  wave: 'Δες το κυματάκι να φτάνει σε κάθε νούφαρο.',
  aim: 'Μαζί στις καμπανούλες ή στα φαναράκια! Πάτησε το νερό πίσω από ένα βατραχάκι.',
  apart: 'Απομακρύνθηκαν! Ρίξε το βελανίδι από την άλλη πλευρά.',
  ready: 'Τα βατραχάκια είναι πάλι μαζί. Ώρα για τραγούδι!',
  bells: 'Τα βατραχάκια τραγουδούν στις μπλε καμπανούλες.',
  lanterns: 'Τα βατραχάκια τραγουδούν κάτω από τα χρυσαφιά φαναράκια.',
};
const de: typeof en = {
  title: 'Rheas Wellenteich',
  ending: 'Zwei Frösche singen',
  home: 'Zurück zur Karte',
  drop: 'Eichel fallen lassen',
  step: 'Welle weiter',
  sing: 'Zusammen singen',
  replay: 'Noch einmal',
  field:
    'Teich. Tippe auf das Wasser oder nimm die Pfeile, um die Eichel zu bewegen.',
  left: 'Links',
  right: 'Rechts',
  up: 'Hoch',
  down: 'Runter',
  start:
    'Lass eine Eichel neben einen Frosch fallen. Wohin treibt sein Seerosenblatt?',
  wave: 'Schau, wie der Ring jedes Blatt erreicht.',
  aim: 'Bring beide zu den Blumen oder Laternen. Tippe hinter einen Frosch.',
  apart:
    'Jetzt treiben sie auseinander. Lass die Eichel auf der anderen Seite eines Frosches fallen.',
  ready: 'Die Frösche sind zusammen. Jetzt können sie singen!',
  bells: 'Die Frösche singen bei den blauen Glockenblumen.',
  lanterns: 'Die Frösche singen unter den goldenen Laternen.',
};
export const rippleCopy = (locale: PrototypeLocale) =>
  locale === 'de-DE' ? de : locale === 'el-GR' ? el : en;
