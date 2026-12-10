import type { PrototypeLocale } from '../../../presentation/localisation/locales';

const en = {
  title: 'Firefly Bell Choir',
  map: 'Back to the map',
  replay: 'Show the tune again',
  soundOn: 'Turn on the bell sounds',
  soundOff: 'Turn off the bell sounds',
  noSound: 'Bell sounds unavailable',
  bells: { star: 'Star bell', moon: 'Moon bell', leaf: 'Leaf bell' },
  listen: 'Watch the conductor’s tune.',
  echo: 'Your turn. Ring the matching bell.',
  retry: 'Try the bell in the glowing circle.',
  score: 'The tune, from left to right',
  lamps: (n: number) => `${n} of 3 lanterns awake`,
  ending: 'All three lanterns are awake!',
  bow: 'The firefly bows. Your bells have lit the whole stage.',
};

const el: typeof en = {
  title: 'Οι καμπανούλες της πυγολαμπίδας',
  map: 'Πίσω στον χάρτη',
  replay: 'Δείξε μου ξανά τη μελωδία',
  soundOn: 'Άνοιξε τον ήχο από τις καμπανούλες',
  soundOff: 'Κλείσε τον ήχο από τις καμπανούλες',
  noSound: 'Ο ήχος δεν είναι διαθέσιμος',
  bells: {
    star: 'Καμπάνα με αστέρι',
    moon: 'Καμπάνα με φεγγάρι',
    leaf: 'Καμπάνα με φύλλο',
  },
  listen: 'Κοίτα τη μελωδία που δείχνει η πυγολαμπίδα.',
  echo: 'Σειρά σου! Χτύπα την καμπανούλα με το ίδιο σχήμα.',
  retry: 'Δοκίμασε την καμπανούλα μέσα στον φωτεινό κύκλο.',
  score: 'Η μελωδία, από αριστερά προς τα δεξιά',
  lamps: (n) => `Αναμμένα φαναράκια: ${n} από 3`,
  ending: 'Άναψαν και τα τρία φαναράκια!',
  bow: 'Η πυγολαμπίδα υποκλίνεται. Με τις καμπανούλες σου φώτισες όλη τη σκηνή.',
};

const de: typeof en = {
  title: 'Der Glöckchenchor des Glühwürmchens',
  map: 'Zurück zur Karte',
  replay: 'Melodie noch einmal zeigen',
  soundOn: 'Glockentöne einschalten',
  soundOff: 'Glockentöne ausschalten',
  noSound: 'Glockentöne sind nicht verfügbar',
  bells: { star: 'Sternenglocke', moon: 'Mondglocke', leaf: 'Blattglocke' },
  listen: 'Schau zu, welche Melodie das Glühwürmchen zeigt.',
  echo: 'Jetzt bist du dran. Läute die Glocke mit demselben Zeichen.',
  retry: 'Probier die Glocke im leuchtenden Kreis.',
  score: 'Die Melodie von links nach rechts',
  lamps: (n) => `${n} von 3 Laternen leuchten`,
  ending: 'Alle drei Laternen leuchten!',
  bow: 'Das Glühwürmchen verbeugt sich. Deine Glocken haben die ganze Bühne erhellt.',
};

const copy = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const choirCopy = (locale: PrototypeLocale) => copy[locale];
