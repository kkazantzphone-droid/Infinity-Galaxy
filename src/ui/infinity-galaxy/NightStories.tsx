import { PotteryWheel } from './pottery-wheel/PotteryWheel';
import { potteryCopy } from './pottery-wheel/copy';
import potteryArt from './pottery-wheel/invitation.webp';
import { PaperFox } from './paper-fox/PaperFox';
import { foxCopy } from './paper-fox/copy';
import parade from './paper-fox/parade.webp';
import { PineconeAlley } from './pinecone-alley/PineconeAlley';
import { pineconeCopy } from './pinecone-alley/copy';
import fair from './pinecone-alley/festival.webp';
import { SailLoft } from './sail-loft/SailLoft';
import { sailCopy } from './sail-loft/copy';
import fleet from './sail-loft/fleet.webp';
import { ferryTitle } from './beaver-ferry/copy';
import { HarbourChimes } from './harbour-chimes/HarbourChimes';
import { chimesCopy } from './harbour-chimes/copy';
import sunrise from './harbour-chimes/sunrise.webp';
import { BeaverFerry } from './beaver-ferry/BeaverFerry';
import ferryDock from './beaver-ferry/dock.webp';
import { PicnicBaskets } from './picnic-baskets/PicnicBaskets';
import { picnicCopy } from './picnic-baskets/copy';
import picnicArt from './picnic-baskets/picnic.webp';
import { FossilBeach } from './fossil-beach/FossilBeach';
import { fossilCopy } from './fossil-beach/copy';
import shore from './fossil-beach/shore.webp';
import { WoodlandCamera } from './woodland-camera/WoodlandCamera';
import { cameraCopy } from './woodland-camera/copy';
import portrait from './woodland-camera/portrait.webp';
import { Rainwheel } from './rainwheel/Rainwheel';
import { rainwheelCopy } from './rainwheel/copy';
import pond from './rainwheel/pond.webp';
import { KiteMeadow } from './kite-meadow/KiteMeadow';
import { kiteCopy } from './kite-meadow/copy';
import flyingKites from './kite-meadow/flight.webp';
import { ShadowTheatre } from './shadow-theatre/ShadowTheatre';
import { theatreCopy } from './shadow-theatre/copy';
import theatreStage from './shadow-theatre/stage.webp';
import { MoonMoth } from './MoonMoth';
import { moonMothCopy } from '../../presentation/localisation/moon-moth-copy';
import moonGarden from './art/moon-moth-garden.webp';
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
import { dayStories, type DayStoryId } from './day-stories';
import { pictureStoriesCopy } from '../../presentation/localisation/picture-stories-copy';
import { StoryButton } from './StoryButton';
import { PictureBook } from './PictureBook';

