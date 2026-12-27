import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PluginLogo } from './PluginLogo';

describe('PluginLogo', () => {
  it('draws a plugin’s icon from this server', () => {
    const { container } = render(<PluginLogo iconUrl="/api/plugins/p/icon.png" />);

    expect(container.querySelector('img')).toHaveAttribute('src', '/api/plugins/p/icon.png');
  });

  it('draws a puzzle piece where it has none, or names one from elsewhere', () => {
    const none = render(<PluginLogo iconUrl={null} />);
    const away = render(<PluginLogo iconUrl="https://evil.example/icon.png" />);

    expect(none.container.querySelector('img')).toBeNull();
    expect(away.container.querySelector('img')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PluginLogo.displayName).toBe('PluginLogo');
  });
});
