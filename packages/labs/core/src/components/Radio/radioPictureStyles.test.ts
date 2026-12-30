import { describe, expect, it } from 'vitest';
import { radioPictureStyles } from './radioPictureStyles';

describe('radioPictureStyles', () => {
  it('draws an option as its picture over its name, with no frame around it', () => {
    const classes = radioPictureStyles();

    expect(classes).toContain('v-radio-picture');
    expect(classes).toContain('bg-transparent');
  });
});
