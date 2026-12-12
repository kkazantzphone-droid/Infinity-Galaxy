import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Gwen’s Parade Ticket Press',
    intro:
      'Push the lever until a tooth clicks. Bring it back to stamp a picture.',
    more: 'Feed a different picture for the second ticket.',
    home: 'Back to the map',
    again: 'Print new tickets',
    lever: 'Feed lever',
    push: 'Push the lever',
    back: 'Return the lever',
    stamp: 'Stamp a ticket',
    miss: 'Bring the lever home with a new picture inside the window.',
    end: 'Your parade tickets! Turn each over to see its seal.',
    flip: 'Turn the ticket over',
    pictures: ['star', 'crescent moon', 'flower', 'sun'],
  },
  'el-GR': {
    title: 'Τα εισιτήρια της Γκουέν',
    intro:
      'Σπρώξε τον μοχλό ώσπου να πιάσει ένα δόντι. Φέρε τον πίσω και σφράγισε μια εικόνα.',
    more: 'Φέρε μια άλλη εικόνα για το δεύτερο εισιτήριο.',
    home: 'Πίσω στον χάρτη',
    again: 'Τύπωσε νέα εισιτήρια',
    lever: 'Μοχλός τροφοδοσίας',
    push: 'Σπρώξε τον μοχλό',
    back: 'Φέρε πίσω τον μοχλό',
    stamp: 'Σφράγισε ένα εισιτήριο',
    miss: 'Φέρε τον μοχλό πίσω με μια καινούρια εικόνα στο παράθυρο.',
    end: 'Τα εισιτήριά σου! Γύρισε το καθένα για να δεις τη σφραγίδα.',
    flip: 'Γύρισε το εισιτήριο',
    pictures: ['αστέρι', 'μισοφέγγαρο', 'λουλούδι', 'ήλιος'],
  },
  'de-DE': {
    title: 'Gwens Fahrkartendruckerei',
    intro:
      'Schiebe den Hebel, bis ein Zahn einrastet. Hole ihn zurück und stemple ein Bild.',
    more: 'Schiebe für die zweite Karte ein anderes Bild ins Fenster.',
    home: 'Zurück zur Karte',
    again: 'Neue Karten drucken',
    lever: 'Vorschubhebel',
    push: 'Hebel vorschieben',
    back: 'Hebel zurückholen',
    stamp: 'Karte stempeln',
    miss: 'Hole den Hebel zurück, wenn ein neues Bild im Fenster ist.',
    end: 'Deine Fahrkarten! Drehe jede um und entdecke ihren Stempel.',
    flip: 'Fahrkarte umdrehen',
    pictures: ['Stern', 'Mondsichel', 'Blume', 'Sonne'],
  },
};
export const ticketCopy = (locale: PrototypeLocale) => words[locale];
