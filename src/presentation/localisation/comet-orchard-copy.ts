import type {
  OrchardAction,
  OrchardStage,
} from '../../domain/infinity-galaxy/comet-orchard';
import type { PrototypeLocale } from './locales';

interface OrchardCopy {
  readonly title: string;
  readonly home: string;
  readonly undo: string;
  readonly replay: string;
  readonly tools: string;
  readonly history: string;
  readonly next: string;
  readonly actions: Record<OrchardAction, string>;
  readonly scenes: Record<OrchardStage, string>;
  readonly sproutWithSun: string;
  readonly retry: Record<OrchardAction, string>;
}

const copies: Record<PrototypeLocale, OrchardCopy> = {
  'en-GB': {
    title: 'Comet Orchard',
    home: 'Back to the map',
    undo: 'One step back',
    replay: 'Grow another',
    tools: 'Garden tools',
    history: 'Your garden story',
    next: 'Try',
    actions: {
      seed: 'Plant the seed',
      water: 'Give water',
      sun: 'Let sunlight in',
      bee: 'Invite the bee',
      pick: 'Pick the fruit',
    },
    scenes: {
      empty: 'The harbour lamp is dark. A golden seed lies beside the pot.',
      planted:
        'A shoot peeks out. It needs water and sunlight to open its flower.',
      sprout:
        'The roots drank the water. Two leaves stretch towards the light.',
      bloom: 'The flower is open. A blue bee waits to carry its pollen.',
      fruit:
        'The bee has dusted the flower. A ripe comet fruit shines on the branch.',
      harbour:
        'Your comet fruit lights the harbour lamp. The boats can find their way home!',
    },
    sproutWithSun:
      'The leaves unfurl in the sunshine. The thirsty roots still need water.',
    retry: {
      seed: 'The seed is already growing.',
      water: 'Water helps a planted seed grow.',
      sun: 'Give the seed a place to grow before opening the shutters.',
      bee: 'The bee needs an open flower.',
      pick: 'Look for a ripe fruit before you pick.',
    },
  },
  'el-GR': {
    title: 'Ο κήπος των κομητών',
    home: 'Πίσω στον χάρτη',
    undo: 'Ένα βήμα πίσω',
    replay: 'Φύτεψε ξανά',
    tools: 'Εργαλεία του κήπου',
    history: 'Η ιστορία του κήπου σου',
    next: 'Δοκίμασε',
    actions: {
      seed: 'Φύτεψε τον σπόρο',
      water: 'Πότισε το φυτό',
      sun: 'Άφησε το φως να μπει',
      bee: 'Κάλεσε τη μέλισσα',
      pick: 'Κόψε τον καρπό',
    },
    scenes: {
      empty:
        'Το φανάρι στο λιμάνι είναι σβηστό. Δίπλα στη γλάστρα βρίσκεται ένας χρυσός σπόρος.',
      planted:
        'Ξεμύτισε ένα βλασταράκι. Χρειάζεται νερό και φως για να ανθίσει.',
      sprout: 'Οι ρίζες ήπιαν νερό. Δύο φύλλα απλώνονται προς το φως.',
      bloom:
        'Το λουλούδι άνοιξε. Μια γαλάζια μέλισσα περιμένει να μαζέψει γύρη.',
      fruit:
        'Η μέλισσα σκόρπισε γύρη. Στο κλαδί λάμπει ένας ώριμος καρπός με ουρά κομήτη.',
      harbour:
        'Ο καρπός σου φώτισε το φανάρι του λιμανιού. Τα καραβάκια βρίσκουν τον δρόμο για το σπίτι!',
    },
    sproutWithSun: 'Τα φύλλα ανοίγουν στον ήλιο. Οι ρίζες διψούν ακόμα.',
    retry: {
      seed: 'Ο σπόρος μεγαλώνει ήδη.',
      water: 'Φύτεψε πρώτα τον σπόρο για να τον ποτίσεις.',
      sun: 'Φύτεψε πρώτα τον σπόρο και μετά άνοιξε τα παντζούρια.',
      bee: 'Η μέλισσα χρειάζεται ένα ανοιχτό λουλούδι.',
      pick: 'Περίμενε να φανεί ο ώριμος καρπός.',
    },
  },
  'de-DE': {
    title: 'Der Kometengarten',
    home: 'Zurück zur Karte',
    undo: 'Einen Schritt zurück',
    replay: 'Noch einmal pflanzen',
    tools: 'Gartengeräte',
    history: 'Deine Gartengeschichte',
    next: 'Versuche',
    actions: {
      seed: 'Samen einpflanzen',
      water: 'Wasser geben',
      sun: 'Sonne hereinlassen',
      bee: 'Die Biene einladen',
      pick: 'Die Frucht pflücken',
    },
    scenes: {
      empty:
        'Die Hafenlaterne ist dunkel. Neben dem Topf liegt ein goldener Samen.',
      planted:
        'Ein Keimling schaut heraus. Er braucht Wasser und Sonne, damit sich seine Blüte öffnet.',
      sprout:
        'Die Wurzeln haben Wasser getrunken. Zwei Blätter strecken sich zum Licht.',
      bloom:
        'Die Blüte ist offen. Eine blaue Biene wartet auf ihren Blütenstaub.',
      fruit:
        'Die Biene hat die Blüte bestäubt. Eine reife Kometenfrucht leuchtet am Zweig.',
      harbour:
        'Deine Kometenfrucht bringt die Hafenlaterne zum Leuchten. Die Boote finden nach Hause!',
    },
    sproutWithSun:
      'Die Blätter entfalten sich in der Sonne. Die Wurzeln sind noch durstig.',
    retry: {
      seed: 'Der Samen wächst schon.',
      water: 'Pflanze den Samen ein, bevor du ihn gießt.',
      sun: 'Pflanze zuerst den Samen ein. Dann kannst du Licht hereinlassen.',
      bee: 'Die Biene braucht eine offene Blüte.',
      pick: 'Schau erst nach einer reifen Frucht.',
    },
  },
};

export function cometOrchardCopy(locale: PrototypeLocale) {
  return copies[locale];
}
