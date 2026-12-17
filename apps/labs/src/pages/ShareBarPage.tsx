import {
  BookOpen,
  File,
  Film,
  HardDrive,
  MusicNote,
  Sparkles,
  Tv,
} from '@keyline-icons/react/fill';
import { RefreshCw } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ShareBar } from '@ValenceLabs/core/components/ShareBar/ShareBar';

const TB = (gb: number) => (gb >= 1000 ? `${(gb / 1000).toFixed(1)} TB` : `${Math.round(gb)} GB`);
const STORAGE = [
  { label: 'Shows', amount: 3600, colour: 'var(--color-success)', icon: Tv },
  { label: 'Anime', amount: 3590, colour: 'var(--color-error)', icon: Sparkles },
  { label: 'Movies', amount: 3100, colour: 'var(--color-accent)', icon: Film },
  { label: 'Music', amount: 103, colour: 'var(--color-highlight)', icon: MusicNote },
  { label: 'Books', amount: 55, colour: 'var(--color-busy)', icon: BookOpen },
  { label: 'Manga', amount: 14, colour: 'var(--color-busy)', icon: BookOpen },
  {
    label: 'Everything else',
    amount: 828,
    colour: 'var(--color-muted)',
    icon: File,
    about: 'What is on the disk that is not a library or Valence’s.',
  },
];
const VERSIONS = [
  '1.10.0',
  '1.11.0',
  '1.11.0-dev.6b95dbc',
  '1.11.0-dev.6c8bf60',
  '1.11.0-dev.d7a0537',
  '1.11.1-dev.4681dd9',
].map((label) => ({ label, amount: 1 }));

const ShareBarPage = () => (
  <Section
    title="ShareBar"
    note="It tells how a whole is shared out: the largest part big at the top, a thin bar split between the parts, and a key with each part's amount at the end of its row. Given a total, the room left after the parts is its last part, in grey. Parts with no colour of their own take shades of the accent from the largest down. Give parts a colour and an icon, as the storage card does, and the bar lights the part you point at, in the bar or the key, while a line under the headline tells its amount and what it is. The key's rows become buttons then, for opening the part. The bar is for the eye only; the key is what a screen reader reads, as a list."
  >
    <Demo title="Shares of a whole">
      <div style={{ width: 340 }}>
        <Card title="Version" look="shell">
          <ShareBar label="Version" parts={VERSIONS} />
        </Card>
      </div>
    </Demo>
    <Demo title="Storage, each part its own" wide>
      <Card look="shell">
        <ShareBar
          label="How /media is used"
          total={15000}
          format={TB}
          headline={{ value: '3.7 TB', caption: 'free of 15 TB' }}
          about={(share) => `${(share * 100).toFixed(1)}% of the disk.`}
          restIcon={HardDrive}
          restAbout="Room left on /media."
          columns={2}
          action={
            <Button variant="ghost" size="sm" icon={RefreshCw}>
              Rescan
            </Button>
          }
          parts={STORAGE}
        />
      </Card>
    </Demo>
    <Demo title="Disk usage, with the room left">
      <div style={{ width: 420 }}>
        <Card title="Disk usage" look="shell">
          <ShareBar
            label="/media, 8 TB"
            total={8000}
            format={TB}
            headline={{ value: '1.9 TB', caption: 'free of 8 TB on /media' }}
            parts={[
              { label: 'Films', amount: 3420 },
              { label: 'Shows', amount: 2150 },
              { label: 'Music', amount: 412 },
              { label: 'Valence', amount: 96 },
            ]}
          />
        </Card>
      </div>
    </Demo>
    <Demo title="Nothing yet">
      <div style={{ width: 340 }}>
        <Card title="Client" look="shell">
          <ShareBar label="Client" parts={[]} empty="Not enough servers to show yet." />
        </Card>
      </div>
    </Demo>
  </Section>
);
ShareBarPage.displayName = 'ShareBarPage';

export { ShareBarPage };
