import { render } from '@testing-library/react-native';
import { makeMutable } from 'react-native-reanimated';
import { Lock, Stroller } from '@keyline-icons/react-native/fill';
import { CARRIED_SCALE } from '@ValenceMobile/carrying/CARRIED_SCALE';
import { AFaceMark } from './AFaceMark';

const STILL = { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };

describe('AFaceMark', () => {
  it('sits in the start corner over the edge of the face, sized with it', async () => {
    const drawn = await render(
      <AFaceMark side={100} corner="start" of={Stroller} colour="#888888" label="Child profile" />,
    );

    expect(drawn.getByLabelText('Child profile').parent).toHaveStyle({
      position: 'absolute',
      width: 36,
      height: 36,
      left: 1,
      bottom: 1,
    });
  });

  it('sits in the end corner where asked', async () => {
    const drawn = await render(
      <AFaceMark side={100} corner="end" of={Lock} colour="#888888" label="Has a PIN" />,
    );

    expect(drawn.getByLabelText('Has a PIN').parent).toHaveStyle({ right: 1, bottom: 1 });
  });

  it('stays where it is on a face that is not being carried', async () => {
    const drawn = await render(
      <AFaceMark side={100} corner="end" of={Lock} colour="#888888" label="Has a PIN" />,
    );

    expect(drawn.getByLabelText('Has a PIN').parent).toHaveStyle(STILL);
  });

  it('stays where it is on a carried face that is not stretched', async () => {
    const drawn = await render(
      <CARRIED_SCALE.Provider value={makeMutable(1)}>
        <AFaceMark side={100} corner="end" of={Lock} colour="#888888" label="Has a PIN" />
      </CARRIED_SCALE.Provider>,
    );

    expect(drawn.getByLabelText('Has a PIN').parent).toHaveStyle(STILL);
  });

  it('is drawn as a face of the carried size draws it while the face is stretched', async () => {
    const drawn = await render(
      <CARRIED_SCALE.Provider value={makeMutable(2)}>
        <AFaceMark side={100} corner="end" of={Lock} colour="#888888" label="Has a PIN" />
      </CARRIED_SCALE.Provider>,
    );

    expect(drawn.getByLabelText('Has a PIN').parent).not.toHaveStyle(STILL);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AFaceMark.displayName).toBe('AFaceMark');
  });
});
