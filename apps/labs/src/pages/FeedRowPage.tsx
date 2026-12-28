import { Bell as BellIcon, Film as FilmIcon } from '@keyline-icons/react';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { FeedRow } from '@ValenceLabs/core/components/FeedRow/FeedRow';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const FeedRowPage = () => (
  <Section
    title="FeedRow"
    note="One thing in a feed, such as a notification, pressed as a whole rather than answered on the right like a ListRow. Its title sits beside when it came, a line or two more beneath, and a dot marks it while it is unread; a read one quietens its title."
  >
    <Demo title="Notifications in a card" wide>
      <Card title="Notifications" padding="sm">
        <FeedRow
          title="Dune: Part Two is here"
          when="2 min ago"
          detail="Added to Films and ready to watch."
          media={
            <span className="flex size-10 items-center justify-center rounded-lg bg-wash text-muted">
              <Icon of={FilmIcon} size={18} />
            </span>
          }
          unread
          unreadLabel="New"
          onPress={() => undefined}
        />
        <FeedRow
          title="Your request was approved"
          when="1 h ago"
          detail="Arrival will be fetched in 4K."
          media={
            <span className="flex size-10 items-center justify-center rounded-lg bg-wash text-muted">
              <Icon of={BellIcon} size={18} />
            </span>
          }
          onPress={() => undefined}
        />
      </Card>
    </Demo>
  </Section>
);
FeedRowPage.displayName = 'FeedRowPage';

export { FeedRowPage };
