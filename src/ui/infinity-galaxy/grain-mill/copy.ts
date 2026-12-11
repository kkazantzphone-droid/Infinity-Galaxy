import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Thea’s Little Grain Mill',
    home: 'Back to the map',
    scene:
      'Turn the wooden handle. Slide the brass lever to change the gap between the stones.',
    turn: 'Turn the stone',
    wide: 'Wide gap',
    crack: 'Little gap',
    fine: 'Tiny gap',
    gold: 'Golden grain',
    red: 'Red grain',
    refeed: 'Mill this again',
    robin: 'For the robin',
    baker: 'For the baker',
    supper: 'Take the bowls',
    replay: 'Mill again',
    start: 'Turn the wooden handle. What will come out?',
    loaded: 'A fresh grain! Pick a gap and turn the stone.',
    turning: 'The grain is travelling between the stones. Keep turning!',
    gap: 'Watch the space between the stones. Turn the handle to try it.',
    whole: 'A whole grain! Close the gap and send it through again.',
    cracked:
      'These crunchy pieces are just right for the robin. Grind them again for flour.',
    powder: 'Soft flour! The little baker is ready.',
    between:
      'These bits are a little too small for the bird. Mill them into flour.',
    again: 'The same pieces are back inside. Choose a gap and turn.',
    fineBird:
      'The robin wants crunchy pieces. Take a fresh grain and leave a little gap.',
    one: 'One bowl is ready! Choose a grain for the other friend.',
    both: 'Both bowls are ready. Carry them to breakfast!',
    ending:
      'Your robin has crunchy grains and your baker has flour. Tap a bowl for a closer look.',
  },
  'el-GR': {
    title: 'Ο μικρός μύλος της Θέας',
    home: 'Πίσω στον χάρτη',
    scene:
      'Γύρισε το ξύλινο χερούλι. Κούνησε τον μοχλό για να αλλάξεις το άνοιγμα ανάμεσα στις πέτρες.',
    turn: 'Γύρισε',
    wide: 'Μεγάλο άνοιγμα',
    crack: 'Μικρό άνοιγμα',
    fine: 'Πολύ μικρό',
    gold: 'Χρυσό στάρι',
    red: 'Κόκκινο στάρι',
    refeed: 'Άλεσε ξανά',
    robin: 'Για το πουλί',
    baker: 'Για τον φούρναρη',
    supper: 'Πάμε τα μπολ',
    replay: 'Πάλι στον μύλο',
    start: 'Γύρισε το ξύλινο χερούλι. Τι θα βγει από τον μύλο;',
    loaded: 'Καινούριος σπόρος! Διάλεξε άνοιγμα και γύρισε το χερούλι.',
    turning: 'Το στάρι περνά ανάμεσα στις πέτρες. Συνέχισε!',
    gap: 'Κοίτα το άνοιγμα ανάμεσα στις πέτρες. Γύρισε το χερούλι!',
    whole: 'Βγήκε ολόκληρο! Μίκρυνε το άνοιγμα και ξαναβάλε το στάρι.',
    cracked:
      'Τραγανά κομματάκια για το πουλί! Αν τα ξαναλέσεις, θα γίνουν αλεύρι.',
    powder: 'Απαλό αλεύρι! Ο φούρναρης το περιμένει.',
    between: 'Πολύ μικρά κομματάκια για το πουλί. Άλεσέ τα κι άλλο για αλεύρι.',
    again: 'Τα ίδια κομματάκια είναι πάλι μέσα. Διάλεξε άνοιγμα και γύρισε.',
    fineBird:
      'Το πουλί θέλει κομματάκια. Βάλε καινούριο στάρι και άφησε μικρό άνοιγμα.',
    one: 'Το ένα μπολ γέμισε! Διάλεξε στάρι για το άλλο.',
    both: 'Έτοιμα τα δύο μπολ! Πάμε για πρωινό!',
    ending:
      'Κομματάκια για το πουλί, αλεύρι για τον φούρναρη! Άγγιξε ένα μπολ για να το δεις από κοντά.',
  },
  'de-DE': {
    title: 'Theas kleine Kornmühle',
    home: 'Zurück zur Karte',
    scene:
      'Dreh den Holzgriff. Verschiebe den Messinghebel und ändere den Spalt zwischen den Steinen.',
    turn: 'Stein drehen',
    wide: 'Weit offen',
    crack: 'Kleiner Spalt',
    fine: 'Ganz eng',
    gold: 'Goldenes Korn',
    red: 'Rotes Korn',
    refeed: 'Noch mal mahlen',
    robin: 'Für den Vogel',
    baker: 'Für den Bäcker',
    supper: 'Schalen bringen',
    replay: 'Noch mal mahlen',
    start: 'Dreh den Holzgriff. Was kommt aus der Mühle?',
    loaded: 'Ein neues Korn! Wähle einen Spalt und dreh den Griff.',
    turning: 'Das Korn wandert zwischen den Steinen. Dreh weiter!',
    gap: 'Schau auf den Spalt zwischen den Steinen. Probier den Griff aus!',
    whole: 'Ein ganzes Korn! Mach den Spalt kleiner und mahle es noch einmal.',
    cracked:
      'Knusprige Stückchen für das Rotkehlchen! Noch feiner gemahlen wird daraus Mehl.',
    powder: 'Feines Mehl! Der kleine Bäcker wartet schon.',
    between:
      'Zu fein für den Vogel. Mahle die Stückchen noch einmal für den Bäcker.',
    again: 'Die gleichen Stückchen sind wieder drin. Wähle den Spalt und dreh.',
    fineBird:
      'Der Vogel mag Stückchen. Nimm frisches Korn und lass einen kleinen Spalt.',
    one: 'Eine Schale ist fertig. Wähle Korn für den anderen Freund!',
    both: 'Beide Schalen sind fertig. Auf zum Frühstück!',
    ending:
      'Körner für den Vogel, Mehl für den Bäcker. Tippe auf eine Schale und schau genau hin!',
  },
} as const;
export const millCopy = (locale: PrototypeLocale) => words[locale];
