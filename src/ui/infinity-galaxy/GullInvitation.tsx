import { gullInvitationCopy } from '../../presentation/localisation/gull-invitation-copy';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import boat from './art/gull-boat.webp';
import './gull-invitation.css';

export function GullInvitation({
  uiLocale,
  onPlay,
  disabled = false,
}: {
  readonly uiLocale: PrototypeLocale;
  readonly onPlay: () => void;
  readonly disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="gull-invitation"
      data-gulls-play
      lang={uiLocale}
      disabled={disabled}
      onClick={onPlay}
    >
      <img src={boat} alt="" draggable={false} />
      <strong>{gullInvitationCopy(uiLocale).play}</strong>
      <span className="gull-invitation-play" aria-hidden="true">
        ▶
      </span>
    </button>
  );
}
