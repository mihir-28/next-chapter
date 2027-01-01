"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { App } from "@capacitor/app";
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { SplashScreen } from "@capacitor/splash-screen";
import { goBack } from "@/lib/motion";
import { isNative } from "@/lib/native";

// Android keeps returning the address the app was started with, so it is used once.
let started = false;

/** What the phone does around the app: splash, status bar, back button, shortcuts and tapped reminders. */
export default function NativeApp() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isNative) return;
    void SplashScreen.hide();
    const root = document.documentElement;
    const matchBars = () => void SystemBars.setStyle({ style: root.dataset.theme === "light" && root.dataset.screen !== "welcome" ? SystemBarsStyle.Light : SystemBarsStyle.Dark });
    matchBars();
    const observer = new MutationObserver(matchBars);
    observer.observe(root, { attributeFilter: ["data-theme", "data-screen"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isNative) return;
    const open = (link?: string) => {
      try {
        const { pathname: path, search } = new URL(link ?? "", "https://localhost");
        if (["/add", "/library", "/book", "/settings"].includes(path)) router.push(path + search);
      } catch { /* Not an address */ }
    };
    if (!started) {
      started = true;
      void App.getLaunchUrl().then((launch) => open(launch?.url));
    }
    const listeners = [
      App.addListener("appUrlOpen", ({ url }) => open(url)),
      LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => open(notification.extra?.url)),
    ];
    return () => listeners.forEach((listener) => void listener.then((handle) => handle.remove()));
  }, [router]);

  useEffect(() => {
    if (!isNative) return;
    const listener = App.addListener("backButton", () => {
      const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
      if (dialog) dialog.close();
      else if (pathname === "/") void App.minimizeApp();
      else goBack(router, "/");
    });
    return () => void listener.then((handle) => handle.remove());
  }, [pathname, router]);

  return null;
}
