import type { Metadata } from "next";
import Link from "next/link";
import {
  PolicyLead,
  PolicyPage,
  PolicyParagraph,
  PolicySection,
} from "@/components/policy/PolicyPage";

export const metadata: Metadata = {
  title: "Editorial Standards",
  description:
    "The Mmwa Health Network editorial standards — accuracy, evidence, verification, attribution, independence and accountability in health journalism.",
  alternates: { canonical: "/editorial-standards" },
  openGraph: {
    title: "Editorial Standards — The Mmwa Health Network",
    description:
      "Accuracy, evidence, verification, attribution, independence and accountability in health journalism.",
    url: "/editorial-standards",
  },
};

export default function EditorialStandardsPage() {
  return (
    <PolicyPage title="Editorial Standards">
      <PolicyParagraph>
        At The Mmwa Health Network, I treat accuracy, context and accountability as editorial
        responsibilities, not optional extras. Health information affects real decisions, public
        understanding and the way people respond to developments in medicine, science and public
        health.
      </PolicyParagraph>
      <PolicyParagraph>
        My reporting is guided by the following standards. They define how I gather, verify, assess
        and present information, and the responsibilities I uphold in every piece of journalism
        published by The Mmwa Health Network.
      </PolicyParagraph>

      <PolicySection heading="1. Accuracy">
        <PolicyParagraph>
          I strive to ensure that every factual claim published by The Mmwa Health Network is
          accurate, verifiable and supported by reliable evidence. Names, dates, figures,
          quotations, locations and other material details are checked before publication.
        </PolicyParagraph>
        <PolicyParagraph>
          I do not knowingly publish false or misleading information. When an error is identified, I
          take responsibility for correcting it in accordance with my corrections policy.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="2. Evidence-Based Reporting">
        <PolicyParagraph>
          I base health, medical and scientific reporting on available evidence, prioritising
          peer-reviewed research, official guidance, clinical trial data, public health surveillance
          and statements from relevant experts.
        </PolicyParagraph>
        <PolicyParagraph>
          I assess the strength and limitations of the evidence behind a claim rather than treating
          every study, announcement or expert opinion as equally authoritative. Preliminary findings,
          observational studies and emerging research are presented in a way that reflects what the
          evidence can and cannot establish.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="3. Verification and Reliable Sourcing">
        <PolicyParagraph>
          I verify information against original sources wherever possible, including research
          papers, official documents, government announcements, public health agencies and named
          experts with relevant knowledge.
        </PolicyParagraph>
        <PolicyParagraph>
          I assess whether sources are credible, whether their claims are supported by evidence and
          whether additional verification is necessary. When information cannot be independently
          confirmed, I make that limitation clear. I do not present unverified claims as established
          facts.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="4. Originality and Attribution">
        <PolicyParagraph>
          I aim to produce original health journalism that contributes meaningful information,
          context or understanding beyond what is already available.
        </PolicyParagraph>
        <PolicyParagraph>
          When reporting relies on another publication, research organisation, news agency or
          source, I provide appropriate attribution. I distinguish original reporting from
          information obtained through secondary reporting and do not present another
          journalist&apos;s work as my own.
        </PolicyParagraph>
        <PolicyParagraph>
          I respect intellectual property and do not reproduce substantial portions of another
          publication&apos;s work without appropriate permission or a lawful basis.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="5. Clarity and Accessibility">
        <PolicyParagraph>
          I communicate health, medical and scientific information in clear, accurate and accessible
          language.
        </PolicyParagraph>
        <PolicyParagraph>
          I explain technical terms, research findings and public health developments in a way that
          readers can understand without sacrificing scientific meaning. I avoid unnecessary jargon,
          confusing language and unsupported simplifications.
        </PolicyParagraph>
        <PolicyParagraph>
          My goal is to help readers understand developments shaping health, medicine, science and
          public health across Kenya, Africa and the world.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="6. Human Dignity and Privacy">
        <PolicyParagraph>
          I treat people featured in my reporting with dignity, fairness and respect, particularly
          those affected by illness, disability, public health emergencies or other vulnerable
          circumstances.
        </PolicyParagraph>
        <PolicyParagraph>
          I exercise care when reporting on personal medical information, children, survivors of
          violence and individuals facing stigma or discrimination. I avoid unnecessary disclosure of
          private information and do not use people&apos;s suffering to attract attention.
        </PolicyParagraph>
        <PolicyParagraph>
          I consider the potential harm of publication and balance privacy concerns against
          legitimate public interest.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="7. Honest and Responsible Headlines">
        <PolicyParagraph>
          I write headlines that accurately reflect the content and significance of the reporting.
        </PolicyParagraph>
        <PolicyParagraph>
          I do not use sensationalism, misleading framing, exaggerated claims or deliberate omission
          of essential context to attract attention. Headlines should not imply that research has
          established something it has not, or that a health threat is greater or smaller than the
          available evidence indicates.
        </PolicyParagraph>
        <PolicyParagraph>
          The headline, excerpt and article must present a consistent and truthful account of the
          reported development.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="8. Transparency About Uncertainty">
        <PolicyParagraph>
          I distinguish established facts from preliminary findings, expert interpretation,
          allegations, projections and information that remains uncertain.
        </PolicyParagraph>
        <PolicyParagraph>
          Where evidence is limited, conflicting or incomplete, I explain the uncertainty and its
          relevance to the story. I do not present correlation as proof of causation, preliminary
          research as a confirmed medical breakthrough or an estimate as an established figure.
        </PolicyParagraph>
        <PolicyParagraph>
          Readers should be able to understand both what is known and what remains unresolved.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="9. Timeliness and Relevant Updates">
        <PolicyParagraph>
          I strive to publish health news while it remains relevant and to ensure that the
          information reflects the latest available evidence.
        </PolicyParagraph>
        <PolicyParagraph>
          Before reporting a development as new, I check its original publication date, the date of
          the underlying event and whether significant updates have since occurred.
        </PolicyParagraph>
        <PolicyParagraph>
          When a story changes materially, I update it with verified information and make clear when
          relevant developments occurred. I do not present old news as a new development or imply
          that outdated information reflects the current situation.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="10. Editorial Independence">
        <PolicyParagraph>
          Editorial decisions at The Mmwa Health Network are guided by evidence, public interest and
          journalistic judgement.
        </PolicyParagraph>
        <PolicyParagraph>
          I do not accept payment, gifts, pressure or other inducements in exchange for favourable
          coverage, suppression of information or changes to editorial conclusions.
        </PolicyParagraph>
        <PolicyParagraph>
          Sponsored content, partnerships and other commercial arrangements, if any, are clearly
          identified. Commercial interests do not determine what I report, how I report it or the
          conclusions I reach.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="11. Conflicts of Interest and Disclosure">
        <PolicyParagraph>
          I recognise that personal, professional and financial interests can affect, or appear to
          affect, editorial judgement.
        </PolicyParagraph>
        <PolicyParagraph>
          I disclose relevant conflicts of interest when they could influence the reporting or a
          reader&apos;s understanding of the information. I take appropriate steps to ensure that
          such interests do not compromise the accuracy, fairness or independence of my work.
        </PolicyParagraph>
        <PolicyParagraph>
          I also consider conflicts of interest involving research authors, experts, institutions
          and organisations whose claims are central to a story.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="12. Corrections and Accountability">
        <PolicyParagraph>
          I take responsibility for the accuracy of reporting published by The Mmwa Health Network.
        </PolicyParagraph>
        <PolicyParagraph>
          When a factual error is identified, I assess it promptly and correct it transparently.
          Significant corrections are clearly identified, with an explanation of what was wrong and
          what has been corrected.
        </PolicyParagraph>
        <PolicyParagraph>
          I distinguish corrections from routine updates, clarifications and changes that do not
          alter the meaning of the original report. I do not knowingly conceal material errors or
          silently change published information in a way that misleads readers.
        </PolicyParagraph>
        <PolicyParagraph>
          Readers can report suspected errors through the{" "}
          <Link
            href="/corrections-and-fact-checking"
            className="font-semibold text-accent hover:underline"
          >
            Corrections &amp; Fact-Checking
          </Link>{" "}
          page.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="13. Responsible Health Communication">
        <PolicyParagraph>
          I recognise that health journalism can influence medical decisions, public health
          behaviour and people&apos;s understanding of health risks.
        </PolicyParagraph>
        <PolicyParagraph>
          I take particular care when reporting on treatments, medicines, vaccines, disease
          outbreaks, clinical trials and emerging health threats. I avoid unsupported medical
          claims, misleading descriptions of risk and language that could create unnecessary fear or
          false reassurance.
        </PolicyParagraph>
        <PolicyParagraph>
          I provide relevant context when discussing absolute risk, study limitations, treatment
          effectiveness and public health recommendations. I distinguish health journalism from
          personal medical advice and direct readers to qualified healthcare professionals for
          individual medical decisions.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="14. Public Interest and Editorial Responsibility">
        <PolicyParagraph>
          I prioritise reporting that serves the public interest by helping readers understand
          significant developments in health, medicine, science and public health.
        </PolicyParagraph>
        <PolicyParagraph>
          I consider the relevance, importance and potential consequences of the information I
          publish. I aim to provide context that helps readers understand how developments affect
          individuals, communities, healthcare systems and public policy.
        </PolicyParagraph>
        <PolicyParagraph>
          I retain final editorial responsibility for the content published by The Mmwa Health
          Network. Information is assessed before publication, and editorial decisions remain
          subject to human judgement and approval.
        </PolicyParagraph>
      </PolicySection>

      <div className="mt-12 space-y-4 border-t border-charcoal pt-10">
        <PolicyLead>
          These standards guide how I work at The Mmwa Health Network. They are commitments I strive
          to uphold in every piece of reporting published here.
        </PolicyLead>
        <PolicyParagraph>
          For information about how I use artificial intelligence in research and production, see
          the{" "}
          <Link href="/ai-policy" className="font-semibold text-accent hover:underline">
            AI Policy
          </Link>
          . For details on reporting errors, see the{" "}
          <Link
            href="/corrections-and-fact-checking"
            className="font-semibold text-accent hover:underline"
          >
            Corrections &amp; Fact-Checking
          </Link>{" "}
          page. For information about the limits of health journalism and medical advice, see the{" "}
          <Link href="/medical-disclaimer" className="font-semibold text-accent hover:underline">
            Medical Disclaimer
          </Link>
          .
        </PolicyParagraph>
      </div>
    </PolicyPage>
  );
}
