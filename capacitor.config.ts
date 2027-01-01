import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.afterthought.nextchapter",
  appName: "Next Chapter",
  webDir: "out",
  plugins: {
    // MainActivity does this, the same way on every version of Android.
    SystemBars: { insetsHandling: "disable" },
    // The app hides it once it is ready. Three seconds is only the limit.
    SplashScreen: { launchShowDuration: 3000, launchFadeOutDuration: 250 },
    FirebaseAuthentication: { providers: ["google.com"], skipNativeAuth: true },
  },
};

export default config;
