import type { FederationOutcome } from '@ValenceContracts/schemas/LinkSharing';
import { t } from '@ValenceI18n/t';

const FEDERATION_OUTCOME_NAMES: Readonly<Record<FederationOutcome, string>> = {
  allowed: t('common.allowed'),
  notShared: t('common.federationOutcome.notShared'),
  aboveTheAge: t('common.federationOutcome.aboveTheAge'),
  blocked: t('common.blocked'),
  tooMany: t('common.federationOutcome.tooMany'),
};

export { FEDERATION_OUTCOME_NAMES };
