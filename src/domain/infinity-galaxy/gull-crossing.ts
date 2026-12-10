import { dataRecord, hasKeys } from '../core/data';
import { difficulties, type Difficulty } from './expedition';

export type GullDirection = 'north' | 'south' | 'east' | 'west';

export interface GullCrossingState {
  readonly difficulty: Difficulty;
  readonly chart: 0 | 1 | 2;
  readonly position: number;
  readonly buoys: 0 | 1 | 2;
  readonly landed: boolean;
}

// IG4-I numbers this 3 × 3 chart west to east, starting in the north.
export const gullChart = {
  width: 3,
  start: 6,
  firstBuoy: 3,
  secondBuoy: 4,
  island: 2,
} as const;

function isChartIndex(value: unknown): value is 0 | 1 | 2 {
  return Object.is(value, 0) || value === 1 || value === 2;
}

export function beginGullCrossing(
  difficulty: Difficulty,
  chart: number,
): GullCrossingState {
  if (!difficulties.includes(difficulty) || !isChartIndex(chart))
    throw new RangeError('invalid_gull_chart');
  return {
    difficulty,
    chart,
    position: gullChart.start,
    buoys: 0,
    landed: false,
  };
}

export function moveOnGullChart(
  state: GullCrossingState,
  direction: GullDirection,
): GullCrossingState {
  if (state.landed) return state;
  const { width } = gullChart;
  const column = state.position % width;
  if (
    (direction === 'west' && column === 0) ||
    (direction === 'east' && column === width - 1)
  )
    return state;
  const offsets = { north: -width, south: width, east: 1, west: -1 };
  const position = state.position + offsets[direction];
  if (position < 0 || position >= width * width) return state;
  let buoys = state.buoys;
  if (buoys === 0 && position === gullChart.firstBuoy) buoys = 1;
  else if (buoys === 1 && position === gullChart.secondBuoy) buoys = 2;
  return { ...state, position, buoys };
}

export function dockAtIsland(state: GullCrossingState): GullCrossingState {
  if (state.position !== gullChart.island || state.buoys !== 2 || state.landed)
    return state;
  return { ...state, landed: true };
}

function reachable(value: unknown): value is GullCrossingState {
  const keys = ['difficulty', 'chart', 'position', 'buoys', 'landed'];
  const row = dataRecord(value, keys.length);
  if (!row || !hasKeys(row, keys)) return false;
  const { position, buoys, landed } = row;
  if (
    !difficulties.some((difficulty) => difficulty === row.difficulty) ||
    !isChartIndex(row.chart) ||
    !isChartIndex(buoys) ||
    typeof landed !== 'boolean' ||
    typeof position !== 'number' ||
    !Number.isInteger(position) ||
    Object.is(position, -0) ||
    position < 0 ||
    position >= gullChart.width * gullChart.width
  )
    return false;
  if (landed) return position === gullChart.island && buoys === 2;
  // The open grid lets the scout reach every square while going around the
  // next buoy. Stepping on that buoy immediately advances its credit.
  return !(
    (position === gullChart.firstBuoy && buoys === 0) ||
    (position === gullChart.secondBuoy && buoys === 1)
  );
}

export function encodeGullCrossing(state: GullCrossingState): string {
  if (!reachable(state)) throw new RangeError('invalid_checkpoint');
  const tier = difficulties.indexOf(state.difficulty);
  return `IG4-I-${tier}-${state.chart}-${state.position}-${state.buoys}-${Number(state.landed)}`;
}

export function decodeGullCrossing(code: unknown): GullCrossingState | null {
  if (typeof code !== 'string' || code.length !== 15) return null;
  const fields = /^IG4-I-([0-2])-([0-2])-([0-8])-([0-2])-([01])$/.exec(code);
  if (!fields) return null;
  const state = {
    difficulty: difficulties[Number(fields[1])],
    chart: Number(fields[2]),
    position: Number(fields[3]),
    buoys: Number(fields[4]),
    landed: fields[5] === '1',
  };
  return reachable(state) ? state : null;
}
