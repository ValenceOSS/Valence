import { useAccountPanels } from '@ValenceMobile/components/TheAccount/useAccountPanels';
import { accountPageDetail } from '@ValenceClient/accounts/accountPageDetail';
import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { say } from '@ValenceI18n/say';
import type { StringKey } from '@ValenceI18n/StringKey';
import { downloadQueries } from '@ValenceClient/query/downloadQueries';
import { useHeldFiles } from '@ValenceClient/downloads/useHeldFiles';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { fetchDevices } from '@ValenceClient/account/fetchDevices';
import { namesOfSignedInDevice } from '@ValenceClient/account/namesOfSignedInDevice';
import { DEVICES } from '@ValenceMobile/components/TheAccount/DEVICES';
import { LIBRARY_KIND_NAMES } from '@ValenceClient/library/LIBRARY_KIND_NAMES';
import { LibraryKindSchema } from '@ValenceContracts/schemas/Library';

const SHOW_PAGE = 'downloads:shows:';

const PAGE_TITLES = new Map<string, StringKey>([
  ['downloads', 'common.downloads'],
  ['downloads:films', 'common.films'],
  ['downloads:shows', 'common.shows'],
  ['downloads:music', 'common.music'],
  ['downloads:audiobooks', 'screens.adminArea.cataloguePanel.audiobooks'],
  ['profiles', 'common.profiles'],
  ['requests', 'common.requests'],
  ['inbox', 'common.notifications'],
  ['security:twoFactor', 'common.twoStepSignIn'],
  ['security:passkeys', 'common.passkeys'],
  ['security:apiKeys', 'screens.accountArea.aPIKeys'],
  ['devices:television', 'common.signInATelevision'],
]);

const APP_PASSWORDS_PAGE = 'security:appPasswords:';

const PROFILE_PAGES = new Map<string, { title: StringKey; detail: StringKey }>([
  [
    'controls',
    {
      title: 'screens.householdProfiles.parentalControls',
      detail: 'screens.householdProfiles.whatNameMayWatchAndDo',
    },
  ],
  [
    'screenTime',
    {
      title: 'screens.householdProfiles.screenTime',
      detail: 'screens.householdProfiles.dailyLimitsAndBedtimeForName',
    },
  ],
  [
    'blocked',
    {
      title: 'phone.theAccount.parentalControls.blockedTitles',
      detail: 'phone.theAccount.parentalControls.keptFromNameWhatever',
    },
  ],
  [
    'allowed',
    {
      title: 'phone.theAccount.parentalControls.allowedTitles',
      detail: 'phone.theAccount.parentalControls.letPastNamesAgeLimits',
    },
  ],
]);

/**
 * What one part of the account is called, and the quieter line about it where it has one.
 *
 * @param panel - Which part, by its panel id.
 * @returns Its name, and the line about it or nothing.
 */
const useAccountPanelHead = (panel: string): { title: string; detail: string | null } => {
  const panels = useAccountPanels();
  const household = useQuery({ ...profileQueries.list(), enabled: panel.startsWith('profile') });
  const showKey = panel.startsWith(SHOW_PAGE) ? panel.slice(SHOW_PAGE.length) : null;
  const downloads = useQuery({ ...downloadQueries.all(), enabled: showKey !== null });
  const held = useHeldFiles();
  const appPluginId = panel.startsWith(APP_PASSWORDS_PAGE)
    ? panel.slice(APP_PASSWORDS_PAGE.length)
    : null;
  const contributions = useQuery({
    ...pluginQueries.contributions(),
    enabled: appPluginId !== null,
  });
  const [kind, profileId, part] = panel.split(':');
  const deviceId = kind === 'devices' && profileId !== 'television' ? (profileId ?? null) : null;
  const devices = useQuery({
    queryKey: DEVICES,
    queryFn: fetchDevices,
    enabled: deviceId !== null,
  });

  if (kind === 'profile') {
    const name =
      household.data?.profiles.find((one) => one.id === profileId)?.name ?? say('common.profile');
    const page = part === undefined ? undefined : PROFILE_PAGES.get(part);

    return page === undefined
      ? { title: name, detail: accountPageDetail(panel) }
      : { title: say(page.title), detail: say(page.detail, { name }) };
  }

  const hiddenKind = kind === 'hidden' ? LibraryKindSchema.safeParse(profileId) : null;

  if (hiddenKind?.success === true) {
    return { title: LIBRARY_KIND_NAMES[hiddenKind.data], detail: null };
  }

  if (deviceId !== null) {
    const device = devices.data?.find((one) => one.id === deviceId);

    if (device !== undefined) {
      const { device: named, client } = namesOfSignedInDevice(device);

      return { title: named, detail: client };
    }

    return { title: say('common.devices'), detail: null };
  }

  if (appPluginId !== null) {
    return {
      title:
        contributions.data?.apps.find((app) => app.pluginId === appPluginId)?.pluginName ??
        say('screens.appPasswordsPanel.appPasswords'),
      detail: say('screens.appPasswordsPanel.appPasswords'),
    };
  }

  if (showKey !== null) {
    const show = [...held, ...(downloads.data ?? [])].find(
      (one) => one.seriesId === showKey || one.seriesTitle === showKey,
    );

    return { title: show?.seriesTitle ?? say('common.shows'), detail: accountPageDetail(panel) };
  }

  const fixed = PAGE_TITLES.get(panel);

  return {
    title:
      fixed === undefined
        ? (panels.find((one) => one.id === panel)?.label ?? say('common.account'))
        : say(fixed),
    detail: accountPageDetail(panel),
  };
};

export { useAccountPanelHead };
