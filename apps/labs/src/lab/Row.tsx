import { type ReactNode } from 'react';
import '@ValenceLabsSite/styles/demo.css';

const Row = ({ children }: { children: ReactNode }) => <div className="row">{children}</div>;
Row.displayName = 'Row';

export { Row };
