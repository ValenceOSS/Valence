import { Film, Star } from "@keyline-icons/react/fill";
import {
  Bell,
  Download,
  ListFilter,
  Bell as BellLine,
  Download as DownloadLine,
  Users,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Demo } from "@ValenceLabsSite/lab/Demo";
import { Row } from "@ValenceLabsSite/lab/Row";
import { Section } from "@ValenceLabsSite/lab/Section";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import { AgeRating } from "@ValenceLabs/core/components/AgeRating/AgeRating";
import { filmOf } from "@ValenceLabsSite/pages/media/filmOf";
import { TitleBadges } from "@ValenceLabs/screens/media/TitleBadges";
import { TitleGenres } from "@ValenceLabs/screens/media/TitleGenres";
import { TitleMeta } from "@ValenceLabs/screens/media/TitleMeta";
import "@ValenceLabs/screens/media/media.css";
import "@ValenceLabsSite/pages/media-lab.css";

const TONES: { tone: BadgeTone; words: string }[] = [
  { tone: "quiet", words: "4K" },
  { tone: "accent", words: "New" },
  { tone: "success", words: "Done" },
  { tone: "warning", words: "Slow" },
  { tone: "error", words: "Failed" },
  { tone: "info", words: "Beta" },
  { tone: "working", words: "Scanning" },
  { tone: "pending", words: "Queued" },
  { tone: "ended", words: "Cancelled" },
  { tone: "contrast", words: "Live" },
  { tone: "outline", words: "HDR10" },
  { tone: "dashed", words: "Missing" },
];

