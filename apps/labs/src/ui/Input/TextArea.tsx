import { Field } from '@base-ui/react/field';
import type { TextAreaProps } from './Input.types';
import './input.css';

/** Several lines of text, optionally starting a line high and growing with what is written. */
const TextArea = ({ size = 'md', code = false, grow = false, rows = 3, className, ...rest }: TextAreaProps) => (
  <span className={['v-input', 'v-textarea', className].filter(Boolean).join(' ')} data-size={size} data-code={code || undefined} data-grow={grow || undefined}>
    <Field.Control render={<textarea rows={grow ? 1 : rows} spellCheck={!code} {...rest} />} className="v-input-control" />
  </span>
);
TextArea.displayName = 'TextArea';

export { TextArea };
