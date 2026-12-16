import { render } from '@testing-library/react-native';
import { AMoodBackground } from '@ValenceMobile/components/AMoodBackground/AMoodBackground';
import { ADotField } from '@ValenceMobile/components/ADotField/ADotField';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { AWayInLights } from './AWayInLights';

jest.mock('@ValenceMobile/components/AMoodBackground/AMoodBackground', () => ({
  AMoodBackground: jest.fn(() => null),
}));
jest.mock('@ValenceMobile/components/ADotField/ADotField', () => ({
  ADotField: jest.fn(() => null),
}));

const drawn = () => jest.mocked(AMoodBackground).mock.calls.at(-1)?.[0];

beforeEach(() => {
  jest.mocked(AMoodBackground).mockClear();
  jest.mocked(ADotField).mockClear();
});

describe('AWayInLights', () => {
  it('lights the house colours while nobody is picked', async () => {
    await render(<AWayInLights profile={null} />);

    expect(drawn()).toEqual({ lights: [] });
  });

  it('lights the colour of whoever is picked, whatever their picture', async () => {
    await render(
      <AWayInLights
        profile={aProfile({
          colour: '#33aa55',
          avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
        })}
      />,
    );

    expect(drawn()).toEqual({ lights: ['#33aa55'] });
  });

  it('lays fine dots over the lights, fading as they go down the screen', async () => {
    await render(<AWayInLights profile={null} />);

    const dots = jest.mocked(ADotField).mock.calls.at(-1)?.[0];

    expect(dots?.high).toBeGreaterThan(0);
    expect(dots?.fadesOver).toBeLessThan(dots?.high ?? 0);
  });
});
