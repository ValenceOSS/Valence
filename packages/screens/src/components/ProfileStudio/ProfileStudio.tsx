import { useState } from 'react';
import { ChevronLeft as BackIcon, Palette as ThemeIcon } from '@keyline-icons/react';
import { AnimatedHeight } from '@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight';
import { AvatarBorder } from '@ValenceLabs/core/components/AvatarBorder/AvatarBorder';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ChoiceTile } from '@ValenceLabs/core/components/ChoiceTile/ChoiceTile';
import { ColourInput } from '@ValenceLabs/core/components/ColourInput/ColourInput';
import { GradientTile } from '@ValenceLabs/core/components/GradientTile/GradientTile';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { StyledName } from '@ValenceLabs/core/components/StyledName/StyledName';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { BORDER_KINDS, NAME_EFFECTS } from '@ValenceContracts/schemas/ProfileLook';
import { LETTER_FONTS, PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { LOOK_COLOURS } from '@ValenceClient/profiles/LOOK_COLOURS';
import { themeEndFor } from '@ValenceClient/profiles/themeEndFor';
import { FaceEditor } from '@ValenceScreens/components/FaceEditor/FaceEditor';
import { ProfileFace } from '@ValenceScreens/components/ProfileFace/ProfileFace';
import { LETTER_FONT_LOOKS } from '@ValenceScreens/library/LETTER_FONT_LOOKS';
import { faceOfDraft } from '@ValenceScreens/components/ProfileStudio/faceOfDraft';
import { say } from '@ValenceI18n/say';
import type {
  BorderKind,
  NameEffect,
  NameStyle,
  ProfileBorder,
} from '@ValenceContracts/schemas/ProfileLook';
import type { ProfileStudioProps } from './ProfileStudio.types';

const NO_BORDER = 'none' as const;

/**
 * Where somebody dresses their profile up, in the account's sidebar in place of its list: their
 * picture and the border around it, the style their name is written in and the two colours their
 * profile is lit with. Nothing is kept until it is saved, and the head above shows it all as it
 * changes; a bar at the foot offers saving or putting it back once anything has changed.
 *
 * @param profile - The profile watching.
 * @param draft - What it is being changed to.
 * @param onDraft - Told the draft changed.
 * @param isChanged - Whether the draft differs from what is kept.
 * @param isSaving - Whether it is being saved.
 * @param onSave - Keeps the draft.
 * @param onReset - Puts the draft back to what is kept.
 * @param onBack - Goes back to the account's list.
 */
const ProfileStudio = ({
  profile,
  draft,
  onDraft,
  isChanged,
  isSaving,
  onSave,
  onReset,
  onBack,
}: ProfileStudioProps) => {
  const [opened, setOpened] = useState<'border' | 'name' | null>(null);
  const [isChoosingPicture, setIsChoosingPicture] = useState(false);
  const { look } = draft;
  const face = faceOfDraft(profile, draft);
  const border: ProfileBorder = look.border ?? {
    kind: 'ring',
    colour: profile.colour,
    to: LOOK_COLOURS.light,
  };
  const nameStyle: NameStyle = look.nameStyle ?? {
    font: PLUS_JAKARTA_SANS_AS_STORED,
    colour: profile.colour,
    to: null,
    effect: 'none',
  };
  const font = LETTER_FONT_LOOKS[nameStyle.font];
  const hasOwnPicture = face.profile.avatar.kind !== 'initial';

  const borderNames: Record<typeof NO_BORDER | BorderKind, string> = {
    none: say('screens.profileStudio.borders.none'),
    ring: say('screens.profileStudio.borders.ring'),
    gradient: say('screens.faceEditor.letterStudio.gradient'),
    glow: say('screens.profileStudio.effects.glow'),
    dashed: say('screens.profileStudio.borders.dashed'),
    double: say('screens.profileStudio.borders.double'),
  };
  const effectNames: Record<NameEffect, string> = {
    none: say('screens.profileStudio.borders.none'),
    glow: say('screens.profileStudio.effects.glow'),
    shadow: say('screens.profileStudio.effects.shadow'),
    outline: say('screens.profileStudio.effects.outline'),
  };

  const toggle = (part: 'border' | 'name') => {
    setOpened(opened === part ? null : part);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-1 px-3 pb-2">
        <Button
          variant="ghost"
          size="sm"
          shape="pill"
          icon={BackIcon}
          label={say('common.back')}
          onClick={onBack}
        />
        <h2 className="m-0 text-sm font-semibold text-text">
          {say('screens.profileStudio.title')}
        </h2>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 pb-4">
        <Section title={say('screens.profileStudio.avatarAndBorder')}>
          <div className="grid grid-cols-2 gap-3">
            <ChoiceTile
              label={say('common.changePicture')}
              onClick={() => {
                setIsChoosingPicture(true);
              }}
              {...(hasOwnPicture
                ? {
                    removeLabel: say('screens.profileStudio.removePicture'),
                    onRemove: () => {
                      onDraft({
                        ...draft,
                        face: {
                          avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
                          photo: null,
                          colour: face.profile.colour,
                        },
                      });
                    },
                  }
                : {})}
            >
              <AvatarBorder
                kind={look.border?.kind ?? null}
                colour={border.colour}
                to={border.to}
                className="size-20"
              >
                <ProfileFace profile={face.profile} pending={face.pending} className="text-2xl" />
              </AvatarBorder>
            </ChoiceTile>

            <ChoiceTile
              label={say('screens.profileStudio.changeBorder')}
              onClick={() => {
                toggle('border');
              }}
              {...(look.border === null
                ? {}
                : {
                    removeLabel: say('screens.profileStudio.removeBorder'),
                    onRemove: () => {
                      onDraft({ ...draft, look: { ...look, border: null } });
                    },
                  })}
            >
              <AvatarBorder
                kind={look.border?.kind ?? 'dashed'}
                colour={look.border === null ? 'var(--color-muted)' : border.colour}
                to={border.to}
                className="size-20"
              >
                <span className="rounded-[50%] bg-surface [corner-shape:round]" />
              </AvatarBorder>
            </ChoiceTile>
          </div>

          <AnimatedHeight>
            {opened === 'border' ? (
              <div className="flex flex-col gap-4 pt-1">
                <RadioGroup
                  look="pictures"
                  label={say('screens.profileStudio.border')}
                  hideLabel
                  value={look.border?.kind ?? NO_BORDER}
                  onValueChange={(next) => {
                    const kind = BORDER_KINDS.find((one) => one === next);

                    onDraft({
                      ...draft,
                      look: { ...look, border: kind === undefined ? null : { ...border, kind } },
                    });
                  }}
                >
                  {[NO_BORDER, ...BORDER_KINDS].map((kind) => {
                    const drawn = BORDER_KINDS.find((one) => one === kind) ?? null;

                    return (
                      <Radio
                        key={kind}
                        value={kind}
                        label={borderNames[kind]}
                        picture={
                          <AvatarBorder
                            kind={drawn}
                            colour={border.colour}
                            to={border.to}
                            className="size-14 [--bw:2.5px]"
                          >
                            <ProfileFace profile={face.profile} pending={face.pending} />
                          </AvatarBorder>
                        }
                      />
                    );
                  })}
                </RadioGroup>

                <div className="flex items-center gap-5">
                  {[
                    { key: 'colour', label: say('common.colour'), value: border.colour },
                    {
                      key: 'to',
                      label: say('screens.profileStudio.secondColour'),
                      value: border.to,
                    },
                  ].map((end) => (
                    <div key={end.key} className="flex items-center gap-2.5">
                      <ColourInput
                        look="swatch"
                        className="[--h:2rem]"
                        aria-label={end.label}
                        value={end.value}
                        onValueChange={(next) => {
                          onDraft({
                            ...draft,
                            look: {
                              ...look,
                              border:
                                end.key === 'colour'
                                  ? { ...border, colour: next }
                                  : { ...border, to: next },
                            },
                          });
                        }}
                      />
                      <span aria-hidden className="text-xs text-muted">
                        {end.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </AnimatedHeight>
        </Section>

        <Section title={say('screens.profileStudio.nameStyle')}>
          <ChoiceTile
            label={say('screens.profileStudio.changeNameStyle')}
            shape="wide"
            onClick={() => {
              toggle('name');
            }}
            {...(look.nameStyle === null
              ? {}
              : {
                  removeLabel: say('screens.profileStudio.removeNameStyle'),
                  onRemove: () => {
                    onDraft({ ...draft, look: { ...look, nameStyle: null } });
                  },
                })}
          >
            <StyledName
              family={font.family}
              weight={font.weight}
              colour={look.nameStyle === null ? undefined : nameStyle.colour}
              to={nameStyle.to}
              effect={nameStyle.effect}
              className="px-2 text-2xl text-text"
            >
              {profile.name}
            </StyledName>
          </ChoiceTile>

          <AnimatedHeight>
            {opened === 'name' ? (
              <div className="flex flex-col gap-4 pt-1">
                <RadioGroup
                  look="cards"
                  label={say('common.font')}
                  hideLabel
                  value={nameStyle.font}
                  onValueChange={(next) => {
                    const picked = LETTER_FONTS.find((one) => one === next);

                    if (picked !== undefined) {
                      onDraft({
                        ...draft,
                        look: { ...look, nameStyle: { ...nameStyle, font: picked } },
                      });
                    }
                  }}
                >
                  {LETTER_FONTS.map((option) => {
                    const shown = LETTER_FONT_LOOKS[option];

                    return (
                      <Radio
                        key={option}
                        value={option}
                        label={shown.name}
                        picture={
                          <span
                            className="flex items-center justify-center text-xl text-text"
                            style={{ fontFamily: shown.family, fontWeight: shown.weight }}
                          >
                            {say('screens.profileStudio.fontSample')}
                          </span>
                        }
                      />
                    );
                  })}
                </RadioGroup>

                <ToggleGroup
                  label={say('screens.profileStudio.paint')}
                  size="sm"
                  fill
                  value={nameStyle.to === null ? 'one' : 'gradient'}
                  onValueChange={(next) => {
                    onDraft({
                      ...draft,
                      look: {
                        ...look,
                        nameStyle: {
                          ...nameStyle,
                          to: next === 'gradient' ? LOOK_COLOURS.light : null,
                        },
                      },
                    });
                  }}
                >
                  <Toggle value="one">{say('screens.profileStudio.oneColour')}</Toggle>
                  <Toggle value="gradient">
                    {say('screens.faceEditor.letterStudio.gradient')}
                  </Toggle>
                </ToggleGroup>

                <div className="grid grid-cols-2 gap-2">
                  <ColourInput
                    size="sm"
                    aria-label={say('common.colour')}
                    value={nameStyle.colour}
                    onValueChange={(colour) => {
                      onDraft({ ...draft, look: { ...look, nameStyle: { ...nameStyle, colour } } });
                    }}
                  />
                  {nameStyle.to === null ? null : (
                    <ColourInput
                      size="sm"
                      aria-label={say('screens.profileStudio.secondColour')}
                      value={nameStyle.to}
                      onValueChange={(to) => {
                        onDraft({ ...draft, look: { ...look, nameStyle: { ...nameStyle, to } } });
                      }}
                    />
                  )}
                </div>

                <ToggleGroup
                  label={say('screens.profileStudio.effect')}
                  size="sm"
                  fill
                  value={nameStyle.effect}
                  onValueChange={(next) => {
                    const effect = NAME_EFFECTS.find((one) => one === next);

                    if (effect !== undefined) {
                      onDraft({ ...draft, look: { ...look, nameStyle: { ...nameStyle, effect } } });
                    }
                  }}
                >
                  {NAME_EFFECTS.map((effect) => (
                    <Toggle key={effect} value={effect}>
                      {effectNames[effect]}
                    </Toggle>
                  ))}
                </ToggleGroup>
              </div>
            ) : null}
          </AnimatedHeight>
        </Section>

        <Section
          title={say('screens.profileStudio.theme')}
          {...(look.theme === null
            ? {}
            : {
                actions: (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onDraft({ ...draft, look: { ...look, theme: null } });
                    }}
                  >
                    {say('screens.profileStudio.removeTheme')}
                  </Button>
                ),
              })}
        >
          <div className="grid grid-cols-2 gap-3">
            {look.theme === null ? (
              <ChoiceTile
                label={say('screens.profileStudio.addTheme')}
                showsLabel
                icon={ThemeIcon}
                onClick={() => {
                  onDraft({
                    ...draft,
                    look: {
                      ...look,
                      theme: { from: profile.colour, to: themeEndFor(profile.colour) },
                    },
                  });
                }}
              />
            ) : (
              <GradientTile
                className="col-span-2 aspect-[2/1]"
                from={look.theme.from}
                to={look.theme.to}
                fromLabel={say('screens.profileStudio.topColour')}
                toLabel={say('screens.profileStudio.bottomColour')}
                onChange={(from, to) => {
                  onDraft({ ...draft, look: { ...look, theme: { from, to } } });
                }}
              />
            )}
          </div>
        </Section>
      </div>

      {isChanged ? (
        <div className="mx-3 mb-3 flex flex-col gap-2 rounded-[calc(20px*var(--round))] bg-raised p-3 shadow-lg [corner-shape:round]">
          <p className="m-0 text-xs font-medium text-text">
            {say('screens.profileStudio.unsaved')}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onReset} disabled={isSaving}>
              {say('screens.profileStudio.reset')}
            </Button>
            <Button variant="primary" size="sm" onClick={onSave} loading={isSaving}>
              {say('screens.profileStudio.save')}
            </Button>
          </div>
        </div>
      ) : null}

      <FaceEditor
        isOpen={isChoosingPicture}
        onClose={() => {
          setIsChoosingPicture(false);
        }}
        profile={profile}
        start={draft.face ?? { avatar: profile.avatar, photo: null, colour: profile.colour }}
        onUse={(choice) => {
          setIsChoosingPicture(false);
          onDraft({ ...draft, face: choice });
        }}
      />
    </div>
  );
};

ProfileStudio.displayName = 'ProfileStudio';

export { ProfileStudio };
