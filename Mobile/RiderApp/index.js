/**
 * @format
 */

import {AppRegistry} from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import notifee, {AndroidImportance} from '@notifee/react-native';
import {handleRiderNotificationAction} from './src/services/notifications';

import App from './App';
import {name as appName} from './app.json';

setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  const data = remoteMessage.data || {};

  if (data.type !== 'NEW_ORDER' || !data.orderId) {
    return;
  }

  await notifee.createChannel({
    id: 'new_orders',
    name: 'New Orders',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });

  await notifee.displayNotification({
    id: data.notificationId || `order-${data.orderId}`,
    title: 'New delivery available',
    body: `A new order #${data.orderId} is waiting for you.`,
    data: {
      type: 'NEW_ORDER',
      orderId: data.orderId,
      notificationId: data.notificationId || '',
    },
    android: {
      channelId: 'new_orders',
      importance: AndroidImportance.HIGH,
      pressAction: {
        id: 'default',
      },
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
});


notifee.onBackgroundEvent(async event => {
  await handleRiderNotificationAction(event);
});

AppRegistry.registerComponent(appName, () => App);