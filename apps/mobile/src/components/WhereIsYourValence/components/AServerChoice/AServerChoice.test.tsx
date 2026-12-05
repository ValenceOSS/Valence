import { render, userEvent } from '@testing-library/react-native';
import { AServerChoice } from './AServerChoice';

describe('AServerChoice', () => {
  it('names a server found nearby, and picks its address when pressed', async () => {
    const onChoose = jest.fn();
    const drawn = await render(
      <AServerChoice
        name="Home"
        address="http://192.168.1.2:8420"
        logo={null}
        onChoose={onChoose}
      />,
    );

    expect(drawn.getByText('Home')).toBeTruthy();

    await userEvent.press(drawn.getByText('Home'));

    expect(onChoose).toHaveBeenCalledWith('http://192.168.1.2:8420');
  });

  it('shows Valence’s layers for a server with no logo', async () => {
    const drawn = await render(
      <AServerChoice
        name="Valence"
        address="http://localhost:8431"
        logo={null}
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByLabelText('Valence')).toBeTruthy();
  });

  it('shows the logo a server was given in place of Valence’s', async () => {
    const drawn = await render(
      <AServerChoice
        name="Home Cinema"
        address="http://localhost:8433"
        logo="http://localhost:8433/api/brand/logo?v=a.png"
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByLabelText('Home Cinema’s logo')).toBeTruthy();
    expect(drawn.queryByLabelText('Valence')).toBeNull();
  });

  it('draws the picture behind the server’s sign-in screen, with its words light over it', async () => {
    const drawn = await render(
      <AServerChoice
        name="Xtream Test"
        address="http://localhost:8431"
        logo={null}
        backdrop="http://localhost:8431/api/splashscreen"
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByText('Xtream Test')).toHaveStyle({ color: '#ffffff' });
  });
});
