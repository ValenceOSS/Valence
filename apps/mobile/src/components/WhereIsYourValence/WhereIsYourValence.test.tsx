import { render, userEvent, waitFor } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { whicheverAnswers } from '@ValenceMobile/platform/whicheverAnswers';
import { rememberServerAddress } from '@ValenceClient/session/serverAddress';
import { rememberServerName } from '@ValenceClient/session/rememberServerName';
import { recentServerNames } from '@ValenceClient/session/recentServerNames';
import { useNearbyValences } from '@ValenceMobile/hooks/useNearbyValences';
import { WhereIsYourValence } from './WhereIsYourValence';

jest.mock('@ValenceMobile/platform/whicheverAnswers');

jest.mock('@ValenceMobile/hooks/useNearbyValences', () => ({
  useNearbyValences: jest.fn(() => []),
}));

beforeEach(() => {
  jest.mocked(whicheverAnswers).mockReset().mockResolvedValue('http://one.local:8420');
});

describe('WhereIsYourValence', () => {
  it('asks the one question a phone cannot answer itself', async () => {
    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByText('Connect to your server')).toBeTruthy();
  });

  it('hands over the address that answered', async () => {
    jest.mocked(whicheverAnswers).mockResolvedValue('http://192.168.1.36:8420');

    const onChosen = jest.fn();
    const drawn = await render(<WhereIsYourValence onChosen={onChosen} />, { wrapper: CacheScope });

    await userEvent.type(drawn.getByLabelText('Server address'), 'http://192.168.1.36:8420');
    await userEvent.press(drawn.getByText('Connect'));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith('http://192.168.1.36:8420');
    });
  });

  it('tries what somebody meant, not only what they wrote', async () => {
    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.type(drawn.getByLabelText('Server address'), 'valence.example');
    await userEvent.press(drawn.getByText('Connect'));

    await waitFor(() => {
      expect(whicheverAnswers).toHaveBeenCalledWith([
        'https://valence.example',
        'http://valence.example',
      ]);
    });
  });

  it('says so where nothing is there, rather than keeping an address that does not work', async () => {
    jest.mocked(whicheverAnswers).mockResolvedValue(null);

    const onChosen = jest.fn();
    const drawn = await render(<WhereIsYourValence onChosen={onChosen} />, { wrapper: CacheScope });

    await userEvent.type(drawn.getByLabelText('Server address'), 'valence.example');
    await userEvent.press(drawn.getByText('Connect'));

    await waitFor(() => {
      expect(drawn.getByText('Couldn’t connect to a server at that address.')).toBeTruthy();
    });

    expect(onChosen).not.toHaveBeenCalled();
  });

  it('asks nothing where nothing was typed', async () => {
    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(drawn.getByText('Connect'));

    expect(whicheverAnswers).not.toHaveBeenCalled();
  });

  it('trims what was typed, since an address pasted from a browser carries spaces', async () => {
    const onChosen = jest.fn();
    const drawn = await render(<WhereIsYourValence onChosen={onChosen} />, { wrapper: CacheScope });

    await userEvent.type(drawn.getByLabelText('Server address'), '  http://one.local:8420  ');
    await userEvent.press(drawn.getByText('Connect'));

    await waitFor(() => {
      expect(whicheverAnswers).toHaveBeenCalledWith(['http://one.local:8420']);
    });

    expect(onChosen).toHaveBeenCalledWith('http://one.local:8420');
  });

  it('says why the last address did not work, where it did not', async () => {
    const drawn = await render(
      <WhereIsYourValence onChosen={jest.fn()} refusal="That server did not answer." />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('That server did not answer.')).toBeTruthy();
  });

  it('says nothing about a refusal that has not happened', async () => {
    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(drawn.queryByText(/did not answer/)).toBeNull();
  });

  it('offers a server used before by the name it was known by, with its address beneath', async () => {
    rememberServerAddress('http://192.168.1.36:8433');
    rememberServerName('http://192.168.1.36:8433', 'Home Cinema on studio', true);

    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByText('Home Cinema on studio')).toBeOnTheScreen();
    expect(drawn.getByText('192.168.1.36:8433')).toBeOnTheScreen();
  });

  it('keeps the field open once somebody has typed in it, even after a server turns up', async () => {
    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.type(drawn.getByLabelText('Server address'), 'valence.home');
    jest
      .mocked(useNearbyValences)
      .mockReturnValue([{ name: 'Valence on studio', address: 'http://192.168.1.36:8420' }]);
    await drawn.rerender(<WhereIsYourValence onChosen={jest.fn()} />);
    await userEvent.clear(drawn.getByLabelText('Server address'));

    expect(drawn.getByLabelText('Server address')).toBeOnTheScreen();
    jest.mocked(useNearbyValences).mockReturnValue([]);
  });

  it('keeps the field behind Another address where there are servers to choose', async () => {
    rememberServerAddress('http://192.168.1.36:8433');

    const drawn = await render(<WhereIsYourValence onChosen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(drawn.queryByLabelText('Server address')).toBeNull();

    expect(drawn.queryByText('The address you’d open in a browser.')).toBeNull();

    await userEvent.press(drawn.getByText('Another address'));

    expect(drawn.getByLabelText('Server address')).toBeOnTheScreen();
    expect(drawn.getByText('The address you’d open in a browser.')).toBeOnTheScreen();
  });

  it('remembers the name a server was heard by on the network once it is chosen', async () => {
    jest
      .mocked(useNearbyValences)
      .mockReturnValue([{ name: 'Valence on studio (8431)', address: 'http://192.168.1.36:8431' }]);
    const onChosen = jest.fn();
    const drawn = await render(<WhereIsYourValence onChosen={onChosen} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(drawn.getByLabelText(/Valence on studio/u));

    expect(onChosen).toHaveBeenCalledWith('http://192.168.1.36:8431');
    expect(recentServerNames().get('http://192.168.1.36:8431')).toBe('Valence on studio');
  });
});
