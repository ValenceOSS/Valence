import { Bold, Italic, Link as LinkIcon, List, Underline } from '@keyline-icons/react';
import { Demo, Section } from '../lab/Demo';
import { Button } from '../ui/Button/Button';
import { Separator } from '../ui/Separator/Separator';

const SeparatorPage = () => (
  <Section title="Separator" note="Separator replaces DropdownSeparator, SelectSeparator and the rich text toolbar's divider, which each drew their own hairline. It's one line between things that belong apart, drawn on Base UI's Separator, so a screen reader hears where one set ends. It runs across by default, or upright between tools in a bar. Menus and selects use it inset to their padding, and a list of rows can inset it past their icons. Give it a label and the word sits in a gap in its middle, for a choice like signing in one way or another.">
    <Demo title="Across, in a stack of settings">
      <div style={{ display: 'grid', gap: 12, width: 320, fontSize: 14 }}>
        <span>Playback</span>
        <Separator />
        <span>Subtitles</span>
        <Separator look="dashed" />
        <span>Downloads</span>
        <Separator look="fade" />
        <span>About</span>
      </div>
    </Demo>
    <Demo title="Upright, between tools">
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: 4, border: '1px solid var(--color-border)', borderRadius: 14 }}>
        <Button variant="ghost" size="sm" icon={Bold} label="Bold" />
        <Button variant="ghost" size="sm" icon={Italic} label="Italic" />
        <Button variant="ghost" size="sm" icon={Underline} label="Underline" />
        <Separator orientation="vertical" inset="menu" />
        <Button variant="ghost" size="sm" icon={List} label="List" />
        <Button variant="ghost" size="sm" icon={LinkIcon} label="Link" />
      </div>
    </Demo>
    <Demo title="With a word in the middle">
      <div style={{ display: 'grid', gap: 14, width: 300 }}>
        <Button variant="primary">Sign in with Valence</Button>
        <Separator label="or" />
        <Button variant="secondary">Use a passkey</Button>
      </div>
    </Demo>
  </Section>
);
SeparatorPage.displayName = 'SeparatorPage';

export { SeparatorPage };
