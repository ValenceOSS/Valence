import { thePhonesPreviewAudio } from '@ValenceMobile/music/thePhonesPreviewAudio';
import { aFakeSpeaker } from '@ValenceMobile/testing/aFakeSpeaker';

describe('thePhonesPreviewAudio', () => {
  it('plays through a speaker of its own', async () => {
    const { speaker } = aFakeSpeaker();
    const audio = thePhonesPreviewAudio(speaker);

    await audio.play();

    expect(speaker.play).toHaveBeenCalledWith('preview');
  });

  it('refuses in a build that cannot play', () => {
    expect(() => thePhonesPreviewAudio(null)).toThrow(
      'This build of Valence cannot play previews.',
    );
  });
});
