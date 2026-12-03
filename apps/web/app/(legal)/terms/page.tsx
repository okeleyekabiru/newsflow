import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LEGAL } from '@/components/LegalPage';

export const metadata: Metadata = { title: `Terms of Service · ${LEGAL.product}` };

export default function TermsPage() {
  const email = LEGAL.contactEmail;
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms govern your use of {LEGAL.product}. By creating an account or using the service you agree to
        them. If you do not agree, do not use the service.
      </p>

      <h2>The service</h2>
      <p>
        {LEGAL.product} collects news from sources you choose, helps you draft posts and short videos (including
        with AI tools), and publishes content to social media accounts you connect, such as TikTok, X, Instagram
        and YouTube.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 18 and able to form a binding contract.</li>
        <li>Keep your login details secure; you are responsible for activity on your account.</li>
        <li>Give accurate information and keep it up to date.</li>
      </ul>

      <h2>Connected platforms</h2>
      <p>
        When you connect a social account you authorise us to act on your behalf within the permissions you grant,
        for example to publish videos to TikTok. You remain responsible for complying with each platform&apos;s own
        terms and community guidelines. You can disconnect an account at any time.
      </p>

      <h2>Your content and responsibilities</h2>
      <ul>
        <li>
          You are responsible for everything you publish through {LEGAL.product}, including reviewing AI-generated
          text, voice-overs and videos for accuracy before posting.
        </li>
        <li>
          You must have the rights to the content you publish. News articles belong to their publishers: respect
          copyright, attribute sources, and do not republish full articles without permission.
        </li>
        <li>
          Do not use the service for spam, misleading or illegal content, harassment, or anything that violates
          others&apos; rights or a platform&apos;s rules.
        </li>
      </ul>
      <p>
        You keep ownership of your content. You give us permission to store, process and transmit it only as
        needed to provide the service.
      </p>

      <h2>AI-generated content</h2>
      <p>
        Drafts, summaries and voice-overs may be produced by AI and can contain errors. They are suggestions for you
        to review, not statements of fact by us.
      </p>

      <h2>Availability and changes</h2>
      <p>
        We may change, suspend or discontinue features, and third-party platforms may change their APIs in ways
        that affect the service. We will try to give notice of significant changes.
      </p>

      <h2>Suspension and termination</h2>
      <p>
        You can stop using the service at any time. We may suspend or close accounts that break these terms or put
        the service or others at risk.
      </p>

      <h2>Disclaimers and liability</h2>
      <p>
        The service is provided &quot;as is&quot; without warranties of any kind. To the extent permitted by law, we
        are not liable for indirect or consequential losses, or for content you publish, and our total liability
        is limited to the amount you paid us in the 12 months before the claim.
      </p>

      <h2>Privacy</h2>
      <p>
        Our <Link href="/privacy">Privacy Policy</Link> explains how we handle your information.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We may update these terms. If changes are significant we will notify you, and continued use after they take
        effect means you accept them.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${email}`}>{email}</a>
      </p>
    </LegalPage>
  );
}
