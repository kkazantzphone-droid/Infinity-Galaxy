import { useState } from 'react';
import { beginGullCrossing } from '../../domain/infinity-galaxy/gull-crossing';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import { GullCrossing } from './GullCrossing';

/** Free play owns only its boat. The story checkpoint and ship slot belong to the caller. */
export function GullSideTrip({
  uiLocale,
  instructionLocale,
  onHome,
}: {
  readonly uiLocale: PrototypeLocale;
  readonly instructionLocale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [boat, setBoat] = useState(() => beginGullCrossing('explorer', 0));
  return (
    <GullCrossing
      state={boat}
      uiLocale={uiLocale}
      instructionLocale={instructionLocale}
      onChange={setBoat}
      onHome={onHome}
    />
  );
}
