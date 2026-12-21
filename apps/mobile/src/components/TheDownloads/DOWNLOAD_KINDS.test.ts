import { DOWNLOAD_KINDS } from './DOWNLOAD_KINDS';

describe('DOWNLOAD_KINDS', () => {
  it('lists films, then programmes, music and audiobooks', () => {
    expect(DOWNLOAD_KINDS).toEqual(['films', 'shows', 'music', 'audiobooks']);
  });
});