export function NightStories({
  locale,
  disabled = false,
  onBackToMap,
}: {
  readonly locale: PrototypeLocale;
  readonly disabled?: boolean;
  readonly onBackToMap?: (() => void) | undefined;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<
    | DayStoryId
    | 'cloudwhale-post'
    | 'comet-orchard'
    | 'firefly-choir'
    | 'moon-moth'
    | 'fossil-beach'
    | 'picnic-baskets'
    | 'harbour-chimes'
    | 'beaver-ferry'
    | 'sail-loft'
    | 'pinecone-alley'
    | 'paper-fox'
    | 'pottery-wheel'
    | 'woodland-camera'
    | 'rainwheel'
    | 'kite-meadow'
    | 'shadow-theatre'
    | null
  >(null);

  const post = cloudwhalePostCopy(locale);
  const orchard = cometOrchardCopy(locale);
  const choir = choirCopy(locale);
  const moth = moonMothCopy(locale);
  const theatre = theatreCopy(locale);
  const kite = kiteCopy(locale);
  const rain = rainwheelCopy(locale);
  const camera = cameraCopy(locale);
  const fossil = fossilCopy(locale);
  const picnic = picnicCopy(locale);
  const chimes = chimesCopy(locale);
  const ferry = ferryTitle(locale);
  const sail = sailCopy(locale);
  const pinecone = pineconeCopy(locale);
  const fox = foxCopy(locale);
  const pottery = potteryCopy(locale);
  const ActiveDayStory = dayStories.find((story) => story.id === active)?.Board;
  const stories = [
    ...dayStories.map(({ id, copy, image }) => {
      const { title } = copy(locale);
      return { id, title, invitation: title, image };
    }),
    {
      id: 'pottery-wheel',
      invitation: pottery.title,
      title: pottery.title,
      image: potteryArt,
    },
    {
      id: 'paper-fox',
      invitation: fox.title,
      title: fox.title,
      image: parade,
    },
    {
      id: 'pinecone-alley',
      invitation: pinecone.title,
      title: pinecone.title,
      image: fair,
    },
    {
      id: 'sail-loft',
      invitation: sail.title,
      title: sail.title,
      image: fleet,
    },
    {
      id: 'harbour-chimes',
      invitation: chimes.title,
      title: chimes.title,
      image: sunrise,
    },
    { id: 'beaver-ferry', invitation: ferry, title: ferry, image: ferryDock },
    {
      id: 'picnic-baskets',
      invitation: picnic.title,
      title: picnic.title,
      image: picnicArt,
    },
    {
      id: 'fossil-beach',
      invitation: fossil.title,
      title: fossil.title,
      image: shore,
    },
    {
      id: 'woodland-camera',
      invitation: camera.title,
      title: camera.title,
      image: portrait,
    },
    {
      id: 'rainwheel',
      invitation: rain.title,
      title: rain.title,
      image: pond,
    },
    {
      id: 'kite-meadow',
      invitation: kite.title,
      title: kite.title,
      image: flyingKites,
    },
    {
      id: 'shadow-theatre',
      invitation: theatre.title,
      title: theatre.title,
      image: theatreStage,
    },
    {
      id: 'moon-moth',
      invitation: moth.play,
      title: moth.title,
      image: moonGarden,
    },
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
  function openStory(id: (typeof stories)[number]['id']) {
    setActive(id);
    dialog.current?.showModal();
  }
  return (
    <div className="night-stories">
      <div
        className={
          onBackToMap
            ? 'picture-book-tools night-stories-map'
            : 'picture-book-tools'
        }
      >
        <PictureBook
          stories={stories}
          locale={locale}
          disabled={disabled}
          openStory={openStory}
        />
        {onBackToMap && (
          <StoryButton
            data-stories-back=""
            disabled={disabled}
            press={onBackToMap}
          >
            <span aria-hidden="true">←</span> {pictureStoriesCopy(locale).map}
          </StoryButton>
        )}
      </div>
      {stories.map((story) => (
        <button
          key={story.id}
          type="button"
          className="night-story-card"
          data-night-story={story.id}
          disabled={disabled}
          onClick={() => openStory(story.id)}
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
        {ActiveDayStory && <ActiveDayStory locale={locale} onHome={close} />}
        {active === 'cloudwhale-post' && (
          <CloudwhalePostOffice locale={locale} onHome={close} />
        )}
        {active === 'comet-orchard' && (
          <CometOrchard locale={locale} onHome={close} />
        )}
        {active === 'firefly-choir' && (
          <FireflyBellChoir uiLocale={locale} onHome={close} />
        )}
        {active === 'moon-moth' && <MoonMoth locale={locale} onHome={close} />}
        {active === 'rainwheel' && <Rainwheel locale={locale} onHome={close} />}
        {active === 'woodland-camera' && (
          <WoodlandCamera locale={locale} onHome={close} />
        )}
        {active === 'fossil-beach' && (
          <FossilBeach locale={locale} onHome={close} />
        )}
        {active === 'picnic-baskets' && (
          <PicnicBaskets locale={locale} onHome={close} />
        )}
        {active === 'beaver-ferry' && (
          <BeaverFerry locale={locale} onHome={close} />
        )}
        {active === 'harbour-chimes' && (
          <HarbourChimes locale={locale} onHome={close} />
        )}
        {active === 'sail-loft' && <SailLoft locale={locale} onHome={close} />}
        {active === 'pinecone-alley' && (
          <PineconeAlley locale={locale} onHome={close} />
        )}
        {active === 'paper-fox' && <PaperFox locale={locale} onHome={close} />}
        {active === 'pottery-wheel' && (
          <PotteryWheel locale={locale} onHome={close} />
        )}
        {active === 'kite-meadow' && (
          <KiteMeadow locale={locale} onHome={close} />
        )}
        {active === 'shadow-theatre' && (
          <ShadowTheatre locale={locale} onHome={close} />
        )}
      </dialog>
    </div>
  );
}
