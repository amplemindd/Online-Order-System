
/**
 * @format
 */

import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';

import App from './App';
import { name as appName } from './app.json';

// Create Android notification channel
async function createNotificationChannel() {
  await notifee.createChannel({
    id: 'taazamandi_orders',
    name: 'TaazaMandi Notifications',
    importance: AndroidImportance.HIGH,
  });
}

// Handle notifications received while app is in background or quit
messaging().setBackgroundMessageHandler(async remoteMessage => {
  await createNotificationChannel();

  const title = remoteMessage.data?.title || 'TaazaMandi';
  const body = remoteMessage.data?.body || 'You have a new notification';

  await notifee.displayNotification({
    title,
    body,
    android: {
      channelId: 'taazamandi_orders',
      pressAction: {
        id: 'default',
      },
    },
  });
});

AppRegistry.registerComponent(appName, () => App);
