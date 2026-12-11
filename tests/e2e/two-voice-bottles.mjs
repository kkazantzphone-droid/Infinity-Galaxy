import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { twoVoiceBottles } from './two-voice-bottles-route.mjs';
test('Saffron gives one bottle two voices and keeps four personally tuned pond notes', (t) =>
  playStoryEntrances(
    t,
    'two-voice-bottles',
    twoVoiceBottles,
    process.env.INFINITY_GALAXY_TWO_VOICE_BOTTLES_HTML,
  ));
