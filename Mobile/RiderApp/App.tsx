// /**
//  * Sample React Native App
//  * https://github.com/facebook/react-native
//  *
//  * @format
//  */

// import { NewAppScreen } from '@react-native/new-app-screen';
// import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
// import {
//   SafeAreaProvider,
//   useSafeAreaInsets,
// } from 'react-native-safe-area-context';

// function App() {
//   const isDarkMode = useColorScheme() === 'dark';

//   return (
//     <SafeAreaProvider>
//       <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
//       <AppContent />
//     </SafeAreaProvider>
//   );
// }

// function AppContent() {
//   const safeAreaInsets = useSafeAreaInsets();

//   return (
//     <View style={styles.container}>
//       <NewAppScreen
//         templateFileName="App.tsx"
//         safeAreaInsets={safeAreaInsets}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
// });

// export default App;

// import React from 'react';
// import DashboardScreen from './src/screens/DashboardScreen';

// function App() {
//   return <DashboardScreen />;
// }

// export default App;

import React, { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from './src/services/api';
import { StatusBar } from 'react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RiderSplashScreen from './src/screens/RiderSplashScreen';
import TaazaMandiRiderLoginScreen from './src/screens/TaazaMandiRiderLoginScreen';
import TaazaMandiRegisterScreen from './src/screens/TaazaMandiRegisterScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import EarningsScreen from './src/screens/EarningsScreen';
import ProfileScreen from './src/screens/Profile';
import SettingsScreen from './src/screens/SettingScreen';
import SupportScreen from './src/screens/SupportScreen';
import ActiveOrdersScreen from './src/screens/ActiveOrdersScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';

import {
  initializeRiderNotifications,
  handleRiderNotificationAction,
  displayNewOrderNotification,
  removeRiderDevice,
} from './src/services/notifications';

import {
  getMessaging,
  onMessage,
} from '@react-native-firebase/messaging';

import notifee from '@notifee/react-native';

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Register: undefined;
  Dashboard: undefined;
  Profile: undefined;
  Settings: undefined;
  Support: undefined;
  Earnings: undefined;
  ActiveOrders: undefined;
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function SplashNavigation() {
  const navigation = useNavigation<any>();

  useEffect(() => {
    const checkSession = async () => {
  try {
    const token = await AsyncStorage.getItem('riderToken');
    const user = await AsyncStorage.getItem('riderUser');

    await new Promise<void>(resolve => setTimeout(resolve, 2500));

    if (!token || !user) {
      await AsyncStorage.multiRemove(['riderToken', 'riderUser']);
      navigation.replace('Login');
      return;
    }

    try {
         await apiRequest('/rider/dashboard', {}, token);
         initializeRiderNotifications(token);
         navigation.replace('Dashboard');
         } catch (error: any) {
      console.error('Session validation error:', error);

      if (error.status === 401 || error.status === 403) {
        await AsyncStorage.multiRemove(['riderToken', 'riderUser']);
        navigation.replace('Login');
      } else {
        // Preserve the session if the server or network is temporarily unavailable.
        initializeRiderNotifications(token);
        navigation.replace('Dashboard');
      }
    }
  } catch (error) {
    console.error('Session check error:', error);
    navigation.replace('Login');
  }
};
    checkSession();
  }, [navigation]);

  return <RiderSplashScreen />;
}


function App() {

  useEffect(() => {
  const unsubscribeAction = notifee.onForegroundEvent(async event => {
    await handleRiderNotificationAction(event);
  });

  const unsubscribeMessage = onMessage(
    getMessaging(),
    async remoteMessage => {
      if (remoteMessage.data) {
        await displayNewOrderNotification(remoteMessage.data);
      }
    },
  );

  return () => {
    unsubscribeAction();
    unsubscribeMessage();
  };
}, []);


const handleLogout = async () => {
  try {
    const token = await AsyncStorage.getItem('riderToken');

    if (token) {
      await removeRiderDevice(token);
    }

    await AsyncStorage.multiRemove(['riderToken', 'riderUser']);
  } catch (error) {
    console.error('Logout error:', error);

    // Always clear the local session, even if token removal fails.
    await AsyncStorage.multiRemove(['riderToken', 'riderUser']);
  }
};


  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar barStyle="dark-content" />

        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="Splash" component={SplashNavigation} />
          <Stack.Screen name="Login" component={TaazaMandiRiderLoginScreen} />
          <Stack.Screen name="Register" component={TaazaMandiRegisterScreen} />
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
          <Stack.Screen
            name="Profile"
            children={({ navigation }) => (
              <ProfileScreen
                onGoBack={() => navigation.goBack()}
                onOpenEarnings={() => navigation.navigate('Earnings')}
                onOpenSupport={() => navigation.navigate('Support')}
                onOpenActiveOrders={() => navigation.navigate('ActiveOrders')}
                onLogout={async () => {
                  await handleLogout();
                  navigation.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                });
              }}
              />
            )}
          />
          <Stack.Screen
             name="ActiveOrders"
             children={({navigation}) => (
               <ActiveOrdersScreen onBack={() => navigation.goBack()} />
              )}
           />
          <Stack.Screen
             name="Notifications"
             children={({ navigation }) => (
            <NotificationsScreen onBack={() => navigation.goBack()} />
           )}
          />
          <Stack.Screen
            name="Settings"
            children={({ navigation }) => (
              <SettingsScreen
                onGoBack={() => navigation.goBack()}
                onOpenSupport={() => navigation.navigate('Support')}
                onLogout={async () => {
                 await handleLogout();
                 navigation.reset({
                 index: 0,
                 routes: [{ name: 'Login' }],
                 });
               }}
              />
            )}
          />
          <Stack.Screen
            name="Support"
            children={({ navigation }) => (
              <SupportScreen onGoBack={() => navigation.goBack()} />
            )}
          />
          <Stack.Screen
            name="Earnings"
            children={({ navigation }) => (
              <EarningsScreen onBack={() => navigation.goBack()} />
            )}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
