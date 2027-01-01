/** "Android 15" or "Chrome on Windows". Only what helps to find a problem. */
export function describeSystem(userAgent: string): string {
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\//.test(userAgent) ? "Chrome" : /Safari\//.test(userAgent) ? "Safari" : "A browser";
  const system = /Android/.test(userAgent) ? "Android" : /iPhone|iPad/.test(userAgent) ? "iOS" : /Windows/.test(userAgent) ? "Windows" : /Mac OS X/.test(userAgent) ? "macOS" : /Linux/.test(userAgent) ? "Linux" : "";
  return system ? `${browser} on ${system}` : browser;
}

export interface Feedback {
  /** Stays the same when sending is tried again, so one message never becomes two issues. */
  id: string;
  kind: "problem" | "idea";
  title: string;
  what: string;
  about: { version: string; system: string };
}

export const aboutLine = ({ about }: Feedback) => `Next Chapter ${about.version}, ${about.system}`;

/** GitHub's new issue page with everything filled in, for when the relay cannot be reached. */
export function issueUrl(repository: string, feedback: Feedback): string {
  return `${repository}/issues/new?${new URLSearchParams({ title: feedback.title, body: `${feedback.what}\n\n---\n${aboutLine(feedback)}`, labels: feedback.kind === "problem" ? "bug" : "enhancement" })}`;
}

/** See relay/worker.js. */
export async function sendFeedback(relay: string, feedback: Feedback): Promise<{ number: number; url: string }> {
  const response = await fetch(relay, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(feedback),
    signal: AbortSignal.timeout(20_000),
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok || typeof answer?.number !== "number") throw new Error(answer?.message || "Couldn't send it.");
  return answer;
}
