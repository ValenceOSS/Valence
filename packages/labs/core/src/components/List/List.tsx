import type { ListProps } from './List.types';
import './list.css';

/** Stacks rows with a hairline between them and nothing around them, so a panel of settings or facts reads as one continuous thing. */
const List = ({ children, inset = false, className }: ListProps) => (
  <div
    className={['v-list', className].filter(Boolean).join(' ')}
    data-inset={inset ? '' : undefined}
  >
    {children}
  </div>
);
List.displayName = 'List';

export { List };
