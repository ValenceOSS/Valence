import { isPictureHeld } from '@ValenceMobile/platform/isPictureHeld';

const mockCachePath = jest.fn<Promise<string | null>, [string]>();

jest.mock('expo-image', () => ({
  Image: { getCachePathAsync: (key: string) => mockCachePath(key) },
}));

describe('isPictureHeld', () => {
  it('says whether a picture is kept on the device already', async () => {
    mockCachePath.mockResolvedValueOnce('/cache/a.jpg');

    await expect(isPictureHeld('https://valence.test/a')).resolves.toBe(true);
    expect(mockCachePath).toHaveBeenCalledWith('https://valence.test/a');

    mockCachePath.mockResolvedValueOnce(null);

    await expect(isPictureHeld('https://valence.test/b')).resolves.toBe(false);
  });
});
