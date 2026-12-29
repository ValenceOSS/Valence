import { t } from '@ValenceI18n/t';

/**
 * What one page of somebody else's account holds, said under its name.
 *
 * @param page - The page.
 * @returns What it holds, or nothing for a page it does not know.
 */
const accountEditorPageDetail = (page: string): string | null => {
  switch (page) {
    case 'profile':
      return t('screens.adminArea.accountEditor.profileDetail');
    case 'profiles':
      return t('screens.adminArea.accountEditor.profilesDetail');
    case 'signIn':
      return t('screens.adminArea.accountEditor.securityDetail');
    case 'devices':
      return t('screens.adminArea.accountEditor.devicesDetail');
    case 'libraries':
      return t('screens.adminArea.accountEditor.librariesDetail');
    case 'roles':
      return t('screens.adminArea.accountEditor.rolesDetail');
    case 'streaming':
      return t('screens.adminArea.accountEditor.streamingDetail');
    default:
      return null;
  }
};

export { accountEditorPageDetail };
