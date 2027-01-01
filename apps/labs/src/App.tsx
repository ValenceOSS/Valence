import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState, type ComponentType } from "react";
import Progress, { COMPONENTS } from "@ValenceLabsSite/PROGRESS.mdx";
import { ArrowLeft, ArrowRight, Monitor, Moon, Sun } from "@keyline-icons/react";
import { ApiReference } from "@ValenceLabsSite/lab/ApiReference";
import { Dither } from "@ValenceLabsSite/lab/Dither";
import { OnThisPage } from "@ValenceLabsSite/lab/OnThisPage";
import { SiteSearch } from "@ValenceLabsSite/lab/SiteSearch";
import { TypographyPage } from "@ValenceLabsSite/pages/TypographyPage";
import { TextAreaPage } from "@ValenceLabsSite/pages/TextAreaPage";
import { NumberFieldPage } from "@ValenceLabsSite/pages/NumberFieldPage";
import { IconPickerPage } from "@ValenceLabsSite/pages/IconPickerPage";
import { CalendarPage } from "@ValenceLabsSite/pages/CalendarPage";
import { DatePickerPage } from "@ValenceLabsSite/pages/DatePickerPage";
import { TickRailPage } from "@ValenceLabsSite/pages/TickRailPage";
import { SeparatorPage } from "@ValenceLabsSite/pages/SeparatorPage";
import { TracePage } from "@ValenceLabsSite/pages/TracePage";
import { CodeBlockPage } from "@ValenceLabsSite/pages/CodeBlockPage";
import { SiteFooter } from "@ValenceLabsSite/lab/SiteFooter";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { SiteStart } from "@ValenceLabsSite/lab/SiteStart";
import "@ValenceLabsSite/styles/site.css";
import { ButtonPage } from "@ValenceLabsSite/pages/ButtonPage";
import { ColourPage } from "@ValenceLabsSite/pages/ColourPage";
import { ComboboxPage } from "@ValenceLabsSite/pages/ComboboxPage";
import { ContextMenuPage } from "@ValenceLabsSite/pages/ContextMenuPage";
import { FieldPage } from "@ValenceLabsSite/pages/FieldPage";
import { CheckboxPage } from "@ValenceLabsSite/pages/CheckboxPage";
import { ColourInputPage } from "@ValenceLabsSite/pages/ColourInputPage";
import { RadioGroupPage } from "@ValenceLabsSite/pages/RadioGroupPage";
import { RatingPage } from "@ValenceLabsSite/pages/RatingPage";
import { SliderPage } from "@ValenceLabsSite/pages/SliderPage";
import { TogglePage } from "@ValenceLabsSite/pages/TogglePage";
import { LinkPage } from "@ValenceLabsSite/pages/LinkPage";
import { KbdPage } from "@ValenceLabsSite/pages/KbdPage";
import { BreadcrumbsPage } from "@ValenceLabsSite/pages/BreadcrumbsPage";
import { PaginationPage } from "@ValenceLabsSite/pages/PaginationPage";
import { StepperPage } from "@ValenceLabsSite/pages/StepperPage";
import { AlertDialogPage } from "@ValenceLabsSite/pages/AlertDialogPage";
import { DrawerPage } from "@ValenceLabsSite/pages/DrawerPage";
import { PopoverPage } from "@ValenceLabsSite/pages/PopoverPage";
import { PreviewCardPage } from "@ValenceLabsSite/pages/PreviewCardPage";
import { TooltipPage } from "@ValenceLabsSite/pages/TooltipPage";
import { CommandPalettePage } from "@ValenceLabsSite/pages/CommandPalettePage";
import { ToastPage } from "@ValenceLabsSite/pages/ToastPage";
import { AlertPage } from "@ValenceLabsSite/pages/AlertPage";
import { BadgePage } from "@ValenceLabsSite/pages/BadgePage";
import { ProgressPage } from "@ValenceLabsSite/pages/ProgressPage";
import { SpinnerPage } from "@ValenceLabsSite/pages/SpinnerPage";
import { SkeletonPage } from "@ValenceLabsSite/pages/SkeletonPage";
import { EmptyStatePage } from "@ValenceLabsSite/pages/EmptyStatePage";
import { ErrorStatePage } from "@ValenceLabsSite/pages/ErrorStatePage";
import { CardPage } from "@ValenceLabsSite/pages/CardPage";
import { EditableListPage } from "@ValenceLabsSite/pages/EditableListPage";
import { OnColourPage } from "@ValenceLabsSite/pages/OnColourPage";
import { AvatarTimelinePage } from "@ValenceLabsSite/pages/AvatarTimelinePage";
import { MediaPlayerPage } from "@ValenceLabsSite/pages/MediaPlayerPage";
import { ProgrammeGuidePage } from "@ValenceLabsSite/pages/ProgrammeGuidePage";
import { ReleaseTimelinePage } from "@ValenceLabsSite/pages/ReleaseTimelinePage";
import { MediaTilePage } from "@ValenceLabsSite/pages/MediaTilePage";
import { FilterMenuPage } from "@ValenceLabsSite/pages/FilterMenuPage";
import { ListPage } from "@ValenceLabsSite/pages/ListPage";
import { FeedRowPage } from "@ValenceLabsSite/pages/FeedRowPage";
import { AvatarBorderPage } from "@ValenceLabsSite/pages/AvatarBorderPage";
import { ChoiceTilePage } from "@ValenceLabsSite/pages/ChoiceTilePage";
import { GifPickerPage } from "@ValenceLabsSite/pages/GifPickerPage";
import { GradientTilePage } from "@ValenceLabsSite/pages/GradientTilePage";
import { StyledNamePage } from "@ValenceLabsSite/pages/StyledNamePage";
import { SectionPage } from "@ValenceLabsSite/pages/SectionPage";
import { ScrollAreaPage } from "@ValenceLabsSite/pages/ScrollAreaPage";
import { CollapsiblePage } from "@ValenceLabsSite/pages/CollapsiblePage";
import { ResizablePage } from "@ValenceLabsSite/pages/ResizablePage";
import { AvatarPage } from "@ValenceLabsSite/pages/AvatarPage";
import { DataTablePage } from "@ValenceLabsSite/pages/DataTablePage";
import { FileManagerPage } from "@ValenceLabsSite/pages/FileManagerPage";
import { RailCardPage } from "@ValenceLabsSite/pages/RailCardPage";
import { PhotoGridPage } from "@ValenceLabsSite/pages/PhotoGridPage";
import { PhotoViewerPage } from "@ValenceLabsSite/pages/PhotoViewerPage";
import { AlbumCardPage } from "@ValenceLabsSite/pages/AlbumCardPage";
import { RailPage } from "@ValenceLabsSite/pages/RailPage";
import { ShareBarPage } from "@ValenceLabsSite/pages/ShareBarPage";
import { AreaChartPage } from "@ValenceLabsSite/pages/AreaChartPage";
import { BarChartPage } from "@ValenceLabsSite/pages/BarChartPage";
import { SparklinePage } from "@ValenceLabsSite/pages/SparklinePage";
import { TrendChartPage } from "@ValenceLabsSite/pages/TrendChartPage";
import { DialogPage } from "@ValenceLabsSite/pages/DialogPage";
import { SidebarPage } from "@ValenceLabsSite/pages/SidebarPage";
import { TabsPage } from "@ValenceLabsSite/pages/TabsPage";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { SwitchPage } from "@ValenceLabsSite/pages/SwitchPage";
import { RichTextInputPage } from "@ValenceLabsSite/pages/RichTextInputPage";
import { FileInputPage } from "@ValenceLabsSite/pages/FileInputPage";
import { InputGroupPage } from "@ValenceLabsSite/pages/InputGroupPage";
import { InputPage } from "@ValenceLabsSite/pages/InputPage";
import { LabelPage } from "@ValenceLabsSite/pages/LabelPage";
import { OtpInputPage } from "@ValenceLabsSite/pages/OtpInputPage";
import { PinFieldPage } from "@ValenceLabsSite/pages/PinFieldPage";
import { BrandGlyphPage } from "@ValenceLabsSite/pages/BrandGlyphPage";
import { SelectPage } from "@ValenceLabsSite/pages/SelectPage";
import { DropdownPage } from "@ValenceLabsSite/pages/DropdownPage";
import { TodoPage } from "@ValenceLabsSite/pages/TodoPage";
import { ScreenHomePage } from "@ValenceLabsSite/pages/ScreenHomePage";
import { ScreenTitlePage } from "@ValenceLabsSite/pages/ScreenTitlePage";
import { ScreenAdminPage } from "@ValenceLabsSite/pages/ScreenAdminPage";

