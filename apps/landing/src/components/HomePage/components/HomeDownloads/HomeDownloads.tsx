import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceUI/animations/reveal";
import { stepSlide } from "@ValenceUI/animations/stepSlide";
import { AnimatedHeight } from "@ValenceUI/AnimatedHeight";
import {
  ArrowRight as ArrowRightIcon,
  Download as DownloadIcon,
  Monitor as MonitorIcon,
  Server as ServerIcon,
  Smartphone as SmartphoneIcon,
  Tv as TvIcon,
} from "@keyline-icons/react";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { BrandGlyph } from "@ValenceUI/BrandGlyph";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { cn } from "@ValenceUI/cn";
import { ON_BLUE } from "@ValenceLanding/tokens/ON_BLUE";
import { Link as TextLink } from "@ValenceUI/Link";
import { SegmentedRow } from "@ValenceUI/SegmentedRow";
import { TooltipScope } from "@ValenceUI/TooltipScope";
import { CopyableCommands } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/CopyableCommands/CopyableCommands";
import { DOCS_URL } from "@ValenceLanding/content/DOCS_URL";
import { APP_STORE_URL } from "@ValenceLanding/content/downloads/APP_STORE_URL";
import { RELEASES_URL } from "@ValenceLanding/content/downloads/RELEASES_URL";
import { SERVER_COMMANDS } from "@ValenceLanding/content/downloads/SERVER_COMMANDS";
import { detectPlatform } from "@ValenceLanding/content/downloads/detectPlatform";
import { latestRelease } from "@ValenceLanding/content/downloads/latestRelease";
import { nativeTranscoderFor } from "@ValenceLanding/content/downloads/nativeTranscoderFor";
import { useIsArm } from "@ValenceLanding/content/downloads/useIsArm";
import { DitherGradient } from "@ValenceUI/DitherGradient";
import { INSTALLER_FOR } from "@ValenceLanding/components/HomePage/components/HomeDownloads/INSTALLER_FOR";
import { SYSTEM_HUES } from "@ValenceLanding/components/HomePage/components/HomeDownloads/SYSTEM_HUES";
import type { HomeDownloadsProps } from "@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads.types";
import rawReleases from "virtual:changelog";

const LATEST = latestRelease(rawReleases);

const KINDS = [
  { id: "server", label: "Server", icon: ServerIcon },
  { id: "desktop", label: "Desktop app", icon: MonitorIcon },
  { id: "mobile", label: "Mobile", icon: SmartphoneIcon },
  { id: "tv", label: "TV", icon: TvIcon },
] as const;

const DEVICE_SYSTEMS = [
  { id: "apple", label: "Apple", mark: "apple", hue: "mac" },
  { id: "android", label: "Android", mark: "android", hue: "windows" },
] as const;

const DEVICE_NAMES = {
  mobile: { apple: "iPhone and iPad", android: "Android" },
  tv: { apple: "Apple TV", android: "Android TV" },
} as const;

const SYSTEMS = [
  { id: "mac", label: "macOS", mark: "apple" },
  { id: "windows", label: "Windows", mark: "windows" },
  { id: "linux", label: "Linux", mark: "linux" },
] as const;

const CHIPS = [
  { id: "amd64", label: "AMD64" },
  { id: "arm64", label: "ARM64" },
] as const;

const MAC_CHIPS = { amd64: "Intel", arm64: "Apple silicon" } as const;

type Kind = (typeof KINDS)[number]["id"];

type System = (typeof SYSTEMS)[number]["id"];

type Chip = (typeof CHIPS)[number]["id"];

type DeviceSystem = (typeof DEVICE_SYSTEMS)[number]["id"];

/**
 * The home page's way to get Valence, which can also open the downloads page under the given heading, on one card washed in still, dithered colours of the system
 * chosen, which fade into the next system's when another is chosen, and what each kind offers slides
 * in from the side its tab sits on while the card eases to its height, as the app's dialogs do. Across its top it chooses the
 * server, which it starts at, the desktop app, the phone app or the television app, choosing Apple or
 * Android for those two, the system by its mark and the processor, each starting at what the
 * visitor's own computer looks like. The desktop app is offered as the installer from the latest
 * release for that pair, with its file name and size, or the releases page where that release has
 * none. The server is the same few commands everywhere, since its image carries both processors and
 * Docker pulls the right one, with how to transcode in hardware on a Mac or Windows beside them.
 *
 * @param heading - The page's own heading, set above it all with room for the bar, where it opens a page.
 * @param asked - The platform the address asks for, which it opens on in place of the visitor's own:
 *   the desktop app for a computer, the phone app for a phone.
 */
