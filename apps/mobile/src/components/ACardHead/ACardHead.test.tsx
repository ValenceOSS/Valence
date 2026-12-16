import { StyleSheet, Text } from 'react-native';
import { render, userEvent } from '@testing-library/react-native';
import type { screen } from '@testing-library/react-native';
import { z } from 'zod';
import { makeMutable } from 'react-native-reanimated';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { ACardHead } from './ACardHead';

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

const ClippedSchema = z.object({ overflow: z.literal('hidden') });

/**
 * Whether anything around what was drawn cuts it off at its edges.
 *
 * @param node - What was drawn.
 * @returns Whether it is clipped.
 */
const isClipped = (node: ReturnType<typeof screen.getByText> | null): boolean =>
  node !== null &&
  (ClippedSchema.safeParse(StyleSheet.flatten(node.props.style)).success || isClipped(node.parent));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: aProfile().id });
});

describe('ACardHead', () => {
  it('names the page large, with a quieter line under it', async () => {
    const drawn = await render(<ACardHead title="Security" detail="Passkeys and passwords" />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByText('Security')).toBeTruthy();
    expect(drawn.getByText('Passkeys and passwords')).toBeTruthy();
  });

  it('draws no disc where it is given nothing to hold', async () => {
    const drawn = await render(<ACardHead title="Requests" />, { wrapper: CacheScope });

    expect(drawn.queryByRole('button')).toBeNull();
  });

  it('holds a face in its disc, which can be pressed', async () => {
    const onRing = jest.fn();
    const drawn = await render(
      <ACardHead title="Dan" inRing={<Text>D</Text>} onRing={onRing} ringLabel="Pick your face" />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByLabelText('Pick your face'));

    expect(onRing).toHaveBeenCalled();
  });

  it('draws a mark over the ring outside the disc, so none of it is cut away', async () => {
    const drawn = await render(
      <ACardHead
        title="Dan"
        inRing={<Text>D</Text>}
        ringMark={<Text>Mark</Text>}
        onRing={jest.fn()}
        ringLabel="Pick your face"
      />,
      { wrapper: CacheScope },
    );

    expect(isClipped(drawn.getByText('D'))).toBe(true);
    expect(isClipped(drawn.getByText('Mark'))).toBe(false);
  });

  it('gives way to another name as its disc tucks away', async () => {
    const drawn = await render(
      <ACardHead
        title="Dan"
        inRing={<Text>D</Text>}
        tucked={makeMutable(1)}
        isTucked
        tuckedTitle="Devices"
        tuckedDetail="Signed in to your account"
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Devices')).toBeTruthy();
    expect(drawn.getByText('Signed in to your account')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ACardHead.displayName).toBe('ACardHead');
  });
});
