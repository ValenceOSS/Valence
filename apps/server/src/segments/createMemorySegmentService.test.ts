import { describe, expect, it } from 'vitest';
import { createMemorySegmentService } from './createMemorySegmentService';

describe('createMemorySegmentService', () => {
  it('keeps every stretch, and lists the ones a player skips', async () => {
    const service = createMemorySegmentService();

    await service.replace('a', [
      { kind: 'intro', startSeconds: 30, endSeconds: 120, source: 'fingerprint' },
      { kind: 'intro', startSeconds: 25, endSeconds: 115, source: 'manual' },
    ]);

    await expect(service.held('a')).resolves.toHaveLength(2);
    await expect(service.list('a')).resolves.toEqual([
      { kind: 'intro', startSeconds: 25, endSeconds: 115, source: 'manual' },
    ]);
  });

  it('finds an item’s season, and a film alone', async () => {
    const service = createMemorySegmentService({}, {}, [['e1', 'e2']]);

    await expect(service.seasonOf('e2')).resolves.toEqual(['e1', 'e2']);
    await expect(service.seasonOf('film')).resolves.toEqual(['film']);
    await expect(service.chapters('film')).resolves.toEqual([]);
  });
});
