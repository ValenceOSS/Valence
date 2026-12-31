import {
  Check,
  ListPlus,
  SquarePen,
  Bin as BinLine,
  Bell as BellLine,
  CircleCheck,
  Dice5,
  Download as DownloadLine,
  Heart,
  Maximize2,
  MoreHorizontal as MoreLine,
  RotateCcw,
  Search,
  Share as ShareLine,
  SquarePlay,
  VolumeOff,
  X,
} from "@keyline-icons/react";
import {
  Bell,
  Bin,
  Bold,
  Captions,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  Italic,
  MoreHorizontal,
  Play,
  Plus,
  Settings,
  Share,
  Underline,
  Pause,
} from "@keyline-icons/react/fill";
import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonContainer } from "@ValenceLabs/core/components/ButtonContainer/ButtonContainer";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { ButtonSplit } from "@ValenceLabs/core/components/ButtonSplit/ButtonSplit";
import type { ButtonVariant } from "@ValenceLabs/core/components/Button/Button.types";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Demo } from "@ValenceLabsSite/lab/Demo";
import { Row } from "@ValenceLabsSite/lab/Row";
import { Section } from "@ValenceLabsSite/lab/Section";
import { TooltipGroup } from "@ValenceLabs/core/components/TooltipGroup/TooltipGroup";
import { PROFILE } from "@ValenceLabsSite/pages/media/PROFILE";
import { filmOf } from "@ValenceLabsSite/pages/media/filmOf";
import "@ValenceLabs/screens/media/media.css";
import "@ValenceLabsSite/pages/media-lab.css";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";

const VARIANTS: readonly ButtonVariant[] = [
  "primary",
  "secondary",
  "secondary-danger",
  "outline",
  "dashed",
  "ghost",
  "link",
  "success",
  "warning",
  "error",
  "info",
];
const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

const MoreItems = () => (
  <>
    <DropdownItem icon={Check} shortcut="W">
      Mark as watched
    </DropdownItem>
    <DropdownItem icon={ListPlus}>Add to playlist</DropdownItem>
    <DropdownItem icon={SquarePen}>Fix match</DropdownItem>
    <Separator inset="menu" />
    <DropdownItem icon={BinLine} tone="error" shortcut="⌫">
      Remove
    </DropdownItem>
  </>
);
MoreItems.displayName = "MoreItems";

