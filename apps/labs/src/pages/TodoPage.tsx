import { STATUS_LABEL } from '@ValenceLabsSite/lab/STATUS_LABEL';

const TodoPage = ({
  name,
  replaces,
  status,
}: {
  name: string;
  replaces: string;
  status: string;
}) => (
  <div className="todo">
    <p>
      <span className="status" data-status={status}>
        {STATUS_LABEL[status] ?? status}
      </span>
    </p>
    <p>
      {name} hasn't been designed yet. It will replace today's <b>{replaces}</b>.
    </p>
  </div>
);
TodoPage.displayName = 'TodoPage';

export { TodoPage };
