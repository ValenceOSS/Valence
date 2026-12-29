import { toMessage } from '@ValenceI18n/toMessage';
import { toListMessage } from '@ValenceI18n/toListMessage';
import type { Message } from '@ValenceI18n/MessageSchema';
import { MUSIC_QUALITIES } from '@ValenceContracts/schemas/ParsedRelease';
import type { MusicQuality } from '@ValenceContracts/schemas/ParsedRelease';
import { videoQualityIdOf } from '@ValenceContracts/functions/videoQualityIdOf';
import { VIDEO_QUALITY_IDS } from '@ValenceContracts/schemas/QualityProfile';
import type {
  CustomFormat,
  ProfileKind,
  QualityProfileDraft,
  VideoQualityId,
} from '@ValenceContracts/schemas/QualityProfile';
import type { ArrSetup } from '@ValenceRequests/arrImport/ArrSetup';
import { musicQualityOf } from '@ValenceRequests/arrImport/musicQualityOf';
import { termAsWord } from '@ValenceRequests/arrImport/termAsWord';
import { videoQualityOf } from '@ValenceRequests/arrImport/videoQualityOf';
import { customFormatOf } from '@ValenceRequests/arrImport/customFormatOf';
import type {
  ArrQuality,
  ArrQualityItem,
  ArrQualityProfile,
} from '@ValenceRequests/arrImport/schemas/ArrQualityProfileSchema';

const MOST_FORMATS = 50;

const MOST_WORDS = 50;

type Words = { preferred: string[]; required: string[]; banned: string[] };

/**
 * The qualities one entry of a profile stands for: itself, or every quality in it where it is a
 * group.
 *
 * @param item - The entry.
 * @returns Its qualities.
 */
const qualitiesIn = (item: ArrQualityItem): ArrQuality[] =>
  item.items.length > 0
    ? item.items.flatMap((leaf) =>
        leaf.quality === null || leaf.quality === undefined ? [] : [leaf.quality],
      )
    : item.quality === null || item.quality === undefined
      ? []
      : [item.quality];

/**
 * The entry a profile upgrades until: the group or quality its cutoff names.
 *
 * @param profile - The profile.
 * @returns The entry, or none.
 */
const cutoffOf = (profile: ArrQualityProfile): ArrQualityItem | undefined =>
  profile.cutoff === null || profile.cutoff === undefined
    ? undefined
    : (profile.items.find((item) => item.items.length > 0 && item.id === profile.cutoff) ??
      profile.items.find((item) => item.items.length === 0 && item.quality?.id === profile.cutoff));

/**
 * Says which qualities a profile allows that Valence has no equivalent for, where there are any.
 *
 * @param unmatched - Their names.
 * @param notes - Where to say it.
 */
const sayUnmatched = (unmatched: ReadonlySet<string>, notes: Message[]): void => {
  const [first, ...others] = [...unmatched];

  if (first !== undefined) {
    notes.push(
      toMessage('requests.arrImport.valenceHasNoMatchForQualities', {
        qualities: toListMessage([first, ...others]),
      }),
    );
  }
};

/**
 * The custom formats a profile scores, as Valence's own, with what could only be approximated or
 * left out said.
 *
 * @param profile - The profile.
 * @param setup - The app it is from.
 * @param notes - Where to say what was approximated or left out.
 * @returns The formats.
 */
const formatsOf = (profile: ArrQualityProfile, setup: ArrSetup, notes: Message[]): CustomFormat[] =>
  profile.formatItems
    .filter((one) => one.score !== 0)
    .flatMap((item) => {
      const found = setup.customFormats.find((one) => one.id === item.format);
      const name = found?.name ?? item.name ?? item.format.toString();
      const read = found === undefined ? null : customFormatOf(found, item.score, setup.kind);

      if (read === null) {
        notes.push(toMessage('requests.arrImport.customFormatNameWasLeftOut', { name }));

        return [];
      }

      if (read.isApproximate) {
        notes.push(toMessage('requests.arrImport.customFormatNameWasApproximated', { name }));
      }

      return [read.format];
    })
    .slice(0, MOST_FORMATS);

/**
 * The words a profile prefers, needs and refuses, from the release profiles that hold for every
 * series, with what could only be approximated or left out said.
 *
 * @param setup - The app it is from.
 * @param notes - Where to say what was approximated or left out.
 * @returns The words.
 */
