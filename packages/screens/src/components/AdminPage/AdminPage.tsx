import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { ObservabilitySearchSchema } from "@ValenceClient/admin/ObservabilitySearchSchema";
import { mergeObservabilitySearch } from "@ValenceClient/admin/mergeObservabilitySearch";
import { readObservabilityView } from "@ValenceScreens/components/ObservabilityPage/readObservabilityView";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import {
  PanelLeft as PanelLeftIcon,
  PanelTop as PanelTopIcon,
  Pin as PinIcon,
  PinOff as PinOffIcon,
} from "@keyline-icons/react";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import {
  readAdminNavPlace,
  saveAdminNavPlace,
} from "@ValenceScreens/navigation/adminNavPlacePreference";
import { Sidebar } from "@ValenceLabs/core/components/Sidebar/Sidebar";
import { Resizable } from "@ValenceLabs/core/components/Resizable/Resizable";
import { sidebarWidth } from "@ValenceScreens/navigation/sidebarWidth";
import { SidebarToggle } from "@ValenceLabs/core/components/SidebarToggle/SidebarToggle";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { TabNav } from "@ValenceLabs/core/components/TabNav/TabNav";
import { ADMIN_PAGE_ACTIONS } from "@ValenceScreens/components/AdminPage/ADMIN_PAGE_ACTIONS";
import { ADMIN_NOTICES } from "@ValenceScreens/components/AdminPage/ADMIN_NOTICES";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useMatchesMedia } from "@ValenceLabs/core/functions/useMatchesMedia";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { AdminArea } from "@ValenceScreens/components/AdminArea/AdminArea";
import { searchOfList } from "@ValenceScreens/components/AdminPage/searchOfList";
import { visibleAdminSections } from "@ValenceScreens/components/AdminArea/visibleAdminSections";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { describeAcceleration } from "@ValenceScreens/components/AdminArea/describeAcceleration";
import { describeFfmpeg } from "@ValenceScreens/components/AdminArea/describeFfmpeg";
import {
  readSidebarCollapsed,
  saveSidebarCollapsed,
} from "@ValenceScreens/navigation/sidebarCollapsePreference";
import {
  readSidebarFolds,
  saveSidebarFolds,
} from "@ValenceScreens/navigation/sidebarFoldPreference";
import { t } from "@ValenceI18n/t";
import { useWindowBarOnTheFrame } from "@ValenceScreens/desktop/useWindowBarOnTheFrame";
import { BrandMark } from "@ValenceScreens/components/BrandMark/BrandMark";
import { setAdminSidebarControl } from "@ValenceScreens/desktop/adminSidebarControl";
import { useAdminAttention } from "@ValenceScreens/admin/useAdminAttention";
import { countsByPanel } from "@ValenceScreens/admin/countsByPanel";
import { busyPanels } from "@ValenceScreens/admin/busyPanels";
import { togglePinned } from "@ValenceScreens/admin/togglePinned";
import {
  readPinnedPanels,
  savePinnedPanels,
} from "@ValenceScreens/navigation/pinnedPanelsPreference";
import { AdminStatusFooter } from "@ValenceScreens/components/AdminPage/components/AdminStatusFooter/AdminStatusFooter";
import { isTheDesktopClient } from "@ValenceScreens/desktop/theDesktopShell";
import { AdminSearch } from "@ValenceScreens/components/AdminPage/components/AdminSearch/AdminSearch";
import { WaitingOnYou } from "@ValenceScreens/components/AdminPage/components/WaitingOnYou/WaitingOnYou";
import { BarButtonGroup } from "@ValenceScreens/components/AdminPage/components/BarButtonGroup/BarButtonGroup";

const MARKS_PLACE = "valence-admin-mark";

const ROOM_FOR_THE_SIDEBAR = "(min-width: 48rem)";
/**
 * The server, as a page of its own rather than something raised over whatever was on screen. Eleven
 * sections is too many for a row of tabs, so it is a sidebar, foldable the way any of them are, with
 * every section a real address that can be linked to, refreshed on, and left with the back button.
 *
 * On a phone the sidebar is a drawer instead: closed until the button in the bar across the top opens
 * it, sliding in over the page, and closing again once a section is chosen, the page beside it is
 * tapped or Escape is pressed. Whether it is open there is never remembered, so the page always
 * opens at its full width.
 *
 * The sidebar is where its own sliding highlight and the brand's mark measure from. It stands still
 * while the page scrolls past it, and a notice turning up or going away above the panel makes the
 * browser scroll the page by its height to hold what is being read in place. Measured against the
 * page, that would read as the sidebar having moved, and the highlight and the mark would slide
 * back to where they already are.
 *
 * Gated on being told no, not on not yet being told: while the permission answer is still on its
 * way every question reads as "no", and leaving on that basis would throw an administrator back out
 * on every page load.
 */
