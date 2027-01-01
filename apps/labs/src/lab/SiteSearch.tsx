import {
  AppWindow,
  ArrowLeftRight,
  Blocks,
  Home,
  Monitor,
  Moon,
  Palette,
  Search,
  Sun,
} from "@keyline-icons/react";
import { useEffect, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { CommandPalette } from "@ValenceLabs/core/components/CommandPalette/CommandPalette";
import type { CommandPaletteGroup } from "@ValenceLabs/core/components/CommandPalette/CommandPalette.types";

type Page = { name: string; slug: string; isNew?: boolean | undefined };

type SiteSearchProps = {
  groups: readonly { name: string; items: readonly Page[] }[];
  onTheme: (theme: "system" | "light" | "dark") => void;
  onDir: (dir: "ltr" | "rtl") => void;
};

const ICONS = { Foundations: Palette, Components: Blocks, Screens: AppWindow } as const;

/** The site's search: a field in the top bar, or Command K anywhere, opening the command palette over every page, with the theme and direction a press away. */
const SiteSearch = ({ groups, onTheme, onDir }: SiteSearchProps) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((was) => !was);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const palette: CommandPaletteGroup[] = [
    ...groups.map((g) => ({
      heading: g.name,
      items: g.items.map((p) => ({
        id: `page:${p.slug}`,
        label: p.name,
        detail: p.isNew ? "New" : undefined,
        icon:
          g.name === "Foundations" || g.name === "Components" || g.name === "Screens"
            ? ICONS[g.name]
            : Blocks,
      })),
    })),
    {
      heading: "Do",
      items: [
        { id: "page:", label: "Go to the overview", icon: Home },
        { id: "theme:system", label: "Use the system theme", icon: Monitor },
        { id: "theme:light", label: "Use the light theme", icon: Sun },
        { id: "theme:dark", label: "Use the dark theme", icon: Moon },
        { id: "dir:ltr", label: "Read left to right", icon: ArrowLeftRight },
        { id: "dir:rtl", label: "Read right to left", icon: ArrowLeftRight },
      ],
    },
  ];
  const choose = (id: string) => {
    const [kind, value] = id.split(":");
    if (kind === "page") window.location.hash = `#/${value ?? ""}`;
    if (value === "system" || value === "light" || value === "dark") onTheme(value);
    if (value === "ltr" || value === "rtl") onDir(value);
  };
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        icon={Search}
        shortcut={["mod", "K"]}
        className="site-search"
        aria-label="Search"
        onClick={() => setOpen(true)}
      >
        <span className="site-search-word">Search</span>
      </Button>
      <CommandPalette
        label="Search the lab"
        open={open}
        onOpenChange={setOpen}
        groups={palette}
        onSelect={choose}
        placeholder="Search components, screens and settings"
      />
    </>
  );
};
SiteSearch.displayName = "SiteSearch";

export { SiteSearch };
