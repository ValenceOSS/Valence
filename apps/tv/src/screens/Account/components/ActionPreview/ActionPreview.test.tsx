import { LogOut, Server } from '@keyline-icons/react-native';
import { render } from '@testing-library/react-native';
import { ActionPreview } from '@ValenceTv/screens/Account/components/ActionPreview/ActionPreview';
import { tokens } from '@ValenceTv/theme/tokens';

describe('ActionPreview', () => {
  it('names the row the remote is on beneath its icon', async () => {
    const drawn = await render(<ActionPreview icon={Server} label="Change server" />);

    expect(drawn.getByText('Change server')).toHaveStyle({ color: tokens.colours.text });
  });

  it('names a row that cannot be undone in red', async () => {
    const drawn = await render(<ActionPreview icon={LogOut} label="Sign out" isDanger />);

    expect(drawn.getByText('Sign out')).toHaveStyle({ color: tokens.colours.danger });
  });

  it('takes no presses, since the remote stays on the row', async () => {
    const drawn = await render(<ActionPreview icon={Server} label="Change server" />);

    expect(drawn.getByText('Change server').parent).toHaveProp('pointerEvents', 'none');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ActionPreview.displayName).toBe('ActionPreview');
  });
});
