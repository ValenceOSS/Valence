import { t } from '@ValenceI18n/t';

/**
 * What somebody can do about an empty screen, said the same way on every client: an admin is told
 * what to do, anybody else who to ask.
 *
 * @param missing - What is empty: there are no libraries at all, every library is empty, or the one
 *   being looked at is.
 * @param canManage - Whether whoever is looking can change the libraries themselves.
 * @returns The line to put under the title.
 */
const howToFillIt = (
  missing: 'noLibraries' | 'everyLibrary' | 'oneLibrary',
  canManage: boolean,
): string => {
  if (missing === 'noLibraries') {
    return canManage ? t('common.addOneToGetStarted') : t('common.askTheServerAdminToAdd');
  }

  if (missing === 'everyLibrary') {
    return canManage
      ? t('client.library.howToFillIt.scanYourLibrariesOrAddFiles')
      : t('client.library.howToFillIt.askTheServerAdminToScan');
  }

  return canManage ? t('common.scanItOrAddFilesTo') : t('common.askTheServerAdminToScan');
};

export { howToFillIt };
