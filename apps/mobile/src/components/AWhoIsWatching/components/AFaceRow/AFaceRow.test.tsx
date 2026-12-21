import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { AFaceRow } from './AFaceRow';

const DAN = aProfile();

const MIA = aProfile({ id: '2c8a3f8e-6a71-4a40-9a39-2f0d4c1f6b11', name: 'Mia', isOwner: false });

const SAM = aProfile({
  id: '9b1f1c4e-0d7e-4a8b-8f3e-5a2c6d7e8f90',
  name: 'Sam',
  isOwner: false,
  needsAPin: true,
});

describe('AFaceRow', () => {
  it('draws a face for everybody, naming the one it starts on beneath', async () => {
    const drawn = await render(
      <AFaceRow
        profiles={[MIA, DAN, SAM]}
        startAt={1}
        drawFace={(profile) => <Text>{`face of ${profile.name}`}</Text>}
      />,
    );

    expect(drawn.getByText('face of Mia')).toBeTruthy();
    expect(drawn.getByText('face of Dan')).toBeTruthy();
    expect(drawn.getByText('face of Sam')).toBeTruthy();
    expect(drawn.getByText('Dan')).toBeTruthy();
    expect(drawn.queryByText('Mia')).toBeNull();
  });

  it('tells each face how large it is and whether it is in the middle', async () => {
    const drawn = await render(
      <AFaceRow
        profiles={[MIA, DAN]}
        startAt={1}
        drawFace={(profile, place) => (
          <Text>{`${profile.name} ${place.isCentred ? 'centred' : 'aside'} ${place.side}`}</Text>
        )}
      />,
    );

    expect(drawn.getByText('Mia aside 168')).toBeTruthy();
    expect(drawn.getByText('Dan centred 168')).toBeTruthy();
  });

  it('starts on the last face where it is asked to start beyond the end', async () => {
    const drawn = await render(
      <AFaceRow
        profiles={[MIA, DAN]}
        startAt={7}
        drawFace={(profile) => <Text>{`face of ${profile.name}`}</Text>}
      />,
    );

    expect(drawn.getByText('Dan')).toBeTruthy();
  });

  it('says the face in the middle needs a PIN set up where it does', async () => {
    const drawn = await render(
      <AFaceRow
        profiles={[DAN, SAM]}
        startAt={1}
        drawFace={(profile) => <Text>{`face of ${profile.name}`}</Text>}
      />,
    );

    expect(drawn.getByText('PIN setup required')).toBeTruthy();
  });

  it('keeps that line hidden for a face that needs nothing set up', async () => {
    const drawn = await render(
      <AFaceRow
        profiles={[DAN, SAM]}
        startAt={0}
        drawFace={(profile) => <Text>{`face of ${profile.name}`}</Text>}
      />,
    );

    expect(drawn.queryByText('PIN setup required')).toBeNull();
  });

  it('draws nothing beneath where there is nobody', async () => {
    const drawn = await render(
      <AFaceRow profiles={[]} startAt={0} drawFace={() => <Text>face</Text>} />,
    );

    expect(drawn.queryByText('face')).toBeNull();
    expect(drawn.queryByText('PIN setup required')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AFaceRow.displayName).toBe('AFaceRow');
  });
});
