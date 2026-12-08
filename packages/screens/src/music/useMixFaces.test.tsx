import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { useMixFaces } from './useMixFaces';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';

/**
 * Lists each face's name and picture, to read what the hook gave.
 *
 * @param props - The faces.
 * @param props.faces - The mix's artists.
 * @returns The list.
 */
const Faces = ({ faces }: { faces: MusicMixSummary['faces'] }) => (
  <ul>
    {useMixFaces(faces).map((face) => (
      <li key={face.id}>{`${face.name} ${face.src ?? 'none'}`}</li>
    ))}
  </ul>
);

beforeEach(() => {
  vi.stubGlobal('fetch', answerMusicRequests());
});

describe('useMixFaces', () => {
  it('takes the picture the mix gives before any other', () => {
    renderInAnAddress(
      <Faces
        faces={[
          { id: 'a', name: 'Muse', pictureUrl: 'https://example.test/muse.jpg', albumId: 'x' },
        ]}
      />,
    );

    expect(screen.getByText('Muse https://example.test/muse.jpg')).toBeInTheDocument();
  });

  it('draws nobody for a mix without artists', () => {
    renderInAnAddress(<Faces faces={[]} />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
