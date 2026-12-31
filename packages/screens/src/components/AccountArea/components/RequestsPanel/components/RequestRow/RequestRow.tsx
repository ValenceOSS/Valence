import { useState } from "react";
import { Bin as BinIcon } from "@keyline-icons/react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { describeRequestBadge } from "@ValenceClient/requests/describeRequestBadge";
import { describeRequestProgress } from "@ValenceClient/requests/describeRequestProgress";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { DownloadProgressReadout } from "@ValenceScreens/components/DownloadProgressReadout/DownloadProgressReadout";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { REQUEST_KIND_NAMES } from "@ValenceScreens/requests/REQUEST_KIND_NAMES";
import { costOfRequest } from "@ValenceScreens/requests/costOfRequest";
import { describeDownloadCost } from "@ValenceScreens/requests/describeDownloadCost";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import type { RequestRowProps } from "@ValenceScreens/components/AccountArea/components/RequestsPanel/components/RequestRow/RequestRow.types";

const POSTER_ASPECT = 2 / 3;

/**
 * One thing somebody asked for, as a row of their account's requests: its poster or cover, its name
 * with what kind of thing it is and the library it is for, where it has got to on a badge, and, while
 * it downloads, how far, how fast and how long is left; once it has arrived, what it cost. A button
 * opens it, in the library once it is there and its page until then, and a red bin cancels it while
 * it can still be cancelled.
 *
 * @param request - What was asked for.
 * @param progress - How its downloads are going, where any is.
 * @param libraryName - The library it is for, where that is known.
 * @param onOpen - Told to open it.
 * @param onCancel - Told to cancel it, or nothing where it is too late to.
 */
const RequestRow = ({ request, progress, libraryName, onOpen, onCancel }: RequestRowProps) => {
  const [isMissing, setIsMissing] = useState(false);
  const badge = describeRequestBadge(request);
  const said = describeRequestProgress(request);
  const spent = costOfRequest(request);
  const cost = describeDownloadCost(spent.bytes, spent.seconds);
  const isHere = request.state === "available" && request.mediaId !== null;
  const note =
    request.refusedBecause === null
      ? badge.detail
      : t("screens.requestsPage.requestsList.refusedRefusedBecause", {
          refusedBecause: translateMessage(request.refusedBecause),
        });

  return (
    <ListRow
      title={
        request.year === null ? request.title : `${request.title} (${request.year.toString()})`
      }
      media={
        isMusicRequest(request.kind) ? (
          <MusicArtwork
            src={request.posterUrl}
            label={t("common.theCoverOfTitle", { title: request.title })}
            shape={request.kind === "artist" ? "round" : "square"}
            className="w-12"
          />
        ) : (
          <span className="block w-12 overflow-hidden rounded-md bg-wash">
            {request.posterUrl === null || isMissing ? (
              <span className="block aspect-[2/3]" />
            ) : (
              <FramedPicture
                src={request.posterUrl}
                frame={null}
                aspect={POSTER_ASPECT}
                onError={() => {
                  setIsMissing(true);
                }}
              />
            )}
          </span>
        )
      }
      description={
        <span className="flex flex-col items-start gap-1">
          <span>
            {[REQUEST_KIND_NAMES[request.kind], libraryName]
              .filter((part) => part !== null)
              .join(" · ")}
          </span>

          {progress === null ? (
            [said ?? cost, note]
              .filter((part) => part !== null)
              .map((part) => <span key={part}>{part}</span>)
          ) : (
            <Progress
              label={t("common.howFarTitleHasDownloaded", { title: request.title })}
              value={Math.round(progress.progress * 1000) / 10}
              detail={<DownloadProgressReadout progress={progress} />}
            />
          )}

          <Badge size="sm" tone={STATUS_BADGE_TONES[badge.tone]}>
            {badge.label}
          </Badge>
        </span>
      }
    >
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          onOpen(request);
        }}
      >
        {isHere ? t("common.open") : t("common.details")}
      </Button>

      {onCancel === null ? null : (
        <Button
          variant="ghost"
          size="sm"
          label={t("common.cancelTheRequestForTitle", { title: request.title })}
          onClick={() => {
            onCancel(request);
          }}
          icon={BinIcon}
        />
      )}
    </ListRow>
  );
};

RequestRow.displayName = "RequestRow";

export { RequestRow };
