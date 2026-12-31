import { useEffect, useEffectEvent, useState } from "react";
import { UserSearch } from "@keyline-icons/react";
import { UserSearch as UserSearchFilled } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { PLAYER_MENU_OFFSET } from "@ValenceScreens/components/VideoPlayer/PLAYER_MENU_OFFSET";
import { OnScreenPerson } from "@ValenceScreens/components/VideoPlayer/components/OnScreenPerson/OnScreenPerson";
import { OnScreenSong } from "@ValenceScreens/components/VideoPlayer/components/OnScreenSong/OnScreenSong";
import type { Moment } from "@ValenceClient/playback/onScreenAt";
import type { OnScreenMenuProps } from "@ValenceScreens/components/VideoPlayer/components/OnScreenMenu/OnScreenMenu.types";
import { t } from "@ValenceI18n/t";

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

  useEffect(
    () => () => {
      closesWithIt();
    },
    [],
  );

  return (
    <div className="max-sm:hidden">
      <Popover
        label={t("common.whosOnScreen")}
        title={t("common.whosOnScreen")}
        open={isOpen}
        onOpenChange={(next) => {
          setHeld(next ? now : null);
          onOpenChange?.(next);
        }}
        side="top"
        offset={PLAYER_MENU_OFFSET}
        padding="none"
        className="w-[min(20rem,calc(100vw-1.5rem))]"
        trigger={
          <Button
            variant="ghost"
            size="lg"
            shape="pill"
            icon={isOpen ? UserSearchFilled : UserSearch}
            label={t("common.whosOnScreen")}
            pressed={isOpen}
            disabled={isDisabled}
          />
        }
      >
        {people.length === 0 && song === null ? (
          <EmptyState
            icon={UserSearch}
            title={t("common.whosOnScreen.nobodyInThisScene")}
            size="section"
          />
        ) : (
          <ScrollArea maxHeight="min(30rem, 60vh)" contentClassName="p-1.5">
            <ul className="flex flex-col gap-0.5">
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
          </ScrollArea>
        )}
      </Popover>
    </div>
  );
};

OnScreenMenu.displayName = "OnScreenMenu";

export { OnScreenMenu };
