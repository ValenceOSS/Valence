import { Info } from "@keyline-icons/react";
import { Demo } from "@ValenceLabsSite/lab/Demo";
import { Row } from "@ValenceLabsSite/lab/Row";
import { Section } from "@ValenceLabsSite/lab/Section";
import { PreviewCard } from "@ValenceLabs/core/components/PreviewCard/PreviewCard";
import { PreviewCardGroup } from "@ValenceLabs/core/components/PreviewCardGroup/PreviewCardGroup";
import { FILMS } from "@ValenceLabsSite/pages/media/FILMS";
import { TitlePreview } from "@ValenceLabs/screens/media/TitlePreview";
import "@ValenceLabs/screens/media/media.css";
import "@ValenceLabsSite/pages/media-lab.css";

const Shelf = () => (
  <div className="mx-pc-shelf">
    {FILMS.slice(0, 6).map((film) => (
      <PreviewCard
        key={film.id}
        media
        side="bottom"
        align="center"
        detail={<TitlePreview film={film} />}
      >
        <span className="mx-poster" tabIndex={0} aria-label={film.title}>
          <img src={film.poster} alt="" />
        </span>
      </PreviewCard>
    ))}
  </div>
);
Shelf.displayName = "Shelf";

const HOURS = [2, 1, 0, 0, 0, 1, 3, 5, 4, 3, 3, 4, 6, 5, 4, 4, 6, 8, 11, 14, 16, 13, 9, 5];

const People = () => (
  <p className="pc-copy">
    Directed by{" "}
    <PreviewCard
      detail={
        <div className="pc-person">
          <b>Denis Villeneuve</b>
          <span>
            Canadian director of Arrival, Blade Runner 2049 and both parts of Dune. 6 of his films
            are in your library.
          </span>
        </div>
      }
    >
      <span className="pc-name">Denis Villeneuve</span>
    </PreviewCard>
    , with a score by{" "}
    <PreviewCard
      detail={
        <div className="pc-person">
          <b>Jóhann Jóhannsson</b>
          <span>Icelandic composer of Arrival, Sicario and The Theory of Everything.</span>
        </div>
      }
    >
      <span className="pc-name">Jóhann Jóhannsson</span>
    </PreviewCard>
    .
  </p>
);
People.displayName = "People";

const Note = () => (
  <PreviewCard
    side="bottom"
    align="start"
    detail="Hardware acceleration hands transcoding to the graphics card, so the server can stream more at once while using less power. It's on when your server has a supported card."
  >
    <span className="pc-note">
      <Info aria-hidden="true" />
      What's hardware acceleration?
    </span>
  </PreviewCard>
);
Note.displayName = "Note";

const Hours = () => (
  <PreviewCardGroup block list delay={150}>
    <div className="pc-hours" role="list" aria-label="Busy hours">
      {HOURS.map((n, hour) => (
        <PreviewCard
          key={hour}
          detail={
            <>
              <span className="pc-list-head">
                {String(hour).padStart(2, "0")}:00 – {String((hour + 1) % 24).padStart(2, "0")}:00
              </span>
              <span className="pc-list-row">
                <span>Streams on average</span>
                <b>{n}</b>
              </span>
              <span className="pc-list-row">
                <span>Busiest day</span>
                <b>Saturday</b>
              </span>
              <span className="pc-list-note">Over the last 30 days</span>
            </>
          }
        >
          <span role="listitem" className="pc-hour" style={{ opacity: 0.15 + (n / 16) * 0.85 }} />
        </PreviewCard>
      ))}
    </div>
  </PreviewCardGroup>
);
Hours.displayName = "Hours";

const PreviewCardPage = () => (
  <Section
    title="PreviewCard"
    note="PreviewCard is built on Base UI's PreviewCard. It shows more about whatever the pointer has stopped on without anything being pressed, a person, a term, what a figure is measured over. It waits 400 milliseconds before opening, so crossing a row of things doesn't flash a card on each, and stays a moment after the pointer leaves so it can be reached. It grows out of what it describes like a menu does. With list it lays out facts in rows; with block it hangs from a block such as a cell and closes the moment the pointer moves to the next one, which pairs with a shorter delay for a grid you scan across. With media it becomes the library's title card: wider, tight to its edges, with a PreviewCardStill on top holding the paused trailer and its own control, then the title, its facts and the actions to play it. Cards in a row share one through PreviewCardGroup: it grows out of the first, then glides to each next one, resizing to fit and sliding its content over in the direction you moved, instead of closing and opening again."
  >
    <Demo title="Words in a sentence" wide>
      <People />
    </Demo>
    <Demo title="Explaining a term">
      <Row>
        <Note />
      </Row>
    </Demo>
    <Demo title="A grid sharing one card">
      <Hours />
    </Demo>
    <Demo title="A title in the library: media" wide>
      <Shelf />
    </Demo>
  </Section>
);
PreviewCardPage.displayName = "PreviewCardPage";

export { PreviewCardPage };
