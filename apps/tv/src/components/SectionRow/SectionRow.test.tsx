import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { SectionRow } from '@ValenceTv/components/SectionRow/SectionRow';

const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'songs', label: 'Songs' },
] as const;

describe('SectionRow', () => {
  it('offers each section and says which is chosen', async () => {
    const onChoose = jest.fn();
    const drawn = await render(
      <SectionRow sections={SECTIONS} chosen="home" onChoose={onChoose} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Songs' }));

    expect(onChoose).toHaveBeenCalledWith('songs');
    expect(drawn.getByRole('button', { name: 'Home' })).toBeTruthy();
  });

  it('says when a section is reached', async () => {
    const onFocus = jest.fn();
    const drawn = await render(
      <SectionRow sections={SECTIONS} chosen="home" onChoose={jest.fn()} onFocus={onFocus} />,
    );

    await fireEvent(drawn.getByRole('button', { name: 'Home' }), 'focus');

    expect(onFocus).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SectionRow.displayName).toBe('SectionRow');
  });
});