const PAGES: Readonly<Record<string, ComponentType>> = {
  colour: ColourPage,
  button: ButtonPage,
  dropdown: DropdownPage,
  "context-menu": ContextMenuPage,
  field: FieldPage,
  input: InputPage,
  "input-group": InputGroupPage,
  select: SelectPage,
  label: LabelPage,
  combobox: ComboboxPage,
  "otp-input": OtpInputPage,
  "pin-field": PinFieldPage,
  "brand-glyph": BrandGlyphPage,
  "file-input": FileInputPage,
  "colour-input": ColourInputPage,
  "rich-text-input": RichTextInputPage,
  rating: RatingPage,
  checkbox: CheckboxPage,
  "radio-group": RadioGroupPage,
  switch: SwitchPage,
  slider: SliderPage,
  toggle: TogglePage,
  link: LinkPage,
  kbd: KbdPage,
  tabs: TabsPage,
  sidebar: SidebarPage,
  breadcrumbs: BreadcrumbsPage,
  pagination: PaginationPage,
  stepper: StepperPage,
  dialog: DialogPage,
  "alert-dialog": AlertDialogPage,
  drawer: DrawerPage,
  popover: PopoverPage,
  "preview-card": PreviewCardPage,
  tooltip: TooltipPage,
  "command-palette": CommandPalettePage,
  toast: ToastPage,
  alert: AlertPage,
  badge: BadgePage,
  progress: ProgressPage,
  "avatar-timeline": AvatarTimelinePage,
  "programme-guide": ProgrammeGuidePage,
  "release-timeline": ReleaseTimelinePage,
  "media-tile": MediaTilePage,
  "filter-menu": FilterMenuPage,
  "media-player": MediaPlayerPage,
  spinner: SpinnerPage,
  skeleton: SkeletonPage,
  "empty-state": EmptyStatePage,
  "error-state": ErrorStatePage,
  card: CardPage,
  list: ListPage,
  "feed-row": FeedRowPage,
  "avatar-border": AvatarBorderPage,
  "choice-tile": ChoiceTilePage,
  "gif-picker": GifPickerPage,
  "gradient-tile": GradientTilePage,
  "styled-name": StyledNamePage,
  "editable-list": EditableListPage,
  "on-colour": OnColourPage,
  section: SectionPage,
  "scroll-area": ScrollAreaPage,
  collapsible: CollapsiblePage,
  resizable: ResizablePage,
  avatar: AvatarPage,
  "data-table": DataTablePage,
  "file-manager": FileManagerPage,
  rail: RailPage,
  "area-chart": AreaChartPage,
  "trend-chart": TrendChartPage,
  "bar-chart": BarChartPage,
  sparkline: SparklinePage,
  "share-bar": ShareBarPage,
  "rail-card": RailCardPage,
  "photo-grid": PhotoGridPage,
  "photo-viewer": PhotoViewerPage,
  "album-card": AlbumCardPage,
  typography: TypographyPage,
  "text-area": TextAreaPage,
  "number-field": NumberFieldPage,
  "icon-picker": IconPickerPage,
  calendar: CalendarPage,
  "date-picker": DatePickerPage,
  "tick-rail": TickRailPage,
  separator: SeparatorPage,
  trace: TracePage,
  "code-block": CodeBlockPage,
  "screen-home": ScreenHomePage,
  "screen-title": ScreenTitlePage,
  "screen-admin": ScreenAdminPage,
};

