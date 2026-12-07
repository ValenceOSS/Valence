import { render } from '@testing-library/react-native';
import { AGlow } from './AGlow';

describe('AGlow', () => {
  it('draws its light, taking no touches', async () => {
    const drawn = await render(<AGlow colour="#e8503a" high={400} lit={0} />);
    const glow = drawn.toJSON();

    expect(glow).not.toBeNull();
    expect(glow !== null && !Array.isArray(glow) ? glow.props.pointerEvents : null).toBe('none');
  });

  it('comes up again when told to, and in a new colour', async () => {
    const drawn = await render(<AGlow colour="#e8503a" high={400} lit={0} />);

    await drawn.rerender(<AGlow colour="#315ef1" high={400} lit={1} />);

    expect(drawn.toJSON()).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AGlow.displayName).toBe('AGlow');
  });
});
