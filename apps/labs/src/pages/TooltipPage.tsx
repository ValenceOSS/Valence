import {
  Bold,
  Code,
  Italic,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Strikethrough,
  Underline,
} from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import { TruncatedText } from '@ValenceLabs/core/components/TruncatedText/TruncatedText';

const PlayerControls = () => (
  <Row>
    <Button variant="ghost" icon={Shuffle} label="Shuffle" />
    <Button variant="ghost" icon={SkipBack} label="Previous" shortcut={['mod', '←']} />
    <Button variant="primary" shape="pill" icon={Play} label="Play" shortcut={['Space']} />
    <Button variant="ghost" icon={SkipForward} label="Next" shortcut={['mod', '→']} />
    <Button variant="ghost" icon={Repeat} label="Repeat" />
  </Row>
);
PlayerControls.displayName = 'PlayerControls';

const Toolbar = () => (
  <TooltipGroup arrow>
    <div className="tt-bar" role="toolbar" aria-label="Formatting">
      <Button variant="ghost" size="sm" icon={Bold} label="Bold" shortcut={['mod', 'B']} />
      <Button variant="ghost" size="sm" icon={Italic} label="Italic" shortcut={['mod', 'I']} />
      <Button
        variant="ghost"
        size="sm"
        icon={Underline}
        label="Underline"
        shortcut={['mod', 'U']}
      />
      <Button variant="ghost" size="sm" icon={Strikethrough} label="Strikethrough" />
      <Button variant="ghost" size="sm" icon={Code} label="Code" shortcut={['mod', 'E']} />
    </div>
  </TooltipGroup>
);
Toolbar.displayName = 'Toolbar';

const Detail = () => (
  <Row>
    <Tooltip
      label="Dune Part Two"
      detail={'Dune.Part.Two.2024.2160p.UHD.BluRay.REMUX.HDR.DV.TrueHD.Atmos.7.1-FGT.mkv'}
    >
      <span className="tt-file" tabIndex={0}>
        Dune Part Two
      </span>
    </Tooltip>
    <Tooltip label="Opens below" side="bottom">
      <span className="tt-file" tabIndex={0}>
        Below
      </span>
    </Tooltip>
  </Row>
);
Detail.displayName = 'Detail';

const Arrow = () => (
  <Row>
    {(['top', 'bottom', 'inline-start', 'inline-end'] as const).map((side) => (
      <Tooltip key={side} label={`On the ${side.replace('inline-', '')}`} side={side} arrow>
        <span className="tt-file" tabIndex={0}>
          {side.replace('inline-', '')}
        </span>
      </Tooltip>
    ))}
  </Row>
);
Arrow.displayName = 'Arrow';

const TooltipPage = () => (
  <>
    <Section
      title="Tooltip"
      note="Tooltip is built on Base UI's Tooltip: it names a control for the pointer that has stopped on it, in a chip of the page's colours turned over, ink for a ground and the ground for its words, so it reads as a label on every surface rather than one more button. It grows from the edge nearest the control after 250 milliseconds, and keyboard focus shows it too. Button shows its label as a tooltip on its own, with its shortcut in caps after the name; tooltip={false} turns that off. TooltipScope, wrapped once at the root, makes the next name instant once one is showing, so a row of icons feels quick rather than reluctant. arrow adds a point toward the control, which follows it when the chip has to slide to stay on screen."
    >
      <Demo title="Buttons name themselves">
        <PlayerControls />
      </Demo>
      <Demo title="A line of detail, and sides">
        <Detail />
      </Demo>
      <Demo title="With an arrow">
        <Arrow />
      </Demo>
    </Section>
    <Section
      title="Sharing one"
      note="TooltipGroup gives a toolbar or a rail one chip that glides to each control the pointer moves on to and changes its words, rather than closing and opening again. The Sidebar's rail and Pagination's dots use it now."
    >
      <Demo title="A toolbar">
        <Toolbar />
      </Demo>
    </Section>
    <Section
      title="Only when cut short"
      note="TruncatedText ends a line in an ellipsis where it runs out of room, and only then says the whole of itself in a tooltip, so nothing cut short is out of reach and nothing that fits gains a tooltip repeating it. It measures again as its room changes."
    >
      <Demo title="A narrow and a wide name">
        <div className="flex flex-col gap-2 text-sm text-text">
          <span className="w-32">
            <TruncatedText text="Living room television, downstairs" />
          </span>
          <span className="w-72">
            <TruncatedText text="Kitchen speaker" />
          </span>
        </div>
      </Demo>
    </Section>
  </>
);
TooltipPage.displayName = 'TooltipPage';

export { TooltipPage };
