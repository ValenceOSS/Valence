import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { tileRowsOf } from '@ValenceMobile/music/tileRowsOf';

const tiles = ['a', 'b', 'c'].map((key) => ({
  key,
  draw: (side: number) => <Text>{`${key} ${side.toString()}`}</Text>,
}));

describe('tileRowsOf', () => {
  it('lays tiles out two to a row, each as wide as half the room less the gap', async () => {
    const rows = tileRowsOf(tiles, 212);

    expect(rows.count).toBe(2);
    expect(rows.keyOf(0)).toBe('a|b');
    expect(rows.keyOf(1)).toBe('c');

    const first = await render(<>{rows.draw(0)}</>);

    expect(first.getByText('a 100')).toBeTruthy();
    expect(first.getByText('b 100')).toBeTruthy();
    expect(first.queryByText('c 100')).toBeNull();
  });

  it('has no rows for no tiles', () => {
    expect(tileRowsOf([], 300).count).toBe(0);
  });
});
