"use client";

import { Toaster } from "sonner";

export default function Toasts() {
  return (
    <Toaster
      position="top-center"
      offset={{ top: "calc(20px + env(safe-area-inset-top, 0px))" }}
      mobileOffset={{ top: "calc(16px + env(safe-area-inset-top, 0px))" }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "flex w-full items-center gap-4 rounded-[24px] bg-text p-5 text-bg shadow-xl",
          title: "text-[17px] font-semibold",
          description: "mt-0.5 text-[15px] opacity-80",
          content: "min-w-0 flex-1",
          actionButton: "h-11 shrink-0 rounded-full bg-bg px-5 text-base font-bold text-text",
          icon: "hidden",
        },
      }}
    />
  );
}
