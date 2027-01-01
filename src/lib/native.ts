import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Share } from "@capacitor/share";
import { planReminders, type Reminder } from "./reminders";

/** True inside the Android app, false on the website. */
export const isNative = Capacitor.isNativePlatform();

const CHANNEL = "reviews";
const TEST_ID = 999_999;
const look = { channelId: CHANNEL, smallIcon: "ic_stat_next_chapter", iconColor: "#5E32E4", isExactNotification: false };

// Cancelling and scheduling must not mix with another run, so runs wait for each other.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function cancelAll() {
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
}

const createChannel = () => LocalNotifications.createChannel({ id: CHANNEL, name: "Review dates", description: "Before, on and after the day a review is due", importance: 4, vibration: true });

export async function allowNotifications(): Promise<boolean> {
  const now = await LocalNotifications.checkPermissions();
  return (now.display === "granted" ? now : await LocalNotifications.requestPermissions()).display === "granted";
}

/** The phone keeps and shows these itself, also offline and after a restart. */
export const scheduleOnPhone = (reminders: Reminder[], hour: number) => inTurn(async () => {
  await createChannel();
  await cancelAll();
  const plan = planReminders(reminders, hour, new Date());
  if (plan.length) await LocalNotifications.schedule({
    notifications: plan.map(({ at, push }, index) => ({ ...look, id: index + 1, title: push.title, body: push.body, extra: { url: push.url }, schedule: { at, allowWhileIdle: true } })),
  });
});

export const clearPhoneReminders = () => inTurn(cancelAll);

/** Takes the same path as a real reminder, so seeing it proves that they arrive. */
export async function testOnPhone() {
  await createChannel();
  await LocalNotifications.schedule({ notifications: [{ ...look, id: TEST_ID, title: "Reminders work", body: "You will hear from Next Chapter before a review is due.", extra: { url: "/settings" }, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] });
}

/** An app cannot download like a browser, so it offers the file to other apps instead. */
export async function shareFile(name: string, text: string) {
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: name, files: [uri] }).catch((error) => {
    if (!/cancel/i.test(String(error?.message))) throw error;
  });
}
