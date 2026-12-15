import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhoneShot } from '@ValenceLanding/components/HomePage/components/PhoneShot/PhoneShot';

describe('PhoneShot', () => {
  it('draws the screen inside the phone', () => {
    const { container } = render(<PhoneShot isShown screen="/phones/discover.jpg" />);

    expect(container.querySelector('img[src="/phones/discover.jpg"]')).not.toBeNull();
    expect(container.querySelector('img[src="/devices/iphone-silver.png"]')).not.toBeNull();
  });

  it('draws a picture that is already a phone on its own', () => {
    const { container } = render(
      <PhoneShot isShown screen="/phones/android-preview-600.webp" isFramed={false} />,
    );

    expect(container.querySelector('img[src="/phones/android-preview-600.webp"]')).not.toBeNull();
    expect(container.querySelector('img[src="/devices/iphone-silver.png"]')).toBeNull();
  });

  it('waits below its place until shown', () => {
    const { container } = render(<PhoneShot isShown={false} screen="/phones/discover.jpg" />);

    expect(container.firstElementChild?.className).toContain('opacity-0');
  });

  it('is named', () => {
    expect(PhoneShot.displayName).toBe('PhoneShot');
  });
});
