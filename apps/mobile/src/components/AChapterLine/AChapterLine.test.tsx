import { render, userEvent } from '@testing-library/react-native';
import { AChapterLine } from './AChapterLine';

const A_FILLED_BAR = /"width":"[\d.]+%"/u;

describe('AChapterLine', () => {
  it('says where the chapter comes, what it is called and how long it lasts', async () => {
    const drawn = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={0}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByText('3')).toBeTruthy();
    expect(drawn.getByText('The Passage')).toBeTruthy();
    expect(drawn.getByText('5:00')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'The Passage', selected: false })).toBeTruthy();
    expect(JSON.stringify(drawn.toJSON())).not.toMatch(A_FILLED_BAR);
  });

  it('lights the one being heard, with how long is left of it and a bar of how far in it is', async () => {
    const drawn = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={75}
        isCurrent
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByRole('button', { name: 'The Passage', selected: true })).toBeTruthy();
    expect(drawn.getByText('−3:45')).toBeTruthy();
    expect(drawn.queryByText('5:00')).toBeNull();
    expect(JSON.stringify(drawn.toJSON())).toContain('"width":"25%"');
  });

  it('fills the bar no further than the chapter, and leaves nothing of it past its end', async () => {
    const drawn = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={420}
        isCurrent
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByText('−0:00')).toBeTruthy();
    expect(JSON.stringify(drawn.toJSON())).toContain('"width":"100%"');
  });

  it('dims a chapter already heard, but not one still to come', async () => {
    const heard = await render(
      <AChapterLine
        number={1}
        title="Part 1"
        lasts={600}
        heard={600}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(heard.getByText('1').parent).toHaveStyle({ opacity: 0.45 });
    await heard.unmount();

    const toCome = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={-300}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(toCome.getByText('3').parent).not.toHaveStyle({ opacity: 0.45 });
  });

  it('does not dim the one being heard, even at its very end', async () => {
    const drawn = await render(
      <AChapterLine
        number={2}
        title="The Institute"
        lasts={300}
        heard={300}
        isCurrent
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByText('2').parent).not.toHaveStyle({ opacity: 0.45 });
  });

  it('leaves a chapter with no length undimmed before anything is heard', async () => {
    const drawn = await render(
      <AChapterLine
        number={2}
        title="Interlude"
        lasts={0}
        heard={0}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByText('2').parent).not.toHaveStyle({ opacity: 0.45 });
  });

  it('says what pressing it does, where it is given more than the name', async () => {
    const drawn = await render(
      <AChapterLine
        number={1}
        title="Part 1"
        label="Listen from Part 1"
        lasts={600}
        heard={0}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByRole('button', { name: 'Listen from Part 1' })).toBeTruthy();
    expect(drawn.getByText('Part 1')).toBeTruthy();
  });

  it('is told when it is pressed', async () => {
    const onChosen = jest.fn();
    const drawn = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={0}
        isCurrent={false}
        onChosen={onChosen}
      />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'The Passage' }));

    expect(onChosen).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AChapterLine.displayName).toBe('AChapterLine');
  });
});