const HomeDownloads = ({ heading, asked = null }: HomeDownloadsProps) => {
  const [detected] = useState(() => detectPlatform(navigator));
  const isArm = useIsArm();
  const [kind, setKind] = useState<Kind>(
    asked === null ? "server" : asked === "iphone" || asked === "android" ? "mobile" : "desktop",
  );
  const [system, setSystem] = useState<System>(
    SYSTEMS.find((candidate) => candidate.id === (asked ?? detected))?.id ??
      SYSTEMS.find((candidate) => candidate.id === detected)?.id ??
      "mac",
  );
  const [chosenChip, setChosenChip] = useState<Chip | null>(null);
  const chip = chosenChip ?? (isArm || system === "mac" ? "arm64" : "amd64");
  const installer = LATEST?.installers[INSTALLER_FOR[system][chip]] ?? null;
  const systemName = SYSTEMS.find((candidate) => candidate.id === system)?.label ?? "";
  const transcoder = nativeTranscoderFor(system);
  const [deviceSystem, setDeviceSystem] = useState<DeviceSystem>(
    (asked ?? detected) === "android" ? "android" : "apple",
  );
  const [direction, setDirection] = useState(1);
  const prefersReducedMotion = useReducedMotionConfig();
  const isDevice = kind === "mobile" || kind === "tv";
  const hue = isDevice
    ? (DEVICE_SYSTEMS.find((each) => each.id === deviceSystem)?.hue ?? "mac")
    : system;

  return (
    <section aria-label="Download Valence" className="bg-[var(--home-back)]">
      <div
        className={cn(
          ON_BLUE,
          "relative isolate flex flex-col gap-10 overflow-hidden p-6 [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_72%,transparent)] sm:p-8",
          heading === undefined
            ? ""
            : "pt-[clamp(8rem,10vw,9.5rem)] sm:pt-[clamp(8rem,10vw,9.5rem)]",
        )}
      >
        {SYSTEMS.map((each) => (
          <DitherGradient
            key={each.id}
            isShown
            isFrozen
            stops={SYSTEM_HUES[each.id]}
            className={cn(
              "absolute inset-0 -z-10 transition-opacity duration-500 ease-[ease]",
              each.id === hue ? "opacity-100" : "opacity-0",
            )}
          />
        ))}

        {heading === undefined ? null : (
          <h1 className="text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text">
            {heading}
          </h1>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 [--surface-active:white] [--color-active:var(--surface-active)] [&_[aria-pressed=true]]:text-[var(--home-ink)] [--surface-hover:color-mix(in_oklab,white_16%,transparent)] [--surface-line:color-mix(in_oklab,white_22%,transparent)] [--surface-track:color-mix(in_oklab,white_12%,transparent)]">
          <SegmentedRow
            label="What to download"
            items={KINDS}
            value={kind}
            onSelect={(id) => {
              const next = KINDS.find((candidate) => candidate.id === id)?.id ?? "server";
              const place = (each: Kind) => KINDS.findIndex((candidate) => candidate.id === each);

              setDirection(place(next) < place(kind) ? -1 : 1);
              setKind(next);
            }}
          />
          {isDevice ? (
            <ul aria-label="System" className="flex items-center gap-1">
              <TooltipScope>
                {DEVICE_SYSTEMS.map((each) => (
                  <li key={each.id}>
                    <Button
                      variant="subtle"
                      size="lg"
                      isIconOnly
                      isActive={each.id === deviceSystem}
                      label={each.label}
                      onClick={() => {
                        setDeviceSystem(each.id);
                      }}
                    >
                      <BrandGlyph of={each.mark} size={20} />
                    </Button>
                  </li>
                ))}
              </TooltipScope>
            </ul>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <ul aria-label="System" className="flex items-center gap-1">
                <TooltipScope>
                  {SYSTEMS.map((each) => (
                    <li key={each.id}>
                      <Button
                        variant="subtle"
                        size="lg"
                        isIconOnly
                        isActive={each.id === system}
                        label={each.label}
                        onClick={() => {
                          setSystem(each.id);
                        }}
                      >
                        <BrandGlyph of={each.mark} size={20} />
                      </Button>
                    </li>
                  ))}
                </TooltipScope>
              </ul>
              <SegmentedRow
                label="Processor"
                items={CHIPS}
                value={chip}
                onSelect={(id) => {
                  setChosenChip(CHIPS.find((candidate) => candidate.id === id)?.id ?? "amd64");
                }}
              />
            </div>
          )}
        </div>

        <AnimatedHeight>
          <AnimatePresence mode="popLayout" custom={direction} initial={false}>
            <motion.div
              key={kind}
              custom={direction}
              variants={stepSlide(prefersReducedMotion)}
              initial="enter"
              animate="center"
              exit="exit"
              transition={revealTransition(prefersReducedMotion)}
              className="flex flex-1 flex-col justify-between gap-10"
            >
              {isDevice ? (
                <div className="flex flex-col gap-8">
                  <div className="flex flex-col gap-2">
                    <p className="text-3xl font-semibold tracking-[-0.02em] text-text sm:text-5xl">
                      Valence for {DEVICE_NAMES[kind][deviceSystem]}
                    </p>
                    <p className="max-w-xl text-pretty text-lg text-text-muted">
                      {kind === "mobile"
                        ? "Finds your server on the network, downloads films to watch without it, and plays music and audiobooks."
                        : "Your whole library on the big screen, with a remote that is your phone."}
                    </p>
                  </div>
                  {deviceSystem === "apple" ? (
                    <div className="flex flex-col items-start gap-3">
                      <Button
                        variant="confirm"
                        size="xl"
                        onClick={() => {
                          window.location.assign(APP_STORE_URL);
                        }}
                      >
                        <BrandGlyph of="apple" size={18} />
                        Download on the App Store
                      </Button>
                      <p className="font-mono text-sm text-text-muted">
                        {kind === "mobile" ? "iPhone · iPad" : "Apple TV"}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-start gap-3">
                      <p className="text-lg text-text">
                        {DEVICE_NAMES[kind].android} is not on Google Play yet.
                      </p>
                      <TextLink href={`${DOCS_URL}/use/the-phone-app`}>How to get it</TextLink>
                    </div>
                  )}
                </div>
              ) : kind === "desktop" ? (
                <>
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                      <p className="text-3xl font-semibold tracking-[-0.02em] text-text sm:text-5xl">
                        Valence for {systemName}
                      </p>
                      <p className="text-lg text-text-muted">
                        {system === "mac" ? `${MAC_CHIPS[chip]} · ` : ""}
                        {chip}
                        {LATEST === null ? null : ` · ${LATEST.version}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-start gap-3">
                    <Button
                      variant="confirm"
                      size="xl"
                      onClick={() => {
                        window.location.assign(installer?.url ?? RELEASES_URL);
                      }}
                    >
                      <Icon of={installer === null ? ArrowRightIcon : DownloadIcon} size={18} />
                      {installer === null ? "See every release" : `Download for ${systemName}`}
                    </Button>
                    <p className="font-mono text-sm text-text-muted">
                      {installer === null
                        ? "This release has no build for it yet."
                        : `${installer.name} · ${formatBytes(installer.sizeBytes)}`}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <p className="text-3xl font-semibold tracking-[-0.02em] text-text sm:text-5xl">
                      A server on {systemName}
                    </p>
                    <p className="max-w-xl text-pretty text-lg text-text-muted">
                      With Docker installed, these start Valence. The image carries both AMD64 and
                      ARM64, and Docker pulls the {chip} one on this machine.
                    </p>
                  </div>
                  <CopyableCommands
                    commands={SERVER_COMMANDS}
                    label="Commands that start a server"
                  />
                  <div className="flex flex-wrap gap-x-6 gap-y-2">
                    <TextLink href={`${DOCS_URL}/install/complete-compose-file`}>
                      The complete compose file
                    </TextLink>
                    {transcoder === null ? null : (
                      <TextLink href={transcoder.url}>{transcoder.label}</TextLink>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </AnimatedHeight>
      </div>
    </section>
  );
};

HomeDownloads.displayName = "HomeDownloads";

export { HomeDownloads };
