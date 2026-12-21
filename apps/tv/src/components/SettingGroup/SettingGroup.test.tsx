import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { SettingGroup } from '@ValenceTv/components/SettingGroup/SettingGroup';
import { OVER_THE_LIGHTS } from '@ValenceTv/theme/OVER_THE_LIGHTS';

describe('SettingGroup', () => {
  it('names the group above its rows', async () => {
    const drawn = await render(
      <SettingGroup title="PLAYBACK">
        <Text>Skip intros</Text>
      </SettingGroup>,
    );

    expect(drawn.getByText('PLAYBACK')).toHaveStyle({ color: OVER_THE_LIGHTS.color });
    expect(drawn.getByText('Skip intros')).toBeTruthy();
  });

  it('draws a hairline between each row and the one before it, and none above the first', async () => {
    const drawn = await render(
      <SettingGroup>
        <Text>Skip intros</Text>
        <Text>Prefer the best version</Text>
        <Text>Ask if you’re still watching</Text>
      </SettingGroup>,
    );

    expect(drawn.getByText('Skip intros').parent?.children).toHaveLength(1);
    expect(drawn.getByText('Prefer the best version').parent?.children).toHaveLength(2);
    expect(drawn.getByText('Ask if you’re still watching').parent?.children).toHaveLength(2);
  });

  it('says nothing above its rows where it has no name', async () => {
    const drawn = await render(
      <SettingGroup>
        <Text>Skip intros</Text>
      </SettingGroup>,
    );

    expect(drawn.getByText('Skip intros').parent?.parent?.parent?.children).toHaveLength(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SettingGroup.displayName).toBe('SettingGroup');
  });
});
