"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, ViewTransition } from "react";
import { House, LibraryBig, Plus, Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDatabase } from "@/context/DatabaseContext";
import InstallToast from "@/components/InstallToast";
import ReminderSync from "@/components/ReminderSync";
import Logo from "@/components/Logo";
import Welcome from "@/components/Welcome";
import Celebrate from "@/components/Celebrate";
import { PAGE_IN, PAGE_OUT, remember, type Move } from "@/lib/motion";
import { Card, Loading, primaryButton } from "@/components/ui";

const NAV = [
  { name: "Home", href: "/", icon: House },
  { name: "Library", href: "/library", icon: LibraryBig },
];
// Readable without an account.
const PUBLIC = ["/privacy", "/terms", "/data-deletion"];
// One job per screen: the menu steps aside.
const FOCUSED = ["/add", "/edit", "/feedback"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { loading: loadingBooks, failed } = useDatabase();
  const pathname = usePathname();

  useEffect(() => remember(window.location.pathname + window.location.search));

  if (PUBLIC.includes(pathname)) return <main className="mx-auto w-full max-w-3xl px-5 py-6 lg:py-10"><ViewTransition key={pathname} enter={PAGE_IN} exit={PAGE_OUT} default="none"><div>{children}</div></ViewTransition></main>;
  if (loading) return <div role="status" aria-label="Loading Next Chapter" className="grid min-h-[90dvh] place-items-center"><Logo className="w-24 overflow-visible" motion="wait" /></div>;
  if (!user) return <><Welcome /><InstallToast /></>;

  const focused = FOCUSED.includes(pathname);
  // Home, Library and Settings lie side by side, and a book is inside the library.
  const place = pathname === "/" ? 0 : pathname === "/settings" ? 2 : 1;
  const to = (target: number): Move[] => [target < place ? "left" : target > place ? "right" : "back"];
  const isOpen = (href: string) => pathname === href || (href === "/library" && pathname === "/book");

  return (
    <>
      <aside className="sidebar fixed inset-y-4 left-4 z-30 hidden w-[250px] flex-col gap-2 rounded-[28px] bg-card px-3.5 py-5 lg:flex">
        <Link href="/" className="flex items-center gap-3 px-2.5 pb-6"><Logo className="w-9" /><span className="display text-[23px]">Next Chapter</span></Link>
        <div className="relative flex flex-1 flex-col gap-2">
          <span aria-hidden="true" className={`absolute inset-x-0 h-[52px] rounded-full bg-text transition-[top,opacity] duration-400 ease-(--ease) ${focused ? "opacity-0" : ""}`} style={{ top: place === 2 ? "calc(100% - 52px)" : place * 60 }} />
          {[...NAV, { name: "Settings", href: "/settings", icon: Settings }].map(({ name, href, icon: Icon }, index) => (
            <Link key={href} href={href} transitionTypes={to(index)} aria-current={isOpen(href) ? "page" : undefined} className={`relative flex h-[52px] items-center gap-3.5 rounded-full px-[18px] text-[17px] transition-colors duration-300 ${isOpen(href) ? "font-semibold text-bg" : "font-medium text-soft hover:text-text"} ${href === "/settings" ? "mt-auto" : ""}`}>
              <Icon className="size-5" /> {name}
            </Link>
          ))}
        </div>
      </aside>

      <main className={`mx-auto w-full px-5 pt-6 lg:mr-0 lg:ml-[282px] lg:w-auto lg:px-5 lg:pt-10 lg:pb-12 ${focused ? "pb-10" : "pb-36"}`}>
        <ViewTransition key={pathname} enter={PAGE_IN} exit={PAGE_OUT} default="none">
          <div className={`mx-auto ${focused ? "max-w-2xl" : "max-w-xl lg:max-w-[1180px]"}`}>
            {failed ? (
              <Card className="mx-auto mt-10 max-w-lg space-y-5 text-center">
                <h1 className="display text-[30px]">Couldn&apos;t load your books</h1>
                <p className="text-[17px] text-soft">They are safe. Check your connection and try again.</p>
                <button onClick={() => window.location.assign("/")} className={primaryButton}>Try again</button>
              </Card>
            ) : loadingBooks ? <Loading /> : children}
          </div>
        </ViewTransition>
      </main>

      {!focused && (
        <nav aria-label="Main" className="dock pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-linear-to-b from-transparent to-bg to-45% px-5 pt-11 pb-[calc(16px+var(--safe-bottom))] lg:hidden">
          <div className="pointer-events-auto mx-auto flex h-[68px] max-w-[420px] gap-3">
            <div className="relative flex flex-1 rounded-full bg-raised p-2">
              <span aria-hidden="true" className={`absolute inset-y-2 left-2 w-[calc(50%-8px)] rounded-full bg-text transition-[transform,opacity] duration-400 ease-(--ease) ${place === 2 ? "opacity-0" : ""}`} style={{ transform: `translateX(${place === 0 ? 0 : 100}%)` }} />
              {NAV.map(({ name, href, icon: Icon }, index) => (
                <Link key={href} href={href} transitionTypes={to(index)} aria-current={isOpen(href) ? "page" : undefined} className={`relative flex flex-1 items-center justify-center gap-2.5 rounded-full text-base font-bold transition-colors duration-300 ${isOpen(href) ? "text-bg" : "text-soft"}`}>
                  <Icon className="size-[22px]" /> {name}
                </Link>
              ))}
            </div>
            <Link href="/add" transitionTypes={["up"]} aria-label="Add a book" className="grid w-[68px] shrink-0 place-items-center rounded-full bg-act text-on-act transition active:scale-90"><Plus className="size-7" strokeWidth={2.6} /></Link>
          </div>
        </nav>
      )}
      <InstallToast />
      <ReminderSync />
      <Celebrate />
    </>
  );
}
