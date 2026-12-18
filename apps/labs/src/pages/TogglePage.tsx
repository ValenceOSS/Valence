import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Grid2x2,
  Italic,
  List,
  Monitor,
  Moon,
  Repeat,
  Shuffle,
  Strikethrough,
  Sun,
  Underline,
} from '@keyline-icons/react';
import {
  AlignCenter as AlignCenterFill,
  AlignLeft as AlignLeftFill,
  AlignRight as AlignRightFill,
  Bold as BoldFill,
  Grid2x2 as Grid2x2Fill,
  Italic as ItalicFill,
  List as ListFill,
  Monitor as MonitorFill,
  Moon as MoonFill,
  Repeat as RepeatFill,
  Shuffle as ShuffleFill,
  Strikethrough as StrikethroughFill,
  Sun as SunFill,
  Underline as UnderlineFill,
} from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const ToggleSection = () => {
  const [shuffle, setShuffle] = useState(false);
  return (
    <Section
      title="Toggle"
      note="Toggle is Base UI's Toggle: a button that stays pressed until pressed again, with Button's looks and sizes. Screen readers hear it as pressed or not pressed. An icon-only toggle takes label for its name."
    >
      <Demo title="On its own">
        <div className="tg-row">
          <Toggle
            icon={Shuffle}
            pressedIcon={ShuffleFill}
            label="Shuffle"
            pressed={shuffle}
            onPressedChange={setShuffle}
          />
          <Toggle icon={Repeat} pressedIcon={RepeatFill} label="Repeat" defaultPressed />
          <Toggle
            variant="secondary"
            icon={Shuffle}
            pressedIcon={ShuffleFill}
            pressed={shuffle}
            onPressedChange={setShuffle}
          >
            Shuffle
          </Toggle>
          <Toggle variant="outline" defaultPressed>
            Subtitles
          </Toggle>
          <Toggle disabled icon={Repeat} pressedIcon={RepeatFill} label="Repeat (disabled)" />
        </div>
        <p className="muted">Shuffle is {shuffle ? 'on' : 'off'}.</p>
      </Demo>
    </Section>
  );
};
ToggleSection.displayName = 'ToggleSection';

const SegmentedSection = () => {
  const [view, setView] = useState('albums');
  return (
    <Section
      title="Segmented"
      note="In ToggleGroup's segmented look, the chosen one sits on a primary mark, its icon turning solid; exactly one is chosen, and pressing the chosen one again keeps it. The mark slides to the new choice. Arrow keys move between them; fill stretches it across its container."
    >
      <Demo title="Views" wide>
        <div className="in-stack">
          <ToggleGroup label="Show" value={view} onValueChange={setView}>
            <Toggle value="albums">Albums</Toggle>
            <Toggle value="artists">Artists</Toggle>
            <Toggle value="songs">Songs</Toggle>
            <Toggle value="playlists">Playlists</Toggle>
          </ToggleGroup>
          <p className="muted">Showing {view}.</p>
        </div>
      </Demo>
      <Demo title="Sizes and icons" wide>
        <div className="in-stack">
          {(['xs', 'sm', 'md'] as const).map((s) => (
            <ToggleGroup key={s} label={`Layout, ${s}`} size={s} defaultValue="grid">
              <Toggle value="grid" icon={Grid2x2} pressedIcon={Grid2x2Fill}>
                Grid
              </Toggle>
              <Toggle value="list" icon={List} pressedIcon={ListFill}>
                List
              </Toggle>
            </ToggleGroup>
          ))}
        </div>
      </Demo>
      <Demo title="Filling a panel" wide>
        <ToggleGroup label="Theme" fill defaultValue="system">
          <Toggle value="light" icon={Sun} pressedIcon={SunFill}>
            Light
          </Toggle>
          <Toggle value="dark" icon={Moon} pressedIcon={MoonFill}>
            Dark
          </Toggle>
          <Toggle value="system" icon={Monitor} pressedIcon={MonitorFill}>
            System
          </Toggle>
        </ToggleGroup>
      </Demo>
      <Demo title="Disabled" wide>
        <ToggleGroup label="Quality" disabled defaultValue="auto">
          <Toggle value="auto">Auto</Toggle>
          <Toggle value="1080">1080p</Toggle>
          <Toggle value="4k">4K</Toggle>
        </ToggleGroup>
      </Demo>
    </Section>
  );
};
SegmentedSection.displayName = 'SegmentedSection';

const ToolsSection = () => {
  const [marks, setMarks] = useState<string[]>(['bold']);
  return (
    <Section
      title="Tools"
      note="The tools look is a row of separate toggles that can be on together, as in a text toolbar, so it takes multiple. When exactly one of a set is on, such as alignment, it's the segmented look, with icon-only segments."
    >
      <Demo title="Several at once" wide>
        <div className="in-stack">
          <ToggleGroup
            label="Text style"
            look="tools"
            size="sm"
            multiple
            value={marks}
            onValueChange={setMarks}
          >
            <Toggle value="bold" icon={Bold} pressedIcon={BoldFill} label="Bold" />
            <Toggle value="italic" icon={Italic} pressedIcon={ItalicFill} label="Italic" />
            <Toggle
              value="underline"
              icon={Underline}
              pressedIcon={UnderlineFill}
              label="Underline"
            />
            <Toggle
              value="strike"
              icon={Strikethrough}
              pressedIcon={StrikethroughFill}
              label="Strikethrough"
            />
          </ToggleGroup>
          <p className="muted">On: {marks.length === 0 ? 'none' : marks.join(', ')}.</p>
        </div>
      </Demo>
      <Demo title="One of them, icons only" wide>
        <ToggleGroup label="Alignment" size="sm" defaultValue="left">
          <Toggle value="left" icon={AlignLeft} pressedIcon={AlignLeftFill} label="Align left" />
          <Toggle
            value="center"
            icon={AlignCenter}
            pressedIcon={AlignCenterFill}
            label="Align centre"
          />
          <Toggle
            value="right"
            icon={AlignRight}
            pressedIcon={AlignRightFill}
            label="Align right"
          />
        </ToggleGroup>
      </Demo>
    </Section>
  );
};
ToolsSection.displayName = 'ToolsSection';

const TogglePage = () => (
  <>
    <ToggleSection />
    <SegmentedSection />
    <ToolsSection />
  </>
);
TogglePage.displayName = 'TogglePage';

export { TogglePage };
