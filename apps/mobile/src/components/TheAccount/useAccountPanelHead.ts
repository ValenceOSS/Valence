import { useAccountPanels } from '@ValenceMobile/components/TheAccount/useAccountPanels';
import { accountPageDetail } from '@ValenceClient/accounts/accountPageDetail';
import { say } from '@ValenceI18n/say';

/**
 * What one part of the account is called, and the quieter line about it where it has one.
 *
 * @param panel - Which part, by its panel id.
 * @returns Its name, and the line about it or nothing.
 */
const useAccountPanelHead = (panel: string): { title: string; detail: string | null } => {
  const panels = useAccountPanels();
  const title =
    panel === 'downloads'
      ? say('common.downloads')
      : panel === 'requests'
        ? say('common.requests')
        : panel === 'inbox'
          ? say('common.notifications')
          : (panels.find((one) => one.id === panel)?.label ?? say('common.account'));
  const detail = accountPageDetail(panel);

  return { title, detail };
};

export { useAccountPanelHead };
