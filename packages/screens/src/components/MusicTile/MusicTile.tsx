import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ContextMenuRoot } from '@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot';
import { ContextMenuTrigger } from '@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { GroupedMenuItems } from '@ValenceScreens/components/GroupedMenu/components/GroupedMenuItems/GroupedMenuItems';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { MusicTileProps } from './MusicTile.types';
import { say } from '@ValenceI18n/say';

const LIFTS = [
  'transition-[translate,scale] duration-150 ease-(--ease-out)',
  'pointer-fine:group-hover/tile:-translate-y-1 group-active/tile:scale-[0.98]',
  'motion-reduce:transition-none motion-reduce:pointer-fine:group-hover/tile:translate-y-0',
].join(' ');

const PLAY = [
  'pointer-events-auto absolute end-2 bottom-2 shadow-[var(--shadow-raise)]',
  'translate-y-1 opacity-0 transition-[opacity,translate] duration-150 ease-(--ease-out)',
  'pointer-fine:group-hover/tile:translate-y-0 pointer-fine:group-hover/tile:opacity-100',
  'focus-visible:translate-y-0 focus-visible:opacity-100 motion-reduce:transition-none',
].join(' ');

/**
 * One album, artist or playlist in a rail or a grid: its picture, what it is called, and a line
 * beneath saying whose it is or how much is in it.
 *
 * The whole tile is one button that opens it, picture and words alike. The picture lifts towards
 * the pointer and gives slightly under a press, the way the film cards do, and a play button rises
 * out of its corner — laid over the tile rather than inside it, since one button cannot hold
 * another — for anybody who wants to start it without opening it. Nothing moves on a touch
 * screen, where a hover is only ever the start of a tap.
 *
 * @param title - What it is called.
 * @param isTitleShown - Whether its name is written beneath it, which a picture that already says it
 *   leaves out, giving the line beneath two lines of its own.
 * @param isCaptionShown - Whether anything is written beneath it at all, which a card that names
 *   itself leaves out; the words are still read out by a screen reader.
 * @param detail - The line beneath.
 * @param artwork - Its picture.
 * @param onOpen - Opens it.
 * @param onPlay - Plays it, where it can be played from here.
 * @param onRequest - Asks for it, where none of it is in the library to play — drawn in the play
 *   button's place.
 * @param isPlaying - Whether it is what is playing, which keeps its button up and has it pause.
 * @param onPointingAt - Told when the pointer reaches it, or focus does, so what it opens can be
 *   read ahead.
 * @param onPointingAway - Told when the pointer or focus leaves it again.
 * @param menu - What can be done to it, from a menu that opens where it is right-clicked.
 * @param shape - Square for a record, round for a person, which the shadow under it follows.
 * @param badge - A word laid over the corner of its picture, such as whether it is out yet.
 */
const MusicTile = ({
  title,
  isTitleShown = true,
  isCaptionShown = true,
  detail,
  artwork,
  onOpen,
  onPlay,
  onRequest,
  isPlaying = false,
  onPointingAt,
  onPointingAway,
  menu,
  shape = 'square',
  badge,
}: MusicTileProps) => {
  const tile = (
    <div
      className="group/tile relative min-w-0"
      onPointerEnter={onPointingAt}
      onPointerLeave={onPointingAway}
      onFocus={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onPointingAt?.();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onPointingAway?.();
        }
      }}
    >
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        className="flex h-auto w-full min-w-0 flex-col items-stretch justify-start gap-3 rounded-tile p-0 text-start whitespace-normal [&>.v-btn-text]:contents"
        onClick={onOpen}
      >
        <span
          className={`relative block shadow-[var(--shadow-raise)] ${shape === 'round' ? 'rounded-full' : 'rounded-tile'} ${LIFTS}`}
        >
          {artwork}

          {badge === undefined ? null : (
            <Badge size="sm" className="absolute start-2.5 top-2.5">
              {badge}
            </Badge>
          )}
        </span>

        <span className={isCaptionShown ? 'flex min-w-0 flex-col gap-0.5' : 'sr-only'}>
          {isTitleShown ? (
            <span className="truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-text">
              {title}
            </span>
          ) : null}
          <span
            className={
              isTitleShown
                ? 'truncate text-[0.8125rem] text-muted'
                : 'line-clamp-2 text-[0.875rem] leading-snug text-muted'
            }
          >
            {detail}
          </span>
        </span>
      </Button>

      {onPlay !== undefined || onRequest === undefined ? null : (
        <span className={`pointer-events-none absolute inset-x-0 top-0 aspect-square ${LIFTS}`}>
          <Button
            shape="pill"
            size="lg"
            icon={PlusIcon}
            label={say('common.requestTitle', { title })}
            tooltip={false}
            className={PLAY}
            onClick={onRequest}
          />
        </span>
      )}

      {onPlay === undefined ? null : (
        <span className={`pointer-events-none absolute inset-x-0 top-0 aspect-square ${LIFTS}`}>
          <Button
            shape="pill"
            size="lg"
            icon={isPlaying ? PauseFilledIcon : PlayFilledIcon}
            label={
              isPlaying ? say('common.pauseTitle', { title }) : say('common.playTitle', { title })
            }
            tooltip={false}
            className={cn(PLAY, isPlaying ? 'translate-y-0 opacity-100' : '')}
            onClick={onPlay}
          />
        </span>
      )}
    </div>
  );

  return menu === undefined ? (
    tile
  ) : (
    <ContextMenuRoot>
      <ContextMenuTrigger className="block min-w-0">{tile}</ContextMenuTrigger>
      <DropdownPopup>
        <GroupedMenuItems groups={menu} />
      </DropdownPopup>
    </ContextMenuRoot>
  );
};

MusicTile.displayName = 'MusicTile';

export { MusicTile };
