import { AsyncLocalStorage } from 'node:async_hooks';
import type { FilingProgress } from '@ValenceContracts/schemas/DownloadQueue';

const placing = new AsyncLocalStorage<(progress: FilingProgress) => void>();

export { placing };
