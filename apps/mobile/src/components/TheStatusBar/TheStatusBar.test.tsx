import { render } from '@testing-library/react-native';
import { useTheme } from '@ValenceClient/shell/useTheme';
import { TheStatusBar } from './TheStatusBar';

const drawnStyles: string[] = [];

jest.mock('expo-status-bar', () => ({
  StatusBar: ({ style }: { style: string }) => {
    drawnStyles.push(style);

    return null;
  },
}));

jest.mock('@ValenceClient/shell/useTheme', () => ({ useTheme: jest.fn() }));

describe('TheStatusBar', () => {
  beforeEach(() => {
    drawnStyles.length = 0;
  });

  it('draws dark over a page chosen light', async () => {
    jest.mocked(useTheme).mockReturnValue({ theme: 'light', choose: jest.fn() });

    await render(<TheStatusBar />);

    expect(drawnStyles.at(-1)).toBe('dark');
  });

  it('draws light over a page chosen dark', async () => {
    jest.mocked(useTheme).mockReturnValue({ theme: 'dark', choose: jest.fn() });

    await render(<TheStatusBar />);

    expect(drawnStyles.at(-1)).toBe('light');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheStatusBar.displayName).toBe('TheStatusBar');
  });
});
