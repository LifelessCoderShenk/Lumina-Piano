import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy", description: "How Lumina Piano handles accounts, local music files, and support requests." };

export default function Privacy() {
  return <LegalPage title="Privacy policy">
    <p>This notice covers the Lumina Piano website and desktop preview.</p>
    <h2>Your music stays on your device</h2>
    <p>The desktop preview processes MIDI, camera and audio recordings, edits, and exports locally. It does not include project uploads or cloud sync. Recovery data, recording sessions, and settings may remain in local app storage. Exported files stay in the location you choose.</p>
    <h2>Accounts and sign-in</h2>
    <p>Google handles Google sign-in. Supabase provides authentication and stores your email, Google-provided identity and profile information, and session information. Lumina stores an account identifier, trial or license status, and creation timestamp to provide account access. Lumina does not receive your Google password.</p>
    <p>The website uses authentication cookies to maintain your session. The desktop app stores session information through the operating system’s secure storage APIs. Signing out does not delete your account or saved music.</p>
    <h2>Service providers and technical records</h2>
    <p>Vercel hosts the website; Supabase provides accounts; Google provides sign-in and our Gmail support inbox; GitHub hosts downloads and public issue reports. These providers process information needed to deliver, secure, and troubleshoot their services, which can include IP addresses, request times, and browser or device information.</p>
    <p>The current Supabase database is in North Virginia, United States. This does not mean every provider operation or support service occurs in that region. See the providers’ privacy notices: <a href="https://vercel.com/legal/privacy-notice">Vercel</a>, <a href="https://supabase.com/privacy">Supabase</a>, <a href="https://policies.google.com/privacy">Google</a>, and <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub</a>.</p>
    <h2>Analytics and browser signals</h2>
    <p>The current website does not integrate advertising trackers. Vercel Web Analytics is disabled and Speed Insights is not collecting events. We have not configured external log drains. Hosting and authentication still generate operational records.</p>
    <p>The website does not currently change its behavior in response to Do Not Track or Global Privacy Control signals. It does not implement cross-site advertising tracking. When you visit a linked provider or use Google sign-in, that service’s own privacy practices also apply.</p>
    <h2>Retention</h2>
    <p>We retain your account and linked trial or license record until you request deletion. Routine support emails are deleted 90 days after the request is resolved.</p>
    <p>Provider operational records have separate retention. At this notice’s effective date, the project uses Supabase Free and Vercel Hobby. Their published limits are one day for Supabase API/database logs and one hour for Vercel runtime logs. These limits describe those log products, not every security, support, or other record held by a provider. The Supabase project has no scheduled project backups or point-in-time recovery enabled. Deleting an account does not immediately erase every provider-held record.</p>
    <h2>Your choices and requests</h2>
    <p>You can use local MIDI editing and exports without an account. To request access, correction, or deletion of account information, email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> from your account address. We verify ownership before acting. Do not send passwords or sign-in codes. Account deletion is handled manually and does not remove local projects or exported files.</p>
    <p>Support emails are used to handle your request. GitHub issues are public; keep personal details and private recordings out of them. Contact us privately if you believe personal information has been provided by a child, or if you have another privacy concern.</p>
    <h2>Changes to this notice</h2>
    <p>We will update the effective date when this notice changes. Material changes to how we handle personal information will be highlighted on the website or communicated to affected account holders.</p>
  </LegalPage>;
}
