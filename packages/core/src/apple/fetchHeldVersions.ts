import { z } from 'zod';
import type { HeldVersion } from './HeldVersion';

const API = 'https://api.appstoreconnect.apple.com/v1';

const AppsSchema = z.object({ data: z.array(z.object({ id: z.string() })) });

const VersionsSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        versionString: z.string(),
        appVersionState: z.string().nullish(),
        appStoreState: z.string().nullish(),
      }),
    }),
  ),
});

/**
 * Reads every App Store version Apple holds for an app on one platform, with where each stands.
 *
 * @param token - A token from appStoreConnectToken.
 * @param bundleId - The app's bundle identifier.
 * @param platform - Which of the app's platforms: IOS or TV_OS.
 * @returns The versions, in no particular order.
 */
const fetchHeldVersions = async (
  token: string,
  bundleId: string,
  platform: 'IOS' | 'TV_OS',
): Promise<HeldVersion[]> => {
  const ask = async <Answer>(path: string, schema: z.ZodType<Answer>): Promise<Answer> => {
    const response = await fetch(`${API}${path}`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      throw new Error(`App Store Connect answered ${String(response.status)} to ${path}`);
    }

    return schema.parse(await response.json());
  };

  const apps = await ask(
    `/apps?filter[bundleId]=${encodeURIComponent(bundleId)}&fields[apps]=bundleId`,
    AppsSchema,
  );
  const app = apps.data.at(0);

  if (app === undefined) {
    throw new Error(`App Store Connect holds no app called ${bundleId}`);
  }

  const versions = await ask(
    `/apps/${app.id}/appStoreVersions?filter[platform]=${platform}&limit=200&fields[appStoreVersions]=versionString,appVersionState,appStoreState`,
    VersionsSchema,
  );

  return versions.data.map(({ attributes }) => ({
    version: attributes.versionString,
    state: attributes.appVersionState ?? attributes.appStoreState ?? 'UNKNOWN',
  }));
};

export { fetchHeldVersions };
