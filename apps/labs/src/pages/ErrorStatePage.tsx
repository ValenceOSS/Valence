import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { ArrowLeft, Compass, Download, Puzzle } from '@keyline-icons/react';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';

const useRetry = () => {
  const [trying, setTrying] = useState(false);
  const retry = () => {
    setTrying(true);
    window.setTimeout(() => setTrying(false), 1600);
  };
  return { trying, retry };
};

const ErrorStatePage = () => {
  const page = useRetry();
  const shelf = useRetry();
  const card = useRetry();
  return (
    <Section
      title="ErrorState"
      note="A panel reading from the server has three answers, not two: it's still reading (Skeleton), there's nothing there (EmptyState), or it couldn't find out. Drawing the third as the second tells somebody there's nothing when nobody knows, which is a different fact with a different fix. It's built on EmptyState, so it has the same sizes and layout, with a red warning mark, and it's announced as an alert. Try again is offered rather than described, because most of what puts a panel here passes, and while it runs the button shows the Spinner. Without a reason from the server it says the server may be unreachable. An error code, where there is one, sits at the bottom in small uppercase type, and one click selects it all for copying into a report. Quiet, it draws in the muted grey of an empty panel with a mark of its own, isn't announced as an alert, and offers a button only when it's given one."
    >
      <Demo title="A whole page" wide>
        <div className="es-frame es-page">
          <ErrorState
            size="page"
            title="Your library couldn’t be read"
            code="ERR_CONNECTION_REFUSED · 503"
            onTryAgain={page.retry}
            tryingAgain={page.trying}
          />
        </div>
      </Demo>
      <Demo title="Page not found, with a way elsewhere" wide>
        <div className="es-frame es-page">
          <ErrorState
            size="page"
            icon={Compass}
            title="Page not found"
            detail="It may have been moved or deleted."
            action={{ label: 'Go to home page', onPress: () => {} }}
            tryAgainLabel="Go back"
            tryAgainIcon={ArrowLeft}
            onTryAgain={() => {}}
          />
        </div>
      </Demo>
      <Demo title="One shelf, with the server’s reason" wide>
        <div className="es-frame">
          <h3 className="es-heading">Coming soon</h3>
          <ErrorState
            title="Upcoming releases couldn’t be read"
            detail="TMDB is limiting requests right now. It usually clears within a minute."
            code="TMDB_RATE_LIMITED · 429"
            onTryAgain={shelf.retry}
            tryingAgain={shelf.trying}
          />
        </div>
      </Demo>
      <Demo title="Compact, inside a card" wide>
        <div className="es-cards">
          <div className="es-card">
            <h3 className="es-heading">Now playing</h3>
            <ErrorState
              size="compact"
              title="Couldn’t reach Living room"
              detail="It may be asleep or off the network."
              code="device_timeout"
              onTryAgain={card.retry}
              tryingAgain={card.trying}
            />
          </div>
        </div>
      </Demo>
      <Demo title="Quiet, inside a card" wide>
        <div className="es-cards">
          <div className="es-card">
            <h3 className="es-heading">Downloads</h3>
            <ErrorState
              quiet
              size="compact"
              icon={Download}
              title="No downloads yet. Download something from its page and it’ll appear here."
            />
          </div>
          <div className="es-card">
            <h3 className="es-heading">Plugins</h3>
            <ErrorState
              quiet
              size="compact"
              icon={Puzzle}
              title="No plugins yet"
              detail="Plugins run in a sandbox on this server and can only do what you allow."
              tryAgainLabel="See available plugins"
              tryAgainIcon={Puzzle}
              onTryAgain={() => {}}
            />
          </div>
        </div>
      </Demo>
    </Section>
  );
};
ErrorStatePage.displayName = 'ErrorStatePage';

export { ErrorStatePage };
