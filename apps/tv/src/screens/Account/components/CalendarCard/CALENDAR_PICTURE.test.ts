import { CALENDAR_PICTURE } from '@ValenceTv/screens/Account/components/CalendarCard/CALENDAR_PICTURE';

describe('CALENDAR_PICTURE', () => {
  it('draws a calendar card’s picture wide, sixteen by nine', () => {
    expect(CALENDAR_PICTURE).toEqual({ width: 400, height: 225 });
    expect(CALENDAR_PICTURE.width / CALENDAR_PICTURE.height).toBeCloseTo(16 / 9);
  });
});
