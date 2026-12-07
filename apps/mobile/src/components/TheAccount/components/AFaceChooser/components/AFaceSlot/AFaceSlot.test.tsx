import { render } from '@testing-library/react-native';
import { makeMutable } from 'react-native-reanimated';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { AFaceSlot } from './AFaceSlot';

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('AFaceSlot', () => {
  it('draws the face in its slot', async () => {
    const drawn = await render(
      <AFaceSlot
        at={0}
        scrolled={makeMutable(0)}
        wide={118}
        side={104}
        profile={aProfile({ avatar: { kind: 'drawn', style: 'funEmoji', seed: 'dan' } })}
        isHidden={false}
      />,
    );

    expect(drawn.toJSON()).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AFaceSlot.displayName).toBe('AFaceSlot');
  });
});
