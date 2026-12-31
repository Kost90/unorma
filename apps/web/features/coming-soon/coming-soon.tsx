import { Icon } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import styles from "./coming-soon.module.css";
import { SpotlightCard } from "./spotlight-card";

const ICON_SIZE = 24;
const ICON_STROKE = 2;

const PLANS = [
  {
    title: "Ліцензії та строки їх дії",
    text: "Які ліцензії потрібні для ваших видів діяльності та коли закінчується строк їх дії.",
    tone: "purple",
    icon: (
      <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="11" r="2" />
        <path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M14 10h4M14 14h3" />
      </Icon>
    ),
  },
  {
    title: "Військовий облік працівників",
    text: "Що потрібно роботодавцю для ведення військового обліку.",
    tone: "red",
    icon: (
      <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
        <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.8 3.5 6" />
      </Icon>
    ),
  },
  {
    title: "Нагадування про продовження",
    text: "Повідомимо заздалегідь, коли час продовжити ліцензію або дозвіл.",
    tone: "yellow",
    icon: (
      <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE}>
        <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z" />
        <path d="M10 21h4" />
      </Icon>
    ),
  },
  {
    title: "Перевірка можливості будівництва",
    text: "Чи можна будувати на вибраній ділянці та які є обмеження.",
    tone: "green",
    icon: (
      <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE}>
        <path d="M3 21h18" />
        <path d="M5 21V10l7-5 7 5v11" />
        <path d="M10 21v-5h4v5" />
      </Icon>
    ),
  },
] as const;

export function ComingSoon() {
  return (
    <Section
      title="Незабаром в Unorma"
      lead="Плануємо додати інші перевірки та нагадування для ФОП і ТОВ."
      isContinued
    >
      <ul className={styles["list"]}>
        {PLANS.map(({ title, text, tone, icon }) => (
          <li key={title}>
            <SpotlightCard tone={tone} icon={icon} title={title}>
              {text}
            </SpotlightCard>
          </li>
        ))}
      </ul>
    </Section>
  );
}
