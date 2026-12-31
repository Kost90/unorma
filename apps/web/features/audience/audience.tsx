import { FeatureCard } from "@/components/ui/feature-card";
import { Icon } from "@/components/ui/icon";
import { NoWrap } from "@/components/ui/no-wrap";
import { Section } from "@/components/ui/section";
import { Tag } from "@/components/ui/tag";
import { SECTION_IDS } from "@/constants";
import styles from "./audience.module.css";

const ICON_SIZE = 20;

const AUDIENCES = [
  {
    title: "Для ФОП",
    tone: "pink",
    isComingSoon: false,
    icon: (
      <Icon size={ICON_SIZE}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
      </Icon>
    ),
    text: (
      <>
        Дізнайтеся, які коди <NoWrap>NACE 2.1-UA</NoWrap> відповідають вашим КВЕДам і чи збережеться
        ваша група єдиного податку.
      </>
    ),
  },
  {
    title: "Для ТОВ",
    tone: "green",
    isComingSoon: false,
    icon: (
      <Icon size={ICON_SIZE}>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10 21v-3h4v3" />
      </Icon>
    ),
    text: (
      <>
        Перевірте види діяльності компанії ще до змін у ЄДР: нові коди та ризики для{" "}
        <NoWrap>3 групи</NoWrap> єдиного податку.
      </>
    ),
  },
  {
    title: "Для бухгалтерів і юристів",
    tone: "orange",
    isComingSoon: true,
    icon: (
      <Icon size={ICON_SIZE}>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
      </Icon>
    ),
    text: "Перевіряйте КВЕДи всіх клієнтів в одному місці — незабаром.",
  },
] as const;

export function Audience() {
  return (
    <Section
      id={SECTION_IDS.audience}
      title="Для кого перевірка КВЕДів"
      lead={
        <>
          Перевірка переходу з <NoWrap>КВЕД-2010</NoWrap> на <NoWrap>NACE 2.1-UA</NoWrap> для
          підприємців і компаній — безкоштовно та без реєстрації.
        </>
      }
    >
      <ul className={styles["list"]}>
        {AUDIENCES.map(({ title, tone, isComingSoon, icon, text }) => (
          <li key={title}>
            <FeatureCard
              icon={icon}
              tone={tone}
              title={title}
              badge={isComingSoon && <Tag tone="warning">Скоро</Tag>}
            >
              {text}
            </FeatureCard>
          </li>
        ))}
      </ul>
    </Section>
  );
}
