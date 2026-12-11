export type OrchardAction = 'seed' | 'water' | 'sun' | 'bee' | 'pick';
export type OrchardStage =
  'empty' | 'planted' | 'sprout' | 'bloom' | 'fruit' | 'harbour';

/** Successful player choices in order. Undo is exactly one cause and its effect. */
export type OrchardHistory = readonly OrchardAction[];

const needs: Record<OrchardAction, readonly OrchardAction[]> = {
  seed: [],
  water: ['seed'],
  sun: ['seed'],
  bee: ['water', 'sun'],
  pick: ['bee'],
};

export const orchardTools = ['water', 'bee', 'seed', 'pick', 'sun'] as const;

export function availableOrchardActions(history: OrchardHistory) {
  return orchardTools.filter(
    (action) =>
      !history.includes(action) &&
      needs[action].every((required) => history.includes(required)),
  );
}

export function applyOrchardTool(
  history: OrchardHistory,
  action: OrchardAction,
): OrchardHistory {
  return availableOrchardActions(history).includes(action)
    ? [...history, action]
    : history;
}

export function orchardStage(history: OrchardHistory): OrchardStage {
  if (history.includes('pick')) return 'harbour';
  if (history.includes('bee')) return 'fruit';
  const watered = history.includes('water');
  const lit = history.includes('sun');
  if (watered && lit) return 'bloom';
  if (watered || lit) return 'sprout';
  return history.includes('seed') ? 'planted' : 'empty';
}
