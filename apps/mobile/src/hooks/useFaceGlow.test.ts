import { renderHook } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { usePictureLights } from '@ValenceMobile/hooks/usePictureLights';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { useFaceGlow } from './useFaceGlow';

jest.mock('@ValenceMobile/hooks/usePictureLights', () => ({ usePictureLights: jest.fn() }));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(usePictureLights).mockReturnValue([]);
});

describe('useFaceGlow', () => {
  it('glows nothing for nobody', async () => {
    const { result } = await renderHook(() => useFaceGlow(null));

    expect(result.current).toBeNull();
  });

  it('glows the most vivid colour in their picture', async () => {
    jest.mocked(usePictureLights).mockReturnValue([
      { colour: '#808080', at: '50% 50%' },
      { colour: '#00ff00', at: '20% 20%' },
    ]);

    const { result } = await renderHook(() => useFaceGlow(aProfile()));

    expect(result.current).toBe('#00ff00');
  });

  it('glows their own colour where the picture is too nearly grey', async () => {
    jest.mocked(usePictureLights).mockReturnValue([{ colour: '#808080', at: '50% 50%' }]);

    const { result } = await renderHook(() => useFaceGlow(aProfile({ colour: '#e8503a' })));

    expect(result.current).toBe('#e8503a');
  });
});
