export type Voice = 'whistle' | 'chime';
export type Scene = 0 | 1;
export interface Note {
  readonly voice: Voice;
  readonly water: number;
  readonly hz: number;
}
export interface Duet {
  readonly whistle: Note;
  readonly chime: Note;
}
export const minWater = 100;
export const maxWater = 800;
export const initialWater = 400;
export const waterY = (water: number) => 126 - water * 0.085;
export const clampWater = (ml: number) =>
  Math.min(maxWater, Math.max(minWater, Math.round(ml / 5) * 5));

/** The fixed neck resonates against the remaining air. The separately excited
 * glass mode carries some of the water's mass, lowering its ringing pitch. */
export function frequency(voice: Voice, volume: number) {
  const water = clampWater(volume);
  return voice === 'whistle'
    ? 300 * Math.sqrt(900 / (1000 - water))
    : 740 / Math.sqrt(1 + water / 420);
}

export const playNote = (voice: Voice, water: number): Note => ({
  voice,
  water: clampWater(water),
  hz: frequency(voice, water),
});

/** One equal distance on the perch corresponds to one equal pitch interval. */
export function pitchHeight(note: Note) {
  const a = frequency(note.voice, minWater),
    b = frequency(note.voice, maxWater);
  return Math.log(note.hz / Math.min(a, b)) / Math.abs(Math.log(b / a));
}
export function highWindow(scene: Scene, voice: Voice) {
  return scene === 0 ? voice === 'whistle' : voice === 'chime';
}
export function reachesWindow(note: Note, scene: Scene) {
  const height = pitchHeight(note);
  return highWindow(scene, note.voice) ? height >= 0.61 : height <= 0.39;
}
