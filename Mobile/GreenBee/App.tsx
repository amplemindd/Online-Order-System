
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import notifee, { AndroidImportance } from '@notifee/react-native';
import {
  getMessaging,
  onMessage,
} from '@react-native-firebase/messaging';

import Home from './components/Home';
import AuthScreen from './components/AuthScreen';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  getFCMToken,
  subscribeToTokenRefresh,
  registerCustomerFCMToken,
} from './components/services/notificationService';

const API_BASE_URL = 'https://online-order-system-1.onrender.com/api';
const NOTIFICATION_CHANNEL_ID = 'taazamandi_orders';

const getNotificationText = (
  value: unknown,
  fallback: string,
): string => {
  if (typeof value === 'string') {
    return value;
  }

  if (value == null) {
    return fallback;
  }

  return JSON.stringify(value);
};

const AppContent: React.FC = () => {
  const { user, authToken, isCheckingAuth } = useAuth();

  // Handle FCM messages while GreenBee is open.
  useEffect(() => {
    const unsubscribe = onMessage(
      getMessaging(),
      async remoteMessage => {
        await notifee.createChannel({
          id: NOTIFICATION_CHANNEL_ID,
          name: 'GreenBee Notifications',
          importance: AndroidImportance.HIGH,
        });

        const title = getNotificationText(
          remoteMessage.data?.title ?? remoteMessage.notification?.title,
          'GreenBee',
        );

        const body = getNotificationText(
          remoteMessage.data?.body ?? remoteMessage.notification?.body,
          'You have a new notification',
        );

        await notifee.displayNotification({
          title,
          body,
          data: remoteMessage.data,
          android: {
            channelId: NOTIFICATION_CHANNEL_ID,
            pressAction: { id: 'default' },
          },
        });
      },
    );

    return unsubscribe;
  }, []);

  // Register this customer's FCM token after authentication.
  useEffect(() => {
    if (!user || !authToken) return;

    let isActive = true;
    let unsubscribeTokenRefresh: (() => void) | undefined;

    const setupNotifications = async () => {
      try {
        const token = await getFCMToken();

        if (!isActive) return;

        if (token) {
          await registerCustomerFCMToken(
            token,
            authToken,
            API_BASE_URL,
          );
        }

        if (!isActive) return;

        unsubscribeTokenRefresh = subscribeToTokenRefresh(
          async refreshedToken => {
            if (isActive) {
              await registerCustomerFCMToken(
                refreshedToken,
                authToken,
                API_BASE_URL,
              );
            }
          },
        );
      } catch (error) {
        console.error('Customer notification setup error:', error);
      }
    };

    setupNotifications();

    return () => {
      isActive = false;
      unsubscribeTokenRefresh?.();
    };
  }, [user?.id, authToken]);

  if (isCheckingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2C963C" />
      </View>
    );
  }

  return user ? <Home /> : <AuthScreen />;
};

const RootApp: React.FC = () => {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AppContent />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RootApp;
