import { DISCORD_URL } from "@ValenceCore/project/DISCORD_URL";
import { LABS_URL } from "@ValenceCore/project/LABS_URL";
import { VALENCE_REPOSITORY_URL } from "@ValenceCore/project/VALENCE_REPOSITORY_URL";
import type { FooterGroup } from "@ValenceLabs/screens/site/SiteFooter.types";

const FOOTER_GROUPS: readonly FooterGroup[] = [
  {
    title: "ui.siteFooter.navigate",
    links: [
      { site: "landing", path: "/", label: "common.home" },
      { site: "docs", path: "/", label: "ui.siteFooter.docs" },
      { site: "landing", path: "/changelog", label: "ui.siteFooter.changelog" },
      { site: "landing", path: "/plugins", label: "common.plugins" },
      { href: LABS_URL, label: "ui.siteNav.valenceLabs" },
      { site: "landing", path: "/brand", label: "ui.siteNav.brand" },
      { site: "metrics", path: "/", label: "common.statistics" },
    ],
  },
  {
    title: "ui.siteFooter.getStarted",
    links: [
      { site: "docs", path: "/start/quick-start", label: "ui.siteFooter.quickStart" },
      { site: "docs", path: "/install/complete-compose-file", label: "ui.siteFooter.deployingIt" },
      { site: "docs", path: "/start/set-up-with-an-ai", label: "ui.siteFooter.setUpWithAi" },
    ],
  },
  {
    title: "ui.siteFooter.community",
    links: [
      { href: VALENCE_REPOSITORY_URL, label: "ui.siteFooter.gitHub" },
      { href: DISCORD_URL, label: "screens.adminArea.webhookFields.discord" },
      {
        href: `${VALENCE_REPOSITORY_URL}/security/advisories/new`,
        label: "ui.siteFooter.reportAVulnerability",
      },
      {
        site: "landing",
        path: "/privacy",
        label: "screens.adminArea.indexerCatalogueDialog.privacy",
      },
      { site: "landing", path: "/terms", label: "ui.siteFooter.terms" },
    ],
  },
  {
    title: "ui.siteFooter.builtWith",
    links: [
      { href: "https://www.typescriptlang.org", label: "ui.siteFooter.typeScript" },
      { href: "https://www.rust-lang.org", label: "ui.siteFooter.rust" },
      { href: "https://react.dev", label: "ui.siteFooter.react" },
      { href: "https://hono.dev", label: "ui.siteFooter.hono" },
      { href: "https://ffmpeg.org", label: "ui.siteFooter.ffmpeg" },
    ],
  },
];

export { FOOTER_GROUPS };
