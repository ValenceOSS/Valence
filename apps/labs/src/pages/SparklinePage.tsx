import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Sparkline } from '@ValenceLabs/graphs/components/Sparkline/Sparkline';

const LOAD = [22, 31, 28, 45, 39, 52, 48, 61, 57, 44, 49, 38];

const SparklinePage = () => (
  <Section
    title="Sparkline"
    note="Sparkline is drawn with visx, and is what CardSparkline draws with. It is a small line of how a reading has moved lately with no axes, to sit beside the reading it belongs to."
  >
    <Demo title="Tones">
      <div style={{ display: 'grid', gap: 16, width: 240 }}>
        {(['accent', 'success', 'warning', 'error', 'quiet'] as const).map((tone) => (
          <Sparkline key={tone} label={`Load, ${tone}`} points={LOAD} tone={tone} />
        ))}
      </div>
    </Demo>
  </Section>
);
SparklinePage.displayName = 'SparklinePage';

export { SparklinePage };