const wordsOf = (setup: ArrSetup, notes: Message[]): Words => {
  const words: Words = { preferred: [], required: [], banned: [] };

  for (const release of setup.releaseProfiles.filter((one) => one.enabled)) {
    if (release.tags.length > 0) {
      notes.push(
        toMessage('requests.arrImport.releaseProfileNameHoldsForTaggedOnly', {
          name: release.name ?? release.id.toString(),
        }),
      );
      continue;
    }

    const asWords = (terms: readonly string[]) =>
      terms.map((term) => termAsWord(term, false)).filter((word): word is string => word !== null);

    words.required.push(...asWords(release.required));
    words.banned.push(...asWords(release.ignored));
    words.preferred.push(
      ...asWords(release.preferred.filter((one) => one.value > 0).map((one) => one.key)),
    );
    words.banned.push(
      ...asWords(release.preferred.filter((one) => one.value < 0).map((one) => one.key)),
    );
  }

  const trimmed = {
    preferred: [...new Set(words.preferred)],
    required: [...new Set(words.required)],
    banned: [...new Set(words.banned)],
  };

  if (Object.values(trimmed).some((list) => list.length > MOST_WORDS)) {
    notes.push(toMessage('requests.arrImport.onlyTheFirstFiftyWordsWereKept'));
  }

  return {
    preferred: trimmed.preferred.slice(0, MOST_WORDS),
    required: trimmed.required.slice(0, MOST_WORDS),
    banned: trimmed.banned.slice(0, MOST_WORDS),
  };
};

/**
 * A Radarr, Sonarr or Lidarr quality profile as a Valence one: the qualities it allows, best first
 * as it ranks them, the qualities of a group in Valence's own order since the app holds them equal,
 * or its music qualities; its cutoff as what to upgrade until; whether it
 * upgrades; its custom formats as Valence's own, scored as it scores them, with its least score; and
 * its release profiles as preferred, required and banned words — saying what could only be
 * approximated and what was left out.
 *
 * @param profile - The profile.
 * @param kind - Whether it judges video or music.
 * @param setup - The app it is from.
 * @returns The profile to make, and what was said of it.
 */
const profileOf = (
  profile: ArrQualityProfile,
  kind: ProfileKind,
  setup: ArrSetup,
): { draft: QualityProfileDraft; notes: Message[] } => {
  const notes: Message[] = [];
  const allowed = profile.items.filter((item) => item.allowed).flatMap(qualitiesIn);
  const unknown = new Set<string>();
  const cutoff = cutoffOf(profile);
  const words = wordsOf(setup, notes);
  const formats = formatsOf(profile, setup, notes);
  const base = {
    name: profile.name.trim().slice(0, 80),
    kind,
    preferredWords: words.preferred,
    requiredWords: words.required,
    bannedWords: words.banned,
    formats,
    minFormatScore: formats.length === 0 ? 0 : profile.minFormatScore,
  };

  if (kind === 'music') {
    const music = allowed.flatMap((quality) => {
      const read = musicQualityOf(quality.name);

      if (read === null) {
        unknown.add(quality.name);
      }

      return read === null ? [] : [read];
    });
    const until = (cutoff === undefined ? [] : qualitiesIn(cutoff))
      .map((quality) => musicQualityOf(quality.name))
      .filter((quality): quality is MusicQuality => quality !== null)
      .toSorted((left, right) => MUSIC_QUALITIES.indexOf(left) - MUSIC_QUALITIES.indexOf(right))[0];

    sayUnmatched(unknown, notes);

    if (music.length === 0) {
      notes.push(toMessage('requests.arrImport.noQualityMatchedSoValencesDefaultsHold'));
    }

    return {
      draft: {
        ...base,
        ...(music.length === 0
          ? {}
          : { musicQualities: MUSIC_QUALITIES.filter((quality) => music.includes(quality)) }),
        isUpgrading: profile.upgradeAllowed && until !== undefined,
        upgradeUntilMusicQuality: profile.upgradeAllowed ? (until ?? null) : null,
      },
      notes,
    };
  }

  const asId = (quality: ArrQuality): VideoQualityId | null => {
    const read = videoQualityOf(quality.name);

    return read === null ? null : videoQualityIdOf(read.source, read.resolution);
  };
  const qualities = [
    ...new Set(
      profile.items
        .filter((item) => item.allowed)
        .toReversed()
        .flatMap((item) =>
          qualitiesIn(item)
            .flatMap((quality) => {
              const id = asId(quality);

              if (id === null) {
                unknown.add(quality.name);
              }

              return id === null ? [] : [id];
            })
            .toSorted(
              (left, right) => VIDEO_QUALITY_IDS.indexOf(left) - VIDEO_QUALITY_IDS.indexOf(right),
            ),
        ),
    ),
  ];
  const until = (cutoff === undefined ? [] : qualitiesIn(cutoff))
    .map(asId)
    .filter((id): id is VideoQualityId => id !== null && qualities.includes(id))
    .toSorted((left, right) => qualities.indexOf(left) - qualities.indexOf(right))[0];

  sayUnmatched(unknown, notes);

  if (qualities.length === 0) {
    notes.push(toMessage('requests.arrImport.noQualityMatchedSoValencesDefaultsHold'));
  }

  return {
    draft: {
      ...base,
      ...(qualities.length === 0 ? {} : { qualities }),
      isUpgrading: profile.upgradeAllowed && until !== undefined,
      cutoff: profile.upgradeAllowed ? (until ?? null) : null,
    },
    notes,
  };
};

export { profileOf };
