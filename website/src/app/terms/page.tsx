import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Preview terms", description: "Lumina Piano free preview terms and account information." };

export default function Terms() {
  return <LegalPage title="Preview terms">
    <h2>Using the preview</h2>
    <p>Lumina Piano provides tools to visualize, record, edit, and export piano performances. You may install the official preview and use it to create and export work you have the right to use. Preview features may change and errors may occur. Keep separate backups of important projects and original recordings.</p>
    <h2>Free trial</h2>
    <p>The current trial has no time limit. Video exports include the Lumina symbol and name, including when you are signed in. No checkout or paid activation is currently available. A one-time license is planned; pricing and purchase terms will be provided before purchases open. The preview does not enroll you in a paid subscription or automatically charge you.</p>
    <h2>Your content</h2>
    <p>You retain your rights in the material you bring to Lumina and your original performances. Use music, MIDI files, recordings, images, and other material that you have permission to use. Exporting a video does not grant rights to another person’s composition, recording, or arrangement.</p>
    <h2>Accounts</h2>
    <p>Use only an account you are authorized to access. Protect access to your Google account. Account verification requires an internet connection; local editing and exports do not require sign-in. You can request account deletion through support. See our <Link href="/privacy">privacy policy</Link> for how account information is handled.</p>
    <h2>Downloads and third-party materials</h2>
    <p>Use the <Link href="/download">official download page</Link> and its linked releases. The Windows preview is unsigned and the Mac preview is not notarized. Compatibility varies by system; release notes identify the available builds.</p>
    <p>Third-party software and assets remain subject to their own licenses and notices. These terms do not remove rights granted by those licenses or rights that cannot be excluded under applicable law.</p>
    <h2>Help and updates</h2>
    <p>Contact support if you have a problem with the preview. We do not promise a particular response time or uninterrupted preview availability. Changes to these terms will be posted here with an updated effective date; material changes will be highlighted on the website.</p>
  </LegalPage>;
}
