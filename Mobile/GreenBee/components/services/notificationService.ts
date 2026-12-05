
import notifee from '@notifee/react-native';
import {
  getMessaging,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';

export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    const settings = await notifee.requestPermission();

    return (
      settings.authorizationStatus === 1 ||
      settings.authorizationStatus === 2
    );
  } catch (error) {
    console.error('Notification permission error:', error);
    return false;
  }
};

export const getFCMToken = async (): Promise<string | null> => {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      console.log('Notification permission not granted');
      return null;
    }

    const messaging = getMessaging();
    const token = await getToken(messaging);

    console.log('TaazaMandi FCM Token:', token);

    return token;
  } catch (error) {
    console.error('FCM token generation error:', error);
    return null;
  }
};

export const subscribeToTokenRefresh = (
  callback: (token: string) => void,
) => {
  const messaging = getMessaging();

  return onTokenRefresh(messaging, (token: string) => {
    console.log('FCM token refreshed');
    callback(token);
  });
};
