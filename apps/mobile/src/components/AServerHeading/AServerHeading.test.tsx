import { render } from '@testing-library/react-native';
import { AServerHeading } from './AServerHeading';

describe('AServerHeading', () => {
  it('names the server, with its face beside it', async () => {
    const drawn = await render(
      <AServerHeading serverId={null} name="Home" colour="#3a8ee8" pictureAt={null} />,
    );

    expect(drawn.getByText('Home')).toBeTruthy();
    expect(drawn.getByText('H')).toBeTruthy();
  });

  it('is marked as the start of what follows', async () => {
    const drawn = await render(
      <AServerHeading
        serverId="00000000-0000-4000-8000-00000000c0de"
        name="Marques"
        colour="#e8503a"
        pictureAt={null}
      />,
    );

    expect(drawn.getByText('Marques').parent).toHaveProp('accessibilityRole', 'header');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AServerHeading.displayName).toBe('AServerHeading');
  });
});
