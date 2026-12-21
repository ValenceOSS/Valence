import { render, screen, userEvent } from '@testing-library/react-native';
import { say } from '@ValenceI18n/say';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { AProfileRow } from './AProfileRow';

const SAM = aProfile({
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Sam',
  colour: '#3a8ee8',
  isOwner: false,
});

describe('AProfileRow', () => {
  it('is named for the profile, and opens it', async () => {
    const onPress = jest.fn();

    await render(<AProfileRow profile={SAM} onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: 'Sam' }));

    expect(onPress).toHaveBeenCalled();
  });

  it('says quietly that the owner is a grown-up and the owner', async () => {
    await render(<AProfileRow profile={aProfile()} onPress={jest.fn()} />);

    expect(
      screen.getByText(
        `${say('screens.householdProfiles.adult')} · ${say('screens.householdProfiles.owner')}`,
      ),
    ).toBeTruthy();
  });

  it('says a child has a PIN and may not ask for things, and marks its face', async () => {
    await render(
      <AProfileRow
        profile={{ ...SAM, isKids: true, hasPin: true, mayRequest: false }}
        onPress={jest.fn()}
      />,
    );

    expect(
      screen.getByText(
        [
          say('screens.householdProfiles.child'),
          say('screens.whoIsWatching.pin'),
          say('screens.householdProfiles.noRequests'),
        ].join(' · '),
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(say('screens.profileFace.kidsProfile'))).toBeTruthy();
    expect(screen.getByLabelText(say('screens.whoIsWatching.hasAPin'))).toBeTruthy();
  });

  it('says a profile needs a PIN before it can be chosen', async () => {
    await render(
      <AProfileRow profile={{ ...SAM, isKids: true, needsAPin: true }} onPress={jest.fn()} />,
    );

    expect(
      screen.getByText(
        `${say('screens.householdProfiles.child')} · ${say('screens.profileFace.pinSetupRequired')}`,
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(say('screens.profileFace.pinSetupRequired'))).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AProfileRow.displayName).toBe('AProfileRow');
  });
});
