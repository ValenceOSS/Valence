import { useEffect } from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { AGroup } from './AGroup';

const mounted = jest.fn();

/**
 * A row that says when it is drawn afresh.
 *
 * @param props - The row.
 * @param props.name - What it says.
 * @returns The row.
 */
const ARow = ({ name }: { name: string }) => {
  useEffect(() => {
    mounted(name);
  }, [name]);

  return <Text>{name}</Text>;
};

beforeEach(() => {
  mounted.mockClear();
});

describe('AGroup', () => {
  it('says what the group is above it', async () => {
    const drawn = await render(
      <AGroup title="Whole libraries">
        <Text>Books</Text>
      </AGroup>,
    );

    expect(drawn.getByText('Whole libraries')).toBeTruthy();
  });

  it('draws every row it holds', async () => {
    const drawn = await render(
      <AGroup>
        <Text>Books</Text>
        <Text>Shows</Text>
      </AGroup>,
    );

    expect(drawn.getByText('Books')).toBeTruthy();
    expect(drawn.getByText('Shows')).toBeTruthy();
  });

  it('draws every row it holds where its rows come and go smoothly', async () => {
    const drawn = await render(
      <AGroup isSmooth>
        <Text>Books</Text>
        <Text>Shows</Text>
      </AGroup>,
    );

    expect(drawn.getByText('Books')).toBeTruthy();
    expect(drawn.getByText('Shows')).toBeTruthy();
  });

  it.each([false, true])(
    'keeps a row as it was when a row before it goes, smoothly or not (%s)',
    async (isSmooth) => {
      const drawn = await render(
        <AGroup isSmooth={isSmooth}>
          <ARow key="parental" name="Parental controls" />
          <ARow key="pin" name="Set a PIN" />
        </AGroup>,
      );

      await drawn.rerender(
        <AGroup isSmooth={isSmooth}>
          {null}
          <ARow key="pin" name="Set a PIN" />
        </AGroup>,
      );

      expect(drawn.getByText('Set a PIN')).toBeTruthy();
      expect(mounted.mock.calls.filter(([name]) => name === 'Set a PIN')).toHaveLength(1);
    },
  );

  it('draws a row that comes, smoothly', async () => {
    const drawn = await render(
      <AGroup isSmooth>
        <ARow key="pin" name="Set a PIN" />
      </AGroup>,
    );

    await drawn.rerender(
      <AGroup isSmooth>
        <ARow key="pin" name="Set a PIN" />
        <ARow key="remove" name="Remove the PIN" />
      </AGroup>,
    );

    expect(drawn.getByText('Remove the PIN')).toBeTruthy();
  });
});
