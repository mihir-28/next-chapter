import type { Metadata } from "next";
import Link from "next/link";
import Document from "@/components/Document";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Delete your account", description: "How to delete your Next Chapter account and everything in it." };

export default function DataDeletionPage() {
  return <Document title="Delete your account" updated="1 January 2027" sections={[
    ["In the app", <p key="a">Sign in, open <Link href="/settings">Settings</Link> and choose <b>Delete account</b>. You confirm it&apos;s you, and everything is deleted right away.</p>],
    ["If you cannot sign in", <p key="a">Write to <a href={`mailto:${siteConfig.email}?subject=Delete%20my%20Next%20Chapter%20account`}>{siteConfig.email}</a> from the address of your account. We may ask a question to check that it is yours.</p>],
    ["What is deleted", <ul key="a"><li>Your account</li><li>Every book with its notes, ratings, links and covers</li><li>Your reminders</li></ul>],
    ["What may stay", <p key="a">Another device that was signed in may hold its own copy until you clear the site&apos;s data there. Issues you opened on GitHub stay public until you delete them.</p>],
  ]} />;
}
