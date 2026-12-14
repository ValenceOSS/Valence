type Owner = 'account' | 'profile' | 'library';

type Fate = 'goesWithIt' | 'outlivesIt' | 'namesItWithoutHoldingIt';

type Rule =
  | 'grantsAccess'
  | 'isPersonal'
  | 'isShared'
  | 'isDerived'
  | 'meansNothingWithoutIt'
  | 'saysWhoDecided'
  | 'isARecordOfWhatHappened';

type OwnedThing = {
  table: string;
  column: string;
  owner: Owner;
  fate: Fate;
  rule: Rule;
};

/**
 * Which of the three things a table belongs to, where it is one of the tables something can belong
 * to at all.
 *
 * @param table - The table's name as the database knows it.
 * @returns The owner, or nothing where deleting that table is not what this file is about.
 */
const ownerOfTable = (table: string): Owner | null => {
  switch (table) {
    case 'user':
      return 'account';
    case 'viewer_profile':
      return 'profile';
    case 'library':
      return 'library';
    default:
      return null;
  }
};

const WHAT_A_RULE_INSISTS_ON: Record<Rule, readonly Fate[]> = {
  grantsAccess: ['goesWithIt'],
  isPersonal: ['goesWithIt'],
  isShared: ['goesWithIt', 'outlivesIt'],
  isDerived: ['goesWithIt', 'outlivesIt'],
  meansNothingWithoutIt: ['goesWithIt'],
  saysWhoDecided: ['outlivesIt', 'namesItWithoutHoldingIt'],
  isARecordOfWhatHappened: ['outlivesIt', 'namesItWithoutHoldingIt'],
};

const NAMES_AN_OWNER = ['userId', 'profileId', 'libraryId', 'referenceId'] as const;

const WHAT_DELETION_REMOVES: readonly OwnedThing[] = [
  {
    table: 'session',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'device_name',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'account',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'twoFactor',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'passkey',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'deviceCode',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'apikey',
    column: 'referenceId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'share',
    column: 'createdBy',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'calendar_feed',
    column: 'accountId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'calendar_feed',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'account_setup_link',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'grantsAccess',
  },
  {
    table: 'account_setup_link',
    column: 'createdBy',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'collection',
    column: 'createdBy',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'account_activity',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'user_profile',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'viewer_profile',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'notification',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'notification_preference',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'push_subscription',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'phone_push',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'phone_push',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'library_block',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'share',
    column: 'createdByProfileId',
    owner: 'profile',
    fate: 'outlivesIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'session_profile',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'api_key_profile',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'profile_library_block',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'profile_library_block',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'profile_age_ceiling',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'profile_age_ceiling',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'notification',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'age_ceiling',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'age_exception',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'user_role',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'user_permission_override',
    column: 'userId',
    owner: 'account',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'age_exception',
    column: 'grantedBy',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'media_override',
    column: 'updatedBy',
    owner: 'account',
    fate: 'namesItWithoutHoldingIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'media_left_out',
    column: 'createdBy',
    owner: 'account',
    fate: 'namesItWithoutHoldingIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'media_preview_override',
    column: 'updatedBy',
    owner: 'account',
    fate: 'namesItWithoutHoldingIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'play_record',
    column: 'profileId',
    owner: 'profile',
    fate: 'outlivesIt',
    rule: 'isARecordOfWhatHappened',
  },
  {
    table: 'audit_entry',
    column: 'actorId',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'isARecordOfWhatHappened',
  },
  {
    table: 'watch_history',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'watch_tally',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'watch_progress',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'continue_watching_dismissal',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'favourite',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'rating',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'hidden',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'reading_progress',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'reading_bookmark',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'listening_progress',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'prepared_download',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isDerived',
  },
  {
    table: 'download_holding',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isDerived',
  },
  {
    table: 'music_play',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'music_preference',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'home_preference',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'music_played_from',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'playlist_folder',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'playlist_filing',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'book_standing',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'audiobook_follow',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'audiobook_hidden',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'podcast_follow',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'podcast_progress',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'radio_station',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'favourite_artist',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'playlist',
    column: 'profileId',
    owner: 'profile',
    fate: 'outlivesIt',
    rule: 'isShared',
  },
  {
    table: 'collection',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'media_artwork_choice',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'title_edit',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'title_edit',
    column: 'setBy',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'title_change',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'title_change',
    column: 'actorId',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'isARecordOfWhatHappened',
  },
  {
    table: 'live_favourite',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'link_grant',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'link_decline',
    column: 'libraryId',
    owner: 'library',
    fate: 'namesItWithoutHoldingIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'media_item',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'reencode_request',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'upload_session',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'series',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'music_artist',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'music_artist_alias',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'music_album',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'book',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'media_override',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'media_left_out',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'extra_choice',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'episode_pin',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'version_choice',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'media_origin',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'word_rule',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'media_preview_override',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'library_block',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'age_ceiling',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'meansNothingWithoutIt',
  },
  {
    table: 'hidden',
    column: 'libraryId',
    owner: 'library',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'log_record',
    column: 'libraryId',
    owner: 'library',
    fate: 'namesItWithoutHoldingIt',
    rule: 'isARecordOfWhatHappened',
  },
  {
    table: 'plugin_installation',
    column: 'installedBy',
    owner: 'account',
    fate: 'outlivesIt',
    rule: 'saysWhoDecided',
  },
  {
    table: 'plugin_connection',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'plugin_profile',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'plugin_secret',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'plugin_credential',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
  {
    table: 'plugin_home_row',
    column: 'profileId',
    owner: 'profile',
    fate: 'goesWithIt',
    rule: 'isPersonal',
  },
];

export type { Fate, OwnedThing, Owner, Rule };

export { NAMES_AN_OWNER, ownerOfTable, WHAT_A_RULE_INSISTS_ON, WHAT_DELETION_REMOVES };
