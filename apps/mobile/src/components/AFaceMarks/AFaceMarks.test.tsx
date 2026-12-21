import { render } from '@testing-library/react-native';
import { AFaceMarks } from './AFaceMarks';

describe('AFaceMarks', () => {
  it('marks a child profile with a pram in its start corner, over the edge of its picture', async () => {
    const drawn = await render(<AFaceMarks profile={{ isKids: true }} side={100} />);

    expect(drawn.getByLabelText('Child profile').parent).toHaveStyle({
      position: 'absolute',
      width: 36,
      left: 1,
      bottom: 1,
    });
  });

  it('marks a PIN only where asked, in the end corner', async () => {
    const unasked = await render(<AFaceMarks profile={{ hasPin: true }} side={100} />);

    expect(unasked.queryByLabelText('Has a PIN')).toBeNull();

    const drawn = await render(<AFaceMarks profile={{ hasPin: true }} side={100} showsPin />);

    expect(drawn.getByLabelText('Has a PIN').parent).toHaveStyle({ right: 1, bottom: 1 });
  });

  it('says a profile needs a PIN rather than that it has one', async () => {
    const drawn = await render(
      <AFaceMarks profile={{ isKids: true, needsAPin: true }} side={100} showsPin />,
    );

    expect(drawn.getByLabelText('PIN setup required')).toBeTruthy();
    expect(drawn.getByLabelText('Child profile')).toBeTruthy();
    expect(drawn.queryByLabelText('Has a PIN')).toBeNull();
  });

  it('draws nothing for a profile with nothing to mark', async () => {
    const drawn = await render(<AFaceMarks profile={{}} side={100} showsPin />);

    expect(drawn.toJSON()).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AFaceMarks.displayName).toBe('AFaceMarks');
  });
});
