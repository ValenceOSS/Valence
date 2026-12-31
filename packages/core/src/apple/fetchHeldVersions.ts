import { z } from "zod";
import type { HeldVersion } from "@ValenceCore/apple/HeldVersion";

const API = "https://api.appstoreconnect.apple.com/v1/";

const AppsSchema = z.object({ data: z.array(z.object({ id: z.string() })) });

const NextSchema = z.object({ next: z.string().nullish() }).optional();

const StoreVersionsSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        versionString: z.string(),
        appVersionState: z.string().nullish(),
        appStoreState: z.string().nullish(),
      }),
    }),
  ),
  links: NextSchema,
});

const TrainsSchema = z.object({
  data: z.array(z.object({ attributes: z.object({ version: z.string() }) })),
  links: NextSchema,
});

/**
 * Reads every version Apple holds for an app on one platform: its App Store versions, with where
 * each stands, and its TestFlight trains, page by page.
 *
 * @param token - A token from appStoreConnectToken.
 * @param bundleId - The app's bundle identifier.
 * @param platform - Which of the app's platforms: IOS or TV_OS.
 * @returns The versions, in no particular order, a TestFlight train standing as TESTFLIGHT_TRAIN.
 */
const fetchHeldVersions = async (
  token: string,
  bundleId: string,
  platform: "IOS" | "TV_OS",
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

  const everyPage = async <
    Page extends { links?: { next?: string | null | undefined } | undefined },
  >(
    first: string,
    schema: z.ZodType<Page>,
    read: (page: Page) => HeldVersion[],
  ): Promise<HeldVersion[]> => {
    const held: HeldVersion[] = [];
    let address: string | null | undefined = first;

    while (address !== null && address !== undefined) {
      const page: Page = await ask(address, schema);

      held.push(...read(page));
      address = page.links?.next;
    }

    return held;
  };

  const apps = await ask(
    `${API}apps?filter[bundleId]=${encodeURIComponent(bundleId)}&fields[apps]=bundleId`,
    AppsSchema,
  );
  const app = apps.data.at(0);

  if (app === undefined) {
    throw new Error(`App Store Connect holds no app called ${bundleId}`);
  }

  const store = await everyPage(
    `${API}apps/${app.id}/appStoreVersions?filter[platform]=${platform}&limit=200&fields[appStoreVersions]=versionString,appVersionState,appStoreState`,
    StoreVersionsSchema,
    (page) =>
      page.data.map(({ attributes }) => ({
        version: attributes.versionString,
        state: attributes.appVersionState ?? attributes.appStoreState ?? "UNKNOWN",
      })),
  );
  const trains = await everyPage(
    `${API}preReleaseVersions?filter[app]=${app.id}&filter[platform]=${platform}&limit=200&fields[preReleaseVersions]=version`,
    TrainsSchema,
    (page) =>
      page.data.map(({ attributes }) => ({
        version: attributes.version,
        state: "TESTFLIGHT_TRAIN",
      })),
  );

  return [...store, ...trains];
};

export { fetchHeldVersions };
