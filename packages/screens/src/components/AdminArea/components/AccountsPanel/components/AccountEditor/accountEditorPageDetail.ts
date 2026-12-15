import { say } from '@ValenceI18n/say';

/**
 * What one page of somebody else's account holds, said under its name.
 *
 * @param page - The page.
 * @returns What it holds, or nothing for a page it does not know.
 */
const accountEditorPageDetail = (page: string): string | null => {
  switch (page) {
    case 'profile':
      return say('screens.adminArea.accountEditor.profileDetail');
    case 'profiles':
      return say('screens.adminArea.accountEditor.profilesDetail');
    case 'signIn':
      return say('screens.adminArea.accountEditor.securityDetail');
    case 'devices':
      return say('screens.adminArea.accountEditor.devicesDetail');
    case 'libraries':
      return say('screens.adminArea.accountEditor.librariesDetail');
    case 'roles':
      return say('screens.adminArea.accountEditor.rolesDetail');
    case 'streaming':
      return say('screens.adminArea.accountEditor.streamingDetail');
    default:
      return null;
  }
};

export { accountEditorPageDetail };
