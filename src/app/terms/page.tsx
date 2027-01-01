import type { Metadata } from "next";
import Document from "@/components/Document";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Terms", description: "The terms for using Next Chapter." };

export default function TermsPage() {
  return <Document title="Terms" updated="1 January 2027" sections={[
    ["What this is", <p key="a">Next Chapter is a free, personal tool for keeping track of advance reader copies and their review dates. It is not connected to any publisher, NetGalley, Goodreads, StoryGraph or Amazon.</p>],
    ["Your part", <p key="a">Check the dates you enter and keep your account safe. Reminders can arrive late or not at all, so do not rely on them alone for an important deadline. Your agreements with publishers stay between you and them.</p>],
    ["Your content", <p key="a">What you add is yours. It is stored only to show it back to you.</p>],
    ["Fair use", <p key="a">Do not try to open other people&apos;s records, disrupt the service or use it for anything illegal.</p>],
    ["No guarantees", <p key="a">The app is offered as it is. It may change, pause or stop. Save your books as a spreadsheet from Settings whenever you like.</p>],
    ["Questions", <p key="a">Write to <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.</p>],
  ]} />;
}
