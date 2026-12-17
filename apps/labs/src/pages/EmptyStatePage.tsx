import { Clapperboard, FolderPlus, ListMusic, Search, Settings } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';

const noop = () => undefined;

const EmptyStatePage = () => (
  <Section
    title="EmptyState"
    note="It says why a place is empty and what would fill it, in one shape everywhere, because a household that's just installed Valence sees several of these before anything else, and different answers to the same question read as different products. The caller says how much room it takes: the whole page when nothing's set up, a section under a heading when one shelf of several is empty, or compact inside a card. Actions are drawn as Buttons from a label and a handler: the main one is primary, and a second one sits beside it as secondary."
  >
    <Demo title="A whole page, nothing set up" wide>
      <div className="es-frame es-page">
        <EmptyState
          size="page"
          icon={FolderPlus}
          title="Add your first library"
          detail="Point Valence at a folder of films, programmes or music and it'll find the artwork, years and episodes for you."
          action={{ label: 'Add a library', onPress: noop, icon: FolderPlus }}
          secondary={{ label: 'Open settings', onPress: noop, icon: Settings }}
        />
      </div>
    </Demo>
    <Demo title="One shelf of several" wide>
      <div className="es-frame">
        <h3 className="es-heading">Continue watching</h3>
        <EmptyState
          icon={Clapperboard}
          title="Nothing in progress"
          detail="Films and episodes you start show up here so you can pick up where you stopped."
        />
      </div>
    </Demo>
    <Demo title="No results" wide>
      <div className="es-frame">
        <EmptyState
          icon={Search}
          title="Nothing matches “villenueve”"
          detail="Check the spelling, or search everything instead of just Films."
          action={{ label: 'Search everything', onPress: noop }}
          secondary={{ label: 'Clear search', onPress: noop }}
        />
      </div>
    </Demo>
    <Demo title="Compact, inside cards" wide>
      <div className="es-cards">
        <div className="es-card">
          <h3 className="es-heading">Playlists</h3>
          <EmptyState
            size="compact"
            icon={ListMusic}
            title="No playlists yet"
            action={{ label: 'New playlist', onPress: noop }}
          />
        </div>
        <div className="es-card">
          <h3 className="es-heading">Recently added</h3>
          <EmptyState
            size="compact"
            icon={Clapperboard}
            title="Nothing new this week"
            detail="Scans run every night at 3:00."
          />
        </div>
      </div>
    </Demo>
  </Section>
);
EmptyStatePage.displayName = 'EmptyStatePage';

export { EmptyStatePage };
