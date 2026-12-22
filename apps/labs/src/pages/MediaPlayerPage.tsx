import { useState } from 'react';
import { Record } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { MediaPlayer } from '@ValenceLabs/core/components/MediaPlayer/MediaPlayer';

const MINUTE_MS = 60_000;

/**
 * The lab's live channel, a quarter of an hour into a programme, with a button to record it.
 */
const LiveChannel = () => {
  const [startsAt] = useState(() => Date.now() - 15 * MINUTE_MS);
  const [isRecording, setIsRecording] = useState(false);

  return (
    <MediaPlayer
      label="Gotham Nights"
      detail="2 · Northlight"
      src="/media/evening.mp4"
      poster="/media/evening.jpg"
      isLive
      live={{ startsAt, endsAt: startsAt + 60 * MINUTE_MS, now: startsAt + 15 * MINUTE_MS }}
      actions={
        <Button
          variant="ghost"
          size="lg"
          shape="pill"
          icon={Record}
          label={isRecording ? 'Stop recording' : 'Record'}
          pressed={isRecording}
          onClick={() => {
            setIsRecording((was) => !was);
          }}
        />
      }
    />
  );
};
LiveChannel.displayName = 'LiveChannel';

const MediaPlayerPage = () => (
  <Section
    title="MediaPlayer"
    note="A MediaPlayer plays anything: films and episodes, and live television. What is playing sits across the top of the picture, and along its foot a bar to move through it over play, a jump either way, the sound, the time and full screen; pressing the time shows what is left instead. Something live has no bar to move through; it says it is live and shows how far through the programme it is and how long is left instead. The controls rest while it plays and the pointer is still, and come back when it moves. Pressing the picture plays or pauses it; Space or K does too, M mutes, F goes full screen, and the arrows jump and turn the sound up and down. A caller that attaches a stream rather than a file is handed the picture to attach it to, and anything more, such as recording, sits at the end of the controls. The words come from the caller, in English unless told otherwise."
  >
    <Demo title="A film" wide>
      <MediaPlayer
        label="Evening"
        detail="2026 · Short"
        src="/media/evening.mp4"
        poster="/media/evening.jpg"
      />
    </Demo>
    <Demo title="Live television" wide>
      <LiveChannel />
    </Demo>
  </Section>
);
MediaPlayerPage.displayName = 'MediaPlayerPage';

export { MediaPlayerPage };
