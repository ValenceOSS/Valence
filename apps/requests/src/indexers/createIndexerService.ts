import type { Message } from '@ValenceI18n/MessageSchema';
import { toMessage } from '@ValenceI18n/toMessage';
import { randomUUID } from 'node:crypto';
import { IndexerDraftSchema, ReleaseSearchSchema } from '@ValenceContracts/schemas/Indexer';
import { settingsOf } from '@ValenceRequests/cardigann/settingsOf';
import { isSecretSetting } from '@ValenceRequests/definitions/isSecretSetting';
import { CaptchaNeeded } from '@ValenceRequests/indexers/CaptchaNeeded';
import { IndexerFailure } from '@ValenceRequests/indexers/IndexerFailure';
import { judgeRelease } from '@ValenceRequests/profiles/judgeRelease';
import { rankReleases } from '@ValenceRequests/profiles/rankReleases';
import { parseReleaseName } from '@ValenceCore/releases/parseReleaseName';
import type {
  Indexer,
  IndexerChange,
  IndexerDraft,
  IndexerHealth,
  IndexerSettings,
  IndexerTest,
  Release,
  ReleaseSearch,
  ReleaseSearchOutcome,
} from '@ValenceContracts/schemas/Indexer';
import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';
import type { IndexerAsking } from '@ValenceContracts/schemas/RequestNow';
import type { QualityProfile } from '@ValenceContracts/schemas/QualityProfile';
import type { CardigannDefinition } from '@ValenceRequests/cardigann/CardigannDefinitionSchema';
import type { SiteSession } from '@ValenceRequests/cardigann/SiteSession';
import type { IndexerClient } from '@ValenceRequests/indexers/createIndexerClient';
import type { IndexerRecord, IndexerStore } from '@ValenceRequests/indexers/IndexerRecord';
import type { ReleaseFile } from '@ValenceRequests/indexers/ReleaseFile';
import type { ReleaseSearcher } from '@ValenceRequests/indexers/ReleaseSearcher';
import { withoutRepeats } from '@ValenceRequests/releases/withoutRepeats';
import type { Pause } from '@ValenceRequests/indexers/Pause';
import { restAfter } from '@ValenceRequests/indexers/restAfter';
import { idsTakenBy } from '@ValenceRequests/indexers/idsTakenBy';
import { protocolOfIndexer } from '@ValenceRequests/indexers/protocolOfIndexer';
import { MUSIC_SOURCE_KINDS } from '@ValenceContracts/schemas/MusicSources';
import type { MusicSourceKind } from '@ValenceContracts/schemas/MusicSources';
import { withoutIds } from '@ValenceRequests/indexers/withoutIds';

type CreateIndexerServiceOptions = {
  store: IndexerStore;
  client: IndexerClient;
  definitions?: (id: string) => Promise<CardigannDefinition | null>;
  searchers?: () => Promise<ReleaseSearcher[]>;
  now?: () => Date;
  turnOffAfter?: number;
  failingAfter?: number;
};

const TURN_OFF_AFTER = 5;

const FAILING_AFTER = 3;

const UNASKABLE = toMessage('requests.indexers.indexerService.theIndexerCouldNotBeAsked');

const CAPTCHA = 'CAPTCHA';

const MOST_DRAFT_SESSIONS = 50;

/**
 * The names of a definition's secret settings.
 *
 * @param definition - The definition, where there is one.
 * @returns The names.
 */
const secretsOf = (definition: CardigannDefinition | null): Set<string> =>
  new Set(
    definition === null
      ? []
      : settingsOf(definition)
          .filter(isSecretSetting)
          .map((setting) => setting.name),
  );

/**
 * Settings as they should be kept: changes laid over what was kept before, with a secret left blank
 * keeping the value it had, and the one-off captcha answer never kept at all.
 *
 * @param kept - The settings before.
 * @param given - What was sent.
 * @param secrets - Which settings are secret.
 * @returns The settings to keep.
 */
