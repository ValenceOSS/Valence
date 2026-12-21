import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { BackHandler, TVEventControl } from 'react-native';
import { rememberServerAddress } from '@ValenceClient/session/serverAddress';
import { isAValence } from '@ValenceTv/native/isAValence';
import { ChooseServer } from '@ValenceTv/screens/ChooseServer/ChooseServer';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';

let mockHeard: NearbyValence[] = [];

jest.mock('@ValenceTv/native/listenForValences', () => ({
  listenForValences: (onChange: (nearby: NearbyValence[]) => void) => {
    onChange(mockHeard);

    return () => undefined;
  },
}));

jest.mock('@ValenceTv/native/isAValence', () => ({ isAValence: jest.fn() }));

beforeEach(() => {
  mockHeard = [];
  jest.mocked(isAValence).mockReset();
  jest.mocked(isAValence).mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ChooseServer', () => {
  it('asks which Valence this is and keeps looking while it has heard of none', async () => {
    const drawn = await render(<ChooseServer onChosen={jest.fn()} />);

    expect(drawn.getByText('Which Valence server do you use?')).toBeTruthy();
    expect(drawn.getByText('Searching your network…')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Another address, Enter address' })).toBeTruthy();
  });

  it('offers what it heard on the network and chooses it at once', async () => {
    mockHeard = [
      { name: 'Living room', address: 'http://192.168.1.10:8420' },
      { name: 'Loft', address: 'http://192.168.1.11:8420' },
    ];
    const onChosen = jest.fn();
    const drawn = await render(<ChooseServer onChosen={onChosen} />);

    expect(drawn.getByText('Found 2 servers on your network')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Living room, 192.168.1.10:8420' }));

    expect(onChosen).toHaveBeenCalledWith('http://192.168.1.10:8420');
    expect(isAValence).not.toHaveBeenCalled();
  });

  it('says when it found one Valence', async () => {
    mockHeard = [{ name: 'Living room', address: 'http://192.168.1.10:8420' }];
    const drawn = await render(<ChooseServer onChosen={jest.fn()} />);

    expect(drawn.getByText('Found 1 Valence server on your network')).toBeTruthy();
  });

  it('asks a server used before whether it is there before choosing it', async () => {
    rememberServerAddress('http://old.local:8420');
    const onChosen = jest.fn();
    const drawn = await render(<ChooseServer onChosen={onChosen} />);

    await userEvent.press(drawn.getByRole('button', { name: 'old.local:8420, Recent servers' }));

    expect(isAValence).toHaveBeenCalledWith('http://old.local:8420');
    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith('http://old.local:8420');
    });
  });

  it('says so when nothing answers at a server used before', async () => {
    jest.mocked(isAValence).mockResolvedValue(false);
    rememberServerAddress('http://old.local:8420');
    const onChosen = jest.fn();
    const drawn = await render(<ChooseServer onChosen={onChosen} />);

    await userEvent.press(drawn.getByRole('button', { name: 'old.local:8420, Recent servers' }));

    expect(
      await drawn.findByText(
        'Couldn’t connect to http://old.local:8420. Check the address and make sure Valence is running.',
      ),
    ).toBeTruthy();
    expect(onChosen).not.toHaveBeenCalled();
  });

  it('connects to an address typed in', async () => {
    const onChosen = jest.fn();
    const drawn = await render(<ChooseServer onChosen={onChosen} />);

    expect(drawn.queryByText('The address you’d open in a browser.')).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));

    expect(drawn.getByText('The address you’d open in a browser.')).toBeTruthy();

    await userEvent.type(drawn.getByPlaceholderText('192.168.1.10:8420'), 'valence.home');
    await userEvent.press(drawn.getByRole('button', { name: 'Connect' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith('https://valence.home');
    });
  });

  it('tries plain http first for an address on this network, as a server at home has no certificate', async () => {
    jest
      .mocked(isAValence)
      .mockImplementation((address) => Promise.resolve(address.startsWith('http:')));
    const onChosen = jest.fn();
    const drawn = await render(<ChooseServer onChosen={onChosen} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));
    await userEvent.type(drawn.getByPlaceholderText('192.168.1.10:8420'), '10.0.2.2:8420');
    await userEvent.press(drawn.getByRole('button', { name: 'Connect' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith('http://10.0.2.2:8420');
    });
    expect(isAValence).toHaveBeenCalledTimes(1);
  });

  it('tries https first for a name somebody registered, falling back to plain http', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    jest
      .mocked(isAValence)
      .mockImplementation((address) => Promise.resolve(address.startsWith('http:')));
    const onChosen = jest.fn();
    const drawn = await render(<ChooseServer onChosen={onChosen} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));
    await userEvent.type(drawn.getByPlaceholderText('192.168.1.10:8420'), 'valence.example');
    await userEvent.press(drawn.getByRole('button', { name: 'Connect' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith('http://valence.example');
    });
    expect(isAValence).toHaveBeenNthCalledWith(1, 'https://valence.example');
  });

  it('asks only the scheme typed, where one is', async () => {
    jest.mocked(isAValence).mockResolvedValue(false);
    const drawn = await render(<ChooseServer onChosen={jest.fn()} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));
    await userEvent.type(drawn.getByPlaceholderText('192.168.1.10:8420'), 'https://valence.home');
    await userEvent.press(drawn.getByRole('button', { name: 'Connect' }));

    expect(
      await drawn.findByText(
        'Couldn’t connect to https://valence.home. Check the address and make sure Valence is running.',
      ),
    ).toBeTruthy();
    expect(isAValence).toHaveBeenCalledTimes(1);
  });

  it('says what is wrong with an address that cannot be one', async () => {
    const drawn = await render(<ChooseServer onChosen={jest.fn()} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Connect' }));

    expect(drawn.getByText('Enter the address of your Valence server.')).toBeTruthy();
    expect(isAValence).not.toHaveBeenCalled();
  });

  it('goes back to the row of servers from typing', async () => {
    const drawn = await render(<ChooseServer onChosen={jest.fn()} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Back' }));

    expect(drawn.getByRole('button', { name: 'Another address, Enter address' })).toBeTruthy();
  });

  it('goes back to the row of servers with the remote’s back button, rather than leaving', async () => {
    const pressed: { back: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
      back: null,
    };

    jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
    jest.spyOn(TVEventControl, 'disableTVMenuKey').mockImplementation(() => undefined);
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
      pressed.back = handler;

      return { remove: jest.fn() };
    });

    const drawn = await render(<ChooseServer onChosen={jest.fn()} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Another address, Enter address' }));
    await act(() => {
      expect(pressed.back?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
    });

    expect(drawn.getByRole('button', { name: 'Another address, Enter address' })).toBeTruthy();
    jest.restoreAllMocks();
  });

  it('starts at the box, with the address that stopped answering, where nothing was used before', async () => {
    const drawn = await render(
      <ChooseServer onChosen={jest.fn()} couldNotReach="http://gone.local:8420" />,
    );

    expect(
      drawn.getByText('Couldn’t reach the Valence server at http://gone.local:8420.'),
    ).toBeTruthy();
    expect(drawn.getByDisplayValue('http://gone.local:8420')).toBeTruthy();
  });
});
