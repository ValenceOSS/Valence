import type { TitleStatus } from '@ValenceContracts/schemas/AdminCatalogue';

type TitlePart = TitleStatus | 'waiting' | 'searching' | 'absent';

export type { TitlePart };
