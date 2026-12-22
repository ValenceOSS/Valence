import { fireEvent, render } from '@testing-library/react-native';
import { fetchHouseholdRating } from '@ValenceClient/library/fetchRatings';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { TheStars } from './TheStars';

jest.mock('@ValenceClient/library/fetchRatings', () => ({
  ...jest.requireActual<object>('@ValenceClient/library/fetchRatings'),
  fetchHouseholdRating: jest.fn(),
}));

const mockRate = jest.fn();

jest.mock('@ValenceClient/library/useRate', () => ({
  useRate: () => mockRate,
}));

beforeEach(() => {
  mockRate.mockReset();
  installPlatform(aFakePlatform());
  jest.mocked(fetchHouseholdRating).mockResolvedValue({ average: 4.2, count: 3 });
});

describe('TheStars', () => {
  it('offers one to five stars', async () => {
    const drawn = await render(<TheStars subject={{ mediaId: 'arrival' }} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByRole('button', { name: '1 star' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: '5 stars' })).toBeTruthy();
  });

  it('heads your own stars and the household’s', async () => {
    const drawn = await render(<TheStars subject={{ mediaId: 'arrival' }} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText(say('screens.ratingPanel.household'))).toBeTruthy();
    expect(drawn.getByText(say('phone.theStars.personalRating'))).toBeTruthy();
  });

  it('draws no headings in a line beside another rating, still saying which stars are yours', async () => {
    const drawn = await render(<TheStars subject={{ mediaId: 'arrival' }} isInline />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText('4.2')).toBeTruthy();
    expect(drawn.queryByText(say('screens.ratingPanel.household'))).toBeNull();
    expect(drawn.queryByText(say('phone.theStars.personalRating'))).toBeNull();
    expect(drawn.getByLabelText(say('phone.theStars.personalRating'))).toBeTruthy();
    expect(drawn.getByRole('button', { name: sayCount('common.count.stars', 5) })).toBeTruthy();
  });

  it('is one control a screen reader turns up and down, saying the stars given', async () => {
    const drawn = await render(<TheStars subject={{ mediaId: 'arrival' }} isInline />, {
      wrapper: CacheScope,
    });
    const control = drawn.getByRole('adjustable', { name: say('phone.theStars.personalRating') });

    expect(control).toHaveAccessibilityValue({ text: say('phone.theStars.notRated') });

    await fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });

    expect(mockRate).toHaveBeenLastCalledWith({ mediaId: 'arrival' }, 1);

    await fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });

    expect(mockRate).toHaveBeenLastCalledWith({ mediaId: 'arrival' }, null);
  });
});
