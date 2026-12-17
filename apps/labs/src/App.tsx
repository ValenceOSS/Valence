import { DirectionProvider } from '@base-ui/react/direction-provider';
import { useEffect, useState, type ComponentType } from 'react';
import Progress, { COMPONENTS } from './PROGRESS.mdx';
import { ArrowLeft, ArrowRight, Monitor, Moon, Sun } from '@keyline-icons/react';
import { ApiReference } from './lab/ApiReference';
import { Dither } from './lab/Dither';
import { OnThisPage } from './lab/OnThisPage';
import { SiteFooter } from './lab/SiteFooter';
import { Badge } from './ui/Badge/Badge';
import { Button } from './ui/Button/Button';
import { SiteStart } from './lab/SiteStart';
import { STATUS_LABEL } from './lab/status';
import './styles/site.css';
import { ButtonPage } from './pages/ButtonPage';
import { ColourPage } from './pages/ColourPage';
import { ComboboxPage } from './pages/ComboboxPage';
import { ContextMenuPage } from './pages/ContextMenuPage';
import { FieldPage } from './pages/FieldPage';
import { CheckboxPage } from './pages/CheckboxPage';
import { ColourInputPage } from './pages/ColourInputPage';
import { RadioGroupPage } from './pages/RadioGroupPage';
import { RatingPage } from './pages/RatingPage';
import { SliderPage } from './pages/SliderPage';
import { TogglePage } from './pages/TogglePage';
import { LinkPage } from './pages/LinkPage';
import { KbdPage } from './pages/KbdPage';
import { BreadcrumbsPage } from './pages/BreadcrumbsPage';
import { PaginationPage } from './pages/PaginationPage';
import { StepperPage } from './pages/StepperPage';
import { AlertDialogPage } from './pages/AlertDialogPage';
import { DrawerPage } from './pages/DrawerPage';
import { PopoverPage } from './pages/PopoverPage';
import { PreviewCardPage } from './pages/PreviewCardPage';
import { TooltipPage } from './pages/TooltipPage';
import { CommandPalettePage } from './pages/CommandPalettePage';
import { ToastPage } from './pages/ToastPage';
import { AlertPage } from './pages/AlertPage';
import { BadgePage } from './pages/BadgePage';
import { ProgressPage } from './pages/ProgressPage';
import { SpinnerPage } from './pages/SpinnerPage';
import { SkeletonPage } from './pages/SkeletonPage';
import { EmptyStatePage } from './pages/EmptyStatePage';
import { ErrorStatePage } from './pages/ErrorStatePage';
import { CardPage } from './pages/CardPage';
import { ListPage } from './pages/ListPage';
import { SectionPage } from './pages/SectionPage';
import { ScrollAreaPage } from './pages/ScrollAreaPage';
import { CollapsiblePage } from './pages/CollapsiblePage';
import { ResizablePage } from './pages/ResizablePage';
import { AvatarPage } from './pages/AvatarPage';
import { DataTablePage } from './pages/DataTablePage';
import { RailCardPage } from './pages/RailCardPage';
import { RailPage } from './pages/RailPage';
import { ShareBarPage } from './pages/ShareBarPage';
import { AreaChartPage, BarChartPage, SparklinePage } from './pages/ChartsPage';
import { DialogPage } from './pages/DialogPage';
import { SidebarPage } from './pages/SidebarPage';
import { TabsPage } from './pages/TabsPage';
import { Link } from './ui/Link/Link';
import { Toggle } from './ui/Toggle/Toggle';
import { ToggleGroup } from './ui/ToggleGroup/ToggleGroup';
import { SwitchPage } from './pages/SwitchPage';
import { RichTextInputPage } from './pages/RichTextInputPage';
import { FileInputPage } from './pages/FileInputPage';
import { InputGroupPage } from './pages/InputGroupPage';
import { InputPage } from './pages/InputPage';
import { LabelPage } from './pages/LabelPage';
import { OtpInputPage } from './pages/OtpInputPage';
import { SelectPage } from './pages/SelectPage';
import { DropdownPage } from './pages/DropdownPage';
import { TodoPage } from './pages/TodoPage';
import { ScreenHomePage } from './pages/ScreenHomePage';
import { ScreenTitlePage } from './pages/ScreenTitlePage';
import { ScreenAdminPage } from './pages/ScreenAdminPage';

