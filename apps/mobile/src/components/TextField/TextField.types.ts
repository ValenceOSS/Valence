import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

type TextFieldAction = {
  icon: AGlyph;
  label: string;
  onPress: () => void;
};

type TextFieldFills = 'username' | 'password' | 'newPassword' | 'url' | 'oneTimeCode' | 'none';

type TextFieldProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  isSecret?: boolean;
  keyboard?: 'default' | 'url' | 'search' | 'code';
  onSubmit?: () => void;
  onLeave?: () => void;
  action?: TextFieldAction;
  isBare?: boolean;
  isLabelHidden?: boolean;
  fills?: TextFieldFills;
  isOffScreen?: boolean;
  hasFocusOnMount?: boolean;
  hint?: string;
};

export type { TextFieldAction, TextFieldFills, TextFieldProps };
