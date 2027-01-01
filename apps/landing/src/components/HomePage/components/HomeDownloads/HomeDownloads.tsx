import { useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import {
  ArrowRight as ArrowRightIcon,
  Download as DownloadIcon,
  Monitor as MonitorIcon,
  Server as ServerIcon,
  Smartphone as SmartphoneIcon,
  Tv as TvIcon,
} from "@keyline-icons/react";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { brandIcon } from "@ValenceLabs/core/components/BrandGlyph/brandIcon";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import { Link as TextLink } from "@ValenceLabs/core/components/Link/Link";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { TooltipScope } from "@ValenceLabs/core/components/TooltipScope/TooltipScope";
import { CopyableCommands } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/CopyableCommands/CopyableCommands";
import { DOCS_URL } from "@ValenceLanding/content/DOCS_URL";
import { APP_STORE_URL } from "@ValenceLanding/content/downloads/APP_STORE_URL";
import { RELEASES_URL } from "@ValenceLanding/content/downloads/RELEASES_URL";
import { SERVER_COMMANDS } from "@ValenceLanding/content/downloads/SERVER_COMMANDS";
import { detectPlatform } from "@ValenceLanding/content/downloads/detectPlatform";
import { latestRelease } from "@ValenceLanding/content/downloads/latestRelease";
import { nativeTranscoderFor } from "@ValenceLanding/content/downloads/nativeTranscoderFor";
import { useIsArm } from "@ValenceLanding/content/downloads/useIsArm";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { DesktopShot } from "@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot";
import { ArrivingShot } from "@ValenceLanding/components/HomePage/components/HomeDownloads/components/ArrivingShot/ArrivingShot";
import { INSTALLER_FOR } from "@ValenceLanding/components/HomePage/components/HomeDownloads/INSTALLER_FOR";
import { PhoneShot } from "@ValenceLanding/components/HomePage/components/PhoneShot/PhoneShot";
import { TvShot } from "@ValenceLanding/components/HomePage/components/TvShot/TvShot";
import { SYSTEM_HUES } from "@ValenceLanding/components/HomePage/components/HomeDownloads/SYSTEM_HUES";
import type { HomeDownloadsProps } from "@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads.types";
import rawReleases from "virtual:changelog";

const APPLE = brandIcon("apple", 20);

const LATEST = latestRelease(rawReleases);

const KINDS = [
  { id: "server", label: "Server", icon: ServerIcon },
  { id: "desktop", label: "Desktop", rest: " app", icon: MonitorIcon },
  { id: "mobile", label: "Mobile", icon: SmartphoneIcon },
  { id: "tv", label: "TV", icon: TvIcon },
] as const;

const DEVICE_SYSTEMS = [
  { id: "apple", label: "Apple", icon: APPLE, hue: "mac" },
  { id: "android", label: "Android", icon: brandIcon("android", 20), hue: "windows" },
] as const;

const DEVICE_NAMES = {
  mobile: { apple: "iPhone and iPad", android: "Android" },
  tv: { apple: "Apple TV", android: "Android TV" },
} as const;

const SYSTEMS = [
  { id: "mac", label: "macOS", icon: APPLE },
  { id: "windows", label: "Windows", icon: brandIcon("windows", 20) },
  { id: "linux", label: "Linux", icon: brandIcon("linux", 20) },
] as const;

const CHIPS = [
  { id: "amd64", label: "AMD64" },
  { id: "arm64", label: "ARM64" },
] as const;

const PHONE_SCREENS = {
  apple: ["/phones/title-552.webp", "/phones/playing-552.webp"],
  android: ["/phones/android-preview-1034.webp", "/phones/android-player-620.webp"],
} as const;

const BESIDE = "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-12";

const PHONE = "w-[min(46%,12.5rem)] shrink-0 [&_img]:filter-none";

const SHOT_LEAVES = { opacity: 0, transition: { duration: 0.18 } };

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
 * Android for those two, the system by its mark and, for the desktop app, the processor, each
 * starting at what the visitor's own computer looks like. The desktop app is offered as the installer from the latest
 * release for that pair, with its file name and size, or the releases page where that release has
 * none, beside a picture of it in that system's own window, and the phone
 * and television apps are shown on the phones and televisions they run on. The server is the same few commands everywhere, since its image carries both processors and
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
          ON_DARK,
          "relative isolate flex flex-col gap-8 overflow-hidden px-6 py-8 sm:gap-10 sm:p-8",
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

        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 [--color-field:color-mix(in_oklab,var(--color-white)_12%,transparent)] [--ghost-mark-on:var(--home-ink)] [--ghost-mark:var(--color-white)]">
          <ToggleGroup
            label="What to download"
            className="max-sm:flex max-sm:w-full"
            value={kind}
            onValueChange={(id) => {
              const next = KINDS.find((candidate) => candidate.id === id)?.id ?? "server";
              const place = (each: Kind) => KINDS.findIndex((candidate) => candidate.id === each);

              setDirection(place(next) < place(kind) ? -1 : 1);
              setKind(next);
            }}
          >
            {KINDS.map((each) => (
              <Toggle
                key={each.id}
                value={each.id}
                icon={each.icon}
                className="max-sm:flex-auto max-sm:justify-center max-sm:px-2 max-sm:[&>.v-ic]:hidden"
              >
                {each.label}
                {"rest" in each ? <span className="max-sm:hidden">{each.rest}</span> : null}
              </Toggle>
            ))}
          </ToggleGroup>
          {isDevice ? (
            <ul aria-label="System" className="flex items-center gap-1">
              <TooltipScope>
                {DEVICE_SYSTEMS.map((each) => (
                  <li key={each.id}>
                    <Button
                      variant={each.id === deviceSystem ? "primary" : "subtle"}
                      icon={each.icon}
                      aria-pressed={each.id === deviceSystem}
                      label={each.label}
                      onClick={() => {
                        setDeviceSystem(each.id);
                      }}
                    />
                  </li>
                ))}
              </TooltipScope>
            </ul>
          ) : (
            <div className="flex items-center gap-4 max-sm:w-full max-sm:justify-between">
              <ul aria-label="System" className="flex items-center gap-1">
                <TooltipScope>
                  {SYSTEMS.map((each) => (
                    <li key={each.id}>
                      <Button
                        variant={each.id === system ? "primary" : "subtle"}
                        icon={each.icon}
                        aria-pressed={each.id === system}
                        label={each.label}
                        onClick={() => {
                          setSystem(each.id);
                        }}
                      />
                    </li>
                  ))}
                </TooltipScope>
              </ul>
              {kind === "server" ? null : (
                <ToggleGroup
                  label="Processor"
                  value={chip}
                  onValueChange={(id) => {
                    setChosenChip(CHIPS.find((candidate) => candidate.id === id)?.id ?? "amd64");
                  }}
                >
                  {CHIPS.map((each) => (
                    <Toggle key={each.id} value={each.id} className="max-sm:px-2">
                      {each.label}
                    </Toggle>
                  ))}
                </ToggleGroup>
              )}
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
              className="flex flex-1 flex-col justify-between gap-6 sm:gap-10"
            >
              {isDevice ? (
                <div className={cn("grid items-center gap-8", BESIDE)}>
                  <div className="flex flex-col gap-6 sm:gap-8">
                    <div className="flex flex-col gap-2">
                      <p className="text-balance text-2xl font-semibold tracking-[-0.02em] text-text sm:text-5xl">
                        Valence for {DEVICE_NAMES[kind][deviceSystem]}
                      </p>
                      <p className="max-w-xl text-pretty text-[0.9375rem] leading-normal text-muted sm:text-lg">
                        {kind === "mobile"
                          ? "Finds your server on the network, downloads films to watch without it, and plays music and audiobooks."
                          : "Your whole library on the big screen, with a remote that is your phone."}
                      </p>
                    </div>
                    {deviceSystem === "apple" ? (
                      <div className="flex flex-col items-start gap-3">
                        <Button
                          variant="primary"
                          size="lg"
                          icon={APPLE}
                          onClick={() => {
                            window.location.assign(APP_STORE_URL);
                          }}
                        >
                          Download on the App Store
                        </Button>
                        <p className="font-mono text-sm text-muted">
                          {kind === "mobile" ? "iPhone · iPad" : "Apple TV"}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-start gap-3">
                        <p className="text-[0.9375rem] text-text sm:text-lg">
                          {DEVICE_NAMES[kind].android} is not on Google Play yet.
                        </p>
                        <TextLink href={`${DOCS_URL}/use/the-phone-app`}>How to get it</TextLink>
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.div
                        key={deviceSystem}
                        exit={SHOT_LEAVES}
                        className="flex justify-center gap-4 sm:gap-8"
                      >
                        {kind === "tv" ? (
                          <ArrivingShot className="w-full">
                            <TvShot system={deviceSystem} />
                          </ArrivingShot>
                        ) : (
                          PHONE_SCREENS[deviceSystem].map((screen, place) => (
                            <ArrivingShot key={screen} place={place} className={PHONE}>
                              <PhoneShot
                                isShown
                                screen={screen}
                                isFramed={deviceSystem === "apple"}
                              />
                            </ArrivingShot>
                          ))
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              ) : kind === "desktop" ? (
                <div className={cn("grid items-center gap-8", BESIDE)}>
                  <div className="flex flex-col gap-6 sm:gap-10">
                    <div className="flex flex-col gap-6">
                      <div className="flex flex-col gap-2">
                        <p className="text-balance text-2xl font-semibold tracking-[-0.02em] text-text sm:text-5xl">
                          Valence for {systemName}
                        </p>
                        <p className="text-[0.9375rem] text-muted sm:text-lg">
                          {system === "mac" ? `${MAC_CHIPS[chip]} · ` : ""}
                          {chip}
                          {LATEST === null ? null : ` · ${LATEST.version}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-start gap-3">
                      <Button
                        variant="primary"
                        size="lg"
                        icon={installer === null ? ArrowRightIcon : DownloadIcon}
                        onClick={() => {
                          window.location.assign(installer?.url ?? RELEASES_URL);
                        }}
                      >
                        {installer === null ? "See every release" : `Download for ${systemName}`}
                      </Button>
                      <p className="font-mono text-sm text-muted">
                        {installer === null
                          ? "This release has no build for it yet."
                          : `${installer.name} · ${formatBytes(installer.sizeBytes)}`}
                      </p>
                    </div>
                  </div>
                  <div className="relative">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.div key={system} exit={SHOT_LEAVES} className="w-full">
                        <ArrivingShot>
                          <DesktopShot isShown isMac={system === "mac"} className="w-full" />
                        </ArrivingShot>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <p className="text-balance text-2xl font-semibold tracking-[-0.02em] text-text sm:text-5xl">
                      Run Valence on {systemName}
                    </p>
                    <p className="max-w-xl text-pretty text-[0.9375rem] leading-normal text-muted sm:text-lg">
                      {system === "windows"
                        ? "Install Docker, then paste these into a WSL terminal."
                        : "Install Docker, then paste these into a terminal."}{" "}
                      When the settings open, set MEDIA_PATH to your media folder.
                    </p>
                  </div>
                  <CopyableCommands
                    commands={SERVER_COMMANDS}
                    label="Commands that start a server"
                  />
                  <div className="flex flex-wrap gap-x-6 gap-y-2 max-sm:text-[0.9375rem]">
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
