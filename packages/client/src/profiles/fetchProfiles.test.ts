import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import {
  fetchProfiles,
  createProfile,
  saveProfile,
  removeProfile,
  uploadProfilePhoto,
} from './fetchProfiles';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

type Answer = { ok: boolean; json: () => Promise<JsonValue> };

type FetchLike = (input: string, init?: RequestInit) => Promise<Answer | Response>;

const fetchMock = vi.fn<FetchLike>();

const PROFILE = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Marques',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: false,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} satisfies ViewerProfile;

/**
 * The body of the last request, as it was sent.
 */
const sentBody = (): JsonValue => {
  const body = fetchMock.mock.calls.at(-1)?.[1]?.body;

  return JsonValueSchema.parse(JSON.parse(typeof body === 'string' ? body : 'null'));
};

const answerWith = (body: JsonValue, ok = true) => {
  fetchMock.mockResolvedValue({ ok, json: () => Promise.resolve(body) });
};

beforeEach(() => {
  fetchMock.mockReset();
  answerWith({ profiles: [] });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchProfiles', () => {
  it('reads the people using this account', async () => {
    answerWith({ profiles: [PROFILE] });

    await expect(fetchProfiles()).resolves.toEqual([PROFILE]);
  });

  it('says so when the answer is not the shape it was promised', async () => {
    answerWith({}, false);

    await expect(fetchProfiles()).rejects.toThrow();
  });

  it('says so when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(fetchProfiles()).rejects.toThrow();
  });

  it('says so when the answer is not the shape it was promised', async () => {
    answerWith({ profiles: [{ id: 'not a profile' }] });

    await expect(fetchProfiles()).rejects.toThrow();
  });
});

describe('createProfile', () => {
  it('adds somebody to this account', async () => {
    await createProfile('Sam', '#3ac47d');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profiles',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('does not name a picture that was not chosen', async () => {
    await createProfile('Sam', '#3ac47d');

    expect(sentBody()).toEqual({ name: 'Sam', colour: '#3ac47d' });
  });

  it('sends the picture that was chosen', async () => {
    await createProfile('Sam', '#3ac47d', { kind: 'drawn', style: 'bottts', seed: 'abc' });

    expect(sentBody()).toMatchObject({ avatar: { kind: 'drawn' } });
  });

  it('reports failure rather than pretending somebody was added', async () => {
    answerWith({}, false);

    await expect(createProfile('Sam', '#3ac47d')).resolves.toBe(false);
  });

  it('reports failure when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(createProfile('Sam', '#3ac47d')).resolves.toBe(false);
  });
});

describe('saveProfile', () => {
  it('changes the profile it was given, and no other', async () => {
    await saveProfile('abc', 'Sam', '#3ac47d');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profiles/abc',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('leaves the picture alone when none was chosen', async () => {
    await saveProfile('abc', 'Sam', '#3ac47d');

    expect(sentBody()).toEqual({ name: 'Sam', colour: '#3ac47d' });
  });

  it('reports failure when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(saveProfile('abc', 'Sam', '#3ac47d')).resolves.toBe(false);
  });

  it('sends how somebody wants to look on Discord, where it was given', async () => {
    const discordPresence = { ...DEFAULT_DISCORD_PRESENCE, logo: 'dark' as const };

    await saveProfile(
      'abc',
      'Sam',
      '#3ac47d',
      undefined,
      undefined,
      undefined,
      undefined,
      discordPresence,
    );

    expect(sentBody()).toEqual({ name: 'Sam', colour: '#3ac47d', discordPresence });
  });

  it('sends whether the home page shows the films of the season, where it was given', async () => {
    await saveProfile(
      'abc',
      'Sam',
      '#3ac47d',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
    );

    expect(sentBody()).toEqual({ name: 'Sam', colour: '#3ac47d', showsSeasonalRows: false });
  });

  it('sends whether the player skips intros by itself, where it was given', async () => {
    await saveProfile(
      'abc',
      'Sam',
      '#3ac47d',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      true,
    );

    expect(sentBody()).toEqual({ name: 'Sam', colour: '#3ac47d', skipsIntros: true });
  });
});

describe('uploadProfilePhoto', () => {
  it('sends the picture itself rather than a form around it', async () => {
    const file = new File(['picture'], 'me.webp', { type: 'image/webp' });

    await uploadProfilePhoto('abc', file);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profiles/abc/photo',
      expect.objectContaining({ method: 'PUT', body: file }),
    );
  });

  it('says what kind of picture it is, since a moving one is not an image', async () => {
    await uploadProfilePhoto('abc', new File(['clip'], 'me.webm', { type: 'video/webm' }));

    expect(fetchMock.mock.calls.at(-1)?.[1]?.headers).toMatchObject({
      'content-type': 'video/webm',
    });
  });

  it('says nothing is wrong where the picture was kept', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      uploadProfilePhoto('abc', new File(['picture'], 'me.webp', { type: 'image/webp' })),
    ).resolves.toBeNull();
  });

  it('says why the server refused the picture, in its own words', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: 'A picture has to be 8 MB or smaller.' }, { status: 413 }),
    );

    await expect(
      uploadProfilePhoto('abc', new File(['picture'], 'me.webp', { type: 'image/webp' })),
    ).resolves.toBe('A picture has to be 8 MB or smaller.');
  });

  it('says the picture could not be sent when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(
      uploadProfilePhoto('abc', new File(['picture'], 'me.webp', { type: 'image/webp' })),
    ).resolves.toBe('Couldn’t upload that picture.');
  });
});

describe('removeProfile', () => {
  it('removes somebody from this account', async () => {
    await removeProfile('abc');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profiles/abc',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('reports failure rather than pretending somebody was removed', async () => {
    answerWith({}, false);

    await expect(removeProfile('abc')).resolves.toBe(false);
  });

  it('reports failure rather than throwing when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    await expect(removeProfile('abc')).resolves.toBe(false);
  });
});
