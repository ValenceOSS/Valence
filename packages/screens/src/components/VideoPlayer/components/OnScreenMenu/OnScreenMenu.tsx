import { useEffect, useEffectEvent, useState } from 'react';
import { UserSearch as UserSearchIcon } from '@keyline-icons/react';
import { UserSearch as UserSearchFilledIcon } from '@keyline-icons/react/fill';
import { HoverHighlight } from '@ValenceUI/HoverHighlight';
import { Icon } from '@ValenceUI/Icon';
import { PopoverPanel } from '@ValenceUI/PopoverPanel';
import { ScrollFade } from '@ValenceUI/ScrollFade';
import { useSlidingHighlight } from '@ValenceUI/useSlidingHighlight';
import { PLAYER_MENU_OFFSET } from '@ValenceScreens/components/VideoPlayer/PLAYER_MENU_OFFSET';
import { OnScreenPerson } from '@ValenceScreens/components/VideoPlayer/components/OnScreenPerson/OnScreenPerson';
import { OnScreenSong } from '@ValenceScreens/components/VideoPlayer/components/OnScreenSong/OnScreenSong';
import type { Moment } from '@ValenceClient/playback/onScreenAt';
import type { OnScreenMenuProps } from './OnScreenMenu.types';
import { say } from '@ValenceI18n/say';

/**
 * Who was in the scene and which song was playing as it was opened. It stays as it was while the film
 * plays on, so nobody moves from under the pointer and a playlist can be chosen in peace. On a narrow
 * window, where the bar has no room for it, pausing says the same.
 *
 * @param now - Who and what is on at this moment.
 * @param onOpenPerson - Told whose page to open.
 * @param onOpenAlbum - Told which album to open, for a song in the music library.
 * @param onOpenChange - Told as it opens or closes, so the bar stays while it is open.
 * @param isDisabled - Whether it is inert, as it is while a session is starting.
 */
const OnScreenMenu = ({
  now,
  onOpenPerson,
  onOpenAlbum,
  onOpenChange,
  isDisabled = false,
}: OnScreenMenuProps) => {
  const [held, setHeld] = useState<Moment | null>(null);
  const isOpen = held !== null;
  const { people, song } = held ?? now;
  const closesWithIt = useEffectEvent(() => {
    if (isOpen) {
      onOpenChange?.(false);
    }
  });
  const { containerRef, rect, follow, clear } = useSlidingHighlight();

  useEffect(
    () => () => {
      closesWithIt();
    },
    [],
  );

  return (
    <div className="max-sm:hidden">
      <PopoverPanel
        tone="default"
        isPill
        offset={PLAYER_MENU_OFFSET}
        label={say('common.whosOnScreen')}
        isDisabled={isDisabled}
        isOpen={isOpen}
        onOpenChange={(next) => {
          setHeld(next ? now : null);
          onOpenChange?.(next);
        }}
        trigger={<Icon of={isOpen ? UserSearchFilledIcon : UserSearchIcon} size={20} />}
        className="w-[min(20rem,calc(100vw-1.5rem))] p-1.5"
      >
        {people.length === 0 && song === null ? (
          <p className="px-2 py-3 text-sm text-text-muted">
            {say('common.whosOnScreen.nobodyInThisScene')}
          </p>
        ) : (
          <ScrollFade className="max-h-[min(30rem,60vh)] pe-1">
            <div
              ref={containerRef}
              onPointerMove={follow}
              onPointerLeave={clear}
              onFocusCapture={follow}
              onBlurCapture={clear}
              className="relative"
            >
              <HoverHighlight rect={rect} radius="nested" />

              <ul className="relative flex flex-col gap-0.5">
                {song === null ? null : (
                  <li>
                    <OnScreenSong song={song} onOpenAlbum={onOpenAlbum} hasMenu />
                  </li>
                )}

                {people.map((person) => (
                  <li key={person.personId}>
                    <OnScreenPerson person={person} onOpen={onOpenPerson} />
                  </li>
                ))}
              </ul>
            </div>
          </ScrollFade>
        )}
      </PopoverPanel>
    </div>
  );
};

OnScreenMenu.displayName = 'OnScreenMenu';

export { OnScreenMenu };
