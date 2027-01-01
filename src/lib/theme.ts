export type ThemeChoice = "system" | "light" | "dark";

/** Runs before the first paint, so the page never flashes the wrong theme. Follows the device until someone chooses. */
export const THEME_SCRIPT = `(function(){var m=matchMedia("(prefers-color-scheme: light)");function a(){var c;try{c=localStorage.getItem("theme")}catch(e){}var t=c==="light"||c==="dark"?c:m.matches?"light":"dark";document.documentElement.dataset.theme=t;var s=document.querySelector('meta[name="theme-color"]');if(s)s.content=document.documentElement.dataset.screen==="welcome"?"#5E32E4":t==="light"?"#F8F3FF":"#1B0F2E"}a();m.addEventListener("change",a);addEventListener("DOMContentLoaded",a);addEventListener("themechoice",a)})()`;

export function getTheme(): ThemeChoice {
  const choice = localStorage.getItem("theme");
  return choice === "light" || choice === "dark" ? choice : "system";
}

export function setTheme(choice: ThemeChoice) {
  if (choice === "system") localStorage.removeItem("theme");
  else localStorage.setItem("theme", choice);
  const change = () => void window.dispatchEvent(new Event("themechoice"));
  // One soft fade for the whole screen, where the browser can.
  if (document.startViewTransition) document.startViewTransition(change);
  else change();
}
