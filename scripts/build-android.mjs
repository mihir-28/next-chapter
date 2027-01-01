// Builds the site as plain files and puts them in the Android project. Then build the app itself: see docs/android.md
import { execSync } from "node:child_process";

const run = (command, env) => execSync(command, { stdio: "inherit", env: { ...process.env, ...env } });
run("npx next build --webpack", { BUILD_FOR: "android" });
run("npx cap sync android");
