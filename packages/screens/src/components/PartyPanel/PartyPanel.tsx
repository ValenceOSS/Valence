import {
  Clock as ClockIcon,
  Crown as CrownIcon,
  MoreHorizontal as MoreHorizontalIcon,
  UserPlus as UserPlusIcon,
  UserX as UserXIcon,
} from '@keyline-icons/react';
import {
  CircleCheck as CircleCheckFilledIcon,
  Copy as CopyFilledIcon,
  DoorOpen as DoorOpenFilledIcon,
} from '@keyline-icons/react/fill';
import { useEffect, useId, useRef, useState } from 'react';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { AlertDialog } from '@ValenceLabs/core/components/AlertDialog/AlertDialog';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { scrollingParent } from '@ValenceLabs/core/functions/scrollingParent';
import { AvatarTimeline } from '@ValenceLabs/core/components/AvatarTimeline/AvatarTimeline';
import type { AvatarSize } from '@ValenceLabs/core/components/Avatar/Avatar.types';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { TabPanel } from '@ValenceLabs/core/components/TabPanel/TabPanel';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { cn } from '@ValenceLabs/core/functions/cn';
import { useCopied } from '@ValenceLabs/core/functions/useCopied';
import { PartyChat } from '@ValenceScreens/components/PartyChat/PartyChat';
import { whereTheRoomIs } from '@ValenceCore/functions/whereTheRoomIs';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { TOGETHER_WITHIN_SECONDS } from '@ValenceCore/functions/whoIsHoldingUp';
import { PROFILE_COLOURS, profileAvatarUrl } from '@ValenceContracts/schemas/ViewerProfile';
import { describeDrift } from '@ValenceClient/party/describeDrift';
import { ROLE_NAMES } from '@ValenceClient/party/ROLE_NAMES';
import { PARTY_WORDS } from '@ValenceClient/party/PARTY_WORDS';
import { secondsBehind } from '@ValenceClient/party/secondsBehind';
import { whoCanBeAsked } from '@ValenceClient/party/whoCanBeAsked';
import { memberActivity } from '@ValenceClient/party/memberActivity';
import { sayActivity } from '@ValenceClient/party/sayActivity';
import { askableGroups } from '@ValenceClient/party/askableGroups';
import type { Askable } from '@ValenceClient/party/whoCanBeAsked';
import type { PartyMember } from '@ValenceContracts/schemas/WatchParty';
import type { PartyPanelProps } from './PartyPanel.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { sayList } from '@ValenceI18n/sayList';

const ACTIVITY_DOTS = {
  doing: 'bg-success',
  paused: 'bg-[color-mix(in_oklab,var(--color-text)_35%,transparent)]',
  notDoing: 'bg-warning',
} as const;

const TICK_MS = 1000;

const SHOWN_MEMBERS = 5;

const FOLD_MS = 350;

const FOLD_MARGIN_PX = 16;

const HERE = 'here';

/**
 * Whether the party is together, and if not who is out of step: the badge over its timeline.
 *
 * Out of step means further from whoever keeps time than the room tolerates before it waits for
 * them, so the badge and the room's own judgement agree. Only somebody actually watching counts.
 *
 * @param members - Everybody in the party.
 * @param reference - Whoever is keeping time.
 * @returns What the badge says, and whether it is a warning.
 */
const describeTogetherness = (
  members: readonly PartyMember[],
  reference: PartyMember,
): { text: string; isTogether: boolean } => {
  const apart = members.filter(
    (member) =>
      member.isWatching && Math.abs(secondsBehind(member, reference)) >= TOGETHER_WITHIN_SECONDS,
  );
  const [only] = apart;

  if (only === undefined) {
    return { text: say('common.inSync'), isTogether: true };
  }

  if (apart.length > 1) {
    return {
      text: sayCount('screens.partyPanel.countOutOfStep', apart.length),
      isTogether: false,
    };
  }

  const behind = secondsBehind(only, reference);
  const seconds = Math.abs(behind).toFixed(1);

  return {
    text:
      behind > 0
        ? say('screens.partyPanel.nameIsSecondsBehind', { name: only.name, seconds })
        : say('screens.partyPanel.nameIsSecondsAhead', { name: only.name, seconds }),
    isTogether: false,
  };
};

