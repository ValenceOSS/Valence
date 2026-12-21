import { faceTag } from './faceTag';

describe('faceTag', () => {
  it('carries a profile’s face under the same name wherever it is drawn', () => {
    expect(faceTag('profile-1')).toBe('face:profile-1');
    expect(faceTag('profile-1')).toBe(faceTag('profile-1'));
  });

  it('tells one profile’s face from another’s', () => {
    expect(faceTag('profile-1')).not.toBe(faceTag('profile-2'));
  });
});
