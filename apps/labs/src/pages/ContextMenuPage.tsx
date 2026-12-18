import {
  Bin,
  Check,
  Copy,
  Download,
  Film,
  Folder,
  Info,
  Link,
  ListPlus,
  Play,
  Share,
  SquarePen,
  Captions,
  Gauge,
  Eye,
} from '@keyline-icons/react';
import { useState } from 'react';
import { ContextMenuRoot } from '@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot';
import { ContextMenuTrigger } from '@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger';
import { DropdownCheckboxItem } from '@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { DropdownSubmenu } from '@ValenceLabs/core/components/DropdownSubmenu/DropdownSubmenu';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

const FILES = [
  { name: 'Arrival (2016).mkv', size: '18.2 GB' },
  { name: 'Severance S02E01.mkv', size: '3.1 GB' },
  { name: 'Dune Part Two (2024).mkv', size: '24.6 GB' },
];

const ContextMenuPage = () => {
  const [watched, setWatched] = useState(false);
  const [view, setView] = useState('grid');
  const [hidden, setHidden] = useState(false);
  return (
    <>
      <Section
        title="Right-click"
        note="A ContextMenu is the Dropdown's popup and items, opened from where you right-click or long-press. It bounces out of the pointer in both directions at once, because there's no button to grow from, and closes back into the same point. Items, the gliding highlight, the rise, submenus and the red destructive tone all come from Dropdown."
      >
        <Demo title="On a poster">
          <ContextMenuRoot>
            <ContextMenuTrigger className="cm-poster">
              <span className="cm-art">
                <Film aria-hidden="true" />
              </span>
              <b>Arrival</b>
              <span className="muted">2016 · Right-click the poster</span>
            </ContextMenuTrigger>
            <DropdownPopup>
              <DropdownItem icon={Play} shortcut="↵">
                Play
              </DropdownItem>
              <DropdownCheckboxItem
                icon={Check}
                checked={watched}
                onCheckedChange={(v: boolean) => setWatched(v)}
              >
                Watched
              </DropdownCheckboxItem>
              <DropdownItem icon={ListPlus}>Add to playlist</DropdownItem>
              <Separator inset="menu" />
              <DropdownItem icon={Info} shortcut="⌘I">
                Details
              </DropdownItem>
              <DropdownItem icon={SquarePen}>Fix match</DropdownItem>
              <DropdownItem icon={Share}>Share</DropdownItem>
              <Separator inset="menu" />
              <DropdownItem icon={Bin} tone="error" shortcut="⌫">
                Remove from library
              </DropdownItem>
            </DropdownPopup>
          </ContextMenuRoot>
        </Demo>
        <Demo title="On rows of a list">
          <div className="cm-list">
            {FILES.map((f) => (
              <ContextMenuRoot key={f.name}>
                <ContextMenuTrigger className="cm-row">
                  <Folder aria-hidden="true" />
                  <span>{f.name}</span>
                  <span className="muted">{f.size}</span>
                </ContextMenuTrigger>
                <DropdownPopup>
                  <DropdownItem icon={Play}>Play</DropdownItem>
                  <DropdownItem icon={Download}>Download</DropdownItem>
                  <DropdownItem icon={Copy} shortcut="⌘C">
                    Copy path
                  </DropdownItem>
                  <DropdownItem icon={Link}>Copy link</DropdownItem>
                  <Separator inset="menu" />
                  <DropdownItem icon={Bin} tone="error">
                    Delete file
                  </DropdownItem>
                </DropdownPopup>
              </ContextMenuRoot>
            ))}
          </div>
        </Demo>
        <Demo title="With submenus and toggles" wide>
          <ContextMenuRoot>
            <ContextMenuTrigger className="cm-canvas">
              Right-click anywhere in this area
            </ContextMenuTrigger>
            <DropdownPopup>
              <DropdownGroup label="View">
                <DropdownRadioGroup value={view} onValueChange={(v: string) => setView(v)}>
                  <DropdownRadioItem value="grid">Posters</DropdownRadioItem>
                  <DropdownRadioItem value="list">List</DropdownRadioItem>
                  <DropdownRadioItem value="wall">Wall</DropdownRadioItem>
                </DropdownRadioGroup>
              </DropdownGroup>
              <Separator inset="menu" />
              <DropdownCheckboxItem
                icon={Eye}
                checked={hidden}
                onCheckedChange={(v: boolean) => setHidden(v)}
              >
                Show hidden titles
              </DropdownCheckboxItem>
              <DropdownSubmenu label="Quality" icon={Gauge}>
                <DropdownRadioGroup defaultValue="auto">
                  <DropdownRadioItem value="auto">Automatic</DropdownRadioItem>
                  <DropdownRadioItem value="4k">4K</DropdownRadioItem>
                  <DropdownRadioItem value="1080">1080p</DropdownRadioItem>
                </DropdownRadioGroup>
              </DropdownSubmenu>
              <DropdownSubmenu label="Subtitles" icon={Captions}>
                <DropdownRadioGroup defaultValue="en">
                  <DropdownRadioItem value="off">Off</DropdownRadioItem>
                  <DropdownRadioItem value="en">English</DropdownRadioItem>
                  <DropdownRadioItem value="fr">French</DropdownRadioItem>
                  <DropdownRadioItem value="de">German</DropdownRadioItem>
                </DropdownRadioGroup>
              </DropdownSubmenu>
              <Separator inset="menu" />
              <DropdownItem icon={Folder}>Open in Finder</DropdownItem>
            </DropdownPopup>
          </ContextMenuRoot>
        </Demo>
      </Section>
    </>
  );
};
ContextMenuPage.displayName = 'ContextMenuPage';

export { ContextMenuPage };
