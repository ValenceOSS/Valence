import { useParams, useRouter } from '@tanstack/react-router';
import { CloudOff as CloudOffIcon } from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { useHeldFiles } from '@ValenceClient/downloads/useHeldFiles';
import { PlayingAKeptFile } from '@ValenceScreens/components/PlayingAKeptFile/PlayingAKeptFile';
import { say } from '@ValenceI18n/say';

/**
 * Plays a download from this device rather than from the server, in the same player as anything
 * else, and goes back to wherever it was opened from when somebody is done.
 */
const KeptPlayerPage = () => {
  const { downloadId } = useParams({ strict: false });
  const router = useRouter();
  const held = useHeldFiles();

  const file = held.find((one) => one.downloadId === downloadId && one.state === 'here') ?? null;
  const leave = () => {
    router.history.back();
  };

  if (file === null) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4">
        <EmptyState
          size="page"
          icon={CloudOffIcon}
          title={say('screens.keptPlayerPage.thatIsNotOnThisDevice')}
          action={{ label: say('common.goBack'), onPress: leave }}
        />
      </main>
    );
  }

  return <PlayingAKeptFile file={file} onLeave={leave} />;
};

KeptPlayerPage.displayName = 'KeptPlayerPage';

export { KeptPlayerPage };
