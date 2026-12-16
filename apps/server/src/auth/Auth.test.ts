import { z } from 'zod';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryAuth } from './createMemoryAuth';
import { ownAddresses } from '@ValenceServer/env/ownOrigins';

const BASE_URL = 'http://localhost:8420';

const credentials = {
  email: 'viewer@valence.test',
  password: 'a-long-enough-password',
  name: 'Viewer',
};

const post = (
  path: string,
  body: Record<string, string | boolean>,
  headers: Record<string, string> = {},
) =>
  new Request(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

/**
 * Builds auth with better-auth's test-mode relaxations turned off.
 */
const createProductionAuth = (overrides: Partial<NodeJS.ProcessEnv>) => {
  vi.stubEnv('TEST', '');

  return createMemoryAuth(overrides);
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('createAuth', () => {
  describe('trusted origins', () => {
    /**
     * Auth whose stored settings have fallen behind what the deployment configured, which is what a
     * server looks like after an operator edits the environment on an instance already set up.
     *
     * @returns The auth, and a session on it made from an origin it already trusted.
     */
    const withStaleSettings = async () => {
      const { auth, settings } = createProductionAuth({
        TRUSTED_ORIGINS: 'http://localhost:8420,https://localhost:5173',
      });

      await settings.write({ trustedOrigins: ['http://localhost:8420'] });

      const signedUp = await auth.handler(
        post('/api/auth/sign-up/email', credentials, { origin: BASE_URL }),
      );

      return { auth, cookie: signedUp.headers.getSetCookie()[0]?.split(';')[0] ?? '' };
    };

    it('trusts what the deployment configured, though the stored settings predate it', async () => {
      const { auth, cookie } = await withStaleSettings();

      const response = await auth.handler(
        post('/api/auth/sign-out', {}, { origin: 'https://localhost:5173', cookie }),
      );

      expect(response.status).toBe(200);
    });

    it('trusts the desktop client, which nobody should have to configure', async () => {
      const { auth, cookie } = await withStaleSettings();

      const response = await auth.handler(
        post('/api/auth/sign-out', {}, { origin: BASE_URL, cookie }),
      );

      expect(response.status).toBe(200);
    });

    it('still refuses an origin nobody named, so reading the environment is not a way in', async () => {
      const { auth, cookie } = await withStaleSettings();

      const response = await auth.handler(
        post('/api/auth/sign-out', {}, { origin: 'https://somewhere.else', cookie }),
      );

      expect(response.status).toBe(403);
    });
  });

  it('registers a user with email and password', async () => {
    const { auth } = createMemoryAuth();

    const response = await auth.handler(post('/api/auth/sign-up/email', credentials));

    expect(response.status).toBe(200);
  });

  it('rejects a password shorter than the configured minimum', async () => {
    const { auth } = createMemoryAuth();

    const response = await auth.handler(
      post('/api/auth/sign-up/email', { ...credentials, password: 'short' }),
    );

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it('signs an existing user in', async () => {
    const { auth } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    const response = await auth.handler(
      post('/api/auth/sign-in/email', { email: credentials.email, password: credentials.password }),
    );

    expect(response.status).toBe(200);
  });

  it('notes which device each sign-in began on, from the request that signed it in', async () => {
    const { auth, sessionsStarted } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    await auth.handler(
      post(
        '/api/auth/sign-in/email',
        { email: credentials.email, password: credentials.password },
        { 'user-agent': 'Valence (Living Room)' },
      ),
    );

    expect(sessionsStarted.at(-1)?.userAgent).toBe('Valence (Living Room)');
    expect(sessionsStarted.at(-1)?.sessionId).toEqual(expect.any(String));
  });

  it('says which device asked for each code a television shows', async () => {
    const { auth, codesIssued } = createMemoryAuth();

    const response = await auth.handler(
      post('/api/auth/device/code', { client_id: 'valence-tv' }, { 'user-agent': 'okhttp/4.12.0' }),
    );
    const issued = z.object({ user_code: z.string() }).parse(await response.json());

    expect(codesIssued).toStrictEqual([{ userCode: issued.user_code, userAgent: 'okhttp/4.12.0' }]);
  });

  it('signs an existing user in by username, whatever case it is typed in', async () => {
    const { auth } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', { ...credentials, username: 'Viewer' }));

    const response = await auth.handler(
      post('/api/auth/sign-in/username', { username: 'VIEWER', password: credentials.password }),
    );

    expect(response.status).toBe(200);
  });

  it('refuses a username somebody already holds', async () => {
    const { auth } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', { ...credentials, username: 'viewer' }));

    const response = await auth.handler(
      post('/api/auth/sign-up/email', {
        ...credentials,
        email: 'another@valence.test',
        username: 'viewer',
      }),
    );

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it('rejects a wrong password, and says so in its own log rather than the console', async () => {
    const { auth, logged } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    const response = await auth.handler(
      post('/api/auth/sign-in/email', {
        email: credentials.email,
        password: 'wrong-password-here',
      }),
    );

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(logged).toContainEqual({ level: 'warn', message: 'Invalid password' });
  });

  it('issues a session cookie on sign in', async () => {
    const { auth } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    const response = await auth.handler(
      post('/api/auth/sign-in/email', { email: credentials.email, password: credentials.password }),
    );

    expect(response.headers.get('set-cookie')).toContain('session_token');
  });

  it('marks cookies insecure when the instance is served over plain http', async () => {
    const { auth } = createMemoryAuth({ COOKIE_SECURE: 'false' });
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    const response = await auth.handler(
      post('/api/auth/sign-in/email', { email: credentials.email, password: credentials.password }),
    );

    expect(response.headers.get('set-cookie')).not.toContain('Secure');
  });

  it('marks cookies secure when the instance is served over tls', async () => {
    const { auth } = createMemoryAuth({
      COOKIE_SECURE: 'true',
      BETTER_AUTH_URL: 'https://valence.example',
      TRUSTED_ORIGINS: 'https://valence.example',
    });

    const response = await auth.handler(
      new Request('https://valence.example/api/auth/sign-up/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(credentials),
      }),
    );

    expect(response.headers.get('set-cookie')).toContain('Secure');
  });

  it('is signed by its cookie and nothing else, so a stray header cannot stand in for one', async () => {
    const { auth } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    const signIn = await auth.handler(
      post('/api/auth/sign-in/email', { email: credentials.email, password: credentials.password }),
    );
    const cookie = signIn.headers.getSetCookie()[0]?.split(';')[0] ?? '';

    const asked = await auth.handler(
      new Request(`${BASE_URL}/api/auth/get-session`, {
        headers: { cookie, authorization: 'Bearer not-a-real-token' },
      }),
    );

    expect(asked.status).toBe(200);
    expect(await asked.text()).toContain(credentials.email);
  });

  it('gives every new user a profile row', async () => {
    const { auth, profiles } = createMemoryAuth();

    await auth.handler(post('/api/auth/sign-up/email', credentials));

    expect(profiles).toHaveLength(1);
  });

  it('tells of an account changed through better-auth, such as a new name', async () => {
    const { auth, changed, store } = createMemoryAuth();
    const signedUp = await auth.handler(post('/api/auth/sign-up/email', credentials));
    const cookie = signedUp.headers.getSetCookie()[0]?.split(';')[0] ?? '';

    const response = await auth.handler(
      post('/api/auth/update-user', { name: 'Renamed' }, { cookie, origin: BASE_URL }),
    );

    expect(response.status).toBe(200);
    expect(changed).toEqual([store.user[0]?.id]);
  });

  it('says a session has ended however it ended, so nothing it opened outlives it', async () => {
    const { auth, sessionsEnded } = createMemoryAuth();
    const signedUp = await auth.handler(post('/api/auth/sign-up/email', credentials));
    const cookie = signedUp.headers
      .getSetCookie()
      .map((one) => one.split(';')[0] ?? '')
      .join('; ');
    const signedIn = await auth.api.getSession({ headers: new Headers({ cookie }) });

    await auth.handler(post('/api/auth/revoke-sessions', {}, { cookie, origin: BASE_URL }));

    expect(sessionsEnded).toContain(signedIn?.session.id);
  });

  it('produces a recovery link when someone forgets their password', async () => {
    const { auth, resetLinks } = createMemoryAuth();
    await auth.handler(post('/api/auth/sign-up/email', credentials));

    const response = await auth.handler(
      post('/api/auth/request-password-reset', {
        email: credentials.email,
        redirectTo: `${BASE_URL}/reset`,
      }),
    );

    expect(response.status).toBe(200);
    expect(resetLinks[0]?.email).toBe(credentials.email);
    expect(resetLinks[0]?.url).toContain('reset-password');
    expect((resetLinks[0]?.url ?? '').length).toBeGreaterThan(BASE_URL.length + 20);
  });

  it('signs every session out once the password is reset from a recovery link', async () => {
    const { auth, resetLinks } = createMemoryAuth();
    const signedUp = await auth.handler(post('/api/auth/sign-up/email', credentials));
    const cookie = signedUp.headers
      .getSetCookie()
      .map((one) => one.split(';')[0] ?? '')
      .join('; ');

    await auth.handler(
      post('/api/auth/request-password-reset', {
        email: credentials.email,
        redirectTo: `${BASE_URL}/reset`,
      }),
    );

    const token = new URL(resetLinks[0]?.url ?? BASE_URL).pathname.split('/').at(-1) ?? '';
    const reset = await auth.handler(
      post('/api/auth/reset-password', { newPassword: 'a-new-long-password', token }),
    );
    const session = await auth.handler(
      new Request(`${BASE_URL}/api/auth/get-session`, { headers: { cookie, origin: BASE_URL } }),
    );

    expect(reset.status).toBe(200);
    expect(await session.json()).toBeNull();
  });

  it('does not reveal whether an address has an account', async () => {
    const { auth, resetLinks } = createMemoryAuth();

    const response = await auth.handler(
      post('/api/auth/request-password-reset', {
        email: 'nobody@valence.test',
        redirectTo: `${BASE_URL}/reset`,
      }),
    );

    expect(response.status).toBe(200);
    expect(resetLinks).toHaveLength(0);
  });

  it('exposes a jwks endpoint for native clients to verify tokens', async () => {
    const { auth } = createMemoryAuth();

    const response = await auth.handler(new Request(`${BASE_URL}/api/auth/jwks`));

    expect(response.status).toBe(200);
    expect(await response.json()).toHaveProperty('keys');
  });

  it('exposes the device authorization endpoint for keyboard-less clients', async () => {
    const { auth } = createMemoryAuth();

    const response = await auth.handler(post('/api/auth/device/code', { client_id: 'valence-tv' }));

    expect(response.status).toBe(200);

    const body = await response.json();

    expect(body).toHaveProperty('device_code');
    expect(body).toHaveProperty('user_code');
  });

  it('refuses to redirect to an untrusted origin', async () => {
    const { auth } = createProductionAuth({ TRUSTED_ORIGINS: 'http://localhost:8420' });

    const response = await auth.handler(
      post('/api/auth/sign-up/email', { ...credentials, callbackURL: 'http://evil.example/steal' }),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'INVALID_CALLBACK_URL' });
  });

  it('allows a redirect to an address this machine actually answers on', async () => {
    const [own] = ownAddresses();

    if (own === undefined) {
      return;
    }

    const { auth } = createProductionAuth({ TRUSTED_ORIGINS: 'http://localhost:8420' });

    const response = await auth.handler(
      post('/api/auth/sign-up/email', {
        ...credentials,
        callbackURL: `http://${own}:8420/library`,
      }),
    );

    expect(response.status).toBe(200);
  });

  it('allows a redirect to a configured trusted origin', async () => {
    const { auth } = createProductionAuth({
      TRUSTED_ORIGINS: 'http://localhost:8420,http://192.168.1.40:8420',
    });

    const response = await auth.handler(
      post('/api/auth/sign-up/email', {
        ...credentials,
        callbackURL: 'http://192.168.1.40:8420/library',
      }),
    );

    expect(response.status).toBe(200);
  });
});
