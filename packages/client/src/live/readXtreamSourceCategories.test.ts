import { describe, expect, it, vi } from 'vitest';
import { readXtreamSourceCategories } from '@ValenceClient/live/readXtreamSourceCategories';
import { XtreamCategoriesSchema } from '@ValenceContracts/schemas/LiveTv';

const sendToLiveTv = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/sendToLiveTv', () => ({ sendToLiveTv }));

describe('readXtreamSourceCategories', () => {
  it('asks for the categories of the source it names', async () => {
    sendToLiveTv.mockResolvedValue({ value: null, refusal: null });

    await readXtreamSourceCategories('a source/1');

    expect(sendToLiveTv).toHaveBeenCalledWith(
      '/sources/a%20source%2F1/categories',
      'GET',
      XtreamCategoriesSchema,
    );
  });
});
