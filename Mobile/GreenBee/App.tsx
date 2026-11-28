
// import React from 'react';
// import { SafeAreaProvider } from 'react-native-safe-area-context';
// import Home from './components/Home';
// import Registration from './components/Registration';

// const RootApp: React.FC = () => {
//   return (
//     <SafeAreaProvider>
//       <Home />
//     </SafeAreaProvider>
//   );
// };

// export default RootApp;


import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Home from './components/Home';
import AuthScreen from './components/AuthScreen';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AuthProvider, useAuth } from './context/AuthContext';

const AppContent: React.FC = () => {
  const { user, isCheckingAuth } = useAuth();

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
