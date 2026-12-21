import { Text } from 'react-native';
import { Film } from '@keyline-icons/react-native';
import { render, userEvent } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';
import { layOutTheRoom } from '@ValenceTv/testing/layOutTheRoom';

const SPEEDS = [
  { id: '1', label: '1×', isCurrent: false },
  { id: '1.5', label: '1.5×', isCurrent: true },
];

const draw = async (panel: ReactElement) => {
  const drawn = await render(panel);

  await layOutTheRoom(drawn);

  return drawn;
};

describe('ChoicePanel', () => {
  it('names what is being chosen and lists the choices', async () => {
    const drawn = await draw(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />);

    expect(drawn.getByText('Speed')).toBeOnTheScreen();
    expect(drawn.getAllByRole('button')).toHaveLength(2);
  });

  it('lists nothing until it knows how much room it has', async () => {
    const drawn = await render(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />);

    expect(drawn.getByText('Speed')).toBeOnTheScreen();
    expect(drawn.queryByRole('button', { name: '1×' })).toBeNull();
  });

  it('reads a choice out with what it says beside it', async () => {
    const drawn = await draw(
      <ChoicePanel
        title="Chapters"
        choices={[{ id: '0', label: 'The Institute', detail: '5:00', isCurrent: true }]}
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByRole('button', { name: 'The Institute, 5:00' })).toBeOnTheScreen();
  });

  it('draws a heading above a choice that starts a group, and the choice’s icon', async () => {
    const drawn = await draw(
      <ChoicePanel
        title="Libraries"
        choices={[
          {
            id: 'films',
            label: 'Films',
            icon: Film,
            above: <Text>Home server</Text>,
            isCurrent: false,
          },
        ]}
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByText('Home server')).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Films' })).toBeOnTheScreen();
  });

  it('offers a close button only where it is told how to close', async () => {
    const onClose = jest.fn();
    const without = await draw(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />);

    expect(without.queryByRole('button', { name: 'Close' })).toBeNull();

    const drawn = await draw(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} onClose={onClose} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('starts the remote on the one chosen now', async () => {
    const drawn = await draw(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />);

    expect(drawn.getByRole('button', { name: '1.5×' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '1×' })).toHaveProp('hasTVPreferredFocus', false);
  });

  it('starts the remote at the top where several may be ticked, so a tick never moves it', async () => {
    const drawn = await draw(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} isMultiple />,
    );

    expect(drawn.getByRole('button', { name: '1×' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '1.5×' })).toHaveProp('hasTVPreferredFocus', false);
  });

  it('starts the remote on the choice it is told to, such as the one a list was left from', async () => {
    const drawn = await draw(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} startsOn="1" />,
    );

    expect(drawn.getByRole('button', { name: '1×' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '1.5×' })).toHaveProp('hasTVPreferredFocus', false);
  });

  it('says which are ticked', async () => {
    const drawn = await draw(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} isMultiple />,
    );

    expect(drawn.getByRole('button', { name: '1.5×', selected: true })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: '1×', selected: false })).toBeOnTheScreen();
  });

  it('hands back which was chosen', async () => {
    const onChoose = jest.fn();
    const drawn = await draw(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={onChoose} />);

    await userEvent.press(drawn.getByRole('button', { name: '1×' }));

    expect(onChoose).toHaveBeenCalledWith('1');
  });
});
