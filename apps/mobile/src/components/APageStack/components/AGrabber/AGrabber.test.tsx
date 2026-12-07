import { render } from '@testing-library/react-native';
import { AGrabber } from './AGrabber';

describe('AGrabber', () => {
  it('draws a pill that takes no touches, so the card beneath can still be dragged', async () => {
    const drawn = await render(<AGrabber />);
    const pill = drawn.toJSON();

    expect(pill).not.toBeNull();
    expect(pill !== null && !Array.isArray(pill) ? pill.props.pointerEvents : null).toBe('none');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AGrabber.displayName).toBe('AGrabber');
  });
});
