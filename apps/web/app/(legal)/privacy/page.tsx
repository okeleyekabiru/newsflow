import type { Metadata } from 'next';
import { LegalPage, LEGAL } from '@/components/LegalPage';

export const metadata: Metadata = { title: `Privacy Policy · ${LEGAL.product}` };

export default function PrivacyPage() {
  const email = LEGAL.contactEmail;
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains what information {LEGAL.product} (&quot;we&quot;, &quot;us&quot;) collects when you use
        our service, how we use it, and the choices you have. {LEGAL.product} helps you turn news from sources you
        choose into written posts and short videos, and publish them to social media accounts you connect.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li><strong>Account information:</strong> your name, email address and a securely hashed password.</li>
        <li>
          <strong>Connected social accounts:</strong> when you connect TikTok, X (Twitter), Instagram or YouTube,
          we receive and store the access and refresh tokens the platform issues, plus basic profile information
          such as your account ID, username or channel name.
        </li>
        <li>
          <strong>Content you create or manage:</strong> news sources you add, articles and drafts, edits,
          schedules, generated videos and audio, and the posts we publish for you.
        </li>
        <li>
          <strong>Usage and performance data:</strong> post analytics returned by the platforms, and technical logs
          (such as IP address and request times) used to keep the service secure and working.
        </li>
      </ul>

      <h2>TikTok data</h2>
      <p>If you connect a TikTok account, we request only these permissions:</p>
      <ul>
        <li><strong>user.info.basic</strong>: to show which TikTok account is connected (open ID and display name).</li>
        <li><strong>video.publish</strong>: to upload and publish videos to your account when you ask us to.</li>
      </ul>
      <p>
        We use TikTok data only to provide these features. We do not sell it, use it for advertising, or share it
        with third parties except as needed to operate the service. Content is posted to TikTok only after you
        choose to publish or schedule it.
      </p>

      <h2>How we use information</h2>
      <ul>
        <li>To provide the service: ingesting news, drafting posts, generating videos and publishing them.</li>
        <li>To keep your connected accounts working, including refreshing access tokens.</li>
        <li>To secure the service, prevent abuse and fix problems.</li>
        <li>To contact you about your account or important changes to the service.</li>
      </ul>

      <h2>Service providers</h2>
      <p>We share data only with providers that help us run the service, and only what they need:</p>
      <ul>
        <li>Anthropic (Claude), to summarise and rewrite article text.</li>
        <li>ElevenLabs, to generate voice-overs for videos.</li>
        <li>Cloudflare R2, to store generated media.</li>
        <li>NewsAPI and the publishers whose RSS feeds you add, to fetch news.</li>
        <li>TikTok, X, Instagram and YouTube, to publish content you choose to post.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>Retention and deletion</h2>
      <p>
        We keep your information while your account is active. You can disconnect a social account at any time
        from the Accounts page, which stops us from using it, and you can revoke our access from the
        platform&apos;s own settings (for TikTok: Settings and privacy → Security → Manage app permissions). To have
        stored tokens, your account or any associated data permanently deleted, email{' '}
        <a href={`mailto:${email}`}>{email}</a> and we will delete it within 30 days, except where we must keep
        records to meet legal obligations.
      </p>

      <h2>Security</h2>
      <p>
        We use encrypted connections (HTTPS), hashed passwords and access controls to protect your data. No system
        is perfectly secure, so please use a strong, unique password.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, export or delete your personal
        information, or object to how we use it. Contact us to make a request.
      </p>

      <h2>Children</h2>
      <p>{LEGAL.product} is not intended for anyone under 18, and we do not knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>
        We may update this policy. If we make significant changes we will notify you by email or in the app, and
        update the effective date above.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy: <a href={`mailto:${email}`}>{email}</a>
      </p>
    </LegalPage>
  );
}
