import { MAX_CODES_PER_REQUEST } from "@unorma/shared/constants";
import { FeatureCard } from "@/components/ui/feature-card";
import { DocumentCheckIcon, Icon } from "@/components/ui/icon";
import { NoWrap } from "@/components/ui/no-wrap";
import { Section } from "@/components/ui/section";
import { SECTION_IDS } from "@/constants";
import styles from "./how-it-works.module.css";

const ICON_SIZE = 20;

const STEPS = [
  {
    title: "Введіть свої КВЕДи",
    tone: "purple",
    icon: (
      <Icon size={ICON_SIZE}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
        <path d="M8 11h6" />
      </Icon>
    ),
    text: (
      <>
        Вкажіть свої коди <NoWrap>КВЕД-2010</NoWrap> або знайдіть їх за назвою діяльності — до{" "}
        <NoWrap>{MAX_CODES_PER_REQUEST} кодів</NoWrap> за одну перевірку.
      </>
    ),
  },
  {
    title: "Перегляньте відповідність кодів",
    tone: "red",
    icon: <DocumentCheckIcon size={ICON_SIZE} />,
    text: (
      <>
        У звіті побачите, яким кодам <NoWrap>NACE 2.1-UA</NoWrap> відповідає кожен ваш КВЕД і де
        потрібен ваш вибір.
      </>
    ),
  },
  {
    title: "Уточніть групу єдиного податку",
    tone: "yellow",
    icon: (
      <Icon size={ICON_SIZE}>
        <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" />
        <circle cx="16" cy="6" r="2" />
        <circle cx="10" cy="12" r="2" />
        <circle cx="18" cy="18" r="2" />
      </Icon>
    ),
    text: "Виберіть свою групу у звіті — покажемо ризики для єдиного податку та план переходу.",
  },
] as const;

export function HowItWorks() {
  return (
    <Section
      id={SECTION_IDS.howItWorks}
      title="Як перевірити нові КВЕДи за 3 кроки"
      lead={
        <>
          Від ваших кодів <NoWrap>КВЕД-2010</NoWrap> до готового плану переходу на{" "}
          <NoWrap>NACE 2.1-UA</NoWrap> — приблизно за 2 хвилини.
        </>
      }
    >
      <ol className={styles["steps"]}>
        {STEPS.map(({ title, tone, icon, text }, index) => (
          <li key={title}>
            <FeatureCard icon={icon} tone={tone} eyebrow={`Крок ${index + 1}`} title={title}>
              {text}
            </FeatureCard>
          </li>
        ))}
      </ol>
    </Section>
  );
}
