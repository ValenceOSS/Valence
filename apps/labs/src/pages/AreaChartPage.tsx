import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { AreaChart } from '@ValenceLabs/graphs/components/AreaChart/AreaChart';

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
AreaChartPage.displayName = 'AreaChartPage';

export { AreaChartPage };
