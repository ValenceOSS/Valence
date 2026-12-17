import { Demo, Section } from '@ValenceLabsSite/lab/Demo';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { AreaChart } from '@ValenceLabs/graphs/components/AreaChart/AreaChart';
import { BarChart } from '@ValenceLabs/graphs/components/BarChart/BarChart';
import { Sparkline } from '@ValenceLabs/graphs/components/Sparkline/Sparkline';

const DAYS = [
  '1 Dec',
  '2 Dec',
  '3 Dec',
  '4 Dec',
  '5 Dec',
  '6 Dec',
  '7 Dec',
  '8 Dec',
  '9 Dec',
  '10 Dec',
  '11 Dec',
  '12 Dec',
  '13 Dec',
  '14 Dec',
];
const PLAYS = [42, 51, 47, 63, 58, 72, 94, 88, 61, 57, 66, 79, 101, 96].map((value, at) => ({
  label: DAYS[at]!,
  value,
}));
const SERVERS = [120, 180, 260, 410, 560, 720, 940, 1180, 1420, 1710, 1990, 2310, 2650, 3040].map(
  (value, at) => ({ label: DAYS[at]!, value }),
);
const HOURS = ['00', '03', '06', '09', '12', '15', '18', '21'].map((label, at) => ({
  label: `${label}:00`,
  value: [12, 4, 6, 18, 31, 38, 64, 52][at]!,
}));
const LOAD = [22, 31, 28, 45, 39, 52, 48, 61, 57, 44, 49, 38];

const AreaChartPage = () => (
  <>
    <Section
      title="AreaChart"
      note="AreaChart is drawn with visx. It shows how one reading has moved over time: a line softly filled beneath, over faint rows with their values at the start. Move along it and a guide, a dot and a tip follow the pointer to the nearest reading. It fills the width it's given and redraws when that changes."
    >
      <Demo title="Plays over two weeks" wide>
        <Card title="Plays" look="shell">
          <AreaChart label="Plays a day over the last two weeks" data={PLAYS} />
        </Card>
      </Demo>
      <Demo title="In another tone" wide>
        <Card title="Servers reporting" look="shell">
          <AreaChart
            label="Servers reporting over the last two weeks"
            data={SERVERS}
            tone="success"
            height={180}
          />
        </Card>
      </Demo>
    </Section>
  </>
);

const BarChartPage = () => (
  <Section
    title="BarChart"
    note="BarChart is drawn with visx. It puts amounts side by side, one rounded bar each over faint rows. The bar under the pointer lights in full and a tip above it tells its amount."
  >
    <Demo title="When people watch" wide>
      <Card title="Plays by time of day" look="shell">
        <BarChart label="Plays by time of day" data={HOURS} />
      </Card>
    </Demo>
  </Section>
);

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

export { AreaChartPage, BarChartPage, SparklinePage };
