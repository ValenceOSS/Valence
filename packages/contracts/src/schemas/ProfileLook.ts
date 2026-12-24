import { z } from 'zod';
import { LetterFontSchema } from './LetterFont';

const HexSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/iu)
  .transform((hex) => hex.toLowerCase());

const BORDER_KINDS = ['ring', 'gradient', 'glow', 'dashed', 'double'] as const;

const NAME_EFFECTS = ['none', 'glow', 'shadow', 'outline'] as const;

const ProfileBorderSchema = z.object({
  kind: z.enum(BORDER_KINDS),
  colour: HexSchema,
  to: HexSchema,
});

const NameStyleSchema = z.object({
  font: LetterFontSchema,
  colour: HexSchema,
  to: HexSchema.nullable(),
  effect: z.enum(NAME_EFFECTS),
});

const ProfileThemeSchema = z.object({ from: HexSchema, to: HexSchema });

const ProfileLookSchema = z.object({
  border: ProfileBorderSchema.nullable().catch(null).default(null),
  nameStyle: NameStyleSchema.nullable().catch(null).default(null),
  theme: ProfileThemeSchema.nullable().catch(null).default(null),
});

const PLAIN_LOOK = { border: null, nameStyle: null, theme: null } as const;

type BorderKind = (typeof BORDER_KINDS)[number];
type NameEffect = (typeof NAME_EFFECTS)[number];
type ProfileBorder = z.infer<typeof ProfileBorderSchema>;
type NameStyle = z.infer<typeof NameStyleSchema>;
type ProfileTheme = z.infer<typeof ProfileThemeSchema>;
type ProfileLook = z.infer<typeof ProfileLookSchema>;

export type { BorderKind, NameEffect, ProfileBorder, NameStyle, ProfileTheme, ProfileLook };

export {
  BORDER_KINDS,
  NAME_EFFECTS,
  PLAIN_LOOK,
  ProfileBorderSchema,
  NameStyleSchema,
  ProfileThemeSchema,
  ProfileLookSchema,
};
