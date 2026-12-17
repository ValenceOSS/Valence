import { useState } from 'react';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Slider } from '@ValenceLabs/core/components/Slider/Slider';
import { StepSlider } from '@ValenceLabs/core/components/StepSlider/StepSlider';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

const CHAPTERS = [
  { at: 0, name: 'Opening' },
  { at: 610, name: 'The signal' },
  { at: 1480, name: 'Heptapods' },
  { at: 2150, name: 'Non-zero-sum' },
];
const chapterAt = (v: number) => [...CHAPTERS].reverse().find((c) => v >= c.at)?.name ?? '';

const SliderPage = () => {
  const [volume, setVolume] = useState(60);
  const [years, setYears] = useState<[number, number]>([1990, 2010]);
  const [committed, setCommitted] = useState<number | null>(null);
  return (
    <>
      <Section
        title="One value"
        note="Slider is Base UI's Slider. The track swells under the pointer and the handle stretches with the speed it's dragged, then settles. valueLabel names the value above the handle while it's pointed at, focused or dragged, without a tooltip's delay; arrow keys step it, Page keys jump, Home and End go to the ends."
      >
        <Demo title="Volume" wide>
          <Field label="Volume" description={`${volume}%`}>
            <Slider
              aria-label="Volume"
              max={100}
              value={volume}
              onValueChange={setVolume}
              valueLabel={(v) => `${v}%`}
            />
          </Field>
        </Demo>
        <Demo title="Committed on release" wide>
          <Field
            label="Subtitle delay"
            description={
              committed === null ? 'Drag and let go.' : `Set to ${committed} ms when you let go.`
            }
          >
            <Slider
              aria-label="Subtitle delay"
              min={-2000}
              max={2000}
              step={50}
              defaultValue={0}
              notches={[0]}
              valueLabel={(v) => `${v > 0 ? '+' : ''}${v} ms`}
              onValueCommit={setCommitted}
            />
          </Field>
        </Demo>
      </Section>
      <Section
        title="A range"
        note="A range takes two handles. Each handle has its own name for screen readers, and they can't cross."
      >
        <Demo title="Release years" wide>
          <Field label="Released between" description={`${years[0]} and ${years[1]}`}>
            <Slider
              range
              aria-label="Released between"
              handleLabels={['From', 'To']}
              min={1920}
              max={2026}
              value={years}
              onValueChange={setYears}
              valueLabel={(v) => String(v)}
            />
          </Field>
        </Demo>
      </Section>
      <Section
        title="In a player"
        note="The player's seek bar, as today: notches split the track into chapters, the piece under the pointer brightens and bulges like liquid around it, a line marks where you're pointing, and renderPreview shows the time and chapter there. stretches mark parts such as an intro. slim and revealHandle are for compact bars; tone='overlay' is for over video."
      >
        <Demo title="Seek bar" wide>
          <div className="sl-video">
            <Slider
              aria-label="Move through Arrival"
              tone="overlay"
              max={2700}
              defaultValue={620}
              stretches={[{ from: 40, to: 130 }]}
              notches={CHAPTERS.slice(1).map((c) => c.at)}
              renderPreview={(v) => (
                <span className="sl-preview">
                  <b>{time(v)}</b>
                  <span>{chapterAt(v)}</span>
                </span>
              )}
            />
          </div>
        </Demo>
        <Demo title="Disabled" wide>
          <Slider aria-label="Disabled" max={10} defaultValue={4} disabled />
        </Demo>
      </Section>
      <Section
        title="Steps"
        note="StepSlider is for a choice between a few ordered steps rather than a number, on Base UI's Slider. The rail has a dot at each step, and the fill runs to the chosen one with a bar at its end, springing there when it's pressed or stepped with the keys and following the pointer when it's dragged. The step's name rolls in above and what it means is told below, and a screen reader hears the name rather than a number."
      >
        <Demo title="Transcoding effort">
          <div style={{ width: 340 }}>
            <StepSlider
              label="Transcoding effort"
              defaultValue="balanced"
              steps={[
                {
                  value: 'fastest',
                  label: 'Fastest',
                  detail: 'Starts playing straight away, at a lower picture quality.',
                },
                {
                  value: 'fast',
                  label: 'Fast',
                  detail: 'Quick to start, with a little less detail in busy scenes.',
                },
                {
                  value: 'balanced',
                  label: 'Balanced',
                  detail: 'Good picture quality without keeping the graphics card busy.',
                },
                {
                  value: 'quality',
                  label: 'Quality',
                  detail:
                    'Sharper picture, but takes longer to start and works the graphics card harder.',
                },
                {
                  value: 'best',
                  label: 'Best',
                  detail: 'The best picture it can make. Only for a powerful server.',
                },
              ]}
            />
          </div>
        </Demo>
      </Section>
    </>
  );
};
SliderPage.displayName = 'SliderPage';

export { SliderPage };
