import { describe, expect, it } from 'vitest';
import { AskedPlatformSchema } from '@ValenceLanding/content/downloads/AskedPlatformSchema';

describe('AskedPlatformSchema', () => {
  it('takes the platforms the downloads can open on', () => {
    expect(AskedPlatformSchema.options).toEqual(['mac', 'windows', 'linux', 'iphone', 'android']);
  });
});
