import { Section } from "@/components/ui/section";
import { SECTION_IDS } from "@/constants";

export function Subscribe() {
  return (
    <Section id={SECTION_IDS.subscribe} title="Повідомимо, коли затвердять порядок переходу" />
  );
}
