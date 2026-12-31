import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { showIdOf } from "@ValenceClient/library/showIdOf";
import { whereItFalls } from "@ValenceClient/library/whereItFalls";
import { APoster } from "@ValenceMobile/components/APoster/APoster";
import { AnArtCard } from "@ValenceMobile/components/AnArtCard/AnArtCard";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { theArtworkFor } from "@ValenceMobile/components/APoster/theArtworkFor";
import { theStillFor } from "@ValenceMobile/components/APoster/theStillFor";
import { Button } from "@ValenceMobile/components/Button/Button";
import { memo, useContext } from "react";
import { CARD_ORIGINS } from "@ValenceMobile/components/ACardOrigins/CARD_ORIGINS";
import { AnOriginHere } from "@ValenceMobile/components/ACard/components/AnOriginHere/AnOriginHere";
import type { ACardProps } from "@ValenceMobile/components/ACard/ACard.types";

/**
 * Something in the library as a poster, which opens its page when pressed.
 *
 * An episode standing for its programme, as it does on every shelf but the one of things somebody
 * is part way through, is named for the programme and opens it rather than the episode. Drawn as a
 * still, an episode that stands for itself is named for its programme with which episode it is
 * beneath, as the television's cards are.
 *
 * It is drawn again only when what it is given changes. Where it comes from is read from the shelf
 * or grid around it, which works that out once for every card, or worked out for itself where it
 * stands alone.
 *
 * @param media - What it is.
 * @param asProgramme - Whether an episode stands for its programme here.
 * @param watched - How much of it has been seen.
 * @param isCarryingOn - Whether it stands for a programme somebody is part way through, by the
 *   episode they watched last, which keeps that episode's progress drawn on the programme's card.
 * @param count - How many episodes of its programme are left to watch, where it stands for one.
 * @param wide - How wide to draw it, where it fills a cell of a grid.
 * @param isStill - Whether it lies flat on a still from it rather than standing on its poster.
 * @param look - Whether it is drawn as a poster with its name beneath, or as its backdrop alone with
 *   its logo drawn in, as the home page lays titles out.
 * @param flag - What is new about it, across the picture where it is drawn as its backdrop.
 * @param onLookAt - Told to open a title.
 * @param onLookAtShow - Told to open a programme.
 * @param onHold - Told it was held down, for something else to do with it.
 */
const ACardDrawn = (props: ACardProps) => {
  const originOf = useContext(CARD_ORIGINS);

  if (originOf === null) {
    return (
      <AnOriginHere>
        <ACardDrawn {...props} />
      </AnOriginHere>
    );
  }

  const {
    media,
    asProgramme,
    watched = 0,
    isCarryingOn = false,
    count = 0,
    wide,
    isStill = false,
    look = "poster",
    flag = null,
    onLookAt,
    onLookAtShow,
    onHold,
  } = props;
  const showId = asProgramme ? showIdOf(media) : null;
  const isAnEpisode = showId === null && isStill && typeof media.seriesTitle === "string";
  const title = showId === null && !isAnEpisode ? media.title : (media.seriesTitle ?? media.title);
  const detail = isAnEpisode ? whereItFalls(media) : null;
  const origin = originOf(media.libraryId);
  const shownWatched = showId === null || isCarryingOn ? watched : 0;

  return (
    <Button
      tone="bare"
      label={[title, detail, flag, origin?.label ?? null]
        .filter((part) => part !== null)
        .join(", ")}
      onPress={() => {
        if (showId === null) {
          onLookAt(media.id);
        } else {
          onLookAtShow(media.libraryId, showId);
        }
      }}
      {...(onHold === undefined
        ? {}
        : {
            onLongPress: () => {
              onHold(media);
            },
          })}
    >
      {look === "art" ? (
        <AnArtCard
          title={media.seriesTitle ?? media.title}
          artwork={theStillFor(media)}
          logo={
            media.hasLogo ? onThisServer(artworkUrl(media.id, "logo", { size: "small" })) : null
          }
          flag={flag}
          watched={shownWatched}
          {...(wide === undefined ? {} : { wide })}
        />
      ) : (
        <APoster
          title={title}
          year={showId === null && !isAnEpisode ? media.year : null}
          artwork={isStill ? theStillFor(media) : theArtworkFor(media)}
          watched={shownWatched}
          count={showId === null ? 0 : count}
          isStill={isStill}
          detail={detail}
          origin={origin}
          {...(wide === undefined ? {} : { wide })}
        />
      )}
    </Button>
  );
};

const ACard = memo(ACardDrawn);

ACard.displayName = "ACard";

export { ACard };
