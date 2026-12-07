import type { Metadata } from "next";
import {
  PolicyList,
  PolicyPage,
  PolicyParagraph,
  PolicySection,
  PolicySubheading,
} from "@/components/policy/PolicyPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Mmwa Health Network collects, uses, stores and protects personal information on JosephMmwa.com, including Google Sign-In and account data.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: {
    title: "Privacy Policy — Mmwa Health Network",
    description:
      "How Mmwa Health Network collects, uses, stores and protects personal information on JosephMmwa.com.",
    url: "/privacy-policy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage title="Privacy Policy" effectiveOn="2026-10-24">
      <PolicyParagraph>
        Your privacy matters to Mmwa Health Network. This Privacy Policy explains what personal information
        may be collected when you use JosephMmwa.com, how that information is used and protected,
        when it may be shared, how long it may be retained and the choices available to you.
      </PolicyParagraph>
      <PolicyParagraph>
        Mmwa Health Network is a health news platform providing news, reporting, research, analysis and
        explanations of health and medical developments across Kenya, Africa and the world.
      </PolicyParagraph>
      <PolicyParagraph>
        This Privacy Policy applies to personal information processed through JosephMmwa.com and its
        features. Additional privacy notices may apply to particular services where relevant.
      </PolicyParagraph>

      <PolicySection heading="1. Information we collect">
        <PolicySubheading>Account information</PolicySubheading>
        <PolicyParagraph>
          When you create an account, we may collect your name, email address and a password for the
          website. Passwords are not intentionally stored in plain text by Mmwa Health Network.
        </PolicyParagraph>

        <PolicySubheading>Google Sign-In information</PolicySubheading>
        <PolicyParagraph>
          You may have the option to create or access your Mmwa Health Network account using Google Sign-In.
        </PolicyParagraph>
        <PolicyParagraph>
          When you choose Google Sign-In, Google authenticates your identity and may provide us with
          limited account information such as your name, email address and profile image, depending
          on the permissions granted and the configuration of the integration.
        </PolicyParagraph>
        <PolicyParagraph>We use this information only to:</PolicyParagraph>
        <PolicyList
          items={[
            "Create or authenticate your Mmwa Health Network account",
            "Display your account identity on the website",
            "Communicate with you about your account where necessary",
            "Maintain account security",
          ]}
        />
        <PolicyParagraph>
          We do not receive your Google password through the normal Google Sign-In process.
        </PolicyParagraph>

        <PolicySubheading>Usage and technical information</PolicySubheading>
        <PolicyParagraph>
          When you visit the website, we may automatically collect technical information such as IP
          address, browser type, device type, operating system, referring pages, pages viewed, and
          approximate location derived from IP address.
        </PolicyParagraph>
        <PolicyParagraph>
          This information helps us operate, secure and improve the website.
        </PolicyParagraph>

        <PolicySubheading>Newsletter and communication information</PolicySubheading>
        <PolicyParagraph>
          If you subscribe to a Mmwa Health Network newsletter, we may collect your email address and
          related subscription preferences.
        </PolicyParagraph>

        <PolicySubheading>Comments and submissions</PolicySubheading>
        <PolicyParagraph>
          If you post comments or submit information through website forms, we may collect the content
          of your submission and associated account or contact details.
        </PolicyParagraph>

        <PolicySubheading>Contact and correspondence</PolicySubheading>
        <PolicyParagraph>
          When you contact Mmwa Health Network through a website form or email, we may receive:
        </PolicyParagraph>
        <PolicyList
          items={[
            "Your name",
            "Email address",
            "The content of your message",
            "Any documents or materials you attach",
          ]}
        />

        <PolicySubheading>Payment-related information</PolicySubheading>
        <PolicyParagraph>
          If paid subscriptions or other paid services become available, payment processing may be
          handled by third-party payment providers. Those providers may collect payment card or mobile
          money details according to their own privacy practices.
        </PolicyParagraph>
        <PolicyParagraph>
          Where payment is processed by a third party, Mmwa Health Network typically receives limited
          transaction information such as payment status, amount, currency and a transaction
          reference, rather than full payment card numbers.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="2. How we use personal information">
        <PolicyParagraph>We may use personal information to:</PolicyParagraph>
        <PolicyList
          items={[
            "Provide, operate and improve JosephMmwa.com",
            "Create and manage user accounts",
            "Authenticate users, including through Google Sign-In",
            "Send newsletters and service communications where requested",
            "Respond to enquiries, tips and correction requests",
            "Moderate comments and enforce website rules",
            "Process subscriptions or payments where applicable",
            "Monitor security, prevent abuse and protect the website",
            "Analyse aggregate usage to improve content and performance",
            "Comply with legal obligations",
          ]}
        />
        <PolicyParagraph>
          We do not use personal information to make automated decisions that produce legal or
          similarly significant effects about you without human involvement, except where required or
          permitted by applicable law.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="3. How we handle Google user data">
        <PolicyParagraph>
          Where Google Sign-In is used, Google user data is handled in accordance with this Privacy
          Policy and Google's requirements for user data.
        </PolicyParagraph>
        <PolicyParagraph>
          We use Google user data only for the purposes described in this policy, primarily account
          authentication and identity display.
        </PolicyParagraph>
        <PolicyParagraph>
          We do not sell Google user data. We do not use Google user data for advertising targeting.
          We do not transfer Google user data to third parties except as necessary to operate the
          service through trusted processors, to comply with law, or with your direction.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="4. Service providers and third parties">
        <PolicyParagraph>
          Mmwa Health Network may use third-party service providers to operate and maintain parts of the
          website, including hosting, authentication, analytics, email delivery, payment processing
          and security services.
        </PolicyParagraph>
        <PolicyParagraph>
          These providers may process personal information on behalf of Mmwa Health Network to deliver their
          services. They are expected to process information only for the purposes for which it was
          provided and in accordance with applicable contractual and legal obligations.
        </PolicyParagraph>
        <PolicyParagraph>
          Independent third-party platforms linked from the website, including social media services,
          operate under their own privacy policies. Mmwa Health Network does not control the independent privacy practices
          of external websites.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="5. Payments and subscriptions">
        <PolicyParagraph>
          Where payment processing is handled directly by an authorised provider, Mmwa Health Network does
          not intentionally store full payment card numbers on its own systems.
        </PolicyParagraph>
        <PolicyParagraph>
          Transaction records necessary for accounting, customer support, dispute resolution and legal
          compliance may be retained for as long as reasonably required for those purposes.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="6. Cookies and similar technologies">
        <PolicyParagraph>
          JosephMmwa.com may use cookies and similar technologies to operate the website, remember
          preferences, maintain sessions, measure performance and understand how the site is used.
        </PolicyParagraph>
        <PolicyParagraph>
          You can control cookies through your browser settings. Disabling certain cookies may affect
          website functionality, including account sign-in.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="7. Advertising">
        <PolicyParagraph>Mmwa Health Network may introduce advertising services in the future.</PolicyParagraph>
        <PolicyParagraph>
          If advertising is introduced, this Privacy Policy will be updated to explain the categories
          of information used, the role of advertising partners and the choices available to users.
        </PolicyParagraph>
        <PolicyParagraph>
          Until then, any advertising partners used would process information according to their own
          privacy policies where applicable.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="8. How we share personal information">
        <PolicyParagraph>Mmwa Health Network does not sell personal information.</PolicyParagraph>
        <PolicyParagraph>
          Personal information may be shared only in limited circumstances, including:
        </PolicyParagraph>
        <PolicyList
          items={[
            "With service providers who help operate the website",
            "With payment processors where paid services are used",
            "Where required by law, legal process or lawful request",
            "To protect the rights, safety or security of users, the public or the website",
            "In connection with a business transfer, restructuring or similar event, subject to appropriate safeguards",
            "With your consent or at your direction",
          ]}
        />
      </PolicySection>

      <PolicySection heading="9. Data retention">
        <PolicyParagraph>
          Personal information is retained only for as long as reasonably necessary for the purposes
          described in this Privacy Policy, including account administration, service delivery,
          security, legal compliance and dispute resolution.
        </PolicyParagraph>
        <PolicyParagraph>
          When information is no longer required, Mmwa Health Network seeks to delete it or anonymise it
          where practicable, subject to legal retention requirements.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="10. Account deletion">
        <PolicyParagraph>
          Users may request deletion of their Mmwa Health Network accounts and associated personal
          information by contacting{" "}
          <a href="mailto:contact@josephmmwa.com" className="font-semibold text-accent hover:underline">
            contact@josephmmwa.com
          </a>
          .
        </PolicyParagraph>
        <PolicyParagraph>
          We will respond to deletion requests within a reasonable period. Some information may be
          retained where required for legal, security, accounting or legitimate operational reasons.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="11. Privacy rights">
        <PolicyParagraph>
          Depending on applicable law, you may have rights to access, correct, update, delete or
          restrict the processing of your personal information, and to object to certain processing.
        </PolicyParagraph>
        <PolicyParagraph>
          Requests may be submitted to{" "}
          <a href="mailto:contact@josephmmwa.com" className="font-semibold text-accent hover:underline">
            contact@josephmmwa.com
          </a>
          . We may need to verify your identity before responding.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="12. International data processing">
        <PolicyParagraph>
          JosephMmwa.com may be accessed from different countries, and service providers may process
          information in locations outside Kenya.
        </PolicyParagraph>
        <PolicyParagraph>
          Where personal information is transferred outside Kenya, Mmwa Health Network seeks to comply with
          applicable legal requirements and to use appropriate safeguards where required.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="13. Security">
        <PolicyParagraph>
          Mmwa Health Network takes reasonable steps to protect personal information against unauthorised
          access, alteration, disclosure or destruction. These measures may include access controls,
          encryption in transit where appropriate, and monitoring for abuse.
        </PolicyParagraph>
        <PolicyParagraph>
          No method of transmission or storage is completely secure. Mmwa Health Network therefore cannot
          promise absolute security but seeks to address risks using measures appropriate to the
          information and services involved.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="14. Children's privacy">
        <PolicyParagraph>
          Mmwa Health Network does not knowingly collect children's personal information for purposes
          unrelated to general website access. If you believe a child has provided personal
          information inappropriately, please contact us so we can take appropriate action.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="15. Third-party websites">
        <PolicyParagraph>
          The website may link to external sites. Those sites are responsible for their own privacy
          practices. This Privacy Policy does not apply to third-party websites.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="16. Changes to this Privacy Policy">
        <PolicyParagraph>
          We may update this Privacy Policy from time to time. The effective date at the top of this
          page indicates when the current version took effect. Continued use of the website after an
          update constitutes acceptance of the revised policy to the extent permitted by applicable
          law.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="17. Contact">
        <PolicyParagraph>For privacy questions, requests or concerns, contact:</PolicyParagraph>
        <PolicyParagraph>
          <strong className="text-white">Mmwa Health Network</strong>
        </PolicyParagraph>
        <PolicyParagraph>
          Email:{" "}
          <a href="mailto:contact@josephmmwa.com" className="font-semibold text-accent hover:underline">
            contact@josephmmwa.com
          </a>
        </PolicyParagraph>
        <PolicyParagraph>
          Website:{" "}
          <a href="https://josephmmwa.com" className="font-semibold text-accent hover:underline">
            josephmmwa.com
          </a>
        </PolicyParagraph>
        <p className="mt-4 font-sans text-base text-gray-secondary-light sm:text-lg">
          <span className="text-offwhite">If it's health,</span>{" "}
          <span className="text-accent">it's here</span>
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
