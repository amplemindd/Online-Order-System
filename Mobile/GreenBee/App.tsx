
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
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

const AppContent: React.FC = () => {
  const { user, authToken, isCheckingAuth } = useAuth();

  useEffect(() => {
    if (!user || !authToken) return;

    let isActive = true;
    let unsubscribeTokenRefresh: (() => void) | undefined;

    const setupNotifications = async () => {
      const token = await getFCMToken();

      if (!isActive) return;

      if (token) {
        await registerCustomerFCMToken(
          token,
          authToken,
          API_BASE_URL
        );
      }

      if (!isActive) return;

      unsubscribeTokenRefresh = subscribeToTokenRefresh(
        async (refreshedToken) => {
          if (isActive) {
            await registerCustomerFCMToken(
              refreshedToken,
              authToken,
              API_BASE_URL
            );
          }
        }
      );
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
