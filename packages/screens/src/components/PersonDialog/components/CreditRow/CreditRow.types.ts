import type { PersonCredit } from '@ValenceContracts/schemas/CatalogueTitle';

type CreditRowProps = {
  credit: PersonCredit;
  onSelect?: (() => void) | undefined;
};

export type { CreditRowProps };
