import { useState } from "react";
import {
  Check as CheckIcon,
  Info as InfoIcon,
  ChevronDown as ChevronDownIcon,
  CircleDashedHalf as CircleDashedHalfIcon,
  CircleQuestion as CircleQuestionIcon,
  X as XIcon,
} from "@keyline-icons/react";
import { FileCheck as FileCheckIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceUI/Badge";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { Tooltip } from "@ValenceUI/Tooltip";
import { TooltipScope } from "@ValenceUI/TooltipScope";
import { BrandGlyph } from "@ValenceUI/BrandGlyph";
import { cn } from "@ValenceUI/cn";
import { latestRelease } from "@ValenceLanding/content/downloads/latestRelease";
import { COMPARE_GROUPS } from "@ValenceLanding/components/HomePage/components/HomeCompare/COMPARE_GROUPS";
import rawReleases from "virtual:changelog";

const LATEST = latestRelease(rawReleases);

const FOLD =
  "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

const OPEN = "grid-rows-[1fr] opacity-100";

const SHUT = "grid-rows-[0fr] opacity-0";

const SERVERS = [
  { name: "Valence", mark: "valence", version: LATEST?.version.replace(/^v/u, "") ?? "" },
  { name: "Plex", mark: "plex", version: "1.43.6" },
  { name: "Jellyfin", mark: "jellyfin", version: "12.4" },
  { name: "Emby", mark: "emby", version: "4.10.2" },
  { name: "Silo", mark: "silo", version: "1.0 beta" },
] as const;

const MARKS = {
  y: { icon: CheckIcon, said: "Built in", tone: "text-text", ours: "text-accent" },
  p: {
    icon: CircleDashedHalfIcon,
    said: "Partly, paid or through a plugin",
    tone: "text-text-muted",
    ours: "text-accent/70",
  },
  n: {
    icon: XIcon,
    said: "Not implemented",
    tone: "text-text-muted/75",
    ours: "text-text-muted/75",
  },
  u: {
    icon: CircleQuestionIcon,
    said: "Not documented",
    tone: "text-text-muted/75",
    ours: "text-text-muted/75",
  },
} as const;

/**
 * How Valence compares with Plex, Jellyfin, Emby and Silo, feature by feature, in a compact table headed by each server's mark and name,
 * with Valence's column tinted in its blue and the features gathered under headings that open and
 * close, the first open to begin with. Each mark says whether a server has the feature built in,
 * partly, paid for or through a plugin, not at all, or does not say, named again on hover, each licence shown as a badge, with the version of each server
 * compared under its name and a key beneath. On a narrow screen every column is squeezed to fit, the
 * versions left out and the key written in words, so nothing has to be scrolled sideways.
 */
const HomeCompare = () => {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set(["cost"]));

  const toggle = (id: string) => {
    setOpenIds((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  return (
    <section aria-labelledby="home-compare" className="bg-[var(--home-back)]">
      <div className="flex flex-col gap-8 p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <h2
            id="home-compare"
            className="text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl"
          >
            How Valence compares
          </h2>
          <p className="max-w-2xl text-pretty text-[0.9375rem] text-text-muted">
            Against the other servers you might run at home, feature by feature.
          </p>
        </div>

        <div className="overflow-x-auto">
          <TooltipScope>
            <table className="w-full table-fixed border-collapse text-base md:table-auto">
              <thead>
                <tr>
                  <th scope="col" className="w-[34%] py-2 pe-2 text-start md:w-auto md:pe-4">
                    <span className="sr-only">Feature</span>
                  </th>
                  {SERVERS.map((server, index) => (
                    <th
                      key={server.name}
                      scope="col"
                      className={cn(
                        "px-0.5 py-3 text-center font-semibold md:w-[12%] md:px-4 md:py-4 md:text-start",
                        index === 0 ? "rounded-t-lg bg-accent/15 text-accent" : "text-text-muted",
                      )}
                    >
                      <span className="flex flex-col items-center gap-1 text-[0.5625rem] min-[22.5rem]:text-[0.6875rem] md:flex-row md:gap-2 md:text-lg">
                        <BrandGlyph of={server.mark} size={18} />
                        {server.name}
                      </span>
                      <span className="hidden font-mono text-xs font-normal opacity-70 md:block">
                        {server.version}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              {COMPARE_GROUPS.map((group, groupIndex) => {
                const isOpen = openIds.has(group.id);
                const isLastGroup = groupIndex === COMPARE_GROUPS.length - 1;

                return (
                  <tbody key={group.id}>
                    <tr className="border-t border-border">
                      <th scope="rowgroup" className="py-2 pe-2 text-start font-normal md:pe-4">
                        <Button
                          variant="subtle"
                          size="lg"
                          hasTooltip={false}
                          aria-expanded={isOpen}
                          className="-ms-3.5 gap-2 text-base font-medium max-md:h-auto max-md:min-h-11 max-md:w-[calc(100%+0.875rem)] max-md:justify-start max-md:pe-0 max-md:text-start max-md:text-sm max-md:leading-snug max-md:whitespace-normal md:-me-3.5"
                          onClick={() => {
                            toggle(group.id);
                          }}
                        >
                          <Icon
                            of={ChevronDownIcon}
                            size={14}
                            className={cn(
                              "shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                              isOpen ? "" : "-rotate-90",
                            )}
                          />
                          {group.title}
                        </Button>
                      </th>
                      <td className="bg-accent/15" />
                      <td colSpan={SERVERS.length - 1} />
                    </tr>
                    {group.rows.map((row, rowIndex) => {
                      const isLast = isLastGroup && rowIndex === group.rows.length - 1;

                      return (
                        <tr
                          key={row.feature}
                          inert={!isOpen}
                          aria-hidden={!isOpen}
                          className={cn(
                            "border-t transition-colors duration-300 motion-reduce:transition-none",
                            isOpen ? "border-border/50" : "border-transparent",
                          )}
                        >
                          <th scope="row" className="p-0 text-start font-normal text-text-muted">
                            <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                              <div className="min-h-0 overflow-hidden">
                                <div className="py-3.5 pe-2 text-sm md:pe-4 md:ps-6 md:text-base">
                                  {row.feature}
                                  {"note" in row ? (
                                    <Button
                                      variant="subtle"
                                      size="xs"
                                      isIconOnly
                                      label={row.note}
                                      className="ms-1 align-middle max-md:-my-3"
                                    >
                                      <Icon of={InfoIcon} size={14} />
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </th>
                          {[...row.marks].map((mark, index) => {
                            const shown =
                              MARKS[mark === "y" || mark === "p" || mark === "n" ? mark : "u"];
                            const server = SERVERS[index]?.name ?? "";

                            return (
                              <td
                                key={server}
                                className={cn(
                                  "p-0 text-start",
                                  index === 0 ? "bg-accent/15" : "",
                                  index === 0 && isLast ? "rounded-b-lg" : "",
                                )}
                              >
                                <div className={cn(FOLD, isOpen ? OPEN : SHUT)}>
                                  <div className="min-h-0 overflow-hidden">
                                    <div className="flex flex-col items-center gap-1 py-3.5 md:flex-row md:gap-2 md:px-4">
                                      <Tooltip label={shown.said}>
                                        <span
                                          className={cn(
                                            "inline-flex",
                                            index === 0 ? shown.ours : shown.tone,
                                          )}
                                        >
                                          <Icon
                                            of={shown.icon}
                                            size={20}
                                            label={`${server}: ${shown.said}`}
                                          />
                                        </span>
                                      </Tooltip>
                                      {"asides" in row && row.asides[index] ? (
                                        <Badge
                                          tone={index === 0 ? "accent" : "quiet"}
                                          size="sm"
                                          icon={FileCheckIcon}
                                          className="max-md:h-auto max-md:bg-transparent max-md:p-0 max-md:text-[0.625rem] max-md:[&_svg]:hidden"
                                        >
                                          {row.asides[index]}
                                        </Badge>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                );
              })}
            </table>
          </TooltipScope>
        </div>

        <ul className="flex flex-col gap-2 text-sm text-text-muted md:hidden">
          {Object.values(MARKS).map((mark) => (
            <li key={mark.said} className="flex items-center gap-2">
              <span className={cn("inline-flex", mark.tone)}>
                <Icon of={mark.icon} size={16} />
              </span>
              {mark.said}
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-1 text-sm text-text-muted">
          {Object.values(MARKS).map((mark) => (
            <Button
              key={mark.said}
              variant="subtle"
              size="sm"
              isIconOnly
              label={mark.said}
              className="max-md:hidden"
            >
              <span className={cn("inline-flex", mark.tone)}>
                <Icon of={mark.icon} size={14} />
              </span>
            </Button>
          ))}
          <span className="md:ms-3">From each server’s own docs, December 2026.</span>
        </div>
      </div>
    </section>
  );
};

HomeCompare.displayName = "HomeCompare";

export { HomeCompare };
