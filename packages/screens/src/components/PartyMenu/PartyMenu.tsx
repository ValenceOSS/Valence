import { Users as UsersIcon } from "@keyline-icons/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { PartyPanel } from "@ValenceScreens/components/PartyPanel/PartyPanel";
import { PLAYER_MENU_OFFSET } from "@ValenceScreens/components/VideoPlayer/PLAYER_MENU_OFFSET";
import type { PartyMenuProps } from "@ValenceScreens/components/PartyMenu/PartyMenu.types";
import { t } from "@ValenceI18n/t";

/**
 * The watch party, from the player's own bar: who is in it and what they may do while it is running,
 * and the way to start one while it is not.
 *
 * It belongs beside the other things a viewer reaches for mid-film rather than in a panel of its own
 * hung over the picture, which is what it was — a party is one of the controls, not a second screen.
 *
 * @param party - The party as the server last described it, or null while there is none.
 * @param durationSeconds - How long the film is, which the party's timeline is drawn against.
 * @param meConnectionId - Which member this tab is.
 * @param waitingFor - Whoever the room is waiting for before it can play.
 * @param invitation - The address that puts somebody else in this party.
 * @param isDisabled - Whether the control is inert, as it is while a session is starting.
 * @param onOpen - Called to start a party around what is playing.
 * @param onLeave - Called to leave the party.
 * @param onRemove - Called to put somebody out of the party.
 * @param onSetPassword - Called to put a password on the party, or to take it off.
 * @param people - Everybody with an account here, to be asked along.
 * @param onAsk - Called to ask one of them along.
 * @param isHidden - Whether the bar this sits in has gone, which takes the panel with it.
 * @param onSetRole - Called to change somebody's role.
 * @param onLoosen - Called to change what everybody in the party may do.
 * @param chat - What everybody in the party has said, while its chat is on.
 * @param onWrite - Called with something to say in the party's chat; without it there is no chat.
 * @param onCopyInvitation - Called to put the invitation on the clipboard.
 * @param onOpenChange - Called as the menu opens or closes, so the bar stays put while it is open.
 * @param startedHere - The party this client started, which the menu opens on by itself once it
 *   arrives, wherever it was started from, and not on a party joined from a link.
 */
const PartyMenu = ({
  party,
  durationSeconds,
  meConnectionId,
  waitingFor = [],
  invitation,
  isDisabled = false,
  onOpen,
  onLeave,
  onRemove,
  onSetPassword,
  people,
  onAsk,
  onSetRole,
  onLoosen,
  chat,
  onWrite,
  onCopyInvitation,
  onOpenChange,
  isHidden = false,
  startedHere = null,
}: PartyMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const shownFor = useRef<string | null>(null);

  const show = (next: boolean) => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (isHidden) {
      setIsOpen(false);
    }
  }, [isHidden]);

  const partyId = party?.id ?? null;

  useEffect(() => {
    if (partyId === null || partyId !== startedHere || shownFor.current === partyId || isHidden) {
      return;
    }

    shownFor.current = partyId;
    setIsOpen(true);
    onOpenChange?.(true);
  }, [partyId, startedHere, isHidden, onOpenChange]);

  return (
    <Popover
      side="top"
      align="end"
      offset={PLAYER_MENU_OFFSET}
      label={t("common.partyMenu.watchParty")}
      {...(party === null ? { title: t("common.partyMenu.watchParty") } : {})}
      open={isOpen && !isDisabled}
      onOpenChange={show}
      className="max-w-[min(26rem,calc(100vw-24px))]"
      trigger={
        <Button
          variant="glass"
          shape="pill"
          icon={UsersIcon}
          disabled={isDisabled}
          label={
            party === null
              ? t("common.partyMenu.watchParty")
              : t("common.partyMenu.watchPartyCountInTheParty", {
                  count: party.members.length.toString(),
                })
          }
        />
      }
    >
      {party === null ? (
        <div className="flex w-80 max-w-full flex-col gap-3 text-text">
          <p className="text-sm leading-relaxed text-muted">
            {t("common.partyMenu.watchThisWithOtherPeopleHere")}
          </p>

          <Button
            variant="primary"
            icon={UsersIcon}
            onClick={() => {
              onOpen?.();
            }}
          >
            {t("common.partyMenu.startAWatchParty")}
          </Button>
        </div>
      ) : (
        <PartyPanel
          party={party}
          meConnectionId={meConnectionId}
          waitingFor={waitingFor}
          {...(durationSeconds === undefined ? {} : { durationSeconds })}
          {...(invitation === undefined ? {} : { invitation })}
          {...(onLeave === undefined ? {} : { onLeave })}
          {...(onSetRole === undefined ? {} : { onSetRole })}
          {...(onLoosen === undefined ? {} : { onLoosen })}
          {...(chat === undefined ? {} : { chat })}
          {...(onWrite === undefined ? {} : { onWrite })}
          {...(onRemove === undefined ? {} : { onRemove })}
          {...(onSetPassword === undefined ? {} : { onSetPassword })}
          {...(people === undefined ? {} : { people })}
          {...(onAsk === undefined ? {} : { onAsk })}
          {...(onCopyInvitation === undefined ? {} : { onCopyInvitation })}
        />
      )}
    </Popover>
  );
};

PartyMenu.displayName = "PartyMenu";

export { PartyMenu };
