import { useRef } from "react";
import { useInView } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { MediaTile } from "@ValenceLabs/core/components/MediaTile/MediaTile";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { catalogueTitleOfRequest } from "@ValenceClient/requests/catalogueTitleOfRequest";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import { statusOfRequest } from "@ValenceScreens/components/RequestsPage/components/OnItsWayShelf/statusOfRequest";
import type { OnItsWayCardProps } from "@ValenceScreens/components/RequestsPage/components/OnItsWayShelf/components/OnItsWayCard/OnItsWayCard.types";

const NEAR = "0px 50% 0px 50%";

/**
 * One request on its way, in the row of them: an empty card of the right size until it comes near
 * the screen, and only then the request itself over its backdrop — read from the catalogue then, and
 * not before — with who asked for it and where it stands, so a row of thousands costs what the few
 * in view cost.
 *
 * @param request - The request.
 * @param going - How its downloads are going, where any are.
 * @param overlayOf - Draws who asked for it, over the top of its artwork.
 * @param onAsk - Called with the title to open, as its address names it.
 */
const OnItsWayCard = ({ request, going, overlayOf, onAsk }: OnItsWayCardProps) => {
  const place = useRef<HTMLDivElement>(null);
  const isNear = useInView(place, { once: true, margin: NEAR });
  const title = catalogueTitleOfRequest(request);
  const described = useQuery({
    ...requestsQueries.askable(title.kind, title.id || null),
    enabled: isNear,
  });

  if (!isNear) {
    return (
      <div ref={place} aria-hidden className="flex flex-col gap-3">
        <span className="block aspect-video w-full rounded-[calc(24px*var(--round))] bg-wash" />
        <span className="block h-10" />
      </div>
    );
  }

  const backdropUrl = described.data?.backdropUrl ?? request.posterUrl;
  const logoUrl = described.data?.logoUrl ?? null;
  const overlay = overlayOf(request);
  const status = statusOfRequest(request, going);

  return (
    <div ref={place}>
      <MediaTile
        title={request.title}
        subtitle={request.year?.toString() ?? ""}
        shape="wide"
        picture={backdropUrl}
        logo={logoUrl}
        overlay={overlay}
        foot={
          <Badge
            size="xs"
            tone={status.tone}

            soft
          >
            {status.label}
          </Badge>
        }
        label={[request.title, request.year?.toString() ?? "", status.label]
          .filter((part) => part !== "")
          .join(", ")}
        onPress={() => {
          onAsk(askingOf(title));
        }}
      />
    </div>
  );
};

OnItsWayCard.displayName = "OnItsWayCard";

export { OnItsWayCard };
