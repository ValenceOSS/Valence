import { render } from '@testing-library/react-native';
import { ABackupCodes } from './ABackupCodes';

describe('ABackupCodes', () => {
  it('numbers each backup code', async () => {
    const drawn = await render(<ABackupCodes codes={['aaaa-1111', 'bbbb-2222']} />);

    expect(drawn.getByText('1.')).toBeTruthy();
    expect(drawn.getByText('aaaa-1111')).toBeTruthy();
    expect(drawn.getByText('2.')).toBeTruthy();
    expect(drawn.getByText('bbbb-2222')).toBeTruthy();
  });

  it('lets each code be selected and copied', async () => {
    const drawn = await render(<ABackupCodes codes={['aaaa-1111']} />);

    expect(drawn.getByText('aaaa-1111')).toHaveProp('selectable', true);
  });
});
