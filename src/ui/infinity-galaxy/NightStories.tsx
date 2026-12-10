import { FireflyBellChoir } from './firefly-choir/FireflyBellChoir';
import { choirCopy } from './firefly-choir/copy';
import bellStage from './firefly-choir/choir-stage.webp';
import './moon-moth.css';
import { useRef, useState } from 'react';
import { cloudwhalePostCopy } from '../../presentation/localisation/cloudwhale-post-copy';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import { cometOrchardCopy } from '../../presentation/localisation/comet-orchard-copy';
import { CometOrchard } from './CometOrchard';
import orchardFruit from './art/comet-orchard-fruit.webp';
import { CloudwhalePostOffice } from './CloudwhalePostOffice';
import cloudwhalePost from './art/cloudwhale-post.webp';

export function NightStories({
  locale,
  disabled = false,
}: {
  readonly locale: PrototypeLocale;
  readonly disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<
    'cloudwhale-post' | 'comet-orchard' | 'firefly-choir' | null
  >(null);

  const post = cloudwhalePostCopy(locale);
  const orchard = cometOrchardCopy(locale);
  const choir = choirCopy(locale);
  const stories = [
    {
      id: 'cloudwhale-post',
      invitation: post.title,
      title: post.title,
      image: cloudwhalePost,
    },
    {
      id: 'comet-orchard',
      invitation: orchard.title,
      title: orchard.title,
      image: orchardFruit,
    },
    {
      id: 'firefly-choir',
      invitation: choir.title,
      title: choir.title,
      image: bellStage,
    },
  ] as const;
  function close() {
    setActive(null);
    dialog.current?.close();
  }
  return (
    <div className="night-stories">
      {stories.map((story) => (
        <button
          key={story.id}
          type="button"
          className="night-story-card"
          data-night-story={story.id}
          disabled={disabled}
          onClick={() => {
            setActive(story.id);
            dialog.current?.showModal();
          }}
        >
          <img src={story.image} alt="" draggable={false} />
          <strong>{story.invitation}</strong>
          <span aria-hidden="true">▶</span>
        </button>
      ))}
      <dialog
        className="night-story-dialog"
        ref={dialog}
        aria-label={stories.find((story) => story.id === active)?.title}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        {active === 'cloudwhale-post' && (
          <CloudwhalePostOffice locale={locale} onHome={close} />
        )}
        {active === 'comet-orchard' && (
          <CometOrchard locale={locale} onHome={close} />
        )}
        {active === 'firefly-choir' && (
          <FireflyBellChoir uiLocale={locale} onHome={close} />
        )}
      </dialog>
    </div>
  );
}
