import {
  CircleCheck as CircleCheckIcon,
  CircleX as CircleXIcon,
  Download as DownloadIcon,
} from "@keyline-icons/react/fill";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { LandingPageHero } from "@ValenceLanding/components/LandingPageHero/LandingPageHero";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Logo } from "@ValenceLabs/core/components/Logo/Logo";
import { StackingMark } from "@ValenceLabs/core/components/StackingMark/StackingMark";
import { BrandSection } from "@ValenceLanding/components/BrandPage/components/BrandSection/BrandSection";
import { Lockup } from "@ValenceLanding/components/BrandPage/components/Lockup/Lockup";
import { MarkLayers } from "@ValenceLanding/components/BrandPage/components/MarkLayers/MarkLayers";
import { Wallpapers } from "@ValenceLanding/components/BrandPage/components/Wallpapers/Wallpapers";
import { BRAND_COLOURS } from "@ValenceLanding/tokens/BRAND_COLOURS";

const SAVE = cn(buttonStyles({ variant: "primary" }), "no-underline");

const TILE = "rounded-panel bg-[var(--brand-tile)]";

const TRAY = "grid gap-3 sm:gap-4";

const { blue, ink, black, paper, white } = BRAND_COLOURS;

const LAYERS = [
  {
    lit: "top",
    name: "The request system",
    text: "The top layer. Ask for a film, a show or an album, and Valence finds it for you.",
  },
  {
    lit: "middle",
    name: "Your media",
    text: "The middle layer. Your films, shows, music and books, ready to play.",
  },
  {
    lit: "base",
    name: "Your own hardware",
    text: "The bottom layer. The server everything else runs on.",
  },
] as const;

const LOCKUPS = [
  {
    ground: blue.hex,
    mark: white.hex,
    word: white.hex,
    name: "White, on Valence Blue",
    use: "The primary lockup.",
  },
  {
    ground: black.hex,
    mark: blue.hex,
    word: white.hex,
    name: "Blue mark, on black",
    use: "For televisions and dark screens.",
  },
  {
    ground: paper.hex,
    mark: ink.hex,
    word: ink.hex,
    name: "Ink, on paper",
    use: "For print and light grounds.",
  },
  {
    ground: white.hex,
    mark: blue.hex,
    word: ink.hex,
    name: "Blue mark, on white",
    use: "For documents and the web.",
  },
] as const;

const RULES = [
  {
    name: "Never taller than the V",
    rule: "Beside the name, the mark stands on the baseline and stops at the top of the V. The gap between them is a quarter of the type size.",
  },
  {
    name: "Clear space",
    rule: "Keep at least one layer’s height clear on every side of the mark, and keep text and other graphics out of it.",
  },
  {
    name: "Smallest size",
    rule: "The mark alone: 16px tall. The mark with the name: 12px cap height.",
  },
] as const;

const ICONS = [
  { ground: blue.hex, mark: white.hex, name: "Blue" },
  { ground: black.hex, mark: blue.hex, name: "Black" },
  { ground: white.hex, mark: blue.hex, name: "White" },
  { ground: paper.hex, mark: ink.hex, name: "Paper" },
  { ground: ink.hex, mark: paper.hex, name: "Ink" },
] as const;

const SAVE_QUIET = cn(buttonStyles({ variant: "secondary" }), "no-underline");

const DO = [
  "Use the mark in one colour: white, ink, blue or black",
  "Set the mark at the height of the V, on the baseline",
  "Crop the mark large off the edge of a poster or background",
  "Put the blue mark on black for televisions and dark screens",
  "Darken busy backgrounds behind the logo so it stays readable",
] as const;

const DO_NOT = [
  "Make the mark taller than the V beside it",
  "Use orange anywhere outside a development server",
  "Rotate, stretch, outline or add a gradient to the mark",
  "Pull the layers apart or change the gaps between them",
  "Type “Valence” in another typeface beside the mark",
] as const;

const TYPEFACES = [
  {
    name: "Plus Jakarta Sans ExtraBold",
    role: "The wordmark, and nothing else",
    sample: "Valence",
    face: "font-wordmark font-[800] tracking-[-0.045em]",
    note: "The name beside the mark, at weight 800 with the letters drawn 4.5% closer. Never used for anything else.",
  },
  {
    name: "Outfit",
    role: "This site and signing in",
    sample: "Stream everything you own",
    face: "font-sans font-semibold tracking-[-0.03em]",
    note: "Headlines and text on this site and Valence Labs, and on the web and desktop screens where you sign in or choose a profile.",
  },
  {
    name: "Satoshi",
    role: "Interface and text",
    sample: "Your films and shows",
    face: "[font-family:Satoshi,sans-serif] font-[800] tracking-[-0.015em]",
    note: "Buttons, labels and paragraphs inside the apps, on phones and televisions, and in the documentation.",
  },
  {
    name: "Clash Grotesk",
    role: "Headings",
    sample: "Every screen",
    face: "[font-family:'Clash_Grotesk',sans-serif] font-semibold tracking-[-0.02em]",
    note: "Page headings in the web and desktop apps and the documentation, set semibold.",
  },
] as const;

