import { z } from 'zod';
import type { HeldVersion } from './HeldVersion';

const API = 'https://api.appstoreconnect.apple.com/v1/';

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
  links: z.object({ next: z.string().nullish() }).optional(),
});

/**
 * Reads every App Store version Apple holds for an app on one platform, with where each stands,
 * page by page.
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
  const ask = async <Answer>(address: string, schema: z.ZodType<Answer>): Promise<Answer> => {
    if (!address.startsWith(API)) {
      throw new Error(`App Store Connect pointed away from itself, to ${address}`);
    }

    const response = await fetch(address, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      throw new Error(`App Store Connect answered ${String(response.status)} to ${address}`);
    }

    return schema.parse(await response.json());
  };

  const apps = await ask(
    `${API}apps?filter[bundleId]=${encodeURIComponent(bundleId)}&fields[apps]=bundleId`,
    AppsSchema,
  );
  const app = apps.data.at(0);

  if (app === undefined) {
    throw new Error(`App Store Connect holds no app called ${bundleId}`);
  }

  const held: HeldVersion[] = [];
  let address: string | null | undefined =
    `${API}apps/${app.id}/appStoreVersions?filter[platform]=${platform}&limit=200&fields[appStoreVersions]=versionString,appVersionState,appStoreState`;

  while (address !== null && address !== undefined) {
    const page: z.infer<typeof VersionsSchema> = await ask(address, VersionsSchema);

    held.push(
      ...page.data.map(({ attributes }) => ({
        version: attributes.versionString,
        state: attributes.appVersionState ?? attributes.appStoreState ?? 'UNKNOWN',
      })),
    );
    address = page.links?.next;
  }

  return held;
};

export { fetchHeldVersions };