const mergeSettings = (
  kept: IndexerSettings,
  given: IndexerSettings,
  secrets: ReadonlySet<string>,
): IndexerSettings =>
  Object.fromEntries(
    Object.entries({ ...kept, ...given })
      .filter(
        ([name, value]) =>
          name !== CAPTCHA && !(secrets.has(name) && value === '' && kept[name] === undefined),
      )
      .map(([name, value]) => [
        name,
        secrets.has(name) && value === '' ? (kept[name] ?? '') : value,
      ]),
  );

/**
 * Keeps the indexers, tries them, searches every one that is on at once, and fetches what they
 * found. A search against a quality profile judges every release it found by it, and puts them in
 * the order they would be chosen. A search can be kept to some of the indexers, as one for a request
 * is kept to those its library or the request itself allows, or to one kind of source, as a song's
 * is kept to Soulseek, to torrents or to usenet in the order the administrator set; and a search
 * somebody is waiting on goes ahead of the ones running in the background at every indexer it asks.
 *
 * An indexer that takes a catalogue id the search carries is asked by the id first, and what it
 * finds is marked as found by it; where that finds nothing it is asked by the words instead.
 *
 * An indexer that keeps failing rests rather than being asked every time, with the reason kept beside
 * it: after a few failures in a row it counts as failing, which the server hears about, and after a
 * few more it rests, skipped for five minutes and then for longer after each failure that follows,
 * up to a day, and is asked again on its own after each rest. A failure that says how long to leave
 * the site alone, as a failed browser check or a site refusing too many requests does, rests it from
 * the first, without calling it failing any sooner. Any answer at all clears the count and
 * the reason, and so does switching it on or off by hand. One somebody switched off themselves stays
 * off. One an earlier version switched off for its failures rests like any other. A site asking for a captcha is not a failure; it is a question for whoever is
 * setting it up.
 *
 * Nothing secret is ever shown back — not the API key, and not a definition's password, key or
 * cookie settings, which are listed only as being set. A logged-in site's session is kept between
 * searches, and forgotten when its address or settings change.
 *
 * @param store - Where indexers are kept.
 * @param client - How to ask them.
 * @param definitions - Where to find a definition by its id.
 * @param searchers - The download clients that find their own releases, searched beside the
 *   indexers and fetched by handing them back what they found.
 * @param now - The clock.
 * @param turnOffAfter - How many failures in a row set an indexer resting.
 * @param failingAfter - How many failures in a row count as failing.
 * @returns The service.
 */
