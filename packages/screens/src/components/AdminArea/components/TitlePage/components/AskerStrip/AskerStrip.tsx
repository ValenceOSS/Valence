import { nameOfAskerFor } from "@ValenceClient/requests/nameOfAskerFor";
import { useQuery } from "@tanstack/react-query";
import { AvatarCount } from "@ValenceLabs/core/components/AvatarCount/AvatarCount";
import { AvatarGroup } from "@ValenceLabs/core/components/AvatarGroup/AvatarGroup";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { AskerFace } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/AskerStrip/components/AskerFace/AskerFace";
import type { AskerStripProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/AskerStrip/AskerStrip.types";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { toListMessage } from "@ValenceI18n/toListMessage";
import { toMessage } from "@ValenceI18n/toMessage";

const NAMED = 3;

/**
 * Who asked for a title and how long ago, as a pill at the top of its page, and beside it everybody
 * else who wants it too: their faces overlapping, up to three or two and how many more, and their
 * names, which open the whole list. It
 * keeps to one line, cutting the names short where there is no room for them all.
 *
 * @param request - The request.
 */
const AskerStrip = ({ request }: AskerStripProps) => {
  const accounts = useQuery(adminQueries.accounts()).data ?? [];
  const first = request.requestedBy;
  const others = request.alsoAskedBy;
  const named = others.slice(0, NAMED);
  const drawn = others.length > NAMED ? others.slice(0, NAMED - 1) : others;
  const leftOut = others.length - drawn.length;
  const [one, ...rest] = named.map((asker) => nameOfAskerFor(asker, null));

  return (
    <span className="flex w-fit max-w-full items-center gap-3 rounded-full border border-line bg-wash py-1.5 ps-1.5 pe-4 backdrop-blur-xl">
      <AskerFace asker={first} accounts={accounts} size="md" />

      <span className="min-w-0 truncate text-sm text-muted">
        {t("screens.adminArea.titlePage.titleHero.askedForByNameWhen", {
          name: nameOfAskerFor(first, null),
          when: describeSince(request.createdAt, Date.now()),
        })}
      </span>

      {one === undefined ? null : (
        <>
          <span aria-hidden className="h-4 w-px shrink-0 bg-line" />

          <Popover
            label={t("screens.adminArea.titlePage.askerStrip.everybodyWhoWantsIt")}
            title={t("screens.adminArea.titlePage.askerStrip.countPeopleWantThis", {
              count: others.length + 1,
            })}
            align="start"
            className="w-72"
            trigger={
              <Button variant="plain" size="sm" tooltip={false} className="min-w-0">
                <AvatarGroup
                  label={t("screens.adminArea.titlePage.askerStrip.everybodyWhoWantsIt")}
                  size="xs"
                  className="shrink-0"
                >
                  {drawn.map((asker) => (
                    <AskerFace
                      key={`${asker.id}/${asker.askingProfile?.profileId ?? ""}`}
                      asker={asker}
                      accounts={accounts}
                      size="sm"
                    />
                  ))}
                  {leftOut === 0 ? null : (
                    <AvatarCount
                      count={leftOut}
                      label={t("screens.adminArea.titlePage.askerStrip.countMorePeopleWantIt", {
                        count: leftOut,
                      })}
                      size="xs"
                    />
                  )}
                </AvatarGroup>
                <span className="truncate text-sm text-muted underline decoration-[var(--surface-line)] underline-offset-4">
                  {t("common.namesWantItToo", {
                    names: translateMessage(
                      others.length > NAMED
                        ? toListMessage([
                            one,
                            ...rest,
                            toMessage("common.count.others", { count: others.length - NAMED }),
                          ])
                        : toListMessage([one, ...rest]),
                    ),
                    count: others.length,
                  })}
                </span>
              </Button>
            }
          >
            <ul className="flex flex-col gap-1">
              {[first, ...others].map((asker, at) => (
                <li
                  key={`${asker.id}/${asker.askingProfile?.profileId ?? ""}`}
                  className="flex items-center gap-3 rounded-md px-1 py-1.5"
                >
                  <AskerFace asker={asker} accounts={accounts} size="md" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium text-text">
                      {nameOfAskerFor(asker, null)}
                    </span>
                    {at === 0 ? (
                      <span className="text-xs text-muted">
                        {t("screens.adminArea.titlePage.askerStrip.askedFirst")}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </Popover>
        </>
      )}
    </span>
  );
};

AskerStrip.displayName = "AskerStrip";

export { AskerStrip };