const BadgePage = () => (
  <Section
    title="Badge"
    note="It states one small fact beside what it's about: a count, a status, a format. Status tones are filled with the same colours as the status Buttons, with dark text on them, and soft turns any tone into a tint of its colour for busier places. A status says itself twice, in its colour and in a solid mark after its words, so it still reads without the colour; work in progress spins instead, so it doesn't read as settled. Give a badge shine and a light sweeps across its words, for work under way or something new. Given no words and a label, a Badge is only its mark, which is what ToneMark was."
  >
    <Demo title="Tones" wide>
      <div className="bd-row">
        {TONES.map(({ tone, words }) => (
          <Badge key={tone} tone={tone} shine={tone === "working"}>
            {words}
          </Badge>
        ))}
      </div>
    </Demo>
    <Demo title="Soft" wide>
      <div className="bd-row">
        {TONES.slice(0, 9).map(({ tone, words }) => (
          <Badge key={tone} tone={tone} shine={tone === "working"} soft>
            {words}
          </Badge>
        ))}
      </div>
    </Demo>
    <Demo title="Shine">
      <Row>
        <Badge tone="success" soft shine icon={null}>
          New
        </Badge>
        <Badge tone="accent" soft shine icon={null}>
          Beta
        </Badge>
      </Row>
    </Demo>
    <Demo title="Sizes, counts and marks" wide>
      <div className="bd-row">
        <Badge tone="success">Small</Badge>
        <Badge tone="success" size="md">
          Medium
        </Badge>
        <Badge tone="accent" size="tally">
          12
        </Badge>
        <Badge tone="error" size="count">
          3
        </Badge>
        <Badge tone="success" label="Done" />
        <Badge tone="warning" label="Slow" />
        <Badge tone="error" label="Failed" size="md" />
        <Badge tone="working" shine label="Scanning" />
        <Badge tone="pending" label="Queued" />
      </div>
    </Demo>
    <Demo title="In context" wide>
      <div className="bd-context">
        <div className="bd-row">
          <Button variant="secondary" icon={Download}>
            Downloads{" "}
            <Badge tone="error" size="count" soft>
              1
            </Badge>
          </Button>
          <Button variant="secondary" icon={ListFilter}>
            Filters{" "}
            <Badge tone="accent" size="tally">
              3
            </Badge>
          </Button>
          <Button variant="secondary">
            Scan library{" "}
            <Badge tone="working" shine size="count" soft>
              2
            </Badge>
          </Button>
          <span className="bd-anchor">
            <Button variant="secondary" icon={Bell} label="Notifications" />
            <Badge tone="error" size="count" icon={null}>
              4
            </Badge>
          </span>
          <span className="bd-anchor">
            <Button variant="ghost" icon={Download} label="Downloads" />
            <Badge tone="success" label="Done" />
          </span>
        </div>
        <ul className="bd-list">
          <li>
            <span className="bd-title">Dune: Part Two</span>
            <Badge>4K</Badge>
            <Badge>HDR10</Badge>
            <Badge tone="success" soft>
              Downloaded
            </Badge>
          </li>
          <li>
            <span className="bd-title">Arrival</span>
            <Badge>1080p</Badge>
            <Badge tone="working" shine soft>
              Transcoding
            </Badge>
          </li>
          <li>
            <span className="bd-title">Blade Runner 2049</span>
            <Badge>4K</Badge>
            <Badge tone="pending" soft>
              Waiting to search
            </Badge>
          </li>
          <li>
            <span className="bd-title">The Prestige</span>
            <Badge>720p</Badge>
            <Badge tone="error" soft>
              Missing file
            </Badge>
          </li>
        </ul>
      </div>
    </Demo>
    <Demo title="Own icon and colour, and over artwork" wide>
      <div className="bd-row">
        <Badge icon={Film}>Film</Badge>
        <Badge tone="accent" icon={Star} soft>
          Favourite
        </Badge>
        <Badge colour="#c58af9">Anime</Badge>
        <Badge colour="#f5a46b" icon={null}>
          Documentary
        </Badge>
        <div className="bd-poster">
          <Badge tone="overlay">2h 46m</Badge>
          <Badge tone="contrast" size="count">
            4K
          </Badge>
        </div>
      </div>
    </Demo>
    <Demo title="Age ratings" wide>
      <div className="bd-row">
        {["U", "PG", "12A", "15", "18", "R18"].map((r) => (
          <AgeRating key={r} rating={r} />
        ))}
        <span className="mx-gap" />
        {["G", "PG", "PG-13", "R", "NC-17"].map((r) => (
          <AgeRating key={`us-${r}`} rating={r} system="us" />
        ))}
      </div>
      <div className="bd-row">
        {["U", "PG", "12A", "15", "18"].map((r) => (
          <AgeRating key={r} rating={r} size="sm" />
        ))}
        <span className="mx-gap" />
        {["U", "PG", "12A", "15", "18"].map((r) => (
          <AgeRating key={`lg-${r}`} rating={r} size="lg" />
        ))}
      </div>
      <div className="bd-row">
        {["TV-Y", "TV-PG", "TV-14", "TV-MA"].map((r) => (
          <AgeRating key={r} rating={r} system="tv" />
        ))}
        <span className="mx-gap" />
        {["0", "12", "16", "18"].map((r) => (
          <AgeRating key={`fsk-${r}`} rating={r} system="fsk" />
        ))}
        <span className="mx-gap" />
        {["PG", "M", "MA15", "R18"].map((r) => (
          <AgeRating key={`acb-${r}`} rating={r} system="acb" />
        ))}
        <span className="mx-gap" />
        <AgeRating rating="NR" system="us" />
      </div>
    </Demo>
    <Demo title="Quality, rating and genres on a title" wide>
      <div className="mx-facts">
        {["arrival", "interstellar", "fight-club"].map((id) => {
          const film = filmOf(id);
          return (
            <div key={id} className="mx-facts-row">
              <b className="mx-facts-title">{film.title}</b>
              <TitleMeta film={film} />
              <TitleBadges film={film} />
              <TitleGenres film={film} />
            </div>
          );
        })}
      </div>
    </Demo>
    <Demo title="Counts on icon buttons">
      <div className="bd-row mx-dock">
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
        <Button
          variant="ghost"
          shape="pill"
          size="lg"
          icon={DownloadLine}
          label="Downloads"
          count={3}
          countLabel="3 downloading"
        />
        <Button
          variant="secondary"
          shape="pill"
          icon={Users}
          label="Requests"
          count={128}
          countLabel="128 waiting"
        />
      </div>
    </Demo>
  </Section>
);
BadgePage.displayName = "BadgePage";

export { BadgePage };
