import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";

type ToolbarOption = {
  id: string;
  label: string;
  icon?: Glyph | undefined;
  group?: string | null | undefined;
};

type ToolbarChoiceProps = {
  label: string;
  options: readonly ToolbarOption[];
  value: string;
  onValueChange: (value: string) => void;
  icon?: Glyph | undefined;
  count?: number | undefined;
  disabled?: boolean | undefined;
};

export type { ToolbarChoiceProps, ToolbarOption };
