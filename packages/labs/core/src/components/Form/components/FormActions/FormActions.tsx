import type { ReactNode } from 'react';

type FormActionsProps = {
  children: ReactNode;
};

/** Lines up a form's buttons at its trailing edge, under the last field. */
const FormActions = ({ children }: FormActionsProps) => (
  <div className="mt-1 flex justify-end gap-2">{children}</div>
);
FormActions.displayName = 'FormActions';

export { FormActions };
