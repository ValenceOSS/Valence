import { theColours } from './theColours';

describe('theColours', () => {
  it('names the same colours in both themes, so nothing is missing from one', () => {
    expect(Object.keys(theColours.light).sort()).toEqual(Object.keys(theColours.dark).sort());
  });

  it('draws on a dark ground in the dark and a light one in the light', () => {
    expect(theColours.dark.surface).toBe('#090909');
    expect(theColours.light.surface).toBe('#f2f2f4');
  });

  it('writes in ink that is not the ground it sits on', () => {
    expect(theColours.dark.text).not.toBe(theColours.dark.surface);
    expect(theColours.light.text).not.toBe(theColours.light.surface);
  });

  it('picks things out in a colour that stands off the ground, with ink that reads on it', () => {
    for (const theme of [theColours.light, theColours.dark]) {
      expect(theme.accent).not.toBe(theme.surface);
      expect(theme.accentContrast).not.toBe(theme.accent);
    }
  });
});
