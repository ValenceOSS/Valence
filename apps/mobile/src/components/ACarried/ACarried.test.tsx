import { render } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { MARK_TAG } from '@ValenceMobile/carrying/MARK_TAG';
import { ACarried } from './ACarried';

/**
 * Draws the first place's mark.
 *
 * @returns What it draws.
 */
const drawsTheFirst = () => <Text>First</Text>;

/**
 * Draws the second place's mark.
 *
 * @returns What it draws.
 */
const drawsTheSecond = () => <Text>Second</Text>;

describe('ACarried', () => {
  it('draws what it carries where it is its turn to show it', async () => {
    const drawn = await render(<ACarried tag={MARK_TAG} draws={drawsTheFirst} />);

    expect(drawn.getByText('First').parent).toHaveStyle({ opacity: 1 });
  });

  it('keeps its room, empty, while another place shows the same thing', async () => {
    const drawn = await render(
      <View>
        <ACarried key="first" tag={MARK_TAG} draws={drawsTheFirst} />
        <ACarried key="second" tag={MARK_TAG} draws={drawsTheSecond} />
      </View>,
    );

    expect(drawn.getByText('First').parent).toHaveStyle({ opacity: 1 });
    expect(drawn.getByText('Second').parent).toHaveStyle({ opacity: 0 });
  });

  it('takes a thing over once the place showing it goes', async () => {
    const drawn = await render(
      <View>
        <ACarried key="first" tag={MARK_TAG} draws={drawsTheFirst} />
        <ACarried key="second" tag={MARK_TAG} draws={drawsTheSecond} />
      </View>,
    );

    await drawn.rerender(
      <View>
        <ACarried key="second" tag={MARK_TAG} draws={drawsTheSecond} />
      </View>,
    );

    expect(drawn.getByText('Second').parent).toHaveStyle({ opacity: 1 });
  });

  it('keeps a thing away until it may come here', async () => {
    const drawn = await render(<ACarried tag={MARK_TAG} draws={drawsTheFirst} isReady={false} />);

    expect(drawn.getByText('First').parent).toHaveStyle({ opacity: 0 });

    await drawn.rerender(<ACarried tag={MARK_TAG} draws={drawsTheFirst} isReady />);

    expect(drawn.getByText('First').parent).toHaveStyle({ opacity: 1 });
  });

  it('draws what it is given in place of the thing itself', async () => {
    const drawn = await render(
      <ACarried tag={MARK_TAG} draws={drawsTheFirst}>
        <Text>Moving</Text>
      </ACarried>,
    );

    expect(drawn.getByText('Moving')).toBeTruthy();
    expect(drawn.queryByText('First')).toBeNull();
  });
});