/**
 * The address of somebody's profile picture, or nothing where they have no profile here or their
 * profile shows their initials.
 *
 * @param person - Their profile, where this server has one.
 * @returns The address, or null.
 */
const pictureOf = (person: Askable | undefined) =>
  person?.updatedAt === undefined || person.avatar === undefined || person.avatar.kind === 'initial'
    ? null
    : profileAvatarUrl({
        id: person.id,
        updatedAt: person.updatedAt,
        pictureUrl: person.pictureUrl,
      });

/**
 * Somebody's avatar, with their profile picture and colour where this server has a profile for them,
 * and their initials otherwise, as for somebody from a linked server.
 *
 * @param name - What they are called.
 * @param person - Their profile, where this server has one.
 * @param size - How big to draw it.
 * @returns The avatar.
 */
const faceOf = (name: string, person: Askable | undefined, size: AvatarSize = 'sm') => (
  <Avatar
    name={name}
    size={size}
    tooltip={false}
    colour={person?.colour ?? PROFILE_COLOURS[0]}
    src={pictureOf(person)}
  />
);

/**
 * The instant to carry the party's reports forward to, moving on a second at a time while the
 * party plays.
 *
 * Measured from the newest report rather than from this machine's clock, because the reports are
 * stamped by the server's and the two need not agree; what has passed here since is added on.
 *
 * @param members - Everybody in the party, whose reports are the starting point.
 * @param isPlaying - Whether time is passing in the party at all.
 * @returns The instant, on the clock the reports were stamped with.
 */
const usePartyClock = (members: readonly PartyMember[], isPlaying: boolean): number => {
  const newest = Math.max(0, ...members.map((member) => member.reportedAtMs));
  const [now, setNow] = useState(() => Date.now());
  const [since, setSince] = useState(() => ({ newest, atMs: now }));

  useEffect(() => {
    const atMs = Date.now();

    setSince({ newest, atMs });
    setNow(atMs);
  }, [newest]);

  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    const ticking = setInterval(() => {
      setNow(Date.now());
    }, TICK_MS);

    return () => {
      clearInterval(ticking);
    };
  }, [isPlaying]);

  return since.newest === newest ? newest + Math.max(0, now - since.atMs) : newest;
};

/**
 * Who is in the party, what they are doing, and — for whoever is running it — the controls for
 * tightening it.
 *
 * Says who is actually watching rather than only who has joined, because those are different things:
 * somebody can be in the party with the film paused, or still buffering, and a list that showed them
 * identically would answer the wrong question.
 *
 * The controls are shown only to whoever may use them, but that is presentation — the server refuses
 * the message regardless, which is the part that matters.
 *
 * @param party - The party as the server last described it.
 * @param durationSeconds - How long the title is, which the timeline is drawn against; without it
 *   there is no timeline.
 * @param meConnectionId - Which member this tab is, so it can be marked.
 * @param waitingFor - Whoever the room is waiting for before it can play.
 * @param onSetRole - Called to change somebody's role.
 * @param onLoosen - Called to change what everybody may do.
 * @param chat - What everybody in the party has said, while its chat is on.
 * @param onWrite - Called with something to say in the party's chat; without it there is no chat.
 * @param onLeave - Called to leave.
 * @param onRemove - Called to put somebody out of the party.
 * @param onSetPassword - Called to put a password on the party, or to take it off.
 * @param people - Everybody with an account here, to be asked along.
 * @param onAsk - Called to ask one of them, which reaches them wherever they asked to be told things.
 * @param invitation - The address that puts somebody else in this party, where there is one to give.
 * @param onCopyInvitation - Called to put that address on the clipboard.
 * @returns The panel.
 */
