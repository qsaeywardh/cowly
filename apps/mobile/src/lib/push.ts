import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { pushTokenRepository } from "./repositories";
import { addDays } from "@cowly/shared";

/** Foreground presentation for received notifications. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false,
    shouldShowBanner: true, shouldShowList: true,
  }),
});

export interface PushResult { ok: boolean; message: string; token?: string }

/** Requests permission, obtains the Expo push token and stores it in
 * push_tokens. Remote sending still needs an EAS project + push credentials
 * on the server side; local reminders below work without them. */
export async function registerPushToken(): Promise<PushResult> {
  if (Platform.OS === "web")
    return { ok: false, message: "الإشعارات الفورية متاحة على تطبيق الهاتف فقط." };
  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== "granted")
    return { ok: false, message: "لم تُمنح صلاحية الإشعارات. فعّلها من إعدادات الجهاز ثم حاول مجدداً." };
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "COWLY", importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId
    ?? (Constants as any).easConfig?.projectId;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined);
    await pushTokenRepository.save(token, Platform.OS);
    return { ok: true, token, message: "سُجّل جهازك لاستقبال الإشعارات الفورية." };
  } catch (e) {
    return { ok: false, message:
      "تعذّر الحصول على رمز الإشعارات. يلزم ربط مشروع EAS وبناء التطبيق ببيانات اعتماد الإشعارات للإرسال عن بُعد؛ التذكيرات المحلية تعمل دون ذلك." };
  }
}

export interface ReminderItem { id: string; title: string; body: string; date: string }

/** Schedules local reminders (09:00 local) for upcoming vaccination due
 * dates and expected calvings from the farm's real records. Replaces any
 * previously scheduled COWLY reminders to avoid duplicates. */
export async function scheduleFarmReminders(items: ReminderItem[]): Promise<number> {
  const perm = await Notifications.getPermissionsAsync();
  if (perm.status !== "granted") {
    const asked = await Notifications.requestPermissionsAsync();
    if (asked.status !== "granted")
      throw new Error("لم تُمنح صلاحية الإشعارات، فلا يمكن جدولة التذكيرات.");
  }
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if ((n.content.data as any)?.cowlyReminder)
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  let count = 0;
  const now = new Date();
  for (const item of items) {
    // Remind the day before and on the day, at 09:00 local, if still future.
    for (const offset of [-1, 0]) {
      const when = new Date(`${addDays(item.date, offset)}T09:00:00`);
      if (when <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: item.title, body: item.body,
          data: { cowlyReminder: true, id: item.id },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
      count += 1;
    }
  }
  return count;
}
