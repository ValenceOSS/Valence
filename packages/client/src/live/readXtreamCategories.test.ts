import { describe, expect, it, vi } from 'vitest';
import { readXtreamCategories } from '@ValenceClient/live/readXtreamCategories';
import { XtreamCategoriesSchema } from '@ValenceContracts/schemas/LiveTv';

const sendToLiveTv = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/sendToLiveTv', () => ({ sendToLiveTv }));

describe('readXtreamCategories', () => {
  it('sends the login to be signed in with', async () => {
    sendToLiveTv.mockResolvedValue({ value: null, refusal: null });

    const login = { address: 'http://line.example.com', username: 'someone', password: 'secret' };

    await readXtreamCategories(login);

    expect(sendToLiveTv).toHaveBeenCalledWith(
      '/xtream/categories',
      'POST',
      XtreamCategoriesSchema,
      login,
    );
  });
});
