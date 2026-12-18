import {
  Bin,
  Check,
  ClipboardList,
  Download as DownloadIcon,
  GlobeSearch,
  Grid2x2,
  SlidersHorizontal,
  Copy,
  Download,
  Film,
  Folder,
  Link,
  ListPlus,
  MoreHorizontal,
  Settings,
  Share,
  SquarePen,
  Captions,
  Gauge,
  Language,
  Sparkles,
  Tv,
} from '@keyline-icons/react';
import { useState } from 'react';
import {
  Filter as FilterFill,
  Folder as FolderFill,
  MoreHorizontal as MoreFill,
  Settings as SettingsFill,
} from '@keyline-icons/react/fill';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownCheckboxItem } from '@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { DropdownSubmenu } from '@ValenceLabs/core/components/DropdownSubmenu/DropdownSubmenu';
import { DropdownSwitchItem } from '@ValenceLabs/core/components/DropdownSwitchItem/DropdownSwitchItem';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

const DropdownPage = () => {
  const [show, setShow] = useState({ watched: true, progress: true, unwatched: false });
  const [sort, setSort] = useState('added');
  const [auto, setAuto] = useState(true);
  const [skip, setSkip] = useState(false);
  const [hdr, setHdr] = useState(true);
  const shown = Object.values(show).filter(Boolean).length;
  return (
    <>
      <Section
        title="Motion"
        note="Every menu grows out from behind the centre of its trigger on the bounce curve, wider before it's taller, and the items drift in after it. Closing runs the same path back on the mirrored curve, and the items stay until the last third. The trigger sits above the menu while it moves; nothing else does."
      >
        <Demo title="Actions, with shortcuts and a destructive item">
          <Row>
            <Button variant="secondary" icon={MoreFill}>
              Actions
              <ButtonMenu>
                <DropdownItem icon={SquarePen} shortcut="⌘E">
                  Edit details
                </DropdownItem>
                <DropdownItem icon={Copy} shortcut="⌘D">
                  Duplicate
                </DropdownItem>
                <DropdownItem icon={Download}>Download</DropdownItem>
                <DropdownItem icon={Share} disabled>
                  Share (disabled)
                </DropdownItem>
                <Separator inset="menu" />
                <DropdownItem icon={Bin} tone="error" shortcut="⌫">
                  Delete
                </DropdownItem>
              </ButtonMenu>
            </Button>
            <Button variant="ghost" icon={MoreFill} label="More actions">
              <ButtonMenu>
                <DropdownItem icon={Check}>Mark as watched</DropdownItem>
                <DropdownItem icon={ListPlus}>Add to playlist</DropdownItem>
                <Separator inset="menu" />
                <DropdownItem icon={Bin} tone="error">
                  Remove
                </DropdownItem>
              </ButtonMenu>
            </Button>
          </Row>
        </Demo>
        <Demo title="Checkbox and radio items, with group labels">
          <Row>
            <Button variant="secondary" icon={FilterFill}>
              {`Filter · ${shown} shown`}
              <ButtonMenu align="start">
                <DropdownGroup label="Show">
                  <DropdownCheckboxItem
                    checked={show.watched}
                    onCheckedChange={(v: boolean) => setShow((s) => ({ ...s, watched: v }))}
                  >
                    Watched
                  </DropdownCheckboxItem>
                  <DropdownCheckboxItem
                    checked={show.progress}
                    onCheckedChange={(v: boolean) => setShow((s) => ({ ...s, progress: v }))}
                  >
                    In progress
                  </DropdownCheckboxItem>
                  <DropdownCheckboxItem
                    checked={show.unwatched}
                    onCheckedChange={(v: boolean) => setShow((s) => ({ ...s, unwatched: v }))}
                  >
                    Unwatched
                  </DropdownCheckboxItem>
                </DropdownGroup>
                <Separator inset="menu" />
                <DropdownGroup label="Sort by">
                  <DropdownRadioGroup value={sort} onValueChange={(v: string) => setSort(v)}>
                    <DropdownRadioItem value="added">Date added</DropdownRadioItem>
                    <DropdownRadioItem value="title">Title</DropdownRadioItem>
                    <DropdownRadioItem value="year">Year</DropdownRadioItem>
                  </DropdownRadioGroup>
                </DropdownGroup>
              </ButtonMenu>
            </Button>
          </Row>
        </Demo>
        <Demo title="Switch items and a submenu">
          <Row>
            <Button variant="secondary" icon={SettingsFill}>
              Player
              <ButtonMenu align="start">
                <DropdownSwitchItem
                  icon={Sparkles}
                  checked={auto}
                  onCheckedChange={(v: boolean) => setAuto(v)}
                >
                  Autoplay next
                </DropdownSwitchItem>
                <DropdownSwitchItem
                  icon={Film}
                  checked={skip}
                  onCheckedChange={(v: boolean) => setSkip(v)}
                >
                  Skip intros
                </DropdownSwitchItem>
                <DropdownSwitchItem
                  icon={Tv}
                  checked={hdr}
                  onCheckedChange={(v: boolean) => setHdr(v)}
                >
                  HDR
                </DropdownSwitchItem>
                <Separator inset="menu" />
                <DropdownSubmenu label="Quality" icon={Gauge}>
                  <DropdownRadioGroup defaultValue="auto">
                    <DropdownRadioItem value="auto">Automatic</DropdownRadioItem>
                    <DropdownRadioItem value="4k">4K</DropdownRadioItem>
                    <DropdownRadioItem value="1080">1080p</DropdownRadioItem>
                    <DropdownRadioItem value="720">720p</DropdownRadioItem>
                  </DropdownRadioGroup>
                </DropdownSubmenu>
                <DropdownSubmenu label="Subtitles" icon={Captions}>
                  <DropdownRadioGroup defaultValue="en">
                    <DropdownRadioItem value="off">Off</DropdownRadioItem>
                    <DropdownRadioItem value="en">English</DropdownRadioItem>
                    <DropdownRadioItem value="fr">French</DropdownRadioItem>
                  </DropdownRadioGroup>
                </DropdownSubmenu>
                <DropdownSubmenu label="Audio" icon={Language}>
                  <DropdownRadioGroup defaultValue="orig">
                    <DropdownRadioItem value="orig">Original</DropdownRadioItem>
                    <DropdownRadioItem value="dub">English dub</DropdownRadioItem>
                  </DropdownRadioGroup>
                </DropdownSubmenu>
              </ButtonMenu>
            </Button>
          </Row>
        </Demo>
        <Demo title="Opening upwards when there's no room below">
          <Row>
            <Button variant="outline" icon={FolderFill}>
              Move to
              <ButtonMenu side="top" align="start">
                <DropdownItem icon={Folder}>Films</DropdownItem>
                <DropdownItem icon={Folder}>Shows</DropdownItem>
                <DropdownItem icon={Folder}>Kids</DropdownItem>
                <Separator inset="menu" />
                <DropdownItem icon={Link}>New library…</DropdownItem>
              </ButtonMenu>
            </Button>
          </Row>
        </Demo>
      </Section>
      <Section
        title="Pages and counts"
        note="An item given an href is a link to a page rather than an action, marked when it's the page you're on. A badge sits at an item's end, such as how many requests are waiting, and a group label names what the items belong to."
      >
        <Demo title="The pages under Requests">
          <Row>
            <Button variant="secondary" icon={Grid2x2}>
              Requests
              <ButtonMenu align="start">
                <DropdownGroup label="Requests">
                  <DropdownItem href="#/dropdown" icon={Grid2x2} current>
                    Requests
                  </DropdownItem>
                  <DropdownItem
                    href="#/dropdown"
                    icon={ClipboardList}
                    badge={
                      <Badge tone="error" soft size="tally">
                        1
                      </Badge>
                    }
                  >
                    Catalogue
                  </DropdownItem>
                  <DropdownItem href="#/dropdown" icon={GlobeSearch}>
                    Indexers
                  </DropdownItem>
                  <DropdownItem href="#/dropdown" icon={SlidersHorizontal}>
                    Quality profiles
                  </DropdownItem>
                  <DropdownItem
                    href="#/dropdown"
                    icon={DownloadIcon}
                    badge={
                      <Badge tone="info" soft size="tally" icon={null}>
                        3
                      </Badge>
                    }
                  >
                    Downloads
                  </DropdownItem>
                </DropdownGroup>
              </ButtonMenu>
            </Button>
          </Row>
        </Demo>
        <Demo title="Counts beside shortcuts">
          <Row>
            <Button variant="outline" icon={MoreHorizontal} label="Inbox actions">
              <ButtonMenu>
                <DropdownItem
                  icon={Check}
                  badge={
                    <Badge size="tally" icon={null}>
                      12
                    </Badge>
                  }
                  shortcut="⌘⇧A"
                >
                  Mark all as read
                </DropdownItem>
                <DropdownItem
                  icon={DownloadIcon}
                  badge={
                    <Badge tone="warning" soft size="tally">
                      2
                    </Badge>
                  }
                >
                  Stalled downloads
                </DropdownItem>
                <Separator inset="menu" />
                <DropdownItem icon={Settings}>Notification settings</DropdownItem>
              </ButtonMenu>
            </Button>
          </Row>
        </Demo>
      </Section>
    </>
  );
};
DropdownPage.displayName = 'DropdownPage';

export { DropdownPage };
