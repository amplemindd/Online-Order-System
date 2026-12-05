import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';

import App from './App';
import { name as appName } from './app.json';

async function createNotificationChannel() {
  await notifee.createChannel({
    id: 'taazamandi_orders',
    name: 'TaazaMandi Notifications',
    importance: AndroidImportance.HIGH,
  });
}

setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  await createNotificationChannel();

  const title = remoteMessage.data?.title || 'TaazaMandi';
  const body = remoteMessage.data?.body || 'You have a new notification';

  await notifee.displayNotification({
    title,
    body,
    android: {
      channelId: 'taazamandi_orders',
      pressAction: { id: 'default' },
    },
  });
});

AppRegistry.registerComponent(appName, () => App);
