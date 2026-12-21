import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { ImagePlus } from '@keyline-icons/react-native';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { AFace } from '@ValenceMobile/components/AFace/AFace';
import { AFaceEditor } from '@ValenceMobile/components/AFaceEditor/AFaceEditor';
import type { AFaceChoice } from '@ValenceMobile/components/AFaceEditor/AFaceEditor.types';
import { AColourGroup } from '@ValenceMobile/components/AColourGroup/AColourGroup';
import { AGlassRing } from '@ValenceMobile/components/AGlassRing/AGlassRing';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { AnAccountRow } from '@ValenceMobile/components/AnAccountRow/AnAccountRow';
import { Button } from '@ValenceMobile/components/Button/Button';
import { TextField } from '@ValenceMobile/components/TextField/TextField';
import { Words } from '@ValenceMobile/components/Words/Words';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { sendAPhoto } from '@ValenceMobile/platform/sendAPhoto';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';
import { isColouredByItsPicture } from '@ValenceContracts/functions/isColouredByItsPicture';

const FACE = 120;

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 14 },
  row: { gap: 12, padding: 16 },
});

/**
 * Who the profile is: its picture in a ring of glass, which opens the editor that changes it as the
 * button under it does, its name, and its colour. Each change is kept the moment it is made: a new
 * picture or colour as soon as it is chosen, its photo sent first where it is one, and the name
 * once somebody is done typing it, leaving the name as it was where the field is left empty. A
 * change that is not kept says so and leaves what was typed in the field to try again.
 */
const TheProfile = () => {
  const colours = useTheColours();
  const change = useProfileChange();
  const asked = useQuery(profileQueries.watching());
  const profile = asked.data ?? null;
  const [name, setName] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const naming = useRef<string | null>(null);

  if (profile === null) {
    return asked.isPending ? (
      <ASpinner colour={colours.textMuted} />
    ) : (
      <Words tone="danger">{say('phone.theAccount.theProfile.thatProfileCouldNotBeRead')}</Words>
    );
  }

  /**
   * Keeps the name typed, once somebody is done typing it, unless it is empty or unchanged.
   */
  const keepName = () => {
    if (name === null) {
      return;
    }

    const typed = name;
    const trimmed = typed.trim();

    if (trimmed === '' || trimmed === profile.name) {
      setName(null);

      return;
    }

    if (naming.current === trimmed) {
      return;
    }

    naming.current = trimmed;
    setRefusal(null);
    void change({ name: trimmed }).then((isKept) => {
      naming.current = null;

      if (!isKept) {
        setRefusal(say('common.thoseChangesWereNotSaved'));

        return;
      }

      setName((was) => (was === typed ? null : was));
    });
  };

  /**
   * Keeps a picture and colour chosen in the editor, sending its photo first where it is one.
   *
   * @param choice - What was chosen in the editor.
   */
  const keepFace = async (choice: AFaceChoice) => {
    setRefusal(null);

    if (choice.file !== null) {
      setPicked(choice.file);
      setIsSending(true);

      const turnedDown = await sendAPhoto(`/api/profiles/${profile.id}/photo`, choice.file);

      if (turnedDown !== null) {
        setIsSending(false);
        setPicked(null);
        setRefusal(turnedDown);

        return;
      }
    }

    const isKept = await change({ avatar: choice.avatar, colour: choice.colour });

    setIsSending(false);
    setPicked(null);

    if (!isKept) {
      setRefusal(say('common.thoseChangesWereNotSaved'));
    }
  };

  return (
    <>
      <View style={styles.head}>
        <Button
          tone="bare"
          label={say('common.changePicture')}
          onPress={() => {
            setIsEditing(true);
          }}
        >
          <AGlassRing side={FACE}>
            <AFace profile={profile} picked={picked} side={FACE} isBare />
          </AGlassRing>
        </Button>
      </View>

      <AGroup>
        <AnAccountRow
          icon={ImagePlus}
          says={say('common.changePicture')}
          isBusy={isSending}
          onPress={() => {
            setIsEditing(true);
          }}
        />
      </AGroup>

      <AGroup title={say('common.name')}>
        <View style={styles.row}>
          <TextField
            label={say('common.name')}
            value={name ?? profile.name}
            onValueChange={setName}
            onSubmit={keepName}
            onLeave={keepName}
            placeholder={say('common.yourName')}
            isLabelHidden
          />
        </View>
      </AGroup>

      {isColouredByItsPicture(profile.avatar) ? null : (
        <AColourGroup
          value={profile.colour}
          onChoose={(colour) => {
            setRefusal(null);
            void change({ colour }).then((isKept) => {
              if (!isKept) {
                setRefusal(say('common.thoseChangesWereNotSaved'));
              }
            });
          }}
        />
      )}

      {refusal === null ? null : <Words tone="danger">{refusal}</Words>}

      <AFaceEditor
        key={isEditing ? 'open' : 'shut'}
        isOpen={isEditing}
        profile={profile}
        onClose={() => {
          setIsEditing(false);
        }}
        onUse={(choice) => {
          setIsEditing(false);
          void keepFace(choice);
        }}
      />
    </>
  );
};

TheProfile.displayName = 'TheProfile';

export { TheProfile };
