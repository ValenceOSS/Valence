import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsInTheForeground } from '@ValenceMobile/hooks/useIsInTheForeground';
import { useWhereTheClockIs } from '@ValenceMobile/hooks/useWhereTheClockIs';
import { theTopRow } from '@ValenceMobile/platform/theTopRow';
import { holdAWindowOf } from '@ValenceMobile/testing/holdAWindowOf';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: jest.fn() }));

jest.mock('@ValenceMobile/hooks/useIsInTheForeground', () => ({ useIsInTheForeground: jest.fn() }));

jest.mock('@ValenceMobile/platform/theTopRow', () => ({ theTopRow: jest.fn() }));

const A_FOLDING_PHONE = { top: 30, bottom: 20, left: 0, right: 0 };

beforeEach(() => {
  holdAWindowOf(669, 871);
  jest.mocked(useIsInTheForeground).mockReset().mockReturnValue(true);
  jest.mocked(useSafeAreaInsets).mockReset().mockReturnValue(A_FOLDING_PHONE);
  jest.mocked(theTopRow).mockReset().mockResolvedValue({ hasAHinge: true, cameras: [] });
});

afterEach(() => {
  jest.restoreAllMocks();
});

/**
 * Where the clock is once the phone has said what is along its top.
 *
 * @returns How far in from the right the status reaches, as the hook says it.
 */
const theClockOnceAsked = async () => {
  const { result } = await renderHook(() => useWhereTheClockIs());

  await waitFor(() => {
    expect(theTopRow).toHaveBeenCalled();
  });
  await act(async () => {
    await Promise.resolve();
  });

  return result.current;
};

describe('useWhereTheClockIs', () => {
  it('says nothing on a phone that does not fold, which keeps its clock at the left', async () => {
    jest.mocked(theTopRow).mockResolvedValue({ hasAHinge: false, cameras: [] });

    expect(await theClockOnceAsked()).toBeNull();
  });

  it('says nothing on a folding phone held so it shows no status along the top', async () => {
    jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 0, bottom: 20, left: 0, right: 84 });

    expect(await theClockOnceAsked()).toBeNull();
  });

  it('takes the clock to reach as far as it usually does where nothing is set aside', async () => {
    expect(await theClockOnceAsked()).toBe(140);
  });

  it('believes the corner the phone sets aside at the right of the row', async () => {
    jest.mocked(theTopRow).mockResolvedValue({
      hasAHinge: true,
      cameras: [{ x: 560, y: 0, width: 109, height: 40 }],
    });

    expect(await theClockOnceAsked()).toBe(109);
  });

  it('finds the clock at the right of an open iPhone Duo, whose camera is further down', async () => {
    holdAWindowOf(669, 951);
    jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 82, bottom: 34, left: 0, right: 0 });
    jest.mocked(theTopRow).mockResolvedValue({
      hasAHinge: true,
      cameras: [
        { x: 21, y: 215.67, width: 37, height: 58 },
        { x: 525, y: 0, width: 144, height: 82 },
      ],
    });

    expect(await theClockOnceAsked()).toBe(144);
  });

  it('says nothing where the phone sets aside something at the left of the row', async () => {
    jest.mocked(theTopRow).mockResolvedValue({
      hasAHinge: true,
      cameras: [{ x: 0, y: 0, width: 120, height: 40 }],
    });

    expect(await theClockOnceAsked()).toBeNull();
  });

  it('stays put on a phone with an island that says it has a hinge once reopened', async () => {
    const cameras = [
      { x: 0, y: 0, width: 440, height: 62 },
      { x: 146, y: 0, width: 148, height: 62 },
    ];

    holdAWindowOf(440, 956);
    jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 62, bottom: 34, left: 0, right: 0 });
    jest.mocked(theTopRow).mockResolvedValue({ hasAHinge: false, cameras });

    const { result, rerender } = await renderHook(() => useWhereTheClockIs());

    await waitFor(() => {
      expect(theTopRow).toHaveBeenCalledTimes(1);
    });

    jest.mocked(theTopRow).mockResolvedValue({ hasAHinge: true, cameras });
    jest.mocked(useIsInTheForeground).mockReturnValue(false);
    await rerender({});
    jest.mocked(useIsInTheForeground).mockReturnValue(true);
    await rerender({});

    await waitFor(() => {
      expect(theTopRow).toHaveBeenCalledTimes(2);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current).toBeNull();
  });

  it('pays no heed to a camera set aside on its own, below the top of the row', async () => {
    jest.mocked(theTopRow).mockResolvedValue({
      hasAHinge: true,
      cameras: [{ x: 600, y: 8, width: 20, height: 20 }],
    });

    expect(await theClockOnceAsked()).toBe(140);
  });
});
