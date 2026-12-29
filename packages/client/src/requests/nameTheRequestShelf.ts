import { t } from '@ValenceI18n/t';
import type { RequestShelf } from '@ValenceClient/requests/shelfOfRequest';

/**
 * What a part of the requests list is called, by what its requests need next.
 *
 * @param shelf - The part of the list.
 * @returns Its heading.
 */
const nameTheRequestShelf = (shelf: RequestShelf): string => {
  switch (shelf) {
    case 'approve':
      return t('client.requests.nameTheStanding.waitingForApproval');
    case 'progress':
      return t('common.inProgress');
    case 'coming':
      return t('common.notOutYet');
    case 'wanted':
      return t('client.requests.titleStatusNames.missing');
    case 'here':
      return t('common.inTheLibrary');
    case 'refused':
      return t('common.refused');
  }
};

export { nameTheRequestShelf };
