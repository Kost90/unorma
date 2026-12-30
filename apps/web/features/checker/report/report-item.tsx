import type { SingleTaxProfile } from "@unorma/shared/constants";
import type {
  KvedMapping,
  MappingResponse,
  NaceCandidate,
  RuleFinding,
} from "@unorma/shared/schemas";
import { StatusBadge } from "@/components/ui/status-badge";
import { findVerdict, getMappingStatus } from "../lib/find-verdict";
import { getTaxBadge } from "../lib/get-tax-badge";
import styles from "./report-item.module.css";

type Rules = MappingResponse["rules"];

type ReportItemProps = {
  item: KvedMapping;
  rules: Rules;
  profile: SingleTaxProfile;
};

export function ReportItem({ item, rules, profile }: ReportItemProps) {
  return (
    <li className={styles["item"]}>
      <div className={styles["row"]}>
        <h3 className={styles["heading"]}>
          {item.kvedCode} <span>{item.title ?? "Такого коду немає в КВЕД-2010"}</span>
        </h3>
        <MappingBadge item={item} />
      </div>
      {item.candidates.length > 0 && (
        <ul className={styles["candidates"]} aria-label={`Нові коди для ${item.kvedCode}`}>
          {item.candidates.map((candidate) => (
            <Candidate
              key={candidate.naceCode}
              kvedCode={item.kvedCode}
              candidate={candidate}
              rules={rules}
              profile={profile}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function MappingBadge({ item }: { item: KvedMapping }) {
  switch (getMappingStatus(item)) {
    case "unchanged":
      return <StatusBadge tone="ok">Номер коду не зміниться</StatusBadge>;
    case "renamed":
      return <StatusBadge tone="ok">Код зміниться</StatusBadge>;
    case "choice":
      return (
        <StatusBadge tone="warning">
          {`Варіантів: ${item.candidates.length}. Потрібен ваш вибір`}
        </StatusBadge>
      );
    case "not-found":
      return <StatusBadge tone="warning">Відповідник не знайдено</StatusBadge>;
  }
}

type CandidateProps = {
  kvedCode: string;
  candidate: NaceCandidate;
  rules: Rules;
  profile: SingleTaxProfile;
};

function Candidate({ kvedCode, candidate, rules, profile }: CandidateProps) {
  const verdict = findVerdict(candidate, profile);
  const badge = verdict && getTaxBadge(verdict);
  return (
    <li className={styles["candidate"]}>
      <div className={styles["row"]}>
        <p>
          <strong>
            <span aria-hidden="true">→ </span>
            {candidate.naceCode}
          </strong>{" "}
          {candidate.title}
        </p>
        {badge && <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>}
      </div>
      {verdict?.findings.map((finding) => (
        <Finding
          key={finding.ruleId}
          finding={finding}
          rule={rules.find(({ ruleId }) => ruleId === finding.ruleId)}
        />
      ))}
      {candidate.movedActivities !== null && (
        <details className={styles["details"]}>
          <summary>Що переходить із {kvedCode}</summary>
          <p className={styles["activities"]}>{candidate.movedActivities}</p>
        </details>
      )}
    </li>
  );
}

function Finding({ finding, rule }: { finding: RuleFinding; rule: Rules[number] | undefined }) {
  return (
    <div className={styles["finding"]}>
      <p>{describeFinding(finding)}</p>
      {rule && (
        <details className={styles["details"]}>
          <summary>{rule.title}</summary>
          <p>{rule.message}</p>
          <a href={rule.legalRef.url} target="_blank" rel="noreferrer">
            {rule.legalRef.title}
          </a>
        </details>
      )}
    </div>
  );
}

function describeFinding({ reason, condition }: RuleFinding): string {
  switch (reason) {
    case "forbidden":
      return condition === undefined ? "Діяльність заборонена" : `Заборонено ${condition}`;
    case "partly-forbidden":
      return `Заборонено ${condition ?? "частину діяльності"}`;
    case "partly-allowed":
      // The condition itself starts with "лише".
      return `Дозволено ${condition ?? "лише частину діяльності"}`;
    case "not-in-allowed-list":
      return "Немає в переліку дозволених видів діяльності";
  }
}
