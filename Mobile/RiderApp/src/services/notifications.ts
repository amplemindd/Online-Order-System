import {
  getMessaging,
  getToken,
  requestPermission,
  AuthorizationStatus,
  registerDeviceForRemoteMessages,
  onTokenRefresh,
} from '@react-native-firebase/messaging';


import notifee, {AndroidImportance, EventType} from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {apiRequest} from './api';

const CHANNEL_ID = 'new_orders';

export async function setupNotificationChannel() {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'New Orders',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });
}


export async function displayNewOrderNotification(
  data: {[key: string]: string | object},
) {
   const orderId =
  typeof data.orderId === 'string' ? data.orderId : undefined;

const notificationId =
  typeof data.notificationId === 'string'
    ? data.notificationId
    : '';

if (data.type !== 'NEW_ORDER' || !orderId) {
  return;
}
  await setupNotificationChannel();

  await notifee.displayNotification({
    id: notificationId || `order-${orderId}`,
    title: 'New delivery available',
    body: `A new order #${orderId} is waiting for you.`,
     data: {
     type: 'NEW_ORDER',
     orderId,
     notificationId,
    },
    android: {
      channelId: CHANNEL_ID,
      importance: AndroidImportance.HIGH,
      pressAction: {id: 'default'},
      actions: [
        {
          title: 'Accept',
          pressAction: {id: 'ACCEPT_ORDER'},
        },
        {
          title: 'Reject',
          pressAction: {id: 'REJECT_ORDER'},
        },
      ],
    },
  });
}

export async function initializeRiderNotifications(
  authToken: string,
) {
  try {
    await setupNotificationChannel();

    const messagingInstance = getMessaging();

    await registerDeviceForRemoteMessages(messagingInstance);

    const permission = await requestPermission(messagingInstance);

    const enabled =
      permission === AuthorizationStatus.AUTHORIZED ||
      permission === AuthorizationStatus.PROVISIONAL;

    if (!enabled) {
      console.log('Notification permission was not granted.');
      return;
    }

    const fcmToken = await getToken(messagingInstance);

    if (fcmToken) {
      await registerRiderDeviceWithAuth(fcmToken, authToken);
    }

    return onTokenRefresh(messagingInstance, async (newToken: string) => {
      try {
        await registerRiderDeviceWithAuth(newToken, authToken);
      } catch (error) {
        console.error('Refreshed FCM token registration failed:', error);
      }
    });
  } catch (error) {
    console.error('Notification initialization failed:', error);
  }
}

async function registerRiderDeviceWithAuth(
  fcmToken: string,
  authToken: string,
) {
  await apiRequest(
    '/rider/fcm-token',
    {
      method: 'POST',
      body: JSON.stringify({
        token: fcmToken,
        platform: 'android',
      }),
    },
    authToken,
  );

  await AsyncStorage.setItem('riderFcmToken', fcmToken);

  console.log('Rider device registered for push notifications.');
}

export async function removeRiderDevice(authToken: string) {
  try {
    const fcmToken = await AsyncStorage.getItem('riderFcmToken');

    if (fcmToken) {
      await apiRequest(
        '/rider/fcm-token',
        {
          method: 'DELETE',
          body: JSON.stringify({token: fcmToken}),
        },
        authToken,
      );

      await AsyncStorage.removeItem('riderFcmToken');
    }
  } catch (error) {
    console.error('Device unregistration failed:', error);
  }
}

export async function handleRiderNotificationAction(event: any) {
  try {
    const {type, detail} = event;


    if (type !== EventType.ACTION_PRESS) {
      return;
    }

    const actionId = detail.pressAction?.id;
    const notification = detail.notification;
    const orderId = notification?.data?.orderId;

    if (!orderId) {
      return;
    }

    if (actionId !== 'ACCEPT_ORDER' && actionId !== 'REJECT_ORDER') {
      return;
    }

    const token = await AsyncStorage.getItem('riderToken');

    if (!token) {
      console.error('Cannot process order action: rider is logged out.');
      return;
    }

    const endpoint =
      actionId === 'ACCEPT_ORDER'
        ? `/rider/orders/${orderId}/accept`
        : `/rider/orders/${orderId}/reject`;

    const response = await apiRequest(
      endpoint,
      {method: 'POST'},
      token,
    );

    if (!response.success) {
      throw new Error(response.message || 'Unable to process order.');
    }

    if (notification?.id) {
      await notifee.cancelNotification(notification.id);
    }

    console.log(`Order #${orderId} ${actionId} successfully.`);
  } catch (error) {
    console.error('Notification order action failed:', error);
  }
}