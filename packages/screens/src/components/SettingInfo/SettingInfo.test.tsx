import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SettingInfo } from './SettingInfo';

describe('SettingInfo', () => {
  it('names itself after the setting it explains', () => {
    render(<SettingInfo name="Measure loudness" detail="Measures each song." />);

    expect(screen.getByRole('button', { name: 'About Measure loudness' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SettingInfo.displayName).toBe('SettingInfo');
  });
});
