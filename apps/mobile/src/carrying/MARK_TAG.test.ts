import { faceTag } from '@ValenceMobile/carrying/faceTag';
import { MARK_TAG } from './MARK_TAG';

describe('MARK_TAG', () => {
  it('carries Valence’s mark under a name no face can take', () => {
    expect(MARK_TAG).toBe('mark');
    expect(faceTag('mark')).not.toBe(MARK_TAG);
  });
});
