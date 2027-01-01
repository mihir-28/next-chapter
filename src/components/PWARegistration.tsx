"use client";

import { useEffect } from "react";
import { isNative } from "@/lib/native";

export default function PWARegistration() {
  useEffect(() => {
    if (isNative || !("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").catch((error) => console.error("Service worker registration failed:", error));
  }, []);
  return null;
}
