"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { canUseEmail, explainAuthError, resetPassword, signInWithEmail, signInWithGoogle, signUpWithEmail } from "@/context/AuthContext";
import { hasFirebaseConfig } from "@/lib/firebase";
import Logo from "./Logo";

type Flow = "signin" | "signup" | "reset";
const WORDS: Record<Flow, { title: string; button: string }> = {
  signin: { title: "Welcome back", button: "Sign in" },
  signup: { title: "Create your account", button: "Create account" },
  reset: { title: "Forgot your password?", button: "Email me a link" },
};

const button = "flex min-h-16 w-full items-center justify-center gap-3 rounded-full px-6 text-[19px] font-bold transition active:scale-[0.98] disabled:opacity-60";
const input = "h-16 w-full min-w-0 border-b-2 border-page/40 bg-transparent text-[22px] font-semibold text-page outline-none placeholder:font-normal placeholder:text-page/70 focus:border-gold";

function GoogleMark() {
  return (
    <svg className="size-6" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.600-.2-2.300H12v4.500h6.400a5.500 5.500 0 0 1-2.400 3.600v3h3.900c2.300-2.100 3.600-5.200 3.600-8.800Z" />
      <path fill="#34A853" d="M12 24c3.200 0 6-1.100 7.900-2.900l-3.900-3c-1.100.7-2.400 1.200-4 1.200-3.100 0-5.800-2.100-6.700-5H1.300v3.100A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.300 14.300a7.200 7.200 0 0 1 0-4.600V6.600h-4a12 12 0 0 0 0 10.800l4-3.100Z" />
      <path fill="#EA4335" d="M12 4.800c1.800 0 3.300.6 4.600 1.800L20 3.100A12 12 0 0 0 1.300 6.600l4 3.100c.9-2.900 3.600-4.900 6.700-4.900Z" />
    </svg>
  );
}

export default function Welcome() {
  const [flow, setFlow] = useState<Flow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; good?: boolean } | null>(null);
  const [visible, setVisible] = useState(false);

  // What lies behind the page shows around the phone's own bars, so it turns violet too.
  useEffect(() => {
    document.documentElement.dataset.screen = "welcome";
    window.dispatchEvent(new Event("themechoice"));
    return () => {
      delete document.documentElement.dataset.screen;
      window.dispatchEvent(new Event("themechoice"));
    };
  }, []);

  const go = (next: Flow | null) => { setFlow(next); setMessage(null); };

  const attempt = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      const text = explainAuthError(error);
      if (text) { console.error("Sign-in failed:", (error as { code?: string })?.code ?? error); setMessage({ text }); }
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    void attempt(async () => {
      if (flow === "signin") await signInWithEmail(value("email"), value("password"));
      if (flow === "signup") await signUpWithEmail(value("name").trim(), value("email"), value("password"));
      if (flow === "reset") {
        await resetPassword(value("email"));
        setMessage({ text: "If that email has an account, a link is on its way. Check your spam folder too.", good: true });
      }
    });
  };

  const notice = message && <p role={message.good ? "status" : "alert"} className="rounded-[24px] bg-page p-5 text-[17px] font-medium text-plum">{message.text}</p>;

  return (
    // Pinned to the edges instead of using a height: on phones, 100dvh can be taller than what is visible.
    <main className="fixed inset-0 flex flex-col overflow-x-hidden overflow-y-auto overscroll-none bg-violet text-page lg:grid lg:grid-cols-2">
      {/* The symbol hangs from the top edge, like a bookmark in a book. */}
      <div className={`${flow ? "hidden lg:flex" : "flex"} relative min-h-24 flex-1 justify-center lg:items-start`}>
        <Logo onViolet motion="arrive" className="absolute -top-4 h-[calc(100%+16px)] max-h-[42dvh] max-w-[78vw] lg:static lg:-mt-5 lg:h-[78dvh] lg:max-h-none lg:max-w-[42vw]" />
      </div>

      {!flow ? (
        <div className="mx-auto flex w-full max-w-lg flex-col px-6 pt-8 pb-[calc(12px+var(--safe-bottom))] lg:mt-0 lg:justify-center lg:pt-0">
          <h1 className="display text-[clamp(36px,11.5vw,46px)] lg:text-[72px]">Know what to read next.</h1>
          <p className="mt-3 text-[18px] leading-relaxed lg:mt-5 lg:text-[19px]">Keep every advance copy and its review date in one place.</p>
          <div className="mt-6 space-y-3 lg:mt-9">
            {!hasFirebaseConfig && <p role="alert" className="rounded-[24px] bg-page p-5 text-[17px] text-plum">Sign-in is not set up in this build. Add the Firebase settings and rebuild.</p>}
            {notice}
            <button onClick={() => void attempt(signInWithGoogle)} disabled={busy || !hasFirebaseConfig} className={`${button} bg-page text-plum`}><GoogleMark /> Continue with Google</button>
            {canUseEmail && <button onClick={() => go("signup")} disabled={busy} className={`${button} border-2 border-page`}>Sign up with email</button>}
            {canUseEmail && <button onClick={() => go("signin")} disabled={busy} className="h-12 w-full text-[17px]">Already have an account? <b>Sign in</b></button>}
          </div>
          <p className="text-center text-[15px] lg:mt-3">You agree to our <Link href="/terms" className="py-3 font-bold whitespace-nowrap">Terms</Link> and <Link href="/privacy" className="py-3 font-bold whitespace-nowrap">Privacy Policy</Link></p>
        </div>
      ) : (
        <form key={flow} onSubmit={submit} className="rise mx-auto flex min-h-full w-full max-w-lg shrink-0 flex-col px-6 pt-[calc(24px+var(--safe-top))] pb-[calc(24px+var(--safe-bottom))] lg:justify-center">
          <button type="button" onClick={() => go(flow === "reset" ? "signin" : null)} aria-label="Back" className="grid size-12 place-items-center rounded-full bg-page/15"><ArrowLeft className="size-[22px]" /></button>
          <h1 className="display mt-10 text-[42px]">{WORDS[flow].title}</h1>
          <div className="mt-8 space-y-4">
            {flow === "signup" && <input name="name" required maxLength={60} autoComplete="name" aria-label="Your name" placeholder="Your name" className={input} />}
            <input name="email" type="email" required autoCapitalize="none" autoComplete="username" aria-label="Email" placeholder="Email" className={input} />
            {flow !== "reset" && (
              <div className="relative">
                <input name="password" type={visible ? "text" : "password"} required minLength={flow === "signup" ? 8 : undefined} autoComplete={flow === "signup" ? "new-password" : "current-password"} aria-label="Password" placeholder={flow === "signup" ? "Password (8 or more)" : "Password"} className={`${input} pr-14`} />
                <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} className="absolute top-2 right-0 grid size-12 place-items-center">{visible ? <EyeOff className="size-6" /> : <Eye className="size-6" />}</button>
              </div>
            )}
            {flow === "signin" && <button type="button" onClick={() => go("reset")} className="h-12 text-[17px] font-semibold">Forgot your password?</button>}
            {notice}
          </div>
          <div className="mt-auto space-y-3 pt-10 lg:mt-0">
            <button disabled={busy} className={`${button} bg-gold text-plum`}>{busy ? "One moment..." : WORDS[flow].button}</button>
            {flow !== "reset" && <button type="button" onClick={() => go(flow === "signin" ? "signup" : "signin")} className="h-12 w-full text-[17px]">{flow === "signin" ? "New here? " : "Already have an account? "}<b>{flow === "signin" ? "Create an account" : "Sign in"}</b></button>}
          </div>
        </form>
      )}
    </main>
  );
}
