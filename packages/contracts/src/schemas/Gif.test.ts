import { describe, expect, it } from 'vitest';
import { GifCategoriesSchema, GifPageSchema, GifSearchSchema } from './Gif';

const URL = 'https://static.example.com/a.gif';

describe('GIFs to choose a picture from', () => {
  it('carries a still, a moving preview and the full picture for each', () => {
    const page = GifPageSchema.parse({
      gifs: [
        { id: 'wave', title: 'Waving', still: URL, moving: URL, picture: URL, width: 2, height: 2 },
      ],
      hasMore: true,
    });

    expect(page.gifs[0]?.picture).toBe(URL);
  });

  it('says when GIFs are off, with nothing to browse', () => {
    expect(GifCategoriesSchema.parse({ isOn: false, categories: [] }).isOn).toBe(false);
  });

  it('starts a search on its first page with nothing typed', () => {
    expect(GifSearchSchema.parse({})).toEqual({ q: '', page: 1 });
  });

  it('reads the page from the address as a number, refusing one far past the end', () => {
    expect(GifSearchSchema.parse({ q: ' hi ', page: '3' })).toEqual({ q: 'hi', page: 3 });
    expect(() => GifSearchSchema.parse({ page: '400' })).toThrow();
  });
});
