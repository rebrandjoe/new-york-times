import type { Metadata } from "next";
import Link from "next/link";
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
    "How The Mmwa Health Network collects, uses, stores and protects personal information on JosephMmwa.com, including Google Sign-In and account data.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: {
    title: "Privacy Policy — The Mmwa Health Network",
    description:
      "How The Mmwa Health Network collects, uses, stores and protects personal information on JosephMmwa.com.",
    url: "/privacy-policy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage title="Privacy Policy" effectiveOn="2026-10-24">
      <PolicyParagraph>
        Your privacy matters to The Mmwa Health Network. This Privacy Policy explains what personal information
        we collect, how we use it, and the choices available to you when you use JosephMmwa.com.
      </PolicyParagraph>
      <PolicyParagraph>
        The Mmwa Health Network is a health news platform providing news, reporting, research, analysis and
        related digital services.
      </PolicyParagraph>
      <PolicyParagraph>
        This Privacy Policy applies to personal information processed through JosephMmwa.com and its
        features. Additional privacy notices may apply to particular services where relevant.
      </PolicyParagraph>

      <PolicySection heading="1. Information we collect">
        <PolicySubheading>Account information</PolicySubheading>
        <PolicyParagraph>
          When you create an account, we may collect your name, email address and authentication details
          associated with your chosen sign-in method. Passwords are not intentionally stored in plain text by
          The Mmwa Health Network.
        </PolicyParagraph>

        <PolicySubheading>Google Sign-In</PolicySubheading>
        <PolicyParagraph>
          You may have the option to create or access your The Mmwa Health Network account using Google Sign-In.
          When you choose this option, Google may share certain information with us, such as your name, email
          address and profile information, subject to your Google account settings and Google's policies.
        </PolicyParagraph>
        <PolicyParagraph>We use this information to:</PolicyParagraph>
        <PolicyList
          items={[
            "Create or authenticate your The Mmwa Health Network account",
            "Display your name where appropriate",
            "Communicate with you about your account",
            "Maintain the security of our services",
          ]}
        />

        <PolicySubheading>Usage and technical data</PolicySubheading>
        <PolicyParagraph>
          When you visit JosephMmwa.com, we may automatically collect technical and usage information such as
          IP address, browser type, device information, pages viewed, referring URLs and approximate location
          derived from IP address. This information helps us operate, secure and improve the website.
        </PolicyParagraph>

        <PolicySubheading>Newsletter and communication preferences</PolicySubheading>
        <PolicyParagraph>
          If you subscribe to a The Mmwa Health Network newsletter, we may collect your email address and
          related preference settings so we can send the communications you requested.
        </PolicyParagraph>

        <PolicySubheading>Contact and correspondence</PolicySubheading>
        <PolicyParagraph>
          When you contact The Mmwa Health Network through a website form or email, we may receive:
        </PolicyParagraph>
        <PolicyList
          items={["Your name", "Email address", "Organisation", "Message content", "Any other details you choose to provide"]}
        />

        <PolicySubheading>Payment information</PolicySubheading>
        <PolicyParagraph>
          If you purchase a subscription or other paid service, payment is typically processed by a third-party
          payment provider. Those providers collect and process payment card or mobile money details according
          to their own privacy practices.
        </PolicyParagraph>
        <PolicyParagraph>
          Where payment is processed by a third party, The Mmwa Health Network typically receives limited
          transaction information (such as payment status, amount and a transaction reference) rather than full
          card numbers.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="2. How we use personal information">
        <PolicyParagraph>We use personal information to:</PolicyParagraph>
        <PolicyList
          items={[
            "Provide, operate and maintain JosephMmwa.com",
            "Create and manage user accounts",
            "Authenticate users, including through Google Sign-In",
            "Process subscriptions and related transactions",
            "Send newsletters and service communications where requested",
            "Respond to enquiries, corrections and support requests",
            "Improve content, features and performance",
            "Monitor security, prevent abuse and enforce our terms",
            "Comply with legal obligations",
          ]}
        />
      </PolicySection>

      <PolicySection heading="3. Google user data">
        <PolicyParagraph>
          Where Google Sign-In is used, Google user data is handled in accordance with this Privacy Policy and
          applicable Google requirements. We use Google user data only for authentication and account-related
          purposes described above. We do not sell Google user data.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="4. Cookies and similar technologies">
        <PolicyParagraph>
          JosephMmwa.com may use cookies and similar technologies to keep you signed in, remember preferences,
          understand how the site is used and support security. You can control cookies through your browser
          settings, though some features may not function fully if cookies are disabled.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="5. Sharing of information">
        <PolicyParagraph>
          The Mmwa Health Network may use third-party service providers to host the website, process payments,
          send emails, provide analytics or support other operational functions. These providers process
          information on our behalf and are expected to protect it appropriately.
        </PolicyParagraph>
        <PolicyParagraph>
          We may also disclose information where required by law, to protect rights and safety, or in connection
          with a business transfer.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="6. Legal bases">
        <PolicyParagraph>
          Depending on applicable law, we may process personal information on the basis of contract, consent,
          legitimate interests (such as operating and securing the website), and legal obligation.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="7. Retention">
        <PolicyParagraph>
          We retain personal information only for as long as reasonably necessary for the purposes described in
          this Privacy Policy, including legal, accounting and security requirements.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="8. Security">
        <PolicyParagraph>
          The Mmwa Health Network takes reasonable steps to protect personal information against unauthorised
          access, alteration, disclosure or destruction. No method of transmission or storage is completely
          secure.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="9. Your rights">
        <PolicyParagraph>
          Depending on applicable law, you may have rights to access, correct, delete or restrict certain
          personal information, or to object to certain processing. You may also be able to withdraw consent
          where processing is based on consent.
        </PolicyParagraph>
        <PolicyParagraph>
          To exercise privacy rights, use the contact options below. We may need to verify your identity before
          responding.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="10. International data processing">
        <PolicyParagraph>
          JosephMmwa.com may be accessed from different countries, and service providers may process information
          in locations outside Kenya. Where personal information is transferred outside Kenya, The Mmwa Health
          Network seeks to comply with applicable legal requirements.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="11. Children's privacy">
        <PolicyParagraph>
          The Mmwa Health Network does not knowingly collect children's personal information for purposes
          unrelated to general website access. If you believe a child has provided personal information
          inappropriately, please contact us so we can take appropriate action.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="12. Third-party websites">
        <PolicyParagraph>
          The website may link to external sites. Those sites are responsible for their own privacy practices.
          This Privacy Policy does not apply to third-party websites.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="13. Changes to this policy">
        <PolicyParagraph>
          We may update this Privacy Policy from time to time. The effective date at the top of this page will
          be revised when changes are made. Continued use of the website after updates constitutes acceptance of
          the revised policy where permitted by law.
        </PolicyParagraph>
      </PolicySection>

      <PolicySection heading="17. Contact">
        <PolicyParagraph>
          For privacy questions, requests or concerns, contact The Mmwa Health Network.
        </PolicyParagraph>
        <p className="mt-6">
          <Link
            href="/contact"
            className="focus-ring inline-flex items-center border border-accent bg-accent px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-transparent hover:text-accent"
          >
            Contact The Mmwa Health Network
          </Link>
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
