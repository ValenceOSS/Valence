import { REQUEST_POSTER } from '@ValenceTv/components/RequestCard/REQUEST_POSTER';

describe('REQUEST_POSTER', () => {
  it('draws a request’s poster in the poster’s own two by three', () => {
    expect(REQUEST_POSTER).toEqual({ width: 180, height: 270 });
    expect(REQUEST_POSTER.width / REQUEST_POSTER.height).toBeCloseTo(2 / 3);
  });
});
