import { Icon } from "@/components/ui/icon";
import { NoWrap } from "@/components/ui/no-wrap";
import { Section } from "@/components/ui/section";
import { SECTION_IDS } from "@/constants";
import styles from "./faq.module.css";

const QUESTIONS = [
  {
    id: "nace",
    question: (
      <>
        Що таке <NoWrap>NACE 2.1-UA</NoWrap>?
      </>
    ),
    answer: (
      <>
        Це нова редакція Класифікації видів економічної діяльності, затверджена наказом Держстату
        від 28.10.2025 <NoWrap>№ 191</NoWrap>. Вона діє з 1 січня 2027 року, побудована на
        європейській класифікації NACE Rev. 2.1 і поступово замінить <NoWrap>КВЕД-2010</NoWrap> (
        <NoWrap>ДК 009:2010</NoWrap>).
      </>
    ),
  },
  {
    id: "deadline",
    question: "Чи треба терміново змінювати КВЕДи?",
    answer: (
      <>
        Ні. Протягом 2027 року діють обидві класифікації — <NoWrap>КВЕД-2010</NoWrap> і{" "}
        <NoWrap>NACE 2.1-UA</NoWrap>, тож поки можна працювати за старими кодами. Офіційний порядок
        зміни кодів у ЄДР ще не затверджено.{" "}
        <a href={`#${SECTION_IDS.subscribe}`}>Підпишіться на сповіщення</a> — повідомимо, щойно він
        з’явиться.
      </>
    ),
  },
  {
    id: "registry",
    question: "Чи заміняться КВЕДи в ЄДР автоматично?",
    answer:
      "Ні. Держстат перекодує бізнес лише у власному статистичному реєстрі. Щоб змінити коди в ЄДР, потрібно буде подати заяву, коли затвердять порядок: ФОП — через портал Дія, державному реєстратору або нотаріусу; ТОВ — державному реєстратору або нотаріусу.",
  },
  {
    id: "advice",
    question: "Чи це юридична консультація?",
    answer:
      "Ні, це попередня автоматична перевірка за офіційними джерелами. Для складних випадків — наприклад, коли один КВЕД розділено на кілька нових кодів — радимо звернутися до юриста.",
  },
  {
    id: "price",
    question: "Скільки коштує перевірка КВЕДів?",
    answer: "Перевірка безкоштовна.",
  },
  {
    id: "sources",
    question: "Звідки ви берете дані?",
    answer: (
      <>
        З офіційної таблиці відповідності Держстату між <NoWrap>КВЕД-2010</NoWrap> і{" "}
        <NoWrap>NACE 2.1-UA</NoWrap> та з Податкового кодексу України.
      </>
    ),
  },
];

export function Faq() {
  return (
    <Section
      id={SECTION_IDS.faq}
      layout="split"
      isContinued
      title="Часті питання про нові КВЕДи"
      lead={
        <>
          Коротко про перехід з <NoWrap>КВЕД-2010</NoWrap> на <NoWrap>NACE 2.1-UA</NoWrap> та нашу
          перевірку.
        </>
      }
    >
      <div className={styles["list"]}>
        {QUESTIONS.map(({ id, question, answer }, index) => (
          <details key={id} open={index === 0} className={styles["item"]}>
            <summary className={styles["summary"]}>
              <h3 className={styles["question"]}>{question}</h3>
              <span className={styles["icon"]}>
                <Icon size={18} strokeWidth={2.4}>
                  <path d="m6 9 6 6 6-6" />
                </Icon>
              </span>
            </summary>
            <p className={styles["answer"]}>{answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
