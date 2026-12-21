import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActivityCard } from '@ValenceLabs/screens/admin/ActivityCard';
import { ADMIN } from '@ValenceLabs/screens/testing/ADMIN';

describe('ActivityCard', () => {
  it('says who did what, where and how it went', () => {
    render(<ActivityCard activity={ADMIN.activity} />);
    expect(screen.getByText('Listened to')).toBeInTheDocument();
    expect(screen.getByText('In Rainbows')).toBeInTheDocument();
    expect(screen.getByText('Transcoding')).toBeInTheDocument();
  });
});