const COLOURS = Object.values(BRAND_COLOURS);

/**
 * Valence's brand on one page: what the layered mark means and what each layer stands for, the
 * lockups and the rule that holds them together, the mark in motion, the app icon in every
 * colourway, what not to do, the typefaces and the colours, with the brand kit ready to save, in
 * full-width bands that alternate the home page's dark, grey and light grounds.
 */
const BrandPage = () => (
  <>
    <LandingPageHero
      eyebrow="Branding"
      lead="Valence brand guidelines"
      description="The mark, the name, the colours and the type, and the rules for using them. The kit has every logo in SVG, PNG and PDF, the app icons, a sticker pack and A4 posters."
      actions={
        <>
          <Link
            href="/brand/valence-brand-kit.zip"
            download="Valence Brand Kit.zip"
            look="bare"
            className={SAVE}
          >
            <Icon of={DownloadIcon} size={18} />
            Download the brand kit
          </Link>
          <Link
            href="/valence-logo.svg"
            download="Valence Mark.svg"
            look="bare"
            className={SAVE_QUIET}
          >
            Just the mark
          </Link>
        </>
      }
    />

    <BrandSection
      title="The mark"
      text="Three stacked layers, each cut with a V for Valence. Each layer stands for a part of it."
    >
      <ul className={cn(TRAY, "md:grid-cols-3")}>
        {LAYERS.map((layer, at) => (
          <li key={layer.lit} className={cn(TILE, "flex overflow-hidden md:flex-col")}>
            <div className="flex w-28 shrink-0 items-center justify-center text-text sm:w-40 md:aspect-[16/10] md:w-auto">
              <MarkLayers lit={layer.lit} className="h-14 sm:h-20 md:h-24" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5 py-5 pe-5 md:p-5">
              <p className="font-mono text-xs text-muted">{`0${(at + 1).toString()}`}</p>
              <h3 className="text-lg font-semibold text-text">{layer.name}</h3>
              <p className="text-sm leading-relaxed text-muted">{layer.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </BrandSection>

    <BrandSection
      tone="grey"
      title="Logo"
      text="The mark beside the name in Plus Jakarta Sans ExtraBold, in one of four pairings. The mark is never taller than the V it stands beside."
    >
      <ul className={cn(TRAY, "grid-cols-2")}>
        {LOCKUPS.map((lockup) => (
          <li key={lockup.name} className={cn(TILE, "flex flex-col overflow-hidden")}>
            <div
              className="flex aspect-[3/2] items-center justify-center sm:aspect-[16/9] sm:p-10"
              style={{ background: lockup.ground }}
            >
              <Lockup
                markColour={lockup.mark}
                wordColour={lockup.word}
                className="text-[min(6vw,1.75rem)] sm:text-[min(6vw,3.75rem)]"
              />
            </div>
            <div className="flex flex-col gap-1 p-3.5 sm:p-5">
              <h3 className="text-pretty text-sm leading-snug sm:text-base font-semibold text-text">
                {lockup.name}
              </h3>
              <p className="text-[0.8125rem] leading-snug text-muted sm:text-sm">{lockup.use}</p>
            </div>
          </li>
        ))}
      </ul>

      <ul className={cn(TRAY, "md:grid-cols-3")}>
        {RULES.map((rule) => (
          <li key={rule.name} className="flex flex-col gap-2 border-t border-border/50 pt-4">
            <h3 className="text-base font-semibold text-text">{rule.name}</h3>
            <p className="text-sm leading-relaxed text-muted">{rule.rule}</p>
          </li>
        ))}
      </ul>
    </BrandSection>

    <BrandSection
      title="Motion"
      text="The layers drop in from the bottom up, each settling with a little give, and the name wipes in as the top layer lands. It opens this site once a visit, and loops on screens that wait. Everywhere else the mark holds still."
    >
      <ul className={cn(TRAY, "sm:grid-cols-2")}>
        <li
          className={cn(TILE, "flex aspect-[16/9] items-center justify-center")}
          style={{ background: blue.hex, color: white.hex }}
        >
          <StackingMark
            isLooping
            isCurrentColour
            label="The Valence mark, stacking"
            className="h-24 sm:h-28"
          />
        </li>
        <li
          className={cn(
            TILE,
            "flex aspect-[16/9] items-center justify-center shadow-[inset_0_0_0_1px_var(--color-line)]",
          )}
          style={{ background: black.hex, color: blue.hex }}
        >
          <span className="flex items-baseline gap-[0.24em] text-[min(13vw,3.75rem)] font-wordmark sm:text-[min(6vw,3.75rem)] font-[800] leading-none tracking-[-0.045em]">
            <StackingMark isLooping isCurrentColour className="h-[1cap]" />
            <span style={{ color: white.hex }}>Valence</span>
          </span>
        </li>
      </ul>
    </BrandSection>

    <BrandSection
      tone="light"
      title="App icon"
      text="The mark alone, centred on a rounded square, in five colourways. Blue is the default; black with a blue mark is for dark home screens."
    >
      <ul className={cn(TRAY, "grid-cols-5")}>
        {ICONS.map((icon) => (
          <li
            key={icon.name}
            className={cn(
              TILE,
              "flex flex-col items-center gap-2.5 max-sm:bg-transparent sm:gap-4 sm:p-4 lg:p-6",
            )}
          >
            <span
              className="grid aspect-square w-full max-w-28 place-items-center rounded-[23%] [box-shadow:var(--shadow-raise)] supports-[corner-shape:squircle]:rounded-[32%] supports-[corner-shape:squircle]:[corner-shape:squircle]"
              style={{ background: icon.ground, color: icon.mark }}
            >
              <Logo isCurrentColour className="w-[46%]" />
            </span>
            <h3 className="text-xs font-semibold text-text sm:text-sm">{icon.name}</h3>
          </li>
        ))}
      </ul>
    </BrandSection>

    <BrandSection
      title="Wallpapers"
      text="For a desktop, a Mac, an ultrawide screen or a phone, each with the mark alone or with the name."
    >
      <Wallpapers />
    </BrandSection>

    <BrandSection
      tone="grey"
      title="Placement"
      text="Where the mark can go, and what not to do with it."
    >
      <div className={cn(TRAY, "md:grid-cols-2")}>
        {[
          { heading: "Do", items: DO, mark: CircleCheckIcon, ink: "text-success-mark" },
          { heading: "Don’t", items: DO_NOT, mark: CircleXIcon, ink: "text-error" },
        ].map((list) => (
          <div key={list.heading} className={cn(TILE, "flex flex-col gap-4 p-6 sm:p-7")}>
            <h3 className="text-lg font-semibold text-text">{list.heading}</h3>
            <ul className="flex flex-col gap-3">
              {list.items.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-muted">
                  <Icon of={list.mark} size={18} className={cn("mt-px shrink-0", list.ink)} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </BrandSection>

    <BrandSection
      tone="light"
      title="Typography"
      text="The typefaces Valence uses, and what each one is for."
    >
      <ul className="flex flex-col">
        {TYPEFACES.map((typeface) => (
          <li
            key={typeface.name}
            className="grid gap-3 border-t border-border/50 py-6 md:gap-4 first:border-t-0 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-center"
          >
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-text">{typeface.name}</h3>
              <p className="text-sm font-medium text-text">{typeface.role}</p>
              <p className="text-sm text-muted">{typeface.note}</p>
            </div>
            <p
              className={cn(
                "truncate text-[min(7.4vw,1.875rem)] text-text max-md:order-first sm:text-4xl",
                typeface.face,
              )}
            >
              {typeface.sample}
            </p>
          </li>
        ))}
      </ul>
    </BrandSection>

    <BrandSection
      title="Colour"
      text="Blue leads and the neutrals carry it. Orange marks a development server, so one can never be mistaken for the real thing, and it never appears in the brand."
    >
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {COLOURS.map((colour) => (
          <li key={colour.name} className={"group flex flex-col gap-3"}>
            <div
              className="flex aspect-[2/1] items-center sm:aspect-[4/3] justify-center rounded-panel shadow-[inset_0_0_0_1px_var(--color-line)]"
              style={{ background: colour.hex, color: colour.mark }}
            >
              <Logo
                isCurrentColour
                className="h-[30%] scale-90 opacity-0 transition-[opacity,scale] duration-200 ease-out group-hover:scale-100 group-hover:opacity-100 motion-reduce:scale-100"
              />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-text">{colour.name}</h3>
              <p className="font-mono text-xs text-muted">{colour.hex}</p>
              <p className="text-xs text-muted">{colour.use}</p>
            </div>
          </li>
        ))}
      </ul>
    </BrandSection>
  </>
);

BrandPage.displayName = "BrandPage";

export { BrandPage };
