import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { ProgrammeGuide } from '@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide';
import { CHANNELS } from '@ValenceLabsSite/pages/media/CHANNELS';
import { scheduleOf } from '@ValenceLabsSite/pages/media/scheduleOf';

const HOUR_MS = 60 * 60 * 1000;

const TICK_MS = 15_000;

const WITH_LOGOS = new Set([
  'harbour-one',
  'northlight',
  'kestrel',
  'atlas-history',
  'brightside',
  'cinema-plus',
  'field-sport',
  'world-24',
]);

/**
 * The lab's guide, opened at the time now and kept moving, with a channel playing that can be
 * changed by pressing another.
 *
 * @param isFew - Whether to show only the first few channels.
 */
const Guide = ({ isFew = false }: { isFew?: boolean }) => {
  const [now, setNow] = useState(() => Date.now());
  const [from] = useState(() => Math.floor(now / HOUR_MS) * HOUR_MS - HOUR_MS);
  const until = from + 6 * HOUR_MS;
  const [playingId, setPlayingId] = useState<string>('northlight');
  const channels = (isFew ? CHANNELS.slice(0, 4) : CHANNELS).map((channel) => ({
    id: channel.id,
    name: channel.name,
    logo: WITH_LOGOS.has(channel.id) ? `/channels/${channel.id}.png` : null,
    isUnavailable: channel.id === 'parliament',
  }));

  useEffect(() => {
    const ticking = setInterval(() => {
      setNow(Date.now());
    }, TICK_MS);

    return () => {
      clearInterval(ticking);
    };
  }, []);

  return (
    <ProgrammeGuide
      label="Guide"
      channels={channels}
      programmes={scheduleOf(from, until)}
      from={from}
      until={until}
      now={now}
      playingId={playingId}
      onChoose={setPlayingId}
      className={isFew ? 'h-[340px]' : 'h-[560px]'}
    />
  );
};
Guide.displayName = 'Guide';

const ProgrammeGuidePage = () => (
  <Section
    title="ProgrammeGuide"
    note="A ProgrammeGuide is a television's guide: the channels down the side as their logos, or their names where they have none, held in place as the hours scroll; the times along the top, held as the channels scroll; and the programmes as tiles along each row, pressed to watch. A line with the time at its head marks the time now. What is playing is filled in the accent colour with how far through it is along its top, its channel is ringed, every programme says when it is on and what is on now how long is left, and what has finished is dimmed. A channel with no guide says it is live without one. It opens a little before now, and only the rows near the view are drawn, so a list of thousands opens as quickly as ten. The words come from the caller, in English unless told otherwise."
  >
    <Demo title="Every channel, one playing" flush>
      <Guide />
    </Demo>
    <Demo title="A few channels" flush>
      <Guide isFew />
    </Demo>
  </Section>
);
ProgrammeGuidePage.displayName = 'ProgrammeGuidePage';

export { ProgrammeGuidePage };
