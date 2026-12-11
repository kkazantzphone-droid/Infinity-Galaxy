import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Luma’s Star Mobile',
    move: 'Move the moon and stars until the beam hangs level.',
    moon: 'Moon hook',
    star: 'Star hook',
    hang: 'Hang in the nursery',
    tilt: 'Still tipping! Move the lower charm closer to the middle.',
    end: 'Both constellations shine over the nest.',
    home: 'Back to the map',
    again: 'Build another mobile',
  },
  'el-GR': {
    title: 'Τα κρεμαστά αστέρια της Λούμα',
    move: 'Μετακίνησε το φεγγάρι και τα αστέρια ώσπου να ισιώσει η βέργα.',
    moon: 'Γάντζος φεγγαριού',
    star: 'Γάντζος αστεριών',
    hang: 'Κρέμασέ το στη φωλιά',
    tilt: 'Ακόμα γέρνει! Φέρε το χαμηλότερο στολίδι πιο κοντά στη μέση.',
    end: 'Και οι δύο αστερισμοί λάμπουν πάνω από τη φωλιά.',
    home: 'Πίσω στον χάρτη',
    again: 'Φτιάξε άλλο ένα',
  },
  'de-DE': {
    title: 'Lumas Sternenmobile',
    move: 'Versetze Mond und Sterne, bis der Stab gerade hängt.',
    moon: 'Mondhaken',
    star: 'Sternhaken',
    hang: 'Über dem Nest aufhängen',
    tilt: 'Es kippt noch! Schiebe den tieferen Anhänger näher zur Mitte.',
    end: 'Beide Sternbilder leuchten über dem Nest.',
    home: 'Zurück zur Karte',
    again: 'Noch ein Mobile bauen',
  },
};
export const mobileCopy = (locale: PrototypeLocale) => words[locale];
