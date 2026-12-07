import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';

import App from './App';
import { name as appName } from './app.json';

const NOTIFICATION_CHANNEL_ID = 'taazamandi_orders';

async function createNotificationChannel() {
  await notifee.createChannel({
    id: NOTIFICATION_CHANNEL_ID,
    name: 'GreenBee Notifications',
    importance: AndroidImportance.HIGH,
  });
}

// Keep a single background handler for this app.
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  await createNotificationChannel();

  const title =
    remoteMessage.data?.title ||
    remoteMessage.notification?.title ||
    (remoteMessage.data?.type === 'NEW_ORDER'
      ? 'New delivery available'
      : 'GreenBee');

  const body =
    remoteMessage.data?.body ||
    remoteMessage.notification?.body ||
    (remoteMessage.data?.type === 'NEW_ORDER'
      ? `A new order #${remoteMessage.data?.orderId || ''} is waiting for you.`
      : 'You have a new notification');

  await notifee.displayNotification({
    title,
    body,
    data: remoteMessage.data,
    android: {
      channelId: NOTIFICATION_CHANNEL_ID,
      pressAction: { id: 'default' },
    },
  });
});

AppRegistry.registerComponent(appName, () => App);
