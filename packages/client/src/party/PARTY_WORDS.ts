import type { PartyKind } from "@ValenceContracts/schemas/WatchParty";
import { t } from "@ValenceI18n/t";

type PartyWords = {
  title: string;
  isDoing: string;
  isPaused: string;
  notDoing: string;
  invitation: string;
  intro: string;
  start: string;
  leaveQuestion: string;
  othersCarryOn: string;
};

const PARTY_WORDS: Readonly<Record<PartyKind, PartyWords>> = {
  watch: {
    title: t("common.partyMenu.watchParty"),
    isDoing: t("common.watching"),
    isPaused: t("common.paused"),
    notDoing: t("common.partyPanel.notWatching"),
    invitation: t("common.partyPanel.anyoneHereCanWatchAlong"),
    intro: t("common.partyMenu.watchThisWithOtherPeopleHere"),
    start: t("common.partyMenu.startAWatchParty"),
    leaveQuestion: t("common.partyPanel.leaveTheWatchParty"),
    othersCarryOn: t("common.partyPanel.everyoneElseKeepsWatching"),
  },
  listen: {
    title: t("common.listeningParty"),
    isDoing: t("common.partyPanel.listening"),
    isPaused: t("common.paused"),
    notDoing: t("common.partyPanel.notListening"),
    invitation: t("common.partyPanel.anyoneHereCanListenAlong"),
    intro: t("common.listeningPartyPanel.everybodyHearsWhatYouPlayWhere"),
    start: t("common.listeningPartyPanel.startAListeningParty"),
    leaveQuestion: t("common.partyPanel.leaveTheListeningParty"),
    othersCarryOn: t("common.partyPanel.everyoneElseKeepsListening"),
  },
};

export type { PartyWords };

export { PARTY_WORDS };
