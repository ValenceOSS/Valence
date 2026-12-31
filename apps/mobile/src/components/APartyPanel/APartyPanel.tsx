import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Button } from "@ValenceMobile/components/Button/Button";
import { APanelButton } from "@ValenceMobile/components/APanelButton/APanelButton";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Toggle } from "@ValenceMobile/components/Toggle/Toggle";
import { SIDE_PANEL } from "@ValenceMobile/components/ASidePanel/SIDE_PANEL";
import { APlayerPanel } from "@ValenceMobile/components/Watching/components/APlayerPanel/APlayerPanel";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import { ABottomSheet } from "@ValenceMobile/components/ABottomSheet/ABottomSheet";
import { ASharedTimeline } from "@ValenceMobile/components/ASharedTimeline/ASharedTimeline";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { whereTheRoomIs } from "@ValenceCore/functions/whereTheRoomIs";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { profileInitial } from "@ValenceContracts/schemas/ViewerProfile";
import { describeDrift } from "@ValenceClient/party/describeDrift";
import { invitationTo } from "@ValenceClient/party/invitationTo";
import { listeningInvitationTo } from "@ValenceClient/party/listeningInvitationTo";
import { PARTY_WORDS } from "@ValenceClient/party/PARTY_WORDS";
import { ROLE_NAMES } from "@ValenceClient/party/ROLE_NAMES";
import { whoCanBeAsked } from "@ValenceClient/party/whoCanBeAsked";
import { sayActivity } from "@ValenceClient/party/sayActivity";
import { askableGroups } from "@ValenceClient/party/askableGroups";
import { faceOfAskable } from "@ValenceClient/party/faceOfAskable";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import type { APartyPanelProps } from "@ValenceMobile/components/APartyPanel/APartyPanel.types";
import { t } from "@ValenceI18n/t";

const HERE = "here";

const FACE_SIDE = 28;

const styles = StyleSheet.create({
  whole: {
    alignSelf: "center",
    gap: 22,
    maxWidth: 560,
    paddingBottom: 24,
    paddingTop: 4,
    width: "100%",
  },
  ...SIDE_PANEL.styles,
  actions: { flexDirection: "row", gap: 4, paddingHorizontal: 10 },
  textAction: {
    color: SIDE_PANEL.colours.text,
    fontSize: 13,
    paddingHorizontal: 6,
    paddingVertical: 6,
    textDecorationLine: "underline",
  },
  member: { gap: 2, paddingVertical: 6 },
  serverHeading: { paddingBottom: 2, paddingTop: 12 },
  section: { gap: 10 },
  setting: { alignItems: "center", flexDirection: "row", gap: 10, paddingVertical: 6 },
  warning: { color: "#f5c451", fontSize: 13, paddingBottom: 4 },
});

/**
 * A watch party or a listening party, from a panel over the player, as the web's party panels
 * have them: the way to start one around what is playing; and once there is one, who is in it and
 * whether they are watching or listening and in step, whoever the room is waiting for, the
 * invitation to send through the phone's own share sheet, the household to ask along, and — for
 * whoever runs it — who may do what, who is put out, and its password. Where a party asks this
 * phone for its password, that is asked here. A listening party is not offered to somebody already
 * in a watch party, since nobody can be in two at once. A watch party fills the picture in frosted
 * glass, as the player's other panels do; a listening party rises from the foot only as far as it
 * needs, as picking a device does.
 *
 * @param kind - Which kind of party this is about.
 * @param watchParty - The party this phone holds.
 * @param mediaId - What is playing, which a new party gathers around, or nothing yet.
 * @param people - Everybody with an account here, to be asked along.
 * @param onClose - Told they are done with it.
 * @param isOpen - Whether a listening party's sheet is out, so it can slide away when put away.
 * @param isPlaying - Whether the title is playing, which a party started here begins as.
 */
