import type { Metadata } from "next";
import Link from "next/link";
import Document from "@/components/Document";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Privacy policy", description: "What Next Chapter keeps, where, and how to delete it." };

const mail = <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>;

export default function PrivacyPage() {
  return <Document title="Privacy policy" updated="1 January 2027" sections={[
    ["In short", <p key="a">Next Chapter keeps the books you add so you can see them on your devices. There are no ads and no tracking, and your data is never sold.</p>],
    ["Your account", <p key="a">You sign in through Google Firebase. We receive your name, email address, profile picture link and an account number. Passwords are handled by Firebase, and we never see them.</p>],
    ["Your books", <p key="a">Titles, authors, dates, progress, ratings, notes, links and covers are stored in Google Firebase, tied to your account. Only your account can open them through the app. A copy stays on your device so the app works offline, and is cleared when you sign out.</p>],
    ["Finding books", <p key="a">While you type a new title, those words are sent to <a href="https://openlibrary.org">Open Library</a>, a free public catalogue, to suggest matches. Covers load from Open Library or from the address you paste. Those sites can see your network address, as any website can.</p>],
    ["Reminders", <p key="a">If you turn reminders on, the titles and review dates of books still due, your time zone, your chosen hour and your browser&apos;s notification address are kept on Netlify, which also hosts this website. Your browser&apos;s maker, such as Google, Mozilla, Microsoft or Apple, delivers the notification, and its contents are encrypted on the way. Turning reminders off deletes this. The Android app keeps reminders on your phone instead.</p>],
    ["Feedback", <p key="a">What you send becomes a public issue on GitHub. Your app version and browser are added to it, and nothing from your account. It passes through a Cloudflare service run by Next Chapter, which counts messages to prevent abuse and does not store your network address.</p>],
    ["Deleting your data", <p key="a">Go to Settings, then Delete account. Your books, reminders and account are deleted right away. See <Link href="/data-deletion">account deletion</Link> if you cannot sign in.</p>],
    ["Questions", <p key="a">Write to {mail}.</p>],
  ]} />;
}
