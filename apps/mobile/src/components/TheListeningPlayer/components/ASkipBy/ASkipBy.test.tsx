import { RotateCcw, RotateCw } from '@keyline-icons/react-native';
import { render } from '@testing-library/react-native';
import { theGlyphsDrawn } from '@ValenceMobile/testing/theGlyphsDrawn';
import { ASkipBy } from './ASkipBy';

describe('ASkipBy', () => {
  it('writes how many seconds it skips', async () => {
    const drawn = await render(<ASkipBy seconds={30} isBack={false} />);

    expect(drawn.getByText('30')).toBeTruthy();
  });

  it('turns its arrow back where it skips back, and on where it skips on', async () => {
    const back = await theGlyphsDrawn(<RotateCcw />);
    const on = await theGlyphsDrawn(<RotateCw />);

    expect(back).not.toEqual(on);
    expect(await theGlyphsDrawn(<ASkipBy seconds={15} isBack />)).toEqual(back);
    expect(await theGlyphsDrawn(<ASkipBy seconds={30} isBack={false} />)).toEqual(on);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ASkipBy.displayName).toBe('ASkipBy');
  });
});
