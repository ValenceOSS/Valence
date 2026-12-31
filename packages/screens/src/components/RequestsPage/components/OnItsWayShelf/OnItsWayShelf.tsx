import { useMe } from "@ValenceClient/requests/useMe";
import { nameOfAskerFor } from "@ValenceClient/requests/nameOfAskerFor";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { AvatarGroup } from "@ValenceLabs/core/components/AvatarGroup/AvatarGroup";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import { pictureOfProfile } from "@ValenceScreens/profiles/pictureOfProfile";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { progressOfRequest } from "@ValenceClient/requests/progressOfRequest";
import { askersOf } from "@ValenceContracts/functions/askersOf";
import { OnItsWayCard } from "@ValenceScreens/components/RequestsPage/components/OnItsWayShelf/components/OnItsWayCard/OnItsWayCard";
import { SeeAllButton } from "@ValenceScreens/components/RequestsPage/components/SeeAllButton/SeeAllButton";
import type { OnItsWayShelfProps } from "@ValenceScreens/components/RequestsPage/components/OnItsWayShelf/OnItsWayShelf.types";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { toListMessage } from "@ValenceI18n/toListMessage";
import { toMessage } from "@ValenceI18n/toMessage";

const ARRIVED = new Set(["filed", "available", "refused"]);

const FACES = 3;

/**
 * What everybody has asked for that has not arrived yet, at the top of Discover: each over its
 * backdrop, with everybody who wants it in the corner and a badge saying where it stands and
 * how far it has come. A title only followed is shown too, with nobody in the corner, since nobody
 * asked for it. Everybody's means as many as the server shows you, which is only your own where you
 * may not see the rest. The most recently changed come first, and each card is drawn — and
 * its backdrop read — only as it comes near the screen, so a server with thousands on their way
 * costs no more than the few in view; the title opens every request. Nothing is drawn until
 * something is on its way.
 *
 * @param onAsk - Called with the title to open, as its address names it.
 * @param onOpenAll - Called to show every request.
 */
const OnItsWayShelf = ({ onAsk, onOpenAll }: OnItsWayShelfProps) => {
  const requests = useQuery(requestsQueries.mediaRequests());
  const coming = (requests.data ?? [])
    .filter((request) => !ARRIVED.has(request.state))
    .toSorted((one, other) => other.updatedAt.localeCompare(one.updatedAt));
  const faces = useQuery(profileQueries.everyone());
  const me = useMe();
  const progress = useQuery(
    requestsQueries.requestProgress(coming.some((request) => request.state === "downloading")),
  );

  const overlayOf = (request: MediaRequest): ReactNode => {
    const askers = askersOf(request);
    const names = askers.map((asker) => nameOfAskerFor(asker, me));
    const [first, ...rest] = names;

    return askers.length === 0 ? null : (
      <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-void/60 py-0.5 ps-0.5 pe-2.5 text-xs font-medium text-cloud backdrop-blur-md">
        <AvatarGroup label={names.join(", ")} size="xs" className="shrink-0">
          {askers.slice(0, FACES).map((asker) => {
            const face = faces.data?.find((profile) => profile.id === asker.faceProfileId);
            const name = asker.askingProfile?.name ?? asker.name;

            return (
              <Avatar
                key={`${asker.id}/${asker.askingProfile?.profileId ?? ""}`}
                name={face?.name ?? name}
                colour={face?.colour ?? PROFILE_COLOURS[0]}
                src={pictureOfProfile(face)}
                size="xs"
                tooltip={false}
              />
            );
          })}
        </AvatarGroup>
        <span className="truncate">
          {t("common.askedByName", {
            name: translateMessage(
              toListMessage(
                rest.length === 0
                  ? [first ?? ""]
                  : [first ?? "", toMessage("common.count.others", { count: rest.length })],
              ),
            ),
          })}
        </span>
      </span>
    );
  };

  if (coming.length === 0) {
    return null;
  }

  return (
    <Rail title={t("common.requested")} cards="wide" action={<SeeAllButton onOpen={onOpenAll} />}>
      {coming.map((request) => (
        <OnItsWayCard
          key={request.id}
          request={request}
          going={progressOfRequest(request, progress.data ?? [])}
          overlayOf={overlayOf}
          onAsk={onAsk}
        />
      ))}
    </Rail>
  );
};

OnItsWayShelf.displayName = "OnItsWayShelf";

export { OnItsWayShelf };