const PartyPanel = ({
  party,
  durationSeconds,
  meConnectionId,
  waitingFor = [],
  onSetRole,
  onLoosen,
  chat = [],
  onWrite,
  onLeave,
  onRemove,
  onSetPassword,
  people = [],
  onAsk,
  invitation,
  onCopyInvitation,
}: PartyPanelProps) => {
  const { copied: hasCopied, markCopied } = useCopied();
  const [password, setPassword] = useState('');
  const [isLeaving, setIsLeaving] = useState(false);
  const [isAllMembers, setIsAllMembers] = useState(false);
  const foldId = useId();
  const foldArea = useRef<HTMLDivElement>(null);
  const followFold = (isOpening: boolean) => {
    const area = foldArea.current;

    if (area === null) {
      return;
    }

    const scroller = scrollingParent(area);
    const startBottom = area.getBoundingClientRect().bottom;
    const startedAt = performance.now();
    const step = () => {
      const box = area.getBoundingClientRect();

      if (isOpening) {
        const view =
          scroller === document.documentElement
            ? { top: 0, bottom: window.innerHeight }
            : scroller.getBoundingClientRect();
        const below = box.bottom + FOLD_MARGIN_PX - view.bottom;
        const roomAbove = box.top - FOLD_MARGIN_PX - view.top;

        if (below > 0 && roomAbove > 0) {
          scroller.scrollTop += Math.min(below, roomAbove);
        }
      } else {
        scroller.scrollTop += box.bottom - startBottom;
      }

      if (performance.now() - startedAt < FOLD_MS) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };
  const [asked, setAsked] = useState<readonly string[]>([]);
  const me = party.members.find((member) => member.connectionId === meConnectionId);
  const timekeeper = party.members.find((member) => member.connectionId === party.timekeeperId);
  const words = PARTY_WORDS[party.kind];
  const mayAsk = me?.role === 'host' || me?.role === 'coHost';
  const atMs = usePartyClock(party.members, party.isPlaying);
  const together =
    timekeeper === undefined ? null : describeTogetherness(party.members, timekeeper);

  const elsewhere = whoCanBeAsked(party, people);

  const hasChat = party.chatIsOn && onWrite !== undefined;
  const others = party.members.filter((member) => member.connectionId !== meConnectionId);
  const [nextHost] = others;
  const afterLeaving =
    nextHost === undefined
      ? say('common.partyPanel.youAreTheOnlyOneHere')
      : me?.role === 'host'
        ? say('common.partyPanel.nameBecomesTheHost', { name: nextHost.name })
        : words.othersCarryOn;
  const isHost = me?.role === 'host';
  const mayInvite = mayAsk && onAsk !== undefined && elsewhere.length > 0;
  const memberRow = (member: PartyMember) => {
    const drift = timekeeper === undefined ? null : describeDrift(member, timekeeper);
    const activity = memberActivity(member, party);
    const about = [
      ROLE_NAMES[member.role],
      member.connectionId === party.timekeeperId ? say('common.partyPanel.keepingTime') : null,
      drift,
    ]
      .filter((part) => part !== null)
      .join(' · ');

    return (
      <li
        key={member.connectionId}
        className="flex items-center gap-3 rounded-[calc(14px*var(--round))] px-1.5 py-1.5 [transition:opacity_0.2s_ease-out,translate_0.25s_var(--ease-out)] starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none"
      >
        {faceOf(
          member.name,
          people.find((someone) => someone.id === member.profileId),
        )}

        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">
            {member.connectionId === meConnectionId
              ? say('common.partyPanel.nameYou', { name: member.name })
              : member.name}
          </span>
          <span className="truncate text-xs text-muted">{about}</span>
        </span>

        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted">
          <span
            aria-hidden
            className={cn(
              'size-1.5 rounded-full [corner-shape:round] [transition:background-color_0.2s_ease]',
              ACTIVITY_DOTS[activity],
            )}
          />
          {sayActivity(member, party, words)}
        </span>

        {isHost && member.connectionId !== meConnectionId && (
          <Button
            variant="subtle"
            size="xs"
            icon={MoreHorizontalIcon}
            label={say('common.actionsForName', { name: member.name })}
            morph={false}
          >
            <ButtonMenu>
              <DropdownItem
                icon={CrownIcon}
                onClick={() => {
                  onSetRole?.(member.connectionId, member.role === 'coHost' ? 'guest' : 'coHost');
                }}
              >
                {member.role === 'coHost'
                  ? say('common.partyPanel.makeAGuest')
                  : say('common.partyPanel.makeACoHost')}
              </DropdownItem>
              {onRemove === undefined ? null : (
                <DropdownItem
                  icon={UserXIcon}
                  tone="error"
                  onClick={() => {
                    onRemove(member.connectionId);
                  }}
                >
                  {say('common.partyPanel.removeNameFromTheParty', {
                    name: member.name,
                  })}
                </DropdownItem>
              )}
            </ButtonMenu>
          </Button>
        )}
      </li>
    );
  };
  const isLongList = party.members.length > SHOWN_MEMBERS + 1;
  const shownMembers = isLongList ? party.members.slice(0, SHOWN_MEMBERS) : party.members;
  const foldedMembers = isLongList ? party.members.slice(SHOWN_MEMBERS) : [];

  return (
    <section className="flex w-[22rem] max-w-full flex-col gap-3 text-text">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="m-0 text-[15px] font-semibold tracking-[-0.01em]">{words.title}</h2>
          <p className="m-0 flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span className="shrink-0">
              {sayCount('common.partyPanel.countInTheParty', party.members.length)}
            </span>
            {together === null ? null : (
              <>
                <span aria-hidden>·</span>
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 shrink-0 rounded-full [corner-shape:round] [transition:background-color_0.2s_ease]',
                    together.isTogether ? 'bg-success' : 'bg-warning',
                  )}
                />
                <span className={cn('truncate', !together.isTogether && 'text-warning-ink')}>
                  {together.text}
                </span>
              </>
            )}
          </p>
        </div>

        {onLeave === undefined ? null : (
          <Button
            variant="secondary"
            size="xs"
            icon={DoorOpenFilledIcon}
            morph={false}
            onClick={() => {
              setIsLeaving(true);
            }}
          >
            {say('common.partyPanel.leave')}
          </Button>
        )}

        {onLeave === undefined ? null : (
          <AlertDialog
            open={isLeaving}
            onOpenChange={setIsLeaving}
            title={words.leaveQuestion}
            detail={afterLeaving}
            confirmLabel={say('common.partyPanel.leave')}
            dismissLabel={say('common.cancel')}
            destructive
            onConfirm={() => {
              setIsLeaving(false);
              onLeave();
            }}
          />
        )}
      </header>

      {timekeeper === undefined || durationSeconds === undefined || durationSeconds <= 0 ? null : (
        <AvatarTimeline
          label={say('screens.partyPanel.whereEverybodyIs')}
          durationSeconds={durationSeconds}
          filledSeconds={whereTheRoomIs(timekeeper, atMs)}
          elapsed={formatDuration(Math.min(whereTheRoomIs(timekeeper, atMs), durationSeconds))}
          total={formatDuration(durationSeconds)}
          alsoHereLabel={(names) => say('screens.partyPanel.alsoHere', { names: sayList(names) })}
          groupLabel={sayList}
          people={party.members.map((member) => {
            const position = formatDuration(
              Math.min(whereTheRoomIs(member, atMs), durationSeconds),
            );
            const drift = describeDrift(member, timekeeper);
            const person = people.find((someone) => someone.id === member.profileId);

            return {
              id: member.connectionId,
              atSeconds: whereTheRoomIs(member, atMs),
              name: member.name,
              picture: pictureOf(person),
              colour: person?.colour ?? PROFILE_COLOURS[0],
              label:
                drift === null
                  ? say('screens.partyPanel.nameAtPosition', { name: member.name, position })
                  : say('screens.partyPanel.nameAtPositionDrift', {
                      name: member.name,
                      position,
                      drift,
                    }),
            };
          })}
        />
      )}

      {!party.isHeld || waitingFor.length === 0 ? null : (
        <Alert
          tone="warning"
          icon={ClockIcon}
          title={
            waitingFor.length === 1
              ? say('common.partyPanel.waitingForNameToCatchUp', { name: waitingFor[0] ?? '' })
              : sayCount('common.partyPanel.waitingForPeopleToCatchUp', waitingFor.length)
          }
        />
      )}

      <Tabs defaultValue="people" className="flex min-h-0 flex-col gap-3">
        {!hasChat && !isHost ? null : (
          <TabList label={words.title} look="segmented" size="sm" fill>
            <Tab value="people">{say('common.people')}</Tab>
            {hasChat ? <Tab value="chat">{say('common.partyChat.chat')}</Tab> : null}
            {isHost ? <Tab value="settings">{say('common.settings')}</Tab> : null}
          </TabList>
        )}

        <TabPanel value="people" className="flex flex-col gap-4">
          <ul className="-mx-1.5 flex flex-col">{shownMembers.map(memberRow)}</ul>

          {foldedMembers.length === 0 ? null : (
            <div ref={foldArea} className="-mt-3 flex flex-col">
              <div
                id={foldId}
                data-open={isAllMembers ? '' : undefined}
                inert={!isAllMembers}
                className="grid grid-rows-[0fr] opacity-0 [transition:grid-template-rows_0.3s_var(--ease-out),opacity_0.2s_ease-out] data-open:grid-rows-[1fr] data-open:opacity-100 motion-reduce:transition-none"
              >
                <ul className="-mx-1.5 flex min-h-0 flex-col overflow-hidden">
                  {foldedMembers.map(memberRow)}
                </ul>
              </div>

              <Button
                variant="subtle"
                size="xs"
                morph={false}
                aria-expanded={isAllMembers}
                aria-controls={foldId}
                className="self-start [&&]:-ms-2"
                onClick={() => {
                  followFold(!isAllMembers);
                  setIsAllMembers(!isAllMembers);
                }}
              >
                {isAllMembers ? say('common.showFewer') : say('common.showAll')}
                {isAllMembers ? null : (
                  <span className="text-muted tabular-nums">{party.members.length}</span>
                )}
              </Button>
            </div>
          )}

          {invitation === undefined ? null : (
            <Field
              label={say('common.partyPanel.shareTheInvitation')}
              description={words.invitation}
            >
              <Input
                value={invitation}
                readOnly
                code
                size="sm"
                onFocus={(event) => {
                  event.currentTarget.select();
                }}
                end={
                  <Button
                    variant={hasCopied ? 'subtle' : 'primary'}
                    size="xs"
                    icon={hasCopied ? CircleCheckFilledIcon : CopyFilledIcon}
                    morph={false}
                    onClick={() => {
                      void onCopyInvitation?.(invitation).then(markCopied);
                    }}
                  >
                    {hasCopied ? say('common.copied') : say('common.copy')}
                  </Button>
                }
              />
            </Field>
          )}

          {!mayInvite ? null : (
            <div className="flex flex-col gap-1.5 border-t border-line pt-3">
              <h3 className="m-0 text-sm font-medium">{say('common.partyPanel.askAlong')}</h3>
              <p className="m-0 text-xs text-muted">
                {say('common.partyPanel.askSomebodyAlongTheyAreTold')}
              </p>

              {askableGroups(elsewhere).map((group) => (
                <div key={group.server?.id ?? HERE} className="flex flex-col">
                  {group.server === null ? null : (
                    <p className="m-0 pt-2 pb-1 text-xs font-medium text-muted">
                      {say('common.partyPanel.membersFromServer', { server: group.server.name })}
                    </p>
                  )}

                  <ul className="-mx-1.5 flex flex-col">
                    {group.people.map((person) => (
                      <li
                        key={person.id}
                        className="flex items-center justify-between gap-2 px-1.5 py-1.5"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {faceOf(person.ownName ?? person.name, person)}
                          <span className="min-w-0 truncate text-sm">
                            {person.ownName ?? person.name}
                          </span>
                        </span>

                        <Button
                          variant={asked.includes(person.id) ? 'subtle' : 'secondary'}
                          size="xs"
                          icon={asked.includes(person.id) ? CircleCheckFilledIcon : UserPlusIcon}
                          morph={false}
                          disabled={asked.includes(person.id)}
                          aria-label={say('common.partyPanel.askNameAlong', { name: person.name })}
                          onClick={() => {
                            setAsked((already) => [...already, person.id]);
                            onAsk(person.id);
                          }}
                        >
                          {asked.includes(person.id)
                            ? say('common.partyPanel.asked')
                            : say('common.partyPanel.ask')}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </TabPanel>

        {!hasChat ? null : (
          <TabPanel value="chat">
            <PartyChat lines={chat} meConnectionId={meConnectionId} onWrite={onWrite} />
          </TabPanel>
        )}

        {!isHost ? null : (
          <TabPanel value="settings" className="flex flex-col gap-4">
            <List>
              {[
                {
                  id: 'playPause',
                  label: say('common.partyPanel.everyoneCanPlayPause'),
                  isOn: party.everyoneMayPlayPause,
                  toggle: () => {
                    onLoosen?.({ everyoneMayPlayPause: !party.everyoneMayPlayPause });
                  },
                },
                {
                  id: 'scrub',
                  label: say('common.partyPanel.everyoneCanScrub'),
                  isOn: party.everyoneMaySeek,
                  toggle: () => {
                    onLoosen?.({ everyoneMaySeek: !party.everyoneMaySeek });
                  },
                },
                ...(onWrite === undefined
                  ? []
                  : [
                      {
                        id: 'chat',
                        label: say('common.partyChat.everyoneCanChat'),
                        isOn: party.chatIsOn,
                        toggle: () => {
                          onLoosen?.({ chatIsOn: !party.chatIsOn });
                        },
                      },
                    ]),
              ].map((control) => (
                <ListRow key={control.id} title={control.label}>
                  <Switch
                    label={control.label}
                    hideLabel
                    checked={control.isOn}
                    onCheckedChange={control.toggle}
                  />
                </ListRow>
              ))}
            </List>

            {onSetPassword === undefined ? null : (
              <form
                className="flex flex-col gap-2"
                onSubmit={(event) => {
                  event.preventDefault();

                  if (password.length > 0) {
                    onSetPassword(password);
                    setPassword('');
                  }
                }}
              >
                <Field
                  label={say('common.password')}
                  description={
                    party.hasPassword
                      ? say('common.partyPanel.thisPartyHasAPasswordAnybody')
                      : say('common.partyPanel.aPasswordAsksAnybodyOpeningThe')
                  }
                >
                  <Input
                    type="password"
                    size="sm"
                    value={password}
                    placeholder={
                      party.hasPassword
                        ? say('common.partyPanel.setANewOne')
                        : say('common.partyPanel.noPassword')
                    }
                    autoComplete="off"
                    onValueChange={setPassword}
                    end={
                      <span className="flex items-center gap-1">
                        {party.hasPassword && (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              onSetPassword(null);
                              setPassword('');
                            }}
                          >
                            {say('common.clear')}
                          </Button>
                        )}
                        <Button
                          type="submit"
                          variant="primary"
                          size="xs"
                          disabled={password.length === 0}
                        >
                          {say('common.partyPanel.set')}
                        </Button>
                      </span>
                    }
                  />
                </Field>
              </form>
            )}
          </TabPanel>
        )}
      </Tabs>
    </section>
  );
};

PartyPanel.displayName = 'PartyPanel';

export { PartyPanel };
