import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { appearanceQueries } from '@ValenceClient/query/appearanceQueries';
import { AppearanceSchema } from '@ValenceContracts/schemas/Roundness';
import { useKeyboardIsUp } from '@ValenceMobile/hooks/useKeyboardIsUp';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { AMarkAtTheTop } from './AMarkAtTheTop';

jest.mock('@ValenceMobile/hooks/useKeyboardIsUp', () => ({
  useKeyboardIsUp: jest.fn(() => false),
}));

/**
 * Draws the mark at the top for a server with no brand of its own.
 *
 * @returns What was drawn.
 */
const drawTheMarkAtTheTop = () => {
  const answers = new QueryClient();

  answers.setQueryData(
    appearanceQueries.key,
    AppearanceSchema.parse({ brand: { name: null, logo: null } }),
  );

  return render(
    <QueryClientProvider client={answers}>
      <AMarkAtTheTop />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  jest.mocked(useKeyboardIsUp).mockReturnValue(false);
});

describe('AMarkAtTheTop', () => {
  it('draws Valence’s mark at the top, the same way below the clock on every step', async () => {
    const drawn = await drawTheMarkAtTheTop();

    expect(drawn.getByLabelText('Valence')).toBeTruthy();
    expect(theDrawnRoot()).toHaveStyle({ position: 'absolute', top: 79, opacity: 1 });
  });

  it('lets touches through to the step beneath', async () => {
    await drawTheMarkAtTheTop();

    expect(theDrawnRoot()).toHaveProp('pointerEvents', 'none');
  });

  it('stays in sight for a keyboard it arrives to, which is the last screen’s on its way down', async () => {
    jest.mocked(useKeyboardIsUp).mockReturnValue(true);

    await drawTheMarkAtTheTop();

    expect(theDrawnRoot()).toHaveStyle({ opacity: 1 });
  });
});