const PAGES: Readonly<Record<string, ComponentType>> = { colour: ColourPage, button: ButtonPage, dropdown: DropdownPage, 'context-menu': ContextMenuPage, field: FieldPage, input: InputPage, 'input-group': InputGroupPage, select: SelectPage, label: LabelPage, combobox: ComboboxPage, 'otp-input': OtpInputPage, 'file-input': FileInputPage, 'colour-input': ColourInputPage, 'rich-text-input': RichTextInputPage, rating: RatingPage, checkbox: CheckboxPage, 'radio-group': RadioGroupPage, switch: SwitchPage, slider: SliderPage, toggle: TogglePage, link: LinkPage, kbd: KbdPage, tabs: TabsPage, sidebar: SidebarPage, breadcrumbs: BreadcrumbsPage, pagination: PaginationPage, stepper: StepperPage, dialog: DialogPage, 'alert-dialog': AlertDialogPage, drawer: DrawerPage, popover: PopoverPage, 'preview-card': PreviewCardPage, tooltip: TooltipPage, 'command-palette': CommandPalettePage, toast: ToastPage, alert: AlertPage, badge: BadgePage, progress: ProgressPage, spinner: SpinnerPage, skeleton: SkeletonPage, 'empty-state': EmptyStatePage, 'error-state': ErrorStatePage, card: CardPage, list: ListPage, section: SectionPage, 'scroll-area': ScrollAreaPage, collapsible: CollapsiblePage, resizable: ResizablePage, avatar: AvatarPage, 'data-table': DataTablePage, rail: RailPage, 'area-chart': AreaChartPage, 'bar-chart': BarChartPage, sparkline: SparklinePage, 'share-bar': ShareBarPage, 'rail-card': RailCardPage, 'screen-home': ScreenHomePage, 'screen-title': ScreenTitlePage, 'screen-admin': ScreenAdminPage };

const EXTRA: Readonly<Record<string, readonly string[]>> = { toggle: ['Toggle', 'ToggleGroup'], field: ['Field', 'Form'], badge: ['Badge', 'AgeRating'], 'area-chart': ['Chart'], 'bar-chart': ['Chart'], sparkline: ['Chart'] };

