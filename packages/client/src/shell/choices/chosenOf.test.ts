import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import {
  forgetPlatform,
  installPlatform,
  platformInUse,
} from '@ValenceClient/platform/installPlatform';
import { chosenOf } from './chosenOf';
import { TRANSPARENCY } from './TRANSPARENCY';

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  forgetPlatform();
});

describe('chosenOf', () => {
  it('answers the fallback where nothing was chosen', () => {
    expect(chosenOf(TRANSPARENCY)).toBe('system');
  });

  it('answers what was kept', () => {
    platformInUse().store.write(TRANSPARENCY.key, 'reduced');

    expect(chosenOf(TRANSPARENCY)).toBe('reduced');
  });

  it('answers the fallback where what was kept is no longer an answer', () => {
    platformInUse().store.write(TRANSPARENCY.key, 'murky');

    expect(chosenOf(TRANSPARENCY)).toBe('system');
  });
});
