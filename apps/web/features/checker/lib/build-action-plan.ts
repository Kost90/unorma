import type { ActionPlanStage, KvedMapping, SingleTaxProfile } from "@unorma/shared";
import { findVerdict } from "./find-verdict";

export function buildActionPlan(
  items: readonly KvedMapping[],
  profile: SingleTaxProfile,
): ActionPlanStage[] {
  return [
    {
      stage: 1,
      title: "Зараз",
      steps: [
        "Збережіть звіт або надішліть його бухгалтеру",
        "Підпишіться на сповіщення про порядок переходу",
      ],
    },
    {
      stage: 2,
      title: "Коли затвердять порядок переходу",
      steps: [
        ...items.flatMap((item) => getItemSteps(item, profile)),
        // For every code, also one that keeps its number: everyone has to register again in the ЄДР.
        "Подайте заяву про зміну кодів у ЄДР за затвердженим порядком",
      ],
    },
    {
      stage: 3,
      title: "Після змін у ЄДР",
      steps: ["Перевірте нові коди у виписці з ЄДР", "Оновіть коди в документах, де вони вказані"],
    },
  ];
}

function getItemSteps({ kvedCode, candidates }: KvedMapping, profile: SingleTaxProfile): string[] {
  if (candidates.length === 0) {
    return [`Уточніть новий код для ${kvedCode}: у таблиці відповідності його немає`];
  }
  const statuses = candidates.map((candidate) => findVerdict(candidate, profile)?.status);
  if (statuses.every((status) => status === "blocked")) {
    return [
      `Вирішіть, як бути з ${kvedCode}: ця діяльність не дозволена на вибраній групі єдиного податку`,
    ];
  }
  const steps: string[] = [];
  if (candidates.length > 1) {
    steps.push(
      `Оберіть один або кілька нових кодів для ${kvedCode}. Варіантів: ${candidates.length}`,
    );
  }
  if (statuses.some((status) => status === "warning" || status === "blocked")) {
    steps.push(`Перевірте умови єдиного податку для ${kvedCode}`);
  }
  return steps;
}
