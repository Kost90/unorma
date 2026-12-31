import { Audience } from "@/features/audience";
import { Checker } from "@/features/checker";
import { ComingSoon } from "@/features/coming-soon";
import { Faq } from "@/features/faq";
import { Footer } from "@/features/footer";
import { Header } from "@/features/header";
import { Hero, ReportPreview } from "@/features/hero";
import { HowItWorks } from "@/features/how-it-works";
import { LawyerHelp } from "@/features/lawyer-help";
import { ReportExample } from "@/features/report-example";
import { Sources } from "@/features/sources";
import { Subscribe } from "@/features/subscribe";

// TODO: LawyerHelp, Faq and Subscribe have only a title so far. Their content follows `Unorma — лендинг.html`.
export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <Hero>
          <Checker aside={<ReportPreview />} />
        </Hero>
        <Sources />
        <HowItWorks />
        <ReportExample />
        <Audience />
        <ComingSoon />
        <LawyerHelp />
        <Faq />
        <Subscribe />
      </main>
      <Footer />
    </>
  );
}
