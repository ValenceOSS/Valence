import { Check as CheckIcon, Clapperboard as ClapperboardIcon } from '@keyline-icons/react';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarCount } from '@ValenceLabs/core/components/AvatarCount/AvatarCount';
import { AvatarGroup } from '@ValenceLabs/core/components/AvatarGroup/AvatarGroup';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { cn } from '@ValenceLabs/core/functions/cn';
import { RailCardPress } from '@ValenceScreens/components/RailCard/components/RailCardPress/RailCardPress';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { useState } from 'react';
import type { RailCardRestProps } from './RailCardRest.types';

const MOST_MARKS = 3;

/**
 * A title resting in a row: its picture, upright or lying flat, with its name and facts beneath,
 * how far through it somebody is, and marks for where it comes from and what is left of it.
 *
 * @param title - What it is called.
 * @param eyebrow - A line above the name, such as which episode this is.
 * @param subtitle - The facts beneath the name.
 * @param shape - Whether the picture stands upright, lies flat or is square.
 * @param fitsWhole - Whether the whole picture is shown, bars and all, rather than filling the card.
 * @param imageUrl - The picture, where there is one.
 * @param badges - Words over the top of the picture.
 * @param marks - The servers it comes from, where any is another server.
 * @param count - A number in the corner, such as the episodes left; nothing is drawn for none.
 * @param countLabel - What that number means.
 * @param watchedFraction - How far through it this viewer is, ticked once it is all of it.
 * @param href - Where it goes.
 * @param onSelect - Told it was pressed.
 * @param isLazy - Whether its picture waits until it comes near the screen.
 */
const RailCardRest = ({
  title,
  eyebrow,
  subtitle,
  shape,
  fitsWhole = false,
  imageUrl,
  badges = [],
  marks = [],
  count,
  countLabel,
  watchedFraction,
  href,
  onSelect,
  isLazy = true,
}: RailCardRestProps) => {
  const [missing, setMissing] = useState<string | null>(null);
  const shows = imageUrl !== undefined && missing !== imageUrl;
  const drawn = marks.length > MOST_MARKS ? marks.slice(0, MOST_MARKS - 1) : marks;
  const leftOut = marks.length - drawn.length;

  return (
    <RailCardPress onSelect={onSelect} {...(href === undefined ? {} : { href })} className="gap-3">
      <span
        data-rest=""
        className={cn(
          'relative block overflow-hidden rounded-md bg-raised ring-1 ring-line [box-shadow:var(--rail-card-picture-shadow)]',
          shape === 'poster'
            ? 'aspect-[2/3]'
            : shape === 'square'
              ? 'aspect-square'
              : 'aspect-video',
        )}
      >
        {shows ? (
          <img
            src={imageUrl}
            alt=""
            {...(isLazy ? { loading: 'lazy' } : {})}
            decoding="async"
            draggable={false}
            onError={() => {
              setMissing(imageUrl);
            }}
            className={cn(
              'size-full transition-transform duration-300 ease-(--ease-out) motion-reduce:transition-none pointer-fine:group-hover/card:scale-[1.04]',
              fitsWhole ? 'object-contain' : 'object-cover',
            )}
          />
        ) : (
          <span className="flex size-full items-center justify-center text-muted">
            <Icon of={ClapperboardIcon} size={28} />
          </span>
        )}

        <span className="absolute inset-0 bg-linear-to-t from-void/60 via-void/5 to-transparent" />

        {badges.length === 0 ? null : (
          <span className="absolute start-3 top-3 flex flex-wrap gap-1.5">
            {badges.map((badge) =>
              typeof badge === 'string' ? (
                <Badge key={badge} tone="contrast" size="sm">
                  {badge}
                </Badge>
              ) : badge.hint === undefined ? (
                <Badge key={badge.label} tone={badge.tone} size="sm">
                  {badge.label}
                </Badge>
              ) : (
                <Tooltip key={badge.label} label={badge.hint}>
                  <span role="img" aria-label={badge.hint} className="flex">
                    <Badge tone={badge.tone} size="sm">
                      {badge.label}
                    </Badge>
                  </span>
                </Tooltip>
              ),
            )}
          </span>
        )}

        {count === undefined || count <= 0 ? null : (
          <span className="absolute end-0 top-0">
            <Tooltip label={countLabel ?? count.toString()}>
              <span
                role="img"
                aria-label={countLabel ?? count.toString()}
                className="flex items-center justify-center rounded-es-lg bg-mist px-3 py-1 text-xs font-bold text-void tabular-nums"
              >
                {count > 99 ? '99+' : count.toString()}
              </span>
            </Tooltip>
          </span>
        )}

        {marks.length === 0 ? null : (
          <span className="absolute bottom-3 start-3 flex">
            <AvatarGroup label={say('screens.railCard.serversThatHaveIt')} size="xs">
              {drawn.map((mark) => (
                <Avatar
                  key={mark.label}
                  name={mark.label}
                  initials={mark.initial}
                  colour={mark.colour}
                  src={mark.pictureUrl ?? null}
                  size="xs"
                />
              ))}
              {leftOut === 0 ? null : (
                <AvatarCount
                  count={leftOut}
                  label={sayCount('ui.mediaCard.countMoreServersHaveIt', leftOut)}
                  size="xs"
                />
              )}
            </AvatarGroup>
          </span>
        )}

        {watchedFraction === undefined || watchedFraction < 1 ? null : (
          <span className="absolute bottom-3 end-3">
            <Tooltip label={say('common.watched')}>
              <span
                role="img"
                aria-label={say('common.watched')}
                className="flex size-6 items-center justify-center rounded-full bg-success text-mist"
              >
                <Icon of={CheckIcon} size={14} />
              </span>
            </Tooltip>
          </span>
        )}
      </span>

      {watchedFraction === undefined || watchedFraction <= 0 || watchedFraction >= 1 ? null : (
        <Progress
          label={say('common.watched')}
          value={Math.round(watchedFraction * 100)}
          thin
          full
          className="-mt-1 px-[20%]"
        />
      )}

      <span className="flex flex-col gap-0.5 px-0.5">
        {eyebrow === undefined ? null : (
          <span className="line-clamp-1 text-[0.65rem] font-medium text-muted">{eyebrow}</span>
        )}
        <span className="line-clamp-1 text-sm font-medium text-text">{title}</span>
        <span className="line-clamp-1 text-xs text-muted">{subtitle}</span>
      </span>
    </RailCardPress>
  );
};

RailCardRest.displayName = 'RailCardRest';

export { RailCardRest };