const APartyPanel = ({
  kind,
  watchParty,
  isPlaying,
  mediaId,
  people,
  onClose,
  isOpen = true,
}: APartyPanelProps) => {
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<readonly string[]>([]);
  const { meConnectionId, waitingFor, passwordWanted } = watchParty;
  const party = watchParty.party?.kind === kind ? watchParty.party : null;
  const title = useQuery(libraryQueries.detail(kind === "watch" ? (party?.mediaId ?? null) : null));
  const durationSeconds = title.data?.durationSeconds ?? 0;
  const [atMs, setAtMs] = useState(() => Date.now());

  useEffect(() => {
    const ticking = setInterval(() => {
      setAtMs(Date.now());
    }, 1000);

    return () => {
      clearInterval(ticking);
    };
  }, []);
  const words = PARTY_WORDS[kind];
  const panel = (children: ReactNode) =>
    kind === "listen" ? (
      <ABottomSheet isOpen={isOpen} label={words.title} title={words.title} onClose={onClose}>
        {children}
      </ABottomSheet>
    ) : (
      <APlayerPanel label={t("common.partyPanel.closeTheParty")} onClose={onClose}>
        <ScrollView
          contentContainerStyle={styles.whole}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={PLAYER_LOOK.styles.heading}>{words.title}</Text>
          {children}
        </ScrollView>
      </APlayerPanel>
    );

  if (passwordWanted !== null) {
    return panel(
      <View style={styles.section}>
        <Text style={styles.label}>
          {t("common.partyPasswordDialog.thisWatchPartyHasAPassword")}
        </Text>
        <Text style={styles.note}>
          {passwordWanted.wasWrong
            ? t("common.partyPasswordDialog.thatIsNotThePasswordFor")
            : t("common.partyPasswordDialog.whoeverInvitedYouSetOneAsk")}
        </Text>
        <TextField
          label={t("common.partyPasswordDialog.watchPartyPassword")}
          value={password}
          onValueChange={setPassword}
          isSecret
          fills="none"
          isLabelHidden
          onSubmit={() => {
            if (password.length > 0) {
              watchParty.join(passwordWanted.partyId, password);
            }
          }}
        />
        <View style={styles.actions}>
          <APanelButton
            isStrong
            isDisabled={password.length === 0}
            onPress={() => {
              watchParty.join(passwordWanted.partyId, password);
            }}
            says={t("common.partyPasswordDialog.join")}
          />
          <APanelButton
            onPress={() => {
              watchParty.stopAsking();
              onClose();
            }}
            says={t("common.notNow")}
          />
        </View>
      </View>,
    );
  }

  if (party === null && kind === "listen" && watchParty.party !== null) {
    return panel(
      <View style={styles.section}>
        <Text style={styles.label}>{t("common.listeningPartyPanel.youAreInAWatchParty")}</Text>
        <Text style={styles.note}>
          {t("common.listeningPartyPanel.leaveItBeforeStartingAParty")}
        </Text>
      </View>,
    );
  }

  if (party === null) {
    return panel(
      <View style={styles.section}>
        <Text style={styles.note}>
          {mediaId === null
            ? t("common.listeningPartyPanel.playSomethingThenStartAParty")
            : words.intro}
        </Text>
        <APanelButton
          isStrong
          isDisabled={mediaId === null}
          onPress={() => {
            if (mediaId !== null) {
              watchParty.open(mediaId, kind, isPlaying);
            }
          }}
          says={words.start}
        />
      </View>,
    );
  }

  const me = party.members.find((member) => member.connectionId === meConnectionId);
  const timekeeper = party.members.find((member) => member.connectionId === party.timekeeperId);
  const isHost = me?.role === "host";
  const mayAsk = isHost || me?.role === "coHost";
  const elsewhere = whoCanBeAsked(party, people);
  const origin = platformInUse().serverAddress() ?? "";
  const invitation =
    kind === "watch"
      ? invitationTo(party.id, party.mediaId, origin)
      : listeningInvitationTo(party.id, origin);

  return panel(
    <>
      <View>
        <Text style={styles.heading}>
          {t("common.partyPanel.countInTheParty", { count: party.members.length })}
        </Text>

        {!party.isHeld || waitingFor.length === 0 ? null : (
          <Text style={styles.warning}>
            {waitingFor.length === 1
              ? t("common.partyPanel.waitingForNameToCatchUp", { name: waitingFor[0] ?? "" })
              : t("common.partyPanel.waitingForPeopleToCatchUp", { count: waitingFor.length })}
          </Text>
        )}

        {timekeeper === undefined || durationSeconds <= 0 ? null : (
          <ASharedTimeline
            label={t("screens.partyPanel.whereEverybodyIs")}
            durationSeconds={durationSeconds}
            filledSeconds={whereTheRoomIs(timekeeper, atMs)}
            elapsed={formatDuration(Math.min(whereTheRoomIs(timekeeper, atMs), durationSeconds))}
            total={formatDuration(durationSeconds)}
            people={party.members.map((member) => ({
              id: member.connectionId,
              atSeconds: whereTheRoomIs(member, atMs),
              initial: profileInitial(member.name),
              label: t("screens.partyPanel.nameAtPosition", {
                name: member.name,
                position: formatDuration(Math.min(whereTheRoomIs(member, atMs), durationSeconds)),
              }),
              isTimekeeper: member.connectionId === party.timekeeperId,
            }))}
          />
        )}

        {party.members.map((member) => {
          const drift = timekeeper === undefined ? null : describeDrift(member, timekeeper);
          const isMe = member.connectionId === meConnectionId;

          return (
            <View key={member.connectionId} style={styles.member}>
              <View style={styles.row}>
                <Text style={styles.label} numberOfLines={1}>
                  {isMe ? t("common.partyPanel.nameYou", { name: member.name }) : member.name}
                </Text>
                <Text style={styles.detail}>
                  {[
                    ROLE_NAMES[member.role],
                    member.connectionId === party.timekeeperId
                      ? t("common.partyPanel.keepingTime")
                      : null,
                    sayActivity(member, party, words),
                    drift,
                  ]
                    .filter((part) => part !== null)
                    .join(" · ")}
                </Text>
              </View>

              {!isHost || isMe ? null : (
                <View style={styles.actions}>
                  <Button
                    tone="bare"
                    onPress={() => {
                      watchParty.setRole(
                        member.connectionId,
                        member.role === "coHost" ? "guest" : "coHost",
                      );
                    }}
                  >
                    <Text style={styles.textAction}>
                      {member.role === "coHost"
                        ? t("common.partyPanel.makeAGuest")
                        : t("common.partyPanel.makeACoHost")}
                    </Text>
                  </Button>
                  <Button
                    tone="bare"
                    label={t("common.partyPanel.removeNameFromTheParty", { name: member.name })}
                    onPress={() => {
                      watchParty.remove(member.connectionId);
                    }}
                  >
                    <Text style={styles.textAction}>{t("common.forget")}</Text>
                  </Button>
                </View>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>{t("common.partyPanel.ask")}</Text>
        <Text style={styles.note}>{words.invitation}</Text>
        <APanelButton
          onPress={() => {
            void Share.share({ url: invitation, message: invitation });
          }}
          says={t("common.partyPanel.shareTheInvitation")}
        />
      </View>

      {!mayAsk || elsewhere.length === 0 ? null : (
        <View>
          <Text style={styles.heading}>{t("common.partyPanel.askAlong")}</Text>
          <Text style={styles.note}>{t("common.partyPanel.askSomebodyAlongTheyAreTold")}</Text>

          {askableGroups(elsewhere).map((group) => (
            <View key={group.server?.id ?? HERE}>
              {group.server === null ? null : (
                <Text style={[styles.detail, styles.serverHeading]}>
                  {t("common.partyPanel.membersFromServer", { server: group.server.name })}
                </Text>
              )}

              {group.people.map((person) => (
                <Button
                  key={person.id}
                  tone="bare"
                  isDisabled={asked.includes(person.id)}
                  label={t("common.partyPanel.askNameAlong", { name: person.name })}
                  onPress={() => {
                    setAsked((already) => [...already, person.id]);
                    watchParty.ask(person.id);
                  }}
                >
                  <View style={[styles.row, asked.includes(person.id) && styles.disabledRow]}>
                    <AFace profile={faceOfAskable(person)} side={FACE_SIDE} />
                    <Text style={styles.label} numberOfLines={1}>
                      {person.ownName ?? person.name}
                    </Text>
                    <Text style={styles.detail}>
                      {asked.includes(person.id)
                        ? t("common.partyPanel.asked")
                        : t("common.partyPanel.ask")}
                    </Text>
                  </View>
                </Button>
              ))}
            </View>
          ))}
        </View>
      )}

      {kind !== "watch" || !party.chatIsOn ? null : (
        <View style={styles.section}>
          <Text style={styles.heading}>{t("common.partyChat.chat")}</Text>

          {watchParty.chat.length === 0 ? (
            <Text style={styles.note}>{t("common.partyChat.nothingSaidYet")}</Text>
          ) : (
            watchParty.chat.map((line) => (
              <Text key={line.id} style={styles.label}>
                <Text style={styles.detail}>
                  {line.byConnectionId === watchParty.meConnectionId
                    ? t("screens.ratingPanel.you")
                    : line.byName}
                  {"  "}
                </Text>
                {line.text}
              </Text>
            ))
          )}

          <TextField
            label={t("common.partyChat.saySomething")}
            isLabelHidden
            value={draft}
            onValueChange={setDraft}
            placeholder={t("common.partyChat.saySomething")}
            fills="none"
          />

          <View style={styles.actions}>
            <APanelButton
              isStrong
              isDisabled={draft.trim() === ""}
              onPress={() => {
                watchParty.write(draft);
                setDraft("");
              }}
              says={t("screens.adminArea.sessionMessageDialog.send")}
            />
          </View>
        </View>
      )}

      {!isHost ? null : (
        <View style={styles.section}>
          <Text style={styles.heading}>{t("common.partyPanel.controls")}</Text>

          <View style={styles.setting}>
            <Text style={styles.label}>{t("common.partyPanel.everyoneCanPlayPause")}</Text>
            <Toggle
              label={t("common.partyPanel.everyoneCanPlayPause")}
              isOn={party.everyoneMayPlayPause}
              onToggle={(isOn) => {
                watchParty.loosen({ everyoneMayPlayPause: isOn });
              }}
            />
          </View>

          <View style={styles.setting}>
            <Text style={styles.label}>{t("common.partyPanel.everyoneCanScrub")}</Text>
            <Toggle
              label={t("common.partyPanel.everyoneCanScrub")}
              isOn={party.everyoneMaySeek}
              onToggle={(isOn) => {
                watchParty.loosen({ everyoneMaySeek: isOn });
              }}
            />
          </View>

          {kind !== "watch" ? null : (
            <>
              <View style={styles.setting}>
                <Text style={styles.label}>{t("common.partyChat.everyoneCanChat")}</Text>
                <Toggle
                  label={t("common.partyChat.everyoneCanChat")}
                  isOn={party.chatIsOn}
                  onToggle={(isOn) => {
                    watchParty.loosen({ chatIsOn: isOn });
                  }}
                />
              </View>
            </>
          )}

          <Text style={styles.note}>
            {party.hasPassword
              ? t("common.partyPanel.thisPartyHasAPasswordAnybody")
              : t("common.partyPanel.aPasswordAsksAnybodyOpeningThe")}
          </Text>

          <Text style={styles.heading}>{t("common.password")}</Text>

          <TextField
            label={t("common.password")}
            isLabelHidden
            value={newPassword}
            onValueChange={setNewPassword}
            placeholder={
              party.hasPassword
                ? t("common.partyPanel.setANewOne")
                : t("common.partyPanel.noPassword")
            }
            isSecret
            fills="none"
          />

          <View style={styles.actions}>
            <APanelButton
              isStrong
              isDisabled={newPassword.length === 0}
              onPress={() => {
                watchParty.setPassword(newPassword);
                setNewPassword("");
              }}
              says={t("common.partyPanel.set")}
            />

            {party.hasPassword ? (
              <APanelButton
                onPress={() => {
                  watchParty.setPassword(null);
                  setNewPassword("");
                }}
                says={t("common.clear")}
              />
            ) : null}
          </View>
        </View>
      )}

      <APanelButton
        onPress={() => {
          watchParty.leave();
          onClose();
        }}
        says={t("common.partyPanel.leave")}
      />
    </>,
  );
};

APartyPanel.displayName = "APartyPanel";

export { APartyPanel };