const createIndexerService = ({
  store,
  client,
  definitions = () => Promise.resolve(null),
  searchers = () => Promise.resolve([]),
  now = () => new Date(),
  turnOffAfter = TURN_OFF_AFTER,
  failingAfter = FAILING_AFTER,
}: CreateIndexerServiceOptions) => {
  const draftSessions = new Map<string, SiteSession>();

  const definitionOf = (record: Pick<IndexerRecord, 'kind' | 'definitionId'>) =>
    record.kind === 'cardigann' && record.definitionId !== null
      ? definitions(record.definitionId)
      : Promise.resolve(null);

  const shown = async (record: IndexerRecord): Promise<Indexer> => {
    const definition = await definitionOf(record);
    const secrets = secretsOf(definition);
    const { settings } = record;

    return {
      id: record.id,
      name: record.name,
      kind: record.kind,
      url: record.url,
      hasApiKey: record.apiKey !== '',
      definitionId: record.definitionId,
      settings: Object.fromEntries(
        Object.entries(settings).filter(([name]) => !secrets.has(name) && name !== CAPTCHA),
      ),
      secretsSet: [...secrets].filter(
        (name) => settings[name] !== undefined && settings[name] !== '',
      ),
      privacy:
        definition === null
          ? record.privacy
          : definition.type === 'public' || definition.type === 'semi-private'
            ? definition.type
            : 'private',
      removesWhenDone: record.removesWhenDone,
      seedSeconds: record.seedSeconds,
      seedRatio: record.seedRatio,
      priority: record.priority,
      isEnabled: record.isEnabled,
      categories: record.categories,
      requestsPerMinute: record.requestsPerMinute,
      timeoutSeconds: record.timeoutSeconds,
      capabilities: record.capabilities,
      failures: record.failures,
      lastProblem: record.lastProblem,
      lastProblemCode: record.lastProblemCode,
      lastFailedAt: record.lastFailedAt,
      restsUntil: record.restsUntil,
      turnedOffBecause: record.turnedOffBecause,
      sourceAppId: record.sourceAppId,
      sourceIndexerId: record.sourceIndexerId,
      libraryIds: record.libraryIds,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  };

  const succeeded = async (record: IndexerRecord, changes: Partial<IndexerRecord> = {}) => {
    await store.update(record.id, {
      ...changes,
      session: record.session,
      failures: 0,
      lastProblem: null,
      lastProblemCode: null,
      restsUntil: null,
      ...(record.turnedOffBecause === null ? {} : { isEnabled: true, turnedOffBecause: null }),
      ...(record.failures > 0 || Object.keys(changes).length > 0
        ? { updatedAt: now().toISOString() }
        : {}),
    });
  };

  const failed = async (
    record: IndexerRecord,
    problem: Message,
    problemCode: ProblemCode | null,
    pause: Pause | null,
  ) => {
    const failures = record.failures + 1;
    const at = now().getTime();
    const rest = restAfter(failures, pause, turnOffAfter);

    await store.update(record.id, {
      session: record.session,
      failures,
      lastProblem: problem,
      lastProblemCode: problemCode,
      lastFailedAt: new Date(at).toISOString(),
      ...(rest === null ? {} : { restsUntil: new Date(at + rest).toISOString() }),
      ...(failures >= turnOffAfter
        ? {
            turnedOffBecause: toMessage(
              'requests.indexers.indexerService.restingAfterFailuresFailuresIn',
              { failures: failures.toString(), problem },
            ),
          }
        : {}),
    });
  };

  /**
   * Reads a Torznab or Newznab indexer's capabilities where they aren't known yet, and keeps them.
   * An indexer added, or brought in from Prowlarr, has none until it is tested, and without them a
   * search sends every id along with the title: Prowlarr then answers nothing at all for an indexer
   * that doesn't take one of them, and searching by id first never happens.
   *
   * @param record - The indexer, as kept.
   * @returns The indexer, with its capabilities where they could be read.
   */
  const withCapabilities = async (record: IndexerRecord): Promise<IndexerRecord> => {
    if (record.capabilities !== null || (record.kind !== 'torznab' && record.kind !== 'newznab')) {
      return record;
    }

    const capabilities = await client.capabilities(record).catch(() => null);

    if (capabilities === null) {
      return record;
    }

    await store.update(record.id, { capabilities });

    return { ...record, capabilities };
  };

  const searchOne = async (
    listed: IndexerRecord,
    search: ReleaseSearch,
    isUrgent: boolean,
  ): Promise<Release[]> => {
    const record = await withCapabilities(listed);

    if (Object.keys(idsTakenBy(search, record.capabilities)).length === 0) {
      return client.search(record, search, isUrgent);
    }

    const byId = await client.search(record, search, isUrgent);

    if (byId.length > 0) {
      return byId.map((release) => ({ ...release, isFoundById: true }));
    }

    return client.search(record, withoutIds(search), isUrgent);
  };

  const isResting = (record: IndexerRecord): boolean =>
    record.restsUntil !== null && now().getTime() < Date.parse(record.restsUntil);

  const tryOut = async (
    record: IndexerRecord,
    onFailure: (pause: Pause | null) => void = () => {},
  ): Promise<IndexerTest> => {
    try {
      return {
        isWorking: true,
        problem: null,
        problemCode: null,
        capabilities: await client.capabilities(record),
        captcha: null,
      };
    } catch (error) {
      onFailure(error instanceof IndexerFailure ? error.pause : null);

      return {
        isWorking: false,
        problem: error instanceof IndexerFailure ? error.translatable : UNASKABLE,
        problemCode: error instanceof IndexerFailure ? error.problemCode : null,
        capabilities: null,
        captcha: error instanceof CaptchaNeeded ? { image: error.image } : null,
      };
    }
  };

  const fromDraft = async (draft: IndexerDraft, kept: IndexerRecord | null) => {
    const read = IndexerDraftSchema.parse(draft);
    const definition = read.kind === 'cardigann' ? await definitionOf(read) : null;

    if (read.kind === 'cardigann' && definition === null) {
      return {
        problem:
          read.definitionId === null
            ? toMessage('requests.indexers.noDefinitionNamedAtAll')
            : toMessage('requests.indexers.noDefinitionNamed', { definition: read.definitionId }),
      };
    }

    return { read, secrets: secretsOf(definition), captcha: read.settings[CAPTCHA], kept };
  };

  return {
    list: async (): Promise<Indexer[]> =>
      Promise.all(
        (await store.list())
          .toSorted(
            (left, right) => left.priority - right.priority || left.name.localeCompare(right.name),
          )
          .map(shown),
      ),

    add: async (draft: IndexerDraft): Promise<Indexer | { refused: Message }> => {
      const prepared = await fromDraft(draft, null);

      if ('problem' in prepared) {
        return { refused: prepared.problem };
      }

      const { read, secrets } = prepared;
      const at = now().toISOString();

      return shown(
        await store.insert({
          ...read,
          definitionId: read.kind === 'cardigann' ? read.definitionId : null,
          settings: mergeSettings({}, read.settings, secrets),
          session: null,
          id: randomUUID(),
          privacy: null,
          capabilities: null,
          failures: 0,
          lastProblem: null,
          lastProblemCode: null,
          lastFailedAt: null,
          restsUntil: null,
          turnedOffBecause: null,
          sourceAppId: null,
          sourceIndexerId: null,
          createdAt: at,
          updatedAt: at,
        }),
      );
    },

    change: async (id: string, change: IndexerChange): Promise<Indexer | null> => {
      const current = await store.find(id);

      if (current === null) {
        return null;
      }

      const { settings: given, ...rest } = change;
      const isSwitchedOn = change.isEnabled === true && !current.isEnabled;
      const isSwitchedOff = change.isEnabled === false && current.isEnabled;
      const isMoved = change.url !== undefined && change.url !== current.url;
      const isReconfigured = given !== undefined;
      const secrets = secretsOf(await definitionOf(current));
      const updated = await store.update(id, {
        ...Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined)),
        ...(given === undefined
          ? {}
          : { settings: mergeSettings(current.settings, given, secrets) }),
        ...(isSwitchedOn || isSwitchedOff
          ? {
              turnedOffBecause: null,
              failures: 0,
              lastProblem: null,
              lastProblemCode: null,
              restsUntil: null,
            }
          : {}),
        ...(isMoved ? { capabilities: null } : {}),
        ...(isMoved || isReconfigured ? { session: null } : {}),
        updatedAt: now().toISOString(),
      });

      return updated === null ? null : shown(updated);
    },

    remove: (id: string): Promise<boolean> => store.remove(id),

    test: async (id: string): Promise<IndexerTest | null> => {
      const record = await store.find(id);

      if (record === null) {
        return null;
      }

      let pause: Pause | null = null;
      const outcome = await tryOut(record, (carried) => {
        pause = carried;
      });

      if (outcome.isWorking) {
        await succeeded(record, {
          capabilities: outcome.capabilities,
          ...(record.turnedOffBecause === null ? {} : { isEnabled: true, turnedOffBecause: null }),
        });
      } else if (outcome.captcha === null) {
        await failed(record, outcome.problem ?? UNASKABLE, outcome.problemCode, pause);
      } else {
        await store.update(record.id, { session: record.session });
      }

      return outcome;
    },

    tryDraft: async (draft: IndexerDraft, id?: string): Promise<IndexerTest> => {
      const kept = id === undefined ? null : await store.find(id);
      const prepared = await fromDraft(draft, kept);

      if ('problem' in prepared) {
        return {
          isWorking: false,
          problem: prepared.problem,
          problemCode: null,
          capabilities: null,
          captcha: null,
        };
      }

      const { read, secrets, captcha } = prepared;
      const key = `${id ?? 'new'}:${read.definitionId ?? read.kind}:${read.url}`;
      const session = draftSessions.get(key) ?? { cookies: {}, userAgent: null };
      const record: IndexerRecord = {
        ...read,
        apiKey: read.apiKey === '' ? (kept?.apiKey ?? '') : read.apiKey,
        definitionId: read.kind === 'cardigann' ? read.definitionId : null,
        settings: {
          ...mergeSettings(kept?.settings ?? {}, read.settings, secrets),
          ...(captcha === undefined ? {} : { [CAPTCHA]: captcha }),
        },
        session,
        id: kept?.id ?? randomUUID(),
        privacy: kept?.privacy ?? null,
        capabilities: null,
        failures: 0,
        lastProblem: null,
        lastProblemCode: null,
        lastFailedAt: null,
        restsUntil: null,
        turnedOffBecause: null,
        sourceAppId: kept?.sourceAppId ?? null,
        sourceIndexerId: kept?.sourceIndexerId ?? null,
        createdAt: now().toISOString(),
        updatedAt: now().toISOString(),
      };
      const outcome = await tryOut(record);

      draftSessions.delete(key);
      draftSessions.set(key, record.session ?? session);

      for (const stale of [...draftSessions.keys()].slice(
        0,
        Math.max(draftSessions.size - MOST_DRAFT_SESSIONS, 0),
      )) {
        draftSessions.delete(stale);
      }

      return outcome;
    },

    search: async (
      asked: ReleaseSearch,
      profile: QualityProfile | null = null,
      {
        among,
        isUrgent = false,
        onProgress,
      }: {
        among?: readonly string[] | undefined;
        isUrgent?: boolean;
        onProgress?: (indexers: IndexerAsking[]) => Promise<void>;
      } = {},
    ): Promise<ReleaseSearchOutcome> => {
      const search = ReleaseSearchSchema.parse(asked);
      const asking = (await store.list())
        .filter(
          (record) =>
            (record.isEnabled || record.turnedOffBecause !== null) &&
            (among === undefined || among.includes(record.id)) &&
            (search.indexerIds === undefined
              ? !isResting(record)
              : search.indexerIds.includes(record.id)) &&
            (search.protocols === undefined ||
              search.protocols.includes(protocolOfIndexer(record.kind))),
        )
        .toSorted((left, right) => left.priority - right.priority);

      const searching = (await searchers()).filter(
        (searcher) =>
          (search.indexerIds === undefined || search.indexerIds.includes(searcher.id)) &&
          (search.protocols === undefined || search.protocols.includes('soulseek')),
      );
      const progress: IndexerAsking[] = [...asking, ...searching].map((record) => ({
        name: record.name,
        state: 'asking',
        found: 0,
      }));
      let reported = Promise.resolve();

      const report = (): Promise<void> => {
        const copy = progress.map((indexer) => ({ ...indexer }));
        reported = reported.then(() => onProgress?.(copy)).catch(() => undefined);

        return reported;
      };

      await report();

      const answers = await Promise.all(
        asking.map(async (record, index) => {
          const started = Date.now();

          try {
            const releases = await searchOne(record, search, isUrgent);

            await succeeded(record);
            progress[index] = { name: record.name, state: 'answered', found: releases.length };
            await report();

            return {
              releases,
              report: {
                indexerId: record.id,
                indexerName: record.name,
                found: releases.length,
                tookMs: Date.now() - started,
                problem: null,
                problemCode: null,
              },
            };
          } catch (error) {
            const problem = error instanceof IndexerFailure ? error.translatable : UNASKABLE;
            const problemCode = error instanceof IndexerFailure ? error.problemCode : null;

            await failed(
              record,
              problem,
              problemCode,
              error instanceof IndexerFailure ? error.pause : null,
            );
            progress[index] = { name: record.name, state: 'failed', found: 0 };
            await report();

            return {
              releases: [],
              report: {
                indexerId: record.id,
                indexerName: record.name,
                found: 0,
                tookMs: Date.now() - started,
                problem,
                problemCode,
              },
            };
          }
        }),
      );

      const found = await Promise.all(
        searching.map(async (searcher, at) => {
          const index = asking.length + at;
          const started = Date.now();

          try {
            const releases = await searcher.search(search);

            progress[index] = { name: searcher.name, state: 'answered', found: releases.length };
            await report();

            return {
              releases,
              report: {
                indexerId: searcher.id,
                indexerName: searcher.name,
                found: releases.length,
                tookMs: Date.now() - started,
                problem: null,
                problemCode: null,
              },
            };
          } catch (error) {
            progress[index] = { name: searcher.name, state: 'failed', found: 0 };
            await report();

            return {
              releases: [],
              report: {
                indexerId: searcher.id,
                indexerName: searcher.name,
                found: 0,
                tookMs: Date.now() - started,
                problem: error instanceof IndexerFailure ? error.translatable : UNASKABLE,
                problemCode: error instanceof IndexerFailure ? error.problemCode : null,
              },
            };
          }
        }),
      );
      const releases = withoutRepeats([...answers, ...found].flatMap((answer) => answer.releases));
      const indexers = [...answers, ...found].map((answer) => answer.report);

      if (profile === null) {
        return { releases, indexers, judgements: [], pickedId: null };
      }

      const ranked = rankReleases(
        releases,
        releases.map((release) =>
          judgeRelease(
            release,
            parseReleaseName(release.title),
            profile,
            search.runtimeMinutes,
            undefined,
            search.mode === 'book',
          ),
        ),
        new Map([...asking, ...searching].map((record) => [record.id, record.priority])),
      );

      return { ...ranked, indexers };
    },

    download: async (id: string, url: string): Promise<ReleaseFile | null> => {
      if ((await searchers()).some((searcher) => searcher.id === id)) {
        return { kind: 'found', ref: url };
      }

      const record = await store.find(id);

      if (record === null) {
        return null;
      }

      try {
        return await client.download(record, url);
      } finally {
        await store.update(record.id, { session: record.session });
      }
    },

    musicSourceKinds: async (): Promise<MusicSourceKind[]> => {
      const protocols = new Set<string>(
        (await store.list())
          .filter((record) => record.isEnabled)
          .map((record) => protocolOfIndexer(record.kind)),
      );

      if ((await searchers()).length > 0) {
        protocols.add('soulseek');
      }

      return MUSIC_SOURCE_KINDS.filter((kind) => protocols.has(kind));
    },

    health: async (): Promise<IndexerHealth> => {
      const records = await store.list();

      return {
        total: records.length,
        enabled: records.filter((record) => record.isEnabled).length,
        failing: records.flatMap((record) =>
          record.turnedOffBecause !== null
            ? [
                {
                  id: record.id,
                  name: record.name,
                  problem: record.turnedOffBecause,
                  problemCode: record.lastProblemCode ?? 'IndexerFailing',
                },
              ]
            : record.isEnabled && record.failures >= failingAfter
              ? [
                  {
                    id: record.id,
                    name: record.name,
                    problem:
                      record.lastProblem ?? toMessage('requests.indexers.indexerService.failing'),
                    problemCode: record.lastProblemCode ?? 'IndexerFailing',
                  },
                ]
              : [],
        ),
      };
    },
  };
};

type IndexerService = ReturnType<typeof createIndexerService>;

export type { IndexerService };

export { createIndexerService };
