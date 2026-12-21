import { THE_CARRIED } from './THE_CARRIED';

describe('THE_CARRIED', () => {
  it('keeps one track of everything carried in the app, starting with nothing', () => {
    expect(THE_CARRIED.now().holders.size).toBe(0);
    expect(THE_CARRIED.now().flights.size).toBe(0);
    expect(THE_CARRIED.now().places.size).toBe(0);
  });

  it('names every place on screen apart, wherever it is drawn', () => {
    const one = THE_CARRIED.nameAPlace();

    expect(THE_CARRIED.nameAPlace()).toBe(one + 1);
  });
});
