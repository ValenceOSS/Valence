import { useRef } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { during } from '@ValenceLabs/core/components/Toast/during';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { say } from '@ValenceLabs/core/components/Toast/say';
import { warn } from '@ValenceLabs/core/components/Toast/warn';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { working } from '@ValenceLabs/core/components/Toast/working';
import { Toaster } from '@ValenceLabs/core/components/Toaster/Toaster';

const wait = (ms: number, fails = false) =>
  new Promise<number>((done, fail) =>
    setTimeout(() => (fails ? fail(new Error('The server stopped answering')) : done(214)), ms),
  );

const NowPlaying = () => {
  const n = useRef(0);
  return (
    <div className="ts-player">
      <Toaster where="player" position="top-center" contained label="Player notifications" />
      <div className="ts-player-bar">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            n.current += 1;
            say('Subtitles on', { description: 'English (SDH)', compact: true, where: 'player' });
          }}
        >
          Subtitles
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            failed('Lost the connection', {
              description: 'Paused at 1:12:40',
              compact: true,
              where: 'player',
              action: {
                label: 'Retry',
                onPress: () => worked('Back on', { compact: true, where: 'player' }),
              },
            })
          }
        >
          Lose connection
        </Button>
      </div>
    </div>
  );
};
NowPlaying.displayName = 'NowPlaying';

const ToastPage = () => (
  <>
    <Toaster />
    <Section
      title="Toast"
      note="Toast is built on Base UI's Toast. Toasts are drawn as the repo's notice card, framed twice like a dialog: a mark, what happened and a line more, tags, and a dismiss button, with a footer for an action and a count down to closing. They arrive at the bottom right, newest in front with older ones tucked behind it, and fan out to be read when pointed at; four show at most. Pointing at them, or leaving the tab, holds their timers and the countdown. Swipe one right or down to dismiss it. Callers use say, worked, failed, warn and working, or during, which shows a spinning mark while work runs and then turns the same toast into how it went."
    >
      <Demo title="Each kind" wide>
        <Row>
          <Button variant="secondary" onClick={() => say('Arrival was added to Watch later')}>
            Info
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              worked('Settings saved', { description: 'Changes apply on the next play.' })
            }
          >
            Worked
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              failed('Couldn’t reach the server', {
                description: 'Check that Valence is running on Home.',
              })
            }
          >
            Failed
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              warn('Transcoding is slow', { description: 'Hardware acceleration is off.' })
            }
          >
            Warning
          </Button>
          <Button
            variant="secondary"
            onClick={() => working('Downloading Dune: Part Two', { staysUntilDismissed: true })}
          >
            Working
          </Button>
        </Row>
      </Demo>
      <Demo title="Action and countdown" wide>
        <Row>
          <Button
            variant="error"
            onClick={() =>
              worked('Playlist deleted', {
                description: 'Sunday films, 12 titles',
                countdown: { lead: 'Gone for good in' },
                action: { label: 'Undo', onPress: () => say('Playlist restored') },
              })
            }
          >
            Delete playlist
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              failed('Sign-in failed', {
                countdown: true,
                action: { label: 'Try again', onPress: () => worked('Signed in') },
              })
            }
          >
            Fail with retry
          </Button>
        </Row>
      </Demo>
      <Demo title="While work runs" wide>
        <Row>
          <Button
            variant="secondary"
            onClick={() => {
              void during(
                'Scanning Films',
                wait(2500),
                (found) => ({ worked: `Found ${found} new titles` }),
                { tags: ['Films', '/media/films'] },
              ).catch(() => undefined);
            }}
          >
            Scan library
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              void during('Refreshing metadata', wait(2000, true), () => ({
                worked: 'Metadata refreshed',
              })).catch(() => undefined);
            }}
          >
            Scan that fails
          </Button>
        </Row>
      </Demo>
    </Section>
    <Section
      title="Over the player"
      note="The player goes fullscreen, which would hide toasts sent to the page, so it holds its own Toaster that takes only toasts sent to where='player'. There they're one slim pill at the top centre, clear of the controls."
    >
      <Demo title="Player" wide>
        <NowPlaying />
      </Demo>
    </Section>
  </>
);
ToastPage.displayName = 'ToastPage';

export { ToastPage };
