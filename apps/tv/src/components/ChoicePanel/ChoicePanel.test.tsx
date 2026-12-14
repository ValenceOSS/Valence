import { render, userEvent } from '@testing-library/react-native';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';

const SPEEDS = [
  { id: '1', label: '1×', isCurrent: false },
  { id: '1.5', label: '1.5×', isCurrent: true },
];

describe('ChoicePanel', () => {
  it('names what is being chosen and lists the choices', async () => {
    const drawn = await render(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />);

    expect(drawn.getByText('Speed')).toBeOnTheScreen();
    expect(drawn.getAllByRole('button')).toHaveLength(2);
  });

  it('reads a choice out with what it says beside it', async () => {
    const drawn = await render(
      <ChoicePanel
        title="Chapters"
        choices={[{ id: '0', label: 'The Institute', detail: '5:00', isCurrent: true }]}
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByRole('button', { name: 'The Institute, 5:00' })).toBeOnTheScreen();
  });

  it('offers a close button only where it is told how to close', async () => {
    const onClose = jest.fn();
    const without = await render(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />,
    );

    expect(without.queryByRole('button', { name: 'Close' })).toBeNull();

    const drawn = await render(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} onClose={onClose} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('starts the remote on the one chosen now', async () => {
    const drawn = await render(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} />);

    expect(drawn.getByRole('button', { name: '1.5×' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '1×' })).toHaveProp('hasTVPreferredFocus', false);
  });

  it('starts the remote at the top where several may be ticked, so a tick never moves it', async () => {
    const drawn = await render(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} isMultiple />,
    );

    expect(drawn.getByRole('button', { name: '1×' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '1.5×' })).toHaveProp('hasTVPreferredFocus', false);
  });

  it('starts the remote on the choice it is told to, such as the one a list was left from', async () => {
    const drawn = await render(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} startsOn="1" />,
    );

    expect(drawn.getByRole('button', { name: '1×' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: '1.5×' })).toHaveProp('hasTVPreferredFocus', false);
  });

  it('says which are ticked', async () => {
    const drawn = await render(
      <ChoicePanel title="Speed" choices={SPEEDS} onChoose={jest.fn()} isMultiple />,
    );

    expect(drawn.getByRole('button', { name: '1.5×', selected: true })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: '1×', selected: false })).toBeOnTheScreen();
  });

  it('hands back which was chosen', async () => {
    const onChoose = jest.fn();
    const drawn = await render(<ChoicePanel title="Speed" choices={SPEEDS} onChoose={onChoose} />);

    await userEvent.press(drawn.getByRole('button', { name: '1×' }));

    expect(onChoose).toHaveBeenCalledWith('1');
  });
});
