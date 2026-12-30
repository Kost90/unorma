import { NoWrap } from "@/components/ui/no-wrap";
import { StatusBadge } from "@/components/ui/status-badge";
import { EXAMPLE_ROWS } from "./constants";
import styles from "./example-table.module.css";

/** `labelledBy`: the `id` of the heading that names the table. */
export function ExampleTable({ labelledBy }: { labelledBy: string }) {
  return (
    <table className={styles["table"]} aria-labelledby={labelledBy}>
      <thead>
        <tr>
          <th scope="col">
            Ваш <NoWrap>КВЕД-2010</NoWrap>
          </th>
          <th scope="col">
            Код <NoWrap>NACE 2.1-UA</NoWrap>
          </th>
          <th scope="col">Статус</th>
        </tr>
      </thead>
      <tbody>
        {EXAMPLE_ROWS.map(({ kvedCode, title, naceCodes, status }) => (
          <tr key={kvedCode}>
            <th scope="row">
              <span className={styles["code"]}>{kvedCode}</span>{" "}
              <span className={styles["title"]}>{title}</span>
            </th>
            <td className={styles["newCodes"]}>{naceCodes.join(", ")}</td>
            <td>
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
