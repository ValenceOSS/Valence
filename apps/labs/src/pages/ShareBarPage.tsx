import { Demo, Section } from '../lab/Demo';
import { Card } from '../ui/Card/Card';
import { ShareBar } from '../ui/ShareBar/ShareBar';

const TB = (gb: number) => (gb >= 1000 ? `${(gb / 1000).toFixed(1)} TB` : `${Math.round(gb)} GB`);
const VERSIONS = ['1.10.0', '1.11.0', '1.11.0-dev.6b95dbc', '1.11.0-dev.6c8bf60', '1.11.0-dev.d7a0537', '1.11.1-dev.4681dd9'].map((label) => ({ label, amount: 1 }));

const ShareBarPage = () => (
  <Section title="ShareBar" note="ShareBar replaces CardUsage and the metrics site's share cards. It tells how a whole is shared out: the largest part big at the top, a bar split between the parts in shades of the accent from the largest down, and a key with each part's amount at the end of its row. Given a total, the room left after the parts is its last part, in grey. The bar is for the eye only; the key is what a screen reader reads, as a list.">
    <Demo title="Shares of a whole">
      <div style={{ width: 340 }}>
        <Card title="Version" look="shell"><ShareBar label="Version" parts={VERSIONS} /></Card>
      </div>
    </Demo>
    <Demo title="Disk usage, with the room left">
      <div style={{ width: 420 }}>
        <Card title="Disk usage" look="shell">
          <ShareBar label="/media, 8 TB" total={8000} format={TB} headline={{ value: '1.9 TB', caption: 'free of 8 TB on /media' }} parts={[{ label: 'Films', amount: 3420 }, { label: 'Shows', amount: 2150 }, { label: 'Music', amount: 412 }, { label: 'Valence', amount: 96 }]} />
        </Card>
      </div>
    </Demo>
    <Demo title="Nothing yet">
      <div style={{ width: 340 }}>
        <Card title="Client" look="shell"><ShareBar label="Client" parts={[]} empty="Not enough servers to show yet." /></Card>
      </div>
    </Demo>
  </Section>
);

export { ShareBarPage };
