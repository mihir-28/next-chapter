/** "Android 15" or "Chrome on Windows". Only what helps to find a problem. */
export function describeSystem(userAgent: string): string {
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\//.test(userAgent) ? "Chrome" : /Safari\//.test(userAgent) ? "Safari" : "A browser";
  const system = /Android/.test(userAgent) ? "Android" : /iPhone|iPad/.test(userAgent) ? "iOS" : /Windows/.test(userAgent) ? "Windows" : /Mac OS X/.test(userAgent) ? "macOS" : /Linux/.test(userAgent) ? "Linux" : "";
  return system ? `${browser} on ${system}` : browser;
}

/** GitHub's new issue page with everything filled in. Nothing is sent until the person presses the button there. */
export function issueUrl(repository: string, { kind, title, what, about }: { kind: "problem" | "idea"; title: string; what: string; about: string }): string {
  return `${repository}/issues/new?${new URLSearchParams({ title, body: `${what}\n\n---\n${about}`, labels: kind === "problem" ? "bug" : "enhancement" })}`;
}
