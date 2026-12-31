import { Link } from "@ValenceLabs/core/components/Link/Link";
import { STATUS_LABEL } from "@ValenceLabsSite/lab/STATUS_LABEL";

type Item = { group: string; name: string; slug: string; replaces: string; status: string };

const Tracker = ({ items }: { items: readonly Item[] }) => {
  const groups = [...new Set(items.map((i) => i.group))];
  const done = items.filter((i) => i.status === "complete" || i.status === "in-repo").length;
  return (
    <div className="tracker">
      <div className="tracker-bar" role="img" aria-label={`${done} of ${items.length} complete`}>
        <div style={{ width: `${(done / items.length) * 100}%` }} />
        <span>
          {done} of {items.length} complete
        </span>
      </div>
      {groups.map((g) => (
        <section key={g}>
          <h2>{g}</h2>
          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Replaces today's</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items
                .filter((i) => i.group === g)
                .map((i) => (
                  <tr key={i.slug}>
                    <td>
                      <Link href={`#/${i.slug}`}>{i.name}</Link>
                    </td>
                    <td className="muted">{i.replaces}</td>
                    <td>
                      <span className="status" data-status={i.status}>
                        {STATUS_LABEL[i.status] ?? i.status}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
};
Tracker.displayName = "Tracker";

export { Tracker };
