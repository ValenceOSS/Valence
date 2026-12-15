import { render } from '@testing-library/react-native';
import { CornerPill } from '@ValenceTv/components/CornerPill/CornerPill';
import { tokens } from '@ValenceTv/theme/tokens';

describe('CornerPill', () => {
  it('says its word, and is read out as it where nothing says what it means', async () => {
    const drawn = await render(<CornerPill word="3" />);

    expect(drawn.getByText('3')).toBeOnTheScreen();
    expect(drawn.getByLabelText('3')).toBeOnTheScreen();
  });

  it('is read out as what it means, where that is given', async () => {
    const drawn = await render(<CornerPill word="#2" label="Red Rising Saga, book 2" />);

    expect(drawn.getByText('#2')).toBeOnTheScreen();
    expect(drawn.getByLabelText('Red Rising Saga, book 2')).toBeOnTheScreen();
    expect(drawn.queryByLabelText('#2')).toBeNull();
  });

  it('sits in the top right corner unless it is told the left', async () => {
    const right = await render(<CornerPill word="3" />);

    expect(right.getByLabelText('3')).toHaveStyle({ right: tokens.space.sm });

    const left = await render(<CornerPill word="#2" corner="left" />);

    expect(left.getByLabelText('#2')).toHaveStyle({ left: tokens.space.sm });
  });
});
