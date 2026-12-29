import { render, screen, userEvent } from '@testing-library/react-native';
import { t } from '@ValenceI18n/t';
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
        `${t('screens.householdProfiles.adult')} · ${t('screens.householdProfiles.owner')}`,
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
          t('screens.householdProfiles.child'),
          t('screens.whoIsWatching.pin'),
          t('screens.householdProfiles.noRequests'),
        ].join(' · '),
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(t('screens.profileFace.kidsProfile'))).toBeTruthy();
    expect(screen.getByLabelText(t('screens.whoIsWatching.hasAPin'))).toBeTruthy();
  });

  it('says a profile needs a PIN before it can be chosen', async () => {
    await render(
      <AProfileRow profile={{ ...SAM, isKids: true, needsAPin: true }} onPress={jest.fn()} />,
    );

    expect(
      screen.getByText(
        `${t('screens.householdProfiles.child')} · ${t('screens.profileFace.pinSetupRequired')}`,
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(t('screens.profileFace.pinSetupRequired'))).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AProfileRow.displayName).toBe('AProfileRow');
  });
});
