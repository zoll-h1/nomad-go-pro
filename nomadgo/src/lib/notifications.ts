/**
 * Expo Notifications wrapper.
 *
 * On boot we:
 *   - request permission (silent decline is fine — fallback is in-app UI),
 *   - register for an Expo push token (when on device),
 *   - schedule the daily 9pm streak reminder.
 *
 * We also expose helpers used elsewhere:
 *   - notifyQuestNearby(quest) — fires a local notif when a pin enters range,
 *   - notifyBossUnlocked(quest) — fires when the user hits 5 completions near a boss,
 *   - scheduleExpiryWarning(quest, expiresAt) — 15 min before expiry,
 *   - cancelExpiryWarning(id) — used when a quest is completed/abandoned.
 *
 * Web and any other unsupported platform safely no-op.
 */
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { differenceInMilliseconds, addDays, setHours, setMinutes, setSeconds, isAfter } from 'date-fns';

let initialized = false;
let pushToken: string | null = null;

const STREAK_NOTIFICATION_ID = 'nomadgo:streak-reminder';

export function isNotificationsSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export async function initNotifications(): Promise<void> {
  if (initialized) return;
  initialized = true;
  if (!isNotificationsSupported()) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  const settings = await Notifications.getPermissionsAsync();
  let status = settings.status;
  if (status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== 'granted') return;

  // Register for push token only on physical devices that support it.
  try {
    const inExpoGo = Constants.appOwnership === 'expo';
    if (Constants.isDevice && !inExpoGo && Platform.OS !== 'web') {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const token = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
      );
      pushToken = token.data;
    }
  } catch {
    pushToken = null;
  }

  await scheduleStreakReminder();
}

export function getPushToken(): string | null {
  return pushToken;
}

/**
 * Schedule a recurring 9pm local notification reminding the user to keep their
 * streak alive. We do this by scheduling tonight at 9pm if it's still in the
 * future, else tomorrow at 9pm. The next scheduling happens on next boot.
 */
export async function scheduleStreakReminder(): Promise<void> {
  if (!isNotificationsSupported()) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(STREAK_NOTIFICATION_ID);
  } catch {
    // ignore
  }
  const now = new Date();
  let target = setSeconds(setMinutes(setHours(now, 21), 0), 0);
  if (!isAfter(target, now)) {
    target = addDays(target, 1);
  }
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: STREAK_NOTIFICATION_ID,
      content: {
        title: 'Keep the streak alive',
        body: 'Two hours left to complete a quest today. Don\'t lose your XP multiplier!',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: target,
      },
    });
  } catch {
    // Permissions / unsupported platform — ignore.
  }
}

export async function notifyQuestNearby(quest: { id: string; title: string; xp_reward: number }): Promise<void> {
  if (!isNotificationsSupported()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: `nomadgo:nearby:${quest.id}`,
      content: {
        title: 'Quest nearby',
        body: `${quest.title} — worth ${quest.xp_reward} XP. Walk over and tap to accept.`,
        data: { questId: quest.id, kind: 'nearby' },
      },
      trigger: null,
    });
  } catch {
    // ignore
  }
}

export async function notifyBossUnlocked(quest: { id: string; title: string }): Promise<void> {
  if (!isNotificationsSupported()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: `nomadgo:boss:${quest.id}`,
      content: {
        title: 'BOSS QUEST UNLOCKED',
        body: `${quest.title} is now open. Worth 1000 XP. Find it before someone else does.`,
        data: { questId: quest.id, kind: 'boss' },
      },
      trigger: null,
    });
  } catch {
    // ignore
  }
}

export async function scheduleExpiryWarning(
  quest: { id: string; title: string },
  expiresAt: string,
): Promise<string | null> {
  if (!isNotificationsSupported()) return null;
  const expiry = new Date(expiresAt);
  const warningTime = new Date(expiry.getTime() - 15 * 60 * 1000);
  const delayMs = differenceInMilliseconds(warningTime, new Date());
  if (delayMs <= 0) return null;
  try {
    const id = `nomadgo:expiry:${quest.id}`;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title: 'Quest expiring soon',
        body: `${quest.title} expires in 15 minutes. Wrap it up before you lose the XP.`,
        data: { questId: quest.id, kind: 'expiry' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: warningTime,
      },
    });
    return id;
  } catch {
    return null;
  }
}

export async function cancelExpiryWarning(notificationId: string | null): Promise<void> {
  if (!isNotificationsSupported() || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ignore
  }
}
