import { describe, expect, it } from 'vitest';
import {
  adjustment,
  firstPose,
  makeFilm,
  opening,
  place,
} from '../../src/ui/infinity-galaxy/flipbook-cinema/frames';
import type {
  FilmState,
  Pose,
} from '../../src/ui/infinity-galaxy/flipbook-cinema/frames';

const hop = [
  firstPose,
  { x: 106, y: 67, legs: 'spring' },
  { x: 178, y: 55, legs: 'stretch' },
  { x: 250, y: 115, legs: 'tuck' },
] as const satisfies readonly Pose[];
function record(state: FilmState, pose: Pose) {
  const positioned = makeFilm(state, { type: 'place', x: pose.x, y: pose.y });
  return makeFilm(makeFilm(positioned, { type: 'leg', legs: pose.legs }), {
    type: 'record',
  });
}
describe('the paper frog film', () => {
  it('records two different complete drawings of the hop without replacing their poses', () => {
    const other: readonly Pose[] = [
      { x: 58, y: 103, legs: 'spring' },
      { x: 130, y: 55, legs: 'stretch' },
      { x: 202, y: 79, legs: 'tuck' },
      { x: 262, y: 115, legs: 'spring' },
    ];
    for (const poses of [hop, other]) {
      const film = poses.reduce(record, opening);
      expect(film.phase).toBe('ready');
      expect(film.frames).toEqual(poses);
    }
  });
  it('preserves accepted frames and the editable draft on a repeated picture, far jump or unchanged takeoff legs', () => {
    const first = record(opening, firstPose);
    for (const [pose, issue] of [
      [firstPose, 'position'],
      [{ x: 262, y: 115, legs: 'stretch' }, 'position'],
      [{ x: 106, y: 67, legs: 'tuck' }, 'legs'],
    ] as const) {
      const missed = record(first, pose);
      expect(missed.phase).toBe('retry');
      expect(missed.issue).toBe(issue);
      expect(missed.frames).toBe(first.frames);
      expect(missed.pose).toEqual(pose);
      expect(record(missed, hop[1]).frames).toEqual(hop.slice(0, 2));
    }
    expect(adjustment([], firstPose)).toBe('none');
    expect(place(firstPose, -999, 999)).toEqual({
      x: 22,
      y: 127,
      legs: 'tuck',
    });
  });
  it('retakes the actual last exposure, including the last frame before screening', () => {
    const complete = hop.reduce(record, opening),
      retaken = makeFilm(complete, { type: 'retake' });
    expect(retaken.phase).toBe('pose');
    expect(retaken.frames).toEqual(hop.slice(0, -1));
    expect(retaken.pose).toEqual(hop[3]);
    const newEnding: Pose = { x: 262, y: 115, legs: 'spring' };
    expect(record(retaken, newEnding).frames).toEqual([
      ...hop.slice(0, -1),
      newEnding,
    ]);
  });
  it('steps and rewinds the exact recorded film, plays once and holds the last exposure', () => {
    const reel = makeFilm(hop.reduce(record, opening), { type: 'project' });
    expect(reel.index).toBe(0);
    const previous = makeFilm(reel, { type: 'step', by: -1 });
    expect(previous.index).toBe(3);
    expect(makeFilm(previous, { type: 'step', by: 1 }).index).toBe(0);
    let running = makeFilm(reel, { type: 'play' });
    for (const frame of [1, 2, 3]) {
      running = makeFilm(running, { type: 'tick' });
      expect(running.frames[running.index]).toEqual(hop[frame]);
    }
    expect(running.playing).toBe(false);
    expect(running.watched).toBe(true);
    expect(makeFilm(running, { type: 'tick' })).toBe(running);
    expect(makeFilm(running, { type: 'replay' })).toEqual(opening);
  });
});
