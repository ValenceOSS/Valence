import type { LinkState } from '@ValenceContracts/schemas/LinkedServer';
import { t } from '@ValenceI18n/t';

const LINK_STATE_NAMES: Readonly<Record<LinkState, string>> = {
  awaitingThem: t('common.linkState.awaitingThem'),
  awaitingUs: t('common.linkState.awaitingUs'),
  linked: t('common.linkState.linked'),
  refused: t('common.refused'),
  unlinkedByThem: t('common.linkState.unlinkedByThem'),
  unlinked: t('common.linkState.unlinked'),
};

export { LINK_STATE_NAMES };
