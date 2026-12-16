import { render } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { ADotField } from './ADotField';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

describe('ADotField', () => {
  it('draws light dots on the dark theme, as far down as it is told', async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark');

    const drawn = await render(<ADotField high={300} fadesOver={120} />, { wrapper: CacheScope });
    const drawing = JSON.stringify(drawn.toJSON());

    expect(drawing).toContain('rgba(255, 255, 255, 0.22)');
    expect(drawing).toContain('"height":300');
  });

  it('draws dark dots on the light theme', async () => {
    jest.mocked(useColorScheme).mockReturnValue('light');

    const drawn = await render(<ADotField high={300} fadesOver={120} />, { wrapper: CacheScope });

    expect(JSON.stringify(drawn.toJSON())).toContain('rgba(0, 0, 0, 0.12)');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ADotField.displayName).toBe('ADotField');
  });
});
