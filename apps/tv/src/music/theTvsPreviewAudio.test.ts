import type * as TheTvsPreviewAudio from '@ValenceTv/music/theTvsPreviewAudio';

const mockMade: object[] = [];

jest.mock('expo-audio', () => ({
  createAudioPlayer: () => {
    const made = {
      playing: false,
      replace: jest.fn(),
      addListener: () => ({ remove: () => undefined }),
    };

    mockMade.push(made);

    return made;
  },
  setAudioModeAsync: () => Promise.resolve(),
}));

const fresh = (): typeof TheTvsPreviewAudio => {
  jest.resetModules();
  mockMade.length = 0;

  return jest.requireActual<typeof TheTvsPreviewAudio>('@ValenceTv/music/theTvsPreviewAudio');
};

describe('theTvsPreviewAudio', () => {
  it('is a player of its own, made once', () => {
    const { theTvsPreviewAudio } = fresh();

    expect(theTvsPreviewAudio()).toBe(theTvsPreviewAudio());
    expect(mockMade).toHaveLength(1);
  });
});