const EXTRA: Readonly<Record<string, readonly string[]>> = {
  toggle: ["Toggle", "ToggleGroup"],
  field: ["Field", "Form"],
  badge: ["Badge", "AgeRating"],
  "area-chart": ["Chart"],
  "trend-chart": ["Chart"],
  "bar-chart": ["Chart"],
  sparkline: ["Chart"],
  collapsible: ["Collapsible", "Accordion"],
  stepper: ["Stepper"],
  slider: ["Slider"],
  "photo-grid": ["PhotoGrid", "PhotoMoment", "PhotoTile"],
};

const foldersOf = (slug: string) =>
  EXTRA[slug] ?? [
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(""),
  ];

const slugNow = () => window.location.hash.replace(/^#\/?/, "");

const App = () => {
  const [slug, setSlug] = useState(slugNow);
  const [theme, setTheme] = useState<"system" | "light" | "dark">(() => {
    const stored = localStorage.getItem("lab-theme");
    return (["light", "dark"] as const).find((t) => t === stored) ?? "system";
  });
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const [chose, setChose] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => {
    const pick = (e: MouseEvent) => {
      const item = e.target instanceof Element ? e.target.closest(".dd-item") : null;
      if (
        !item ||
        item.hasAttribute("data-disabled") ||
        item.querySelector(".dd-chev") ||
        item.closest(".v-palette")
      )
        return;
      const text = item.querySelector(".dd-label")?.textContent ?? "";
      setChose((c) => ({ text, n: (c?.n ?? 0) + 1 }));
    };
    document.addEventListener("click", pick, true);
    return () => document.removeEventListener("click", pick, true);
  }, []);
  useEffect(() => {
    const go = () => {
      setSlug(slugNow());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  useEffect(() => {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    localStorage.setItem("lab-theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dir = dir;
  }, [dir]);
  useEffect(() => {
    const first = document.querySelector<HTMLElement>(".content > .lab-section:first-of-type > h2");
    if (first !== null && first.textContent === COMPONENTS.find((c) => c.slug === slug)?.name)
      first.dataset.same = "";
  }, [slug]);
  const item = COMPONENTS.find((c) => c.slug === slug);
  useEffect(() => {
    document.title = item
      ? `${item.name} · Valence Labs`
      : "Valence Labs: the components Valence is built on";
  }, [item]);
  const Page = item ? PAGES[item.slug] : undefined;
  const foundations = COMPONENTS.filter((c) => c.group === "Foundations");
  const screens = COMPONENTS.filter((c) => c.group === "Screens");
  const parts = COMPONENTS.filter(
    (c) => c.group !== "Foundations" && c.group !== "Screens",
  ).toSorted((a, b) => a.name.localeCompare(b.name));
  const groups = [
    { name: "Foundations", items: foundations },
    { name: "Components", items: parts },
    { name: "Screens", items: screens },
  ];
  const flat = groups.flatMap((g) => g.items);
  const at = item ? flat.indexOf(item) : -1;
  const before = at > 0 ? flat[at - 1] : undefined;
  const after = at >= 0 && at < flat.length - 1 ? flat[at + 1] : flat[0];
  const screen = item?.group === "Screens";
  return (
    <DirectionProvider direction={dir}>
      <header className="site-nav">
        <a className="site-nav-brand" href="#/">
          <span className="site-nav-mark" aria-hidden="true" />
          Valence
          <Badge tone="contrast" size="sm">
            Labs
          </Badge>
        </a>
        <nav className="site-nav-links" aria-label="Valence">
          <Link look="bare" href="#/" current={slug === ""}>
            Home
          </Link>
          <Link look="bare" href={`#/${COMPONENTS[0]?.slug ?? ""}`} current={item !== undefined}>
            Components
          </Link>
          <Link look="bare" href="https://docs.getvalence.app">
            Docs
          </Link>
          <Link look="bare" href="https://getvalence.app/changelog">
            Changelog
          </Link>
        </nav>
        <div className="site-nav-end">
          <SiteSearch groups={groups} onTheme={setTheme} onDir={setDir} />
          <ToggleGroup
            label="Theme"
            size="sm"
            value={theme}
            onValueChange={(v) => {
              if (v === "system" || v === "light" || v === "dark") setTheme(v);
            }}
          >
            <Toggle value="system" icon={Monitor} label="System theme" />
            <Toggle value="light" icon={Sun} label="Light theme" />
            <Toggle value="dark" icon={Moon} label="Dark theme" />
          </ToggleGroup>
          <ToggleGroup
            label="Direction"
            className="site-nav-direction"
            size="sm"
            value={dir}
            onValueChange={(v) => {
              if (v === "ltr" || v === "rtl") setDir(v);
            }}
          >
            <Toggle value="ltr">LTR</Toggle>
            <Toggle value="rtl">RTL</Toggle>
          </ToggleGroup>
        </div>
      </header>
      {item ? null : (
        <section className="site-hero">
          <Dither />
          <div className="site-hero-words">
            <p className="site-hero-eyebrow">Valence labs</p>
            <h1>
              What Valence is <span>built on</span>
            </h1>
          </div>
        </section>
      )}
      <div className="shell" data-screen={screen ? "" : undefined}>
        <nav className="sidenav" aria-label="Components">
          <Link look="bare" href="#/" current={slug === ""}>
            Overview
          </Link>
          {groups.map((g) => (
            <div key={g.name}>
              <h3>{g.name}</h3>
              {g.items.map((c) => (
                <Link look="bare" key={c.name} href={`#/${c.slug}`} current={c.slug === slug}>
                  {c.name}
                  {c.isNew ? (
                    <Badge tone="success" soft shine size="sm" icon={null}>
                      New
                    </Badge>
                  ) : null}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <main className="content">
          {item ? (
            <header className="page-head">
              <h1>{item.name}</h1>
            </header>
          ) : null}
          {item ? (
            Page ? (
              <Page />
            ) : (
              <TodoPage name={item.name} replaces={item.replaces} status={item.status} />
            )
          ) : (
            <article className="prose">
              <Progress />
            </article>
          )}
          {item && !screen ? <ApiReference key={item.slug} of={foldersOf(item.slug)} /> : null}
          <nav className="pager" aria-label="More components">
            {before ? (
              <Button
                variant="secondary"
                size="md"
                icon={ArrowLeft}
                onClick={() => {
                  window.location.hash = `#/${before.slug}`;
                }}
              >
                {before.name}
              </Button>
            ) : (
              <span />
            )}
            {after ? (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  window.location.hash = `#/${after.slug}`;
                }}
              >
                {after.name}
                <ArrowRight aria-hidden="true" className="pager-arrow" />
              </Button>
            ) : null}
          </nav>
        </main>
        {screen ? null : <OnThisPage slug={slug} />}
        {chose ? (
          <output key={chose.n} className="chose" aria-live="polite">
            Chose: {chose.text}
          </output>
        ) : null}
      </div>
      <SiteStart />
      <SiteFooter />
    </DirectionProvider>
  );
};
App.displayName = "App";

export { App };
