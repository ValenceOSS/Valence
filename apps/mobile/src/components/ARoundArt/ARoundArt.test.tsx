import { fireEvent, render } from '@testing-library/react-native';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { ARoundArt } from './ARoundArt';

const thePictures = () => theDrawnRoot().queryAll((node) => node.type === 'Image');

describe('ARoundArt', () => {
  it('draws the backdrop with the programme’s logo in it rather than its name', async () => {
    const drawn = await render(
      <ARoundArt
        title="Garden Friends"
        artwork="http://one.local/backdrop"
        logo="http://one.local/logo"
      />,
    );

    expect(thePictures()).toHaveLength(2);
    expect(drawn.queryByText('Garden Friends')).toBeNull();
  });

  it('writes the name in where the logo cannot be read', async () => {
    const drawn = await render(
      <ARoundArt
        title="Garden Friends"
        artwork="http://one.local/backdrop"
        logo="http://one.local/logo"
      />,
    );

    const logo = thePictures()[1];

    if (logo === undefined) {
      throw new Error('No logo was drawn.');
    }

    await fireEvent(logo, 'error');

    expect(drawn.getByText('Garden Friends')).toBeTruthy();
  });

  it('writes the name where there is no picture at all', async () => {
    const drawn = await render(<ARoundArt title="Garden Friends" artwork={null} logo={null} />);

    expect(drawn.getByText('Garden Friends')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ARoundArt.displayName).toBe('ARoundArt');
  });
});
