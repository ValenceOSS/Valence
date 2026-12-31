import { RotateCcw as RotateCcwIcon, Bin as BinIcon } from "@keyline-icons/react";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { useState } from "react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { STATUS_LOOK } from "@ValenceClient/status/STATUS_LOOK";
import { Play as PlayIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { t } from "@ValenceI18n/t";
import type { HistoryRowProps } from "@ValenceScreens/components/HistoryPanel/components/HistoryRow/HistoryRow.types";

const POSTER_ASPECT = 2 / 3;

/**
 * One thing from the history, as the phone draws it: its poster or cover, its name with the episode
 * or chapter under it, when it was watched or read and how much, and the play button a title's
 * card carries, as wide on every row as a title's page holds its own, or under the rest where the
 * row is too narrow for both, saying where it carries on from with how far through it is, with Start again beside it where it was left part way and a way
 * to remove it at the end, the three as one split control.
 *
 * @param name - What it is: the film, programme or book.
 * @param under - The episode or chapter, where it is one.
 * @param said - When, and how much.
 * @param isFinished - Whether it was watched or read to the end, said on a green badge of its own.
 * @param artwork - Where its poster or cover is, where it has one.
 * @param carryOn - What its button says and does, where it has one.
 * @param onForget - Told to remove it.
 */
const HistoryRow = ({
  name,
  under,
  said,
  isFinished,
  artwork,
  carryOn,
  onForget,
}: HistoryRowProps) => {
  const [isMissing, setIsMissing] = useState(false);

  return (
    <div role="listitem" className="h-full border-b border-border">
      <ListRow
        title={name}
        media={
          <span className="block w-14 overflow-hidden rounded-md bg-wash">
            {artwork === null || isMissing ? (
              <span className="block aspect-[2/3]" />
            ) : (
              <FramedPicture
                src={artwork}
                frame={null}
                aspect={POSTER_ASPECT}
                onError={() => {
                  setIsMissing(true);
                }}
              />
            )}
          </span>
        }
        description={
          <span className="flex flex-col items-start gap-1">
            {under === null ? null : <span>{under}</span>}
            <span>{said}</span>
            {isFinished ? <Badge tone={STATUS_LOOK.done.tone}>{t("common.finished")}</Badge> : null}
          </span>
        }
      >
        <ButtonGroup label={name} variant="secondary">
          {carryOn === null ? null : (
            <Button
              variant="primary"
              size="sm"
              morph={false}
              icon={PlayIcon}
              {...(carryOn.fraction === null
                ? {}
                : { progress: carryOn.fraction * 100, progressLabel: t("common.watched") })}
              onClick={carryOn.onPlay}
            >
              {carryOn.label}
              {carryOn.fraction === null ? null : (
                <span className="sr-only">
                  {t("ui.watchedBar.valueWatched", {
                    value: Math.round(carryOn.fraction * 100).toString(),
                  })}
                </span>
              )}
            </Button>
          )}
          {carryOn?.onStartAgain === undefined ? null : (
            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcwIcon}
              label={t("common.startAgain")}
              onClick={carryOn.onStartAgain}
            />
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={BinIcon}
            label={t("common.forgetName", { name })}
            onClick={onForget}
          />
        </ButtonGroup>
      </ListRow>
    </div>
  );
};

HistoryRow.displayName = "HistoryRow";

export { HistoryRow };
