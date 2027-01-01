"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { isNative } from "@/lib/native";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

const KEY = "pwa-install-dismissed";
const WAIT = 14 * 24 * 60 * 60 * 1000;

const recentlyDismissed = () => Date.now() - Number(localStorage.getItem(KEY) || 0) < WAIT;
const dismiss = () => localStorage.setItem(KEY, String(Date.now()));

/** Offers to install the app, at most once every two weeks. */
export default function InstallToast() {
  useEffect(() => {
    const installed = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    if (isNative || installed || recentlyDismissed()) return;
    let timer: ReturnType<typeof setTimeout>;

    const offer = (event: Event) => {
      event.preventDefault();
      clearTimeout(timer);
      timer = setTimeout(() => toast("Install Next Chapter", {
        id: "install",
        description: "Opens like an app and works offline.",
        duration: 12_000,
        action: { label: "Install", onClick: () => void (event as InstallPrompt).prompt() },
        onDismiss: dismiss,
        onAutoClose: dismiss,
      }), 4000);
    };
    window.addEventListener("beforeinstallprompt", offer);

    // iPhones and iPads have no install button to offer.
    const isApple = /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isApple) timer = setTimeout(() => toast("Install Next Chapter", {
      id: "install",
      description: "Tap Share, then Add to Home Screen.",
      duration: 12_000,
      onDismiss: dismiss,
      onAutoClose: dismiss,
    }), 6000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", offer);
    };
  }, []);
  return null;
}
