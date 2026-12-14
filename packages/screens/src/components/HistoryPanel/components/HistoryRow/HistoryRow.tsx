import { useState } from 'react';
import { Bin as BinIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceUI/Badge';
import { STATUS_LOOK } from '@ValenceClient/status/STATUS_LOOK';
import { Play as PlayIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import { WatchedBar } from '@ValenceUI/WatchedBar';
import { PLAY_FACE_SMALL } from '@ValenceUI/tokens/PLAY_FACE_SMALL';
import { PlayWithRestart } from '@ValenceScreens/components/PlayWithRestart/PlayWithRestart';
import { say } from '@ValenceI18n/say';
import type { HistoryRowProps } from './HistoryRow.types';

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
    <div
      role="listitem"
      className="@container flex h-full border-b border-[var(--surface-line)] px-4 py-3"
    >
      <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-3">
        <div className="w-14 shrink-0 overflow-hidden rounded-md bg-[var(--surface-hover)]">
          {artwork === null || isMissing ? (
            <div className="aspect-[2/3]" />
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
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[0.9375rem] font-semibold text-text">{name}</span>
          {under === null ? null : (
            <span className="truncate text-[0.8125rem] text-text-muted">{under}</span>
          )}
          <span className="truncate text-xs text-text-muted">{said}</span>
          {isFinished ? (
            <Badge tone={STATUS_LOOK.done.tone} className="mt-1 self-start">
              {say('common.finished')}
            </Badge>
          ) : null}
        </div>

        <span className="flex basis-full @[34rem]:w-52 @[34rem]:shrink-0 @[34rem]:basis-auto @[46rem]:w-[20rem]">
          <PlayWithRestart
            size="md"
            {...(carryOn?.onStartAgain === undefined ? {} : { onStartAgain: carryOn.onStartAgain })}
            more={(shape) => (
              <Button
                variant="ghost"
                size="none"
                isIconOnly
                label={say('common.forgetName', { name })}
                className={shape}
                onClick={onForget}
              >
                <Icon of={BinIcon} size={17} />
              </Button>
            )}
          >
            {carryOn === null ? null : (
              <Button
                variant="confirm"
                size="none"
                className={PLAY_FACE_SMALL}
                onClick={carryOn.onPlay}
              >
                <Icon of={PlayIcon} size={15} />
                <span className="truncate">{carryOn.label}</span>
                {carryOn.fraction === null ? null : (
                  <WatchedBar
                    watched={carryOn.fraction}
                    className="mx-0 w-8 shrink-0 rounded-[2px] bg-on-white/20 [&>span]:rounded-[2px] [&>span]:bg-on-white"
                  />
                )}
              </Button>
            )}
          </PlayWithRestart>
        </span>
      </div>
    </div>
  );
};

HistoryRow.displayName = 'HistoryRow';

export { HistoryRow };