const foldersOf = (slug: string) => EXTRA[slug] ?? [slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')];

const slugNow = () => window.location.hash.replace(/^#\/?/, '');


const App = () => {
  const [slug, setSlug] = useState(slugNow);
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>(() => (localStorage.getItem('lab-theme') as 'system' | 'light' | 'dark' | null) ?? 'system');
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  const [chose, setChose] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => {
    const pick = (e: MouseEvent) => {
      const item = e.target instanceof Element ? e.target.closest('.dd-item') : null;
      if (!item || item.hasAttribute('data-disabled') || item.querySelector('.dd-chev') || item.closest('.v-palette')) return;
      const text = item.querySelector('.dd-label')?.textContent ?? '';
      setChose((c) => ({ text, n: (c?.n ?? 0) + 1 }));
    };
    document.addEventListener('click', pick, true);
    return () => document.removeEventListener('click', pick, true);
  }, []);
  useEffect(() => {
    const go = () => { setSlug(slugNow()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);
  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    localStorage.setItem('lab-theme', theme);
  }, [theme]);
  useEffect(() => { document.documentElement.dir = dir; }, [dir]);
  const item = COMPONENTS.find((c) => c.slug === slug);
  const Page = item ? PAGES[item.slug] : undefined;
  const groups = [...new Set(COMPONENTS.map((c) => c.group))];
  const flat = COMPONENTS;
  const at = item ? flat.indexOf(item) : -1;
  const before = at > 0 ? flat[at - 1] : undefined;
  const after = at >= 0 && at < flat.length - 1 ? flat[at + 1] : flat[0];
  const screen = item?.group === 'Screens';
  return (
    <DirectionProvider direction={dir}>
      <header className="site-nav">
        <a className="site-nav-brand" href="#/">
          <span className="site-nav-mark" aria-hidden="true" />
          Valence
          <Badge tone="contrast" size="sm">Labs</Badge>
        </a>
        <nav className="site-nav-links" aria-label="Valence">
          <Link look="bare" href="#/" current={slug === ''}>Home</Link>
          <Link look="bare" href={`#/${COMPONENTS[0]?.slug ?? ''}`} current={item !== undefined}>Components</Link>
          <Link look="bare" href="https://docs.getvalence.app">Docs</Link>
          <Link look="bare" href="https://getvalence.app/changelog">Changelog</Link>
        </nav>
        <div className="site-nav-end">
          <ToggleGroup label="Theme" size="sm" value={theme} onValueChange={(v) => { if (v === 'system' || v === 'light' || v === 'dark') setTheme(v); }}>
            <Toggle value="system" icon={Monitor} label="System theme" />
            <Toggle value="light" icon={Sun} label="Light theme" />
            <Toggle value="dark" icon={Moon} label="Dark theme" />
          </ToggleGroup>
          <ToggleGroup label="Direction" size="sm" value={dir} onValueChange={(v) => { if (v === 'ltr' || v === 'rtl') setDir(v); }}>
            <Toggle value="ltr">LTR</Toggle>
            <Toggle value="rtl">RTL</Toggle>
          </ToggleGroup>
          <Button variant="ghost" size="md" label="View the source on GitHub" onClick={() => window.open('https://github.com/ValenceOSS/Valence', '_blank', 'noopener,noreferrer')}><span className="site-glyph" data-of="github" aria-hidden="true" /></Button>
          <Button variant="ghost" size="md" label="Join the Discord" onClick={() => window.open('https://discord.gg/uTtcAHMy9N', '_blank', 'noopener,noreferrer')}><span className="site-glyph" data-of="discord" aria-hidden="true" /></Button>
          <Button variant="primary" size="sm" onClick={() => { window.location.href = 'https://getvalence.app/downloads'; }}>Get started</Button>
        </div>
      </header>
      <section className="site-hero" data-small={item ? '' : undefined}>
        <Dither />
        <div className="site-hero-words">
          <p className="site-hero-eyebrow">{item ? item.group : 'Valence labs'}</p>
          {item ? <h1>{item.name}</h1> : <h1>What Valence is <span>built on</span></h1>}
          {item ? (
            <p className="site-hero-line">Replaces today's {item.replaces}. <span className="status" data-status={item.status}>{STATUS_LABEL[item.status]}</span></p>
          ) : null}
        </div>
      </section>
      <div className="shell" data-screen={screen ? '' : undefined}>
        <nav className="sidenav" aria-label="Components">
          <Link look="bare" href="#/" current={slug === ''}>Overview</Link>
          {groups.map((g) => (
            <div key={g}>
              <h3>{g}</h3>
              {COMPONENTS.filter((c) => c.group === g).map((c) => (
                <Link look="bare" key={c.slug} href={`#/${c.slug}`} current={c.slug === slug}>
                  {c.name}
                  {c.isNew ? <Badge tone="accent" size="sm" icon={null}>NEW</Badge> : null}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <main className="content">
          {item ? (Page ? <Page /> : <TodoPage name={item.name} replaces={item.replaces} status={item.status} />) : <article className="prose"><Progress /></article>}
          {item && !screen ? <ApiReference key={item.slug} of={foldersOf(item.slug)} /> : null}
          <nav className="pager" aria-label="More components">
            {before ? <Button variant="secondary" size="md" icon={ArrowLeft} onClick={() => { window.location.hash = `#/${before.slug}`; }}>{before.name}</Button> : <span />}
            {after ? <Button variant="secondary" size="md" onClick={() => { window.location.hash = `#/${after.slug}`; }}>{after.name}<ArrowRight aria-hidden="true" className="pager-arrow" /></Button> : null}
          </nav>
        </main>
        {screen ? null : <OnThisPage slug={slug} />}
        {chose ? <output key={chose.n} className="chose" aria-live="polite">Chose: {chose.text}</output> : null}
      </div>
      <SiteStart />
      <SiteFooter />
    </DirectionProvider>
  );
};

export { App };
