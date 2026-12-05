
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


export const registerCustomerFCMToken = async (
  token: string,
  authToken: string,
  apiBase: string
): Promise<boolean> => {
  try {
    const response = await fetch(`${apiBase}/customer/fcm-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        token,
        platform: "android",
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("FCM token registration failed:", result);
      return false;
    }

    console.log("Customer FCM token registered successfully");
    return true;
  } catch (error) {
    console.error("FCM token API error:", error);
    return false;
  }
};

