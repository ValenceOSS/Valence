import { useAccountPanels } from '@ValenceMobile/components/TheAccount/useAccountPanels';
import { accountPageDetail } from '@ValenceClient/accounts/accountPageDetail';
import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { say } from '@ValenceI18n/say';
import type { StringKey } from '@ValenceI18n/StringKey';

const PAGE_TITLES = new Map<string, StringKey>([
  ['downloads', 'common.downloads'],
  ['profiles', 'common.profiles'],
  ['requests', 'common.requests'],
  ['inbox', 'common.notifications'],
]);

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
  const [kind, profileId, part] = panel.split(':');

  if (kind === 'profile') {
    const name =
      household.data?.profiles.find((one) => one.id === profileId)?.name ?? say('common.profile');
    const page = part === undefined ? undefined : PROFILE_PAGES.get(part);

    return page === undefined
      ? { title: name, detail: accountPageDetail(panel) }
      : { title: say(page.title), detail: say(page.detail, { name }) };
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
