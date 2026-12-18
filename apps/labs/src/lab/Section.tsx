import { type ReactNode } from 'react';
import '@ValenceLabsSite/styles/demo.css';

const Section = ({
  title,
  children,
  note,
}: {
  title: string;
  note?: ReactNode | undefined;
  children: ReactNode;
}) => (
  <section className="lab-section">
    <h2>{title}</h2>
    {note ? <p className="note">{note}</p> : null}
    <div className="demos">{children}</div>
  </section>
);
Section.displayName = 'Section';

export { Section };
