import { liftedSpot } from '@ValenceTv/layout/liftedSpot';

describe('liftedSpot', () => {
  it('grows a view from the middle of what grows around it', () => {
    expect(
      liftedSpot(
        { x: 100, y: 100, width: 100, height: 100 },
        { x: 0, y: 0, width: 400, height: 400 },
        2,
      ),
    ).toEqual({ x: 0, y: 0, width: 200, height: 200 });
  });

  it('grows a view at the very middle only in size', () => {
    expect(
      liftedSpot(
        { x: 150, y: 150, width: 100, height: 100 },
        { x: 0, y: 0, width: 400, height: 400 },
        1.5,
      ),
    ).toEqual({ x: 125, y: 125, width: 150, height: 150 });
  });

  it('leaves a view where it is when nothing grows', () => {
    const spot = { x: 30, y: 40, width: 50, height: 60 };

    expect(liftedSpot(spot, { x: 0, y: 0, width: 500, height: 500 }, 1)).toEqual(spot);
  });
});