const AdminPage = () => {
  useWindowBarOnTheFrame();
  const go = useNavigate();
  const { panel } = useParams({ strict: false });
  const search = useSearch({ strict: false });
  const {
    job,
    folder,
    tab,
    title,
    media,
    webhook,
    server,
    titleTab,
    season,
    episode,
    part,
    mediaView,
    library,
    find,
    quick,
    order,
    desc,
    filter,
  } = search;
  const { mayAdminister, isLoading } = useWhatIMayDo();
  const observability = ObservabilitySearchSchema.parse(search);
  const view = readObservabilityView(observability.view, panel);
  const [isCollapsed, setIsCollapsed] = useState(readSidebarCollapsed);
  const pickedFromAMenu = useRef(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [folds, setFolds] = useState(readSidebarFolds);
  const [pinned, setPinned] = useState(readPinnedPanels);
  const [navPlace, setNavPlace] = useState(readAdminNavPlace);
  const attention = useAdminAttention();
  const counts = countsByPanel(attention);
  const askedMonitor = useQuery(adminQueries.monitor());
  const busy = busyPanels(askedMonitor.data?.queue.jobs ?? []);
  const hasRoomForTheSidebar = useMatchesMedia(ROOM_FOR_THE_SIDEBAR);
  const isClosed = hasRoomForTheSidebar ? isCollapsed : !isDrawerOpen;
  const isFolded = hasRoomForTheSidebar && isCollapsed;

  const requesting = useQuery(requestsQueries.availability());
  const sections = visibleAdminSections(requesting.data?.isEnabled ?? false);
  const items = sections.flatMap((section) => section.items);
  const showing =
    items.find(
      (one) => one.id === (panel === "logs" ? "jobs" : panel === "files" ? "media" : panel),
    )?.id ?? "overview";
  const mediaList = {
    library: library ?? null,
    search: find ?? "",
    show: quick ?? "all",
    sort: order ?? "title",
    isDescending: desc === true,
    filters: filter ?? [],
  };
  const shownMediaView =
    panel === "files" || folder !== undefined ? "folders" : (mediaView ?? "titles");
  const showingName = items.find((one) => one.id === showing)?.label ?? "";
  const showingGroup =
    sections.find((section) => section.items.some((one) => one.id === showing))?.label ?? null;
  const isPinned = pinned.includes(showing);
  const pinnedItems = pinned.flatMap((id) => items.filter((one) => one.id === id));
  const withCount = (item: { id: string; label: string; icon: Glyph; activeIcon: Glyph }) => ({
    value: item.id,
    label: item.label,
    icon: item.icon,
    activeIcon: item.activeIcon,
    href: `/admin/${item.id}`,
    ...(counts[item.id] === undefined
      ? {}
      : { count: counts[item.id]?.count ?? 0, urgent: counts[item.id]?.isUrgent ?? false }),
  });

  const fold = (id: string, isOpen: boolean) => {
    setFolds((was) => {
      const next = { ...was, [id]: isOpen };

      saveSidebarFolds(next);

      return next;
    });
  };

  const setClosed = (next: boolean) => {
    if (hasRoomForTheSidebar) {
      setIsCollapsed(next);
      saveSidebarCollapsed(next);
    } else {
      setIsDrawerOpen(!next);
    }
  };

  const asked = useQuery(adminQueries.overview());
  const overview = asked.data ?? null;
  const build = useQuery(sessionQueries.version());
  const version = build.data ?? null;

  const acceleration =
    overview === null
      ? null
      : describeAcceleration(overview.settings.hardwareAccel, overview.transcoder.hardwareAccels);

  const ffmpeg = describeFfmpeg(overview?.transcoder.ffmpegVersion ?? null);

  useEffect(() => {
    setIsDrawerOpen(false);
  }, [showing, hasRoomForTheSidebar]);

  useEffect(() => {
    if (!isDrawerOpen) {
      return;
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isLoading && !mayAdminister) {
      void go({ to: "/", replace: true });
    }
  }, [isLoading, mayAdminister, go]);

  useEffect(() => {
    if (isLoading || !mayAdminister) {
      setAdminSidebarControl(null);

      return () => {
        setAdminSidebarControl(null);
      };
    }

    setAdminSidebarControl({
      isOpen: !isClosed,
      label: isClosed ? t("common.openTheSidebar") : t("common.closeTheSidebar"),
      onToggle: () => {
        if (hasRoomForTheSidebar) {
          setIsCollapsed(!isClosed);
          saveSidebarCollapsed(!isClosed);
        } else {
          setIsDrawerOpen(isClosed);
        }
      },
    });

    return () => {
      setAdminSidebarControl(null);
    };
  }, [hasRoomForTheSidebar, isClosed, isLoading, mayAdminister]);

  const area = (
    <AdminArea
      panel={showing}
      onPanel={(next, search) => {
        void go({
          to: "/admin/$panel",
          params: { panel: next },
          ...(search === undefined ? {} : { search }),
        });
      }}
      initialJob={job ?? null}
      observability={{ ...observability, ...(view === undefined ? {} : { view }) }}
      onObservabilityChange={(change) => {
        void go({
          to: "/admin/$panel",
          params: { panel: showing },
          search: {
            ...(job === undefined ? {} : { job }),
            ...mergeObservabilitySearch(observability, change),
          },
          replace: true,
        });
      }}
      folder={folder ?? null}
      catalogue={{ tab: tab ?? "films", title: title ?? null }}
      mediaTitle={media ?? (showing === "media" ? (title ?? null) : null)}
      webhook={webhook ?? (showing === "webhooks" ? (title ?? null) : null)}
      linkedServer={server ?? (showing === "linking" ? (title ?? null) : null)}
      onCatalogue={(address) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "catalogue" },
          search: {
            tab: address.tab,
            ...(address.title === null ? {} : { title: address.title }),
          },
        });
      }}
      mediaList={mediaList}
      onMediaList={(place) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "media" },
          search: {
            ...(mediaView === undefined ? {} : { mediaView }),
            ...(folder === undefined ? {} : { folder }),
            ...searchOfList(place),
          },
          replace: true,
        });
      }}
      onMediaTitle={(id, place) => {
        const underneath = {
          ...(mediaView === undefined ? {} : { mediaView }),
          ...(folder === undefined ? {} : { folder }),
          ...searchOfList(mediaList),
        };

        void go({
          to: "/admin/$panel",
          params: { panel: "media" },
          search:
            id === null
              ? underneath
              : {
                  ...underneath,
                  media: id,
                  ...(place === undefined || place.tab === "details"
                    ? {}
                    : { titleTab: place.tab }),
                  ...(place?.season === null || place?.season === undefined
                    ? {}
                    : { season: place.season }),
                  ...(place?.episode === null || place?.episode === undefined
                    ? {}
                    : { episode: place.episode }),
                  ...(place?.isSeasonPage === true ? { part: "season" as const } : {}),
                },
        });
      }}
      mediaPlace={{
        tab: titleTab ?? "details",
        season: season ?? null,
        episode: episode ?? null,
        isSeasonPage: part === "season",
      }}
      onMediaPlace={(place) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "media" },
          search: {
            ...(mediaView === undefined ? {} : { mediaView }),
            ...(folder === undefined ? {} : { folder }),
            ...searchOfList(mediaList),
            ...(media === undefined ? {} : { media }),
            ...(place.tab === "details" ? {} : { titleTab: place.tab }),
            ...(place.season === null ? {} : { season: place.season }),
            ...(place.episode === null ? {} : { episode: place.episode }),
            ...(place.isSeasonPage ? { part: "season" as const } : {}),
          },
          replace:
            place.episode === (episode ?? null) && place.isSeasonPage === (part === "season"),
          resetScroll:
            place.season !== (season ?? null) ||
            place.episode !== (episode ?? null) ||
            place.isSeasonPage !== (part === "season"),
        });
      }}
      onLinkedServer={(id) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "linking" },
          search: id === null ? {} : { server: id },
        });
      }}
      onWebhook={(id) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "webhooks" },
          search: id === null ? {} : { webhook: id },
        });
      }}
      onOpenFolder={(path) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "media" },
          search: { mediaView: "folders", folder: path },
        });
      }}
      mediaView={shownMediaView}
      onMediaView={(view) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "media" },
          search: {
            ...searchOfList(mediaList),
            ...(view === "titles" ? {} : { mediaView: view }),
          },
          replace: true,
        });
      }}
      onMediaFolder={(path) => {
        void go({
          to: "/admin/$panel",
          params: { panel: "media" },
          search: {
            ...searchOfList(mediaList),
            mediaView: "folders",
            ...(path === null ? {} : { folder: path }),
          },
        });
      }}
      onJobChange={(next) => {
        void go({
          to: "/admin/$panel",
          params: { panel: showing },
          search: { ...observability, ...(next === null ? {} : { job: next }) },
        });
      }}
    />
  );

  const moveTheSections = (
    <Button
      variant="subtle"
      size="sm"
      label={
        navPlace === "top"
          ? t("screens.adminPage.putTheSectionsDownTheSide")
          : t("screens.adminPage.putTheSectionsAcrossTheTop")
      }
      onClick={() => {
        const next = navPlace === "top" ? "side" : "top";

        setNavPlace(next);
        saveAdminNavPlace(next);
      }}
      className="shrink-0"
      icon={navPlace === "top" ? PanelLeftIcon : PanelTopIcon}
    />
  );

  if (isLoading || !mayAdminister) {
    return (
      <div className="mt-[var(--valence-bar-over-page)] flex h-[var(--valence-page-height)] items-center justify-center">
        <Spinner size="lg" label={t("screens.adminPage.readingWhatYouMayDo")} />
      </div>
    );
  }

  if (navPlace === "top" && hasRoomForTheSidebar) {
    return (
      <Tabs
        value={showing}
        onValueChange={(next) => {
          void go({ to: "/admin/$panel", params: { panel: next } });
        }}
      >
        <div className="mt-[var(--valence-bar-over-page)] flex min-h-[var(--valence-page-height)] flex-col bg-surface [--admin-chrome:7.25rem]">
          <header className="sticky top-[var(--valence-bar-over-page)] z-40 flex flex-col border-b border-line bg-[color-mix(in_oklab,var(--color-surface)_72%,transparent)] backdrop-blur-xl backdrop-saturate-150">
            <div className="flex h-16 items-center gap-1 border-b border-line px-4 sm:px-6">
              <Button
                variant="plain"
                morph={false}
                label={t("screens.adminPage.backToValence")}
                aria-label={t("screens.adminPage.backToValence")}
                tooltip={false}
                onClick={() => {
                  void go({ to: "/" });
                }}
                className="flex items-center rounded-md coarse:min-h-11"
              >
                <BrandMark hasMark marksPlace={MARKS_PLACE} />
              </Button>

              <span className="flex-1" />

              <span className="flex items-center gap-2">
                <span className="w-64">
                  <AdminSearch
                    sections={sections}
                    isCompact={false}
                    onGo={(next) => {
                      void go({ to: "/admin/$panel", params: { panel: next } });
                    }}
                  />
                </span>
                <BarButtonGroup>
                  <WaitingOnYou
                    onOpenPanel={(next) => {
                      void go({ to: "/admin/$panel", params: { panel: next } });
                    }}
                  />
                  <div id={ADMIN_NOTICES} className="flex shrink-0 items-center empty:hidden" />
                </BarButtonGroup>
                <AdminStatusFooter
                  isPillOnly
                  version={version}
                  acceleration={acceleration}
                  ffmpeg={ffmpeg}
                  latest={attention.latest}
                  isLatestADevBuild={attention.isLatestADevBuild}
                  onOpenUpdates={() => {
                    void go({ to: "/admin/$panel", params: { panel: "updates" } });
                  }}
                  isInHeader
                />
                {moveTheSections}
              </span>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
              <TabNav
                look="bar"
                label={t("common.sections")}
                value={
                  sections.find((section) => section.items.some((item) => item.id === showing))
                    ?.id ?? ""
                }
                onNavigate={(place) => {
                  if (pickedFromAMenu.current) {
                    pickedFromAMenu.current = false;
                    return;
                  }
                  const section = sections.find((one) => one.id === place);
                  const [first] = section?.items ?? [];
                  if (first === undefined || section?.items.some((item) => item.id === showing))
                    return;
                  void go({ to: "/admin/$panel", params: { panel: first.id } });
                }}
                items={sections.flatMap((section) => {
                  const [first] = section.items;
                  if (first === undefined) return [];
                  const count = section.items.reduce(
                    (sum, item) => sum + (counts[item.id]?.count ?? 0),
                    0,
                  );
                  const isBusy = section.items.some((item) => busy.has(item.id));
                  const isUrgent = section.items.some(
                    (item) =>
                      (counts[item.id]?.count ?? 0) > 0 && counts[item.id]?.isUrgent === true,
                  );
                  const nameOf = (item: (typeof section.items)[number]) =>
                    item.label === t("screens.adminArea.adminSections.overview") &&
                    section.label !== null
                      ? section.label
                      : item.label;
                  return [
                    {
                      value: section.id,
                      label: section.label ?? first.label,
                      href: `/admin/${first.id}`,
                      icon: first.activeIcon,
                      badge:
                        count > 0 ? (
                          <Badge size="count" tone={isUrgent ? "error" : "quiet"}>
                            {count.toLocaleString()}
                          </Badge>
                        ) : isBusy ? (
                          <span className="flex scale-75 opacity-50">
                            <Spinner size="xs" label={t("common.running")} />
                          </span>
                        ) : undefined,
                      ...(section.items.length < 2
                        ? {}
                        : {
                            menu: {
                              label: section.label ?? first.label,
                              value: showing,
                              onValueChange: (id: string) => {
                                pickedFromAMenu.current = true;
                                void go({ to: "/admin/$panel", params: { panel: id } });
                              },
                              items: section.items.map((item) => {
                                const waiting = counts[item.id]?.count ?? 0;
                                return {
                                  value: item.id,
                                  label: nameOf(item),
                                  href: `/admin/${item.id}`,
                                  icon: item.activeIcon,
                                  badge:
                                    waiting > 0 ? (
                                      <Badge size="count" tone="quiet">
                                        {waiting.toLocaleString()}
                                      </Badge>
                                    ) : undefined,
                                };
                              }),
                            },
                          }),
                    },
                  ];
                })}
              />

              <span className="flex-1" />
              <h1 className="sr-only">{showingName}</h1>
              <div id={ADMIN_PAGE_ACTIONS} className="flex shrink-0 items-center gap-2" />
            </div>
          </header>

          <div className="mx-2 mb-2 mt-2 flex min-w-0 flex-1 flex-col overflow-clip rounded-2xl border border-line bg-panel shadow-[var(--shadow-raise)]">
            <div className="flex-1 p-4">{area}</div>
          </div>
        </div>
      </Tabs>
    );
  }

  return (
    <Tabs
      value={showing}
      onValueChange={(next) => {
        void go({ to: "/admin/$panel", params: { panel: next } });
      }}
    >
      <div className="relative mt-[var(--valence-bar-over-page)] flex min-h-[var(--valence-page-height)] bg-surface [--admin-chrome:3.5rem]">
        <AnimatePresence>
          {hasRoomForTheSidebar || !isDrawerOpen ? null : (
            <motion.div
              key="scrim"
              variants={fadeVariants}
              initial="hidden"
              animate="shown"
              exit="gone"
              transition={stillTransition}
              className="fixed inset-x-0 bottom-0 top-[var(--valence-window-bar)] z-30"
            >
              <Button
                variant="plain"
                morph={false}
                tooltip={false}
                label={t("common.closeTheSidebar")}
                onClick={() => {
                  setIsDrawerOpen(false);
                }}
                className="block size-full bg-scrim"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          layout
          layoutRoot
          inert={!hasRoomForTheSidebar && !isDrawerOpen}
          className={
            hasRoomForTheSidebar
              ? "sticky top-[var(--valence-bar-over-page)] z-30 h-[var(--valence-page-height)] shrink-0 self-start"
              : cn(
                  "fixed bottom-0 start-0 top-[var(--valence-window-bar)] z-40",
                  "transition-[translate,box-shadow] duration-300 ease-(--ease-out) motion-reduce:transition-none",
                  isDrawerOpen ? "translate-x-0 shadow-[var(--shadow-raise)]" : "-translate-x-full",
                )
          }
        >
          <Resizable
            label={t("screens.adminPage.resizeTheSidebar")}
            edge="end"
            defaultWidth={sidebarWidth.read()}
            minWidth={sidebarWidth.narrowest}
            maxWidth={sidebarWidth.widest}
            onWidthChange={sidebarWidth.save}
            disabled={!hasRoomForTheSidebar || isFolded}
            className="h-full w-auto"
          >
            <Sidebar
              className="bg-surface [--w:var(--panel-width)] [.v-resizable:not([data-phase=resting])_&]:[transition:none]"
              label={t("common.server")}
              header={
                <Button
                  variant="plain"
                  morph={false}
                  label={t("screens.adminPage.backToValence")}
                  aria-label={t("screens.adminPage.backToValence")}
                  onClick={() => {
                    void go({ to: "/" });
                  }}
                  tooltip={false}
                  className="flex items-center rounded-md coarse:min-h-11"
                >
                  <BrandMark hasMark marksPlace={MARKS_PLACE} />
                </Button>
              }
              lead={
                <AdminSearch
                  sections={sections}
                  isCompact={isClosed}
                  onGo={(next) => {
                    void go({ to: "/admin/$panel", params: { panel: next } });
                  }}
                />
              }
              groups={[
                ...(pinnedItems.length === 0
                  ? []
                  : [
                      {
                        id: "pinned",
                        foldable: true,
                        defaultOpen: folds.pinned ?? true,
                        onOpenChange: (open: boolean) => {
                          fold("pinned", open);
                        },
                        label: t("screens.observabilityPage.jobHistory.pinnedToTheTop"),
                        items: pinnedItems.map(withCount),
                      },
                    ]),
                ...sections.map((section) => ({
                  id: section.id,
                  foldable: section.label !== null,
                  defaultOpen:
                    folds[section.id] ??
                    (!section.isFoldedAtFirst || section.items.some((item) => item.id === showing)),
                  onOpenChange: (open: boolean) => {
                    fold(section.id, open);
                  },
                  ...(section.label === null ? {} : { label: section.label }),
                  items: section.items.map(withCount),
                })),
              ]}
              value={showing}
              onNavigate={(next) => {
                void go({ to: "/admin/$panel", params: { panel: next } });
              }}
              state={isFolded ? "hidden" : "open"}
              footer={
                <AdminStatusFooter
                  version={version}
                  acceleration={acceleration}
                  ffmpeg={ffmpeg}
                  latest={attention.latest}
                  isLatestADevBuild={attention.isLatestADevBuild}
                  onOpenUpdates={() => {
                    void go({ to: "/admin/$panel", params: { panel: "updates" } });
                  }}
                />
              }
            />
          </Resizable>
        </motion.div>

        <div
          inert={!hasRoomForTheSidebar && isDrawerOpen}
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-clip border-line bg-panel",
            "md:my-2 md:me-2 md:rounded-2xl md:border md:shadow-[var(--shadow-raise)]",
            isCollapsed ? "md:ms-2" : "",
          )}
        >
          <div className="sticky top-[var(--valence-bar-over-page)] z-40 flex min-h-14 items-center gap-3 border-b border-line bg-panel px-4 py-2.5">
            {isTheDesktopClient() ? null : (
              <SidebarToggle
                isOpen={!isClosed}
                label={isClosed ? t("common.openTheSidebar") : t("common.closeTheSidebar")}
                onToggle={() => {
                  setClosed(!isClosed);
                }}
              />
            )}

            <h1 className="flex min-w-0 flex-1 items-baseline gap-1.5 text-[0.9375rem]">
              {showingGroup === null || showingGroup === showingName ? null : (
                <span className="shrink-0 text-muted">{showingGroup} /</span>
              )}
              <span className="truncate font-sans font-semibold text-text">{showingName}</span>
            </h1>

            <div id={ADMIN_PAGE_ACTIONS} className="flex shrink-0 items-center gap-2" />
            <BarButtonGroup>
              <WaitingOnYou
                onOpenPanel={(next) => {
                  void go({ to: "/admin/$panel", params: { panel: next } });
                }}
              />
              <div id={ADMIN_NOTICES} className="flex shrink-0 items-center empty:hidden" />
            </BarButtonGroup>

            {!isClosed ? null : (
              <span className="hidden sm:flex">
                <AdminStatusFooter
                  version={version}
                  acceleration={acceleration}
                  ffmpeg={ffmpeg}
                  latest={attention.latest}
                  isLatestADevBuild={attention.isLatestADevBuild}
                  onOpenUpdates={() => {
                    void go({ to: "/admin/$panel", params: { panel: "updates" } });
                  }}
                  isInHeader
                />
              </span>
            )}

            {moveTheSections}

            <Button
              variant="subtle"
              size="sm"
              label={
                isPinned
                  ? t("screens.adminPage.unpinFromTheSidebar", { name: showingName })
                  : t("screens.adminPage.pinToTheSidebar", { name: showingName })
              }
              aria-pressed={isPinned}
              onClick={() => {
                const next = togglePinned(pinned, showing);

                setPinned(next);
                savePinnedPanels(next);
              }}
              className="shrink-0"
              icon={isPinned ? PinOffIcon : PinIcon}
            />
          </div>

          <div className="flex-1 p-4">{area}</div>
        </div>
      </div>
    </Tabs>
  );
};

AdminPage.displayName = "AdminPage";

export { AdminPage };
