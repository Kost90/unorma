/** What the checker shows for ФОП, 2 група. A test compares the rows with the classifier and the single-tax rules. */
export const EXAMPLE_ROWS = [
  {
    kvedCode: "85.59",
    title: "Інші види освіти, н.в.і.у.",
    naceCodes: ["85.59"],
    status: { tone: "ok", label: "Номер коду не зміниться" },
  },
  {
    kvedCode: "62.01",
    title: "Комп’ютерне програмування",
    naceCodes: ["62.10"],
    status: { tone: "ok", label: "Код зміниться" },
  },
  {
    kvedCode: "96.02",
    title: "Надання послуг перукарнями та салонами краси",
    naceCodes: ["96.21", "96.22"],
    status: { tone: "warning", label: "Потрібен ваш вибір" },
  },
  {
    kvedCode: "71.20",
    title: "Технічні випробування та дослідження",
    naceCodes: ["71.20"],
    status: { tone: "danger", label: "Не підходить для 2 групи" },
  },
] as const;

export const EXAMPLE_SUMMARY = [
  { tone: "ok", label: "2 без ризиків" },
  { tone: "warning", label: "1 потребує вибору" },
  { tone: "danger", label: "1 ризик" },
] as const;

/** The same texts as in `buildActionPlan` of the checker: change them together. */
export const EXAMPLE_PLAN = [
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
      "Оберіть один або кілька нових кодів для 96.02. Варіантів: 2",
      "Вирішіть, як бути з 71.20: ця діяльність не дозволена на вибраній групі єдиного податку",
      "Подайте заяву про зміну кодів у ЄДР за затвердженим порядком",
    ],
  },
  {
    stage: 3,
    title: "Після змін у ЄДР",
    steps: ["Перевірте нові коди у виписці з ЄДР", "Оновіть коди в документах, де вони вказані"],
  },
] as const;
