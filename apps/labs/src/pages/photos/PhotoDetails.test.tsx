import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhotoDetails } from './PhotoDetails';
import { libraryOf } from './libraryOf';

describe('PhotoDetails', () => {
  it('says where and how a photo was taken', () => {
    const photo = libraryOf(1).photos[0]!;
    render(<PhotoDetails photo={photo} />);
    expect(screen.getByText(photo.place)).toBeInTheDocument();
    expect(screen.getByText(photo.camera)).toBeInTheDocument();
  });
});
