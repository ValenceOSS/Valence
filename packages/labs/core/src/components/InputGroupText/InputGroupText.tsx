import type { ComponentProps } from 'react';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroupContext';

/** A fixed piece of text joined to an input, such as https:// before an address or a domain after it. */
const InputGroupText = ({ className, ...rest }: ComponentProps<'span'>) => {
  const group = useInputGroup();
  return (
    <span
      {...rest}
      aria-hidden="true"
      className={['v-input-addon', className].filter(Boolean).join(' ')}
      data-size={group?.size ?? 'md'}
    />
  );
};
InputGroupText.displayName = 'InputGroupText';

export { InputGroupText };
