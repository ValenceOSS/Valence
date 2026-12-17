import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { BarChart } from '@ValenceLabs/graphs/components/BarChart/BarChart';

const HOURS = ['00', '03', '06', '09', '12', '15', '18', '21'].map((label, at) => ({
  label: `${label}:00`,
  value: [12, 4, 6, 18, 31, 38, 64, 52][at]!,
}));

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
BarChartPage.displayName = 'BarChartPage';

export { BarChartPage };