const ButtonPage = () => {
  const [loading, setLoading] = useState(false);
  const [cleared, setCleared] = useState(0);
  const [on, setOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loved, setLoved] = useState(true);
  const [subs, setSubs] = useState(true);
  const [edition, setEdition] = useState("4k");
  const [marks, setMarks] = useState<readonly string[]>(["b"]);
  const toggleMark = (m: string) =>
    setMarks((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));
  const tryLoading = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1800);
  };
  return (
    <>
      <Section
        title="Variants"
        note={
          <>
            Eleven variants. Status fills use each colour's deeper shade for their text.{" "}
            <code>plain</code> is kept out of this page until the 101 bare buttons are decided.
          </>
        }
      >
        <Demo title="Every variant" wide>
          <Row>
            {VARIANTS.map((v) => (
              <Button key={v} variant={v} icon={v === "link" ? undefined : Play}>
                {v[0]!.toUpperCase() + v.slice(1)}
              </Button>
            ))}
          </Row>
        </Demo>
      </Section>
      <Section title="Sizes and shapes">
        <Demo title="xs, sm, md, lg, xl">
          <Row>
            {SIZES.slice()
              .reverse()
              .map((s) => (
                <Button key={s} variant="primary" size={s} icon={Play}>
                  Play
                </Button>
              ))}
          </Row>
          <Row>
            {SIZES.slice()
              .reverse()
              .map((s) => (
                <Button key={s} size={s} icon={MoreHorizontal} label="More" />
              ))}
          </Row>
        </Demo>
        <Demo title="Rounded, pill and icon-only">
          <Row>
            <Button variant="primary">Rounded</Button>
            <Button variant="primary" shape="pill">
              Pill
            </Button>
            <Button variant="primary" shape="pill" icon={Plus} label="Add" />
            <Button icon={Plus} label="Add" />
            <Button variant="ghost" icon={Settings} label="Settings" />
            <Button variant="ghost" size="sm" icon={Bell} label="Notifications" />
            <Button variant="outline" icon={Download}>
              Download
            </Button>
          </Row>
        </Demo>
      </Section>
      <Section
        title="States"
        note="Loading keeps the button's width, swaps its content for a spinner, and ignores presses while staying focusable."
      >
        <Demo title="Loading, disabled and pressed">
          <Row>
            <Button variant="primary" loading>
              Saving
            </Button>
            <Button variant="success" loading>
              Saving
            </Button>
            <Button loading icon={Play} label="Play" />
            <Button variant="primary" disabled>
              Disabled
            </Button>
            <Button disabled>Disabled</Button>
          </Row>
          <Row>
            <Button variant="primary" loading={loading} onClick={tryLoading}>
              Try loading
            </Button>
            <Button variant="outline" pressed={on} onClick={() => setOn((x) => !x)}>
              Toggle me
            </Button>
            <Button
              variant="secondary"
              pressed={subs}
              onClick={() => setSubs((x) => !x)}
              icon={Captions}
            >
              Subtitles
            </Button>
          </Row>
        </Demo>
        <Demo title="Shadow, on artwork" art>
          <Row>
            <Button variant="primary" shadow icon={Play}>
              Play
            </Button>
            <Button variant="secondary" shadow icon={Film}>
              Trailer
            </Button>
            <Button variant="secondary" shadow icon={MoreHorizontal} label="More">
              <ButtonMenu>
                <MoreItems />
              </ButtonMenu>
            </Button>
            <Button variant="ghost">Details</Button>
          </Row>
        </Demo>
      </Section>
      <Section
        title="Swap and hold"
        note={
          <>
            <code>swap</code> gives a button a second label that slides up into place when it's
            pointed at, focused or pressed, while the button keeps the width of the longer of the
            two, so nothing beside it moves. It says a little more about what pressing will do:{" "}
            <em>Download</em> becomes <em>Get 4K, 62 GB</em>. The first label is still the button's
            name to a screen reader. <code>hold</code> makes a button you press and hold to confirm,
            for something hard to undo. A fill wipes across it at a steady pace over 1.2 seconds.
            Let go sooner and it drains back, and nothing happens. Hold it through and it confirms,
            with a little pulse and its <code>done</code> label. Space and Enter hold it from the
            keyboard, and a screen reader hears how to use it.
          </>
        }
      >
        <Demo title="Text swap">
          <Row>
            <Button variant="primary" size="lg" swap="Get 4K, 62 GB">
              Download
            </Button>
            <Button variant="secondary" swap="Mark as watched">
              Watched 3 of 8
            </Button>
          </Row>
        </Demo>
        <Demo title="Hold to confirm">
          <Row>
            <Button
              variant="secondary"
              size="lg"
              shape="pill"
              hold={{ onConfirm: () => setCleared((n) => n + 1), done: "Cleared" }}
            >
              Hold to clear history
            </Button>
            <Button
              variant="outline"
              icon={BinLine}
              hold={{ onConfirm: () => setCleared((n) => n + 1), duration: 2000, done: "Deleted" }}
            >
              Delete library
            </Button>
          </Row>
          <p className="lab-note">
            {cleared === 0
              ? "Nothing confirmed yet."
              : `Confirmed ${cleared} ${cleared === 1 ? "time" : "times"}.`}
          </p>
        </Demo>
      </Section>
      <Section
        title="Groups, split buttons and menus"
        note={
          <>
            A split button is written as children:{" "}
            <code>
              {
                "<Button><ButtonContainer>Play<ButtonSplit>…</ButtonSplit></ButtonContainer></Button>"
              }
            </code>
            . A Button holding <code>ButtonMenu</code> becomes a Dropdown trigger.
          </>
        }
      >
        <Demo title="ButtonGroup">
          <Row>
            <ButtonGroup label="Text style">
              <Button
                size="sm"
                icon={Bold}
                label="Bold"
                pressed={marks.includes("b")}
                onClick={() => toggleMark("b")}
              />
              <Button
                size="sm"
                icon={Italic}
                label="Italic"
                pressed={marks.includes("i")}
                onClick={() => toggleMark("i")}
              />
              <Button
                size="sm"
                icon={Underline}
                label="Underline"
                pressed={marks.includes("u")}
                onClick={() => toggleMark("u")}
              />
            </ButtonGroup>
            <ButtonGroup label="History" variant="ghost">
              <Button variant="ghost" size="sm" icon={ChevronLeft} label="Back" />
              <Button variant="ghost" size="sm" icon={ChevronRight} label="Forward" />
            </ButtonGroup>
          </Row>
        </Demo>
        <Demo title="Split buttons and a ⋯ menu">
          <Row>
            <Button variant="primary" icon={Play}>
              <ButtonContainer>
                Play
                <ButtonSplit label="Choose edition">
                  <DropdownRadioGroup value={edition} onValueChange={(v: string) => setEdition(v)}>
                    <DropdownRadioItem value="4k" closeOnClick>
                      4K · Dolby Vision
                    </DropdownRadioItem>
                    <DropdownRadioItem value="1080" closeOnClick>
                      1080p
                    </DropdownRadioItem>
                    <DropdownRadioItem value="cut" closeOnClick>
                      Director's cut
                    </DropdownRadioItem>
                  </DropdownRadioGroup>
                </ButtonSplit>
              </ButtonContainer>
            </Button>
            <Button variant="error" icon={Bin}>
              <ButtonContainer>
                Delete
                <ButtonSplit label="More ways to delete">
                  <DropdownItem>Delete this episode</DropdownItem>
                  <DropdownItem>Delete the season</DropdownItem>
                  <Separator inset="menu" />
                  <DropdownItem tone="error">Delete the files too</DropdownItem>
                </ButtonSplit>
              </ButtonContainer>
            </Button>
            <Button variant="ghost" icon={MoreHorizontal} label="More actions">
              <ButtonMenu>
                <MoreItems />
              </ButtonMenu>
            </Button>
            <Button variant="secondary" icon={Share}>
              Share
            </Button>
          </Row>
        </Demo>
      </Section>
      <Section
        title="Media"
        note={
          <>
            Four patterns from the player and the library. <code>glass</code> is the translucent
            face for controls over artwork and video, blurring what's behind it so it reads on any
            picture. <code>progress</code> sets a thin track after the words, filled in the button's
            own colour, for Resume. <code>avatar</code> leads with a face instead of an icon, for
            the profile pill. <code>count</code> pins a number to the corner of an icon button and
            adds it to the button's name.
          </>
        }
      >
        <Demo title="Glass, over artwork" wide>
          <div
            className="mx-art"
            style={{ backgroundImage: `url(${filmOf("dune-part-two").backdrop})` }}
          >
            <div className="mx-art-top">
              <Button
                variant="glass"
                size="xl"
                icon={Pause}
                label="Pause"
                pressed={playing}
                onClick={() => setPlaying((x) => !x)}
              />
              <Button variant="glass" size="xl" icon={VolumeOff} label="Unmute" />
              <Button variant="glass" size="xl" icon={X} label="Close" />
            </div>
            <div className="mx-art-bottom">
              <Button
                variant="glass"
                size="xl"
                icon={Heart}
                label="Favourite"
                pressed={loved}
                onClick={() => setLoved((x) => !x)}
              />
              <Button variant="glass" size="xl" icon={CircleCheck} label="Mark as watched" />
              <Button variant="glass" size="xl" icon={ShareLine} label="Share" />
              <Button variant="glass" size="xl" icon={SquarePlay} label="Play trailer" />
              <Button variant="glass" size="xl" icon={MoreLine} label="More">
                <ButtonMenu>
                  <MoreItems />
                </ButtonMenu>
              </Button>
            </div>
          </div>
        </Demo>
        <Demo title="Resume, with how far you got">
          <Row>
            <Button variant="primary" size="lg" icon={Play} progress={42}>
              Resume from 35:51
            </Button>
            <Button size="lg" icon={RotateCcw} label="Play from the start" />
            <Button size="lg" icon={MoreLine} label="More">
              <ButtonMenu>
                <MoreItems />
              </ButtonMenu>
            </Button>
          </Row>
          <Row>
            <Button variant="primary" icon={Play} progress={88}>
              Resume S2 · E4
            </Button>
            <Button variant="secondary" icon={Play} progress={15}>
              Resume
            </Button>
            <Button variant="glass" icon={Play} progress={63}>
              Resume from 1:33:12
            </Button>
          </Row>
        </Demo>
        <Demo title="Profile pill">
          <Row>
            <Button size="lg" shape="pill" avatar={PROFILE}>
              {PROFILE.name}
            </Button>
            <Button shape="pill" avatar={{ name: "Priya Natarajan" }}>
              Priya
            </Button>
            <Button size="sm" shape="pill" variant="ghost" avatar={{ name: "Theo Lindqvist" }}>
              Theo
            </Button>
          </Row>
        </Demo>
        <Demo title="Header dock: ghost, round, named on hover, with a count" wide>
          <div className="mx-dock-stage">
            <TooltipGroup side="bottom">
              <div className="mx-dock" role="toolbar" aria-label="Quick actions">
                <Button
                  variant="ghost"
                  shape="pill"
                  size="lg"
                  icon={DownloadLine}
                  label="Downloads"
                  count={2}
                  countLabel="2 downloading"
                />
                <Button
                  variant="ghost"
                  shape="pill"
                  size="lg"
                  icon={Search}
                  label="Search"
                  shortcut="/"
                />
                <Button variant="ghost" shape="pill" size="lg" icon={Dice5} label="Surprise me" />
                <Button
                  variant="ghost"
                  shape="pill"
                  size="lg"
                  icon={Maximize2}
                  label="Full screen"
                />
                <Button
                  variant="ghost"
                  shape="pill"
                  size="lg"
                  icon={BellLine}
                  label="Notifications"
                  count={14}
                  countMax={9}
                  countLabel="14 unread"
                />
              </div>
            </TooltipGroup>
            <Button size="lg" shape="pill" avatar={PROFILE}>
              {PROFILE.name}
            </Button>
          </div>
        </Demo>
      </Section>
    </>
  );
};
ButtonPage.displayName = "ButtonPage";

export { ButtonPage };
