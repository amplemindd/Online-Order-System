import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useNavigation } from '@react-navigation/native';
import NewOrderScreen from './NewOrderScreen';
import OrderDetailsScreen from './OrderDetailsScreen';
import NavigationScreen from './NavigationScreen';
import DeliveryConfirmationScreen from './DeliveryConfirmationScreen';
import EarningsScreen from './EarningsScreen';
import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../services/api';
import { RiderOrder } from '../types/order';
import AnimatedPopup from '../components/AnimatedPopup';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DashboardScreen = () => {
  const navigation = useNavigation<any>();
  const [selectedOrder, setSelectedOrder] = useState<RiderOrder | null>(null);
  const [availableOrders, setAvailableOrders] = useState<RiderOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isOnDelivery, setIsOnDelivery] = useState(false);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [showNavigation, setShowNavigation] = useState(false);
  const [showDeliveryConfirmation, setShowDeliveryConfirmation] =
    useState(false);
  const [showEarnings, setShowEarnings] = useState(false);
  const [riderName, setRiderName] = useState('Rider');
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [showAvailabilityPopup, setShowAvailabilityPopup] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

const fetchAvailableOrders = async () => {
  try {
    setIsLoadingOrders(true);
    setOrderError('');

    const token = await AsyncStorage.getItem('riderToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const response = await apiRequest(
      '/rider/orders',
      {},
      token,
    );

    if (!response.success) {
      throw new Error(response.message || 'Unable to fetch orders.');
    }

    setAvailableOrders(response.orders || []);
  } catch (error: any) {
    setOrderError(error.message || 'Unable to connect to server.');
  } finally {
    setIsLoadingOrders(false);
  }
};

const fetchDashboardDetails = async () => {
  try {
    const token = await AsyncStorage.getItem('riderToken');
    const riderData = await AsyncStorage.getItem('riderUser');

    if (!token) {
      throw new Error('Please log in again.');
    }

    // Get the logged-in rider's name.
    if (riderData) {
      const rider = JSON.parse(riderData);
      setRiderName(rider.first_name || 'Rider');
    }

    // Fetch all-time delivery and earning statistics.
    const response = await apiRequest(
      '/rider/dashboard',
      {},
      token,
    );

    if (!response.success) {
      throw new Error(response.message || 'Unable to fetch dashboard details.');
    }

    setTotalOrders(Number(response.summary?.totalOrders || 0));
    setTotalEarnings(Number(response.summary?.totalEarnings || 0));

const status = response.summary?.status;
setIsOnline(status === 'available' || status === 'on_delivery');
setIsOnDelivery(status === 'on_delivery');


  } catch (error: any) {
    console.warn(
      'Unable to fetch rider dashboard details:',
      error.message,
    );
  }
};

const handleToggleOnline = async (value: boolean) => {
  try {
    setIsUpdatingStatus(true);

    const token = await AsyncStorage.getItem('riderToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const response = await apiRequest(
      '/rider/status',
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: value ? 'available' : 'offline',
        }),
      },
      token,
    );

    if (!response.success) {
      throw new Error(
        response.message || 'Unable to update availability.',
      );
    }

    setIsOnline(value);
    setIsOnDelivery(false);

    await fetchAvailableOrders();

    setShowAvailabilityPopup(true);

      } catch (error: any) {
    Alert.alert(
      'Update failed',
      error.message || 'Unable to update availability.',
    );

    await fetchDashboardDetails();
  } finally {
    setIsUpdatingStatus(false);
  }
};

useEffect(() => {
  const unsubscribe = navigation.addListener('focus', () => {
    fetchAvailableOrders();
    fetchDashboardDetails();
  });

  return unsubscribe;
}, [navigation]);

const fetchUnreadNotifications = async () => {
  try {
    const token = await AsyncStorage.getItem('riderToken');
    if (!token) return;

    const response = await apiRequest(
      '/rider/notifications/unread-count',
      {},
      token,
    );

    setUnreadCount(Number(response.unreadCount || 0));
  } catch (error) {
    console.log('Unread notification count error:', error);
  }
};

useEffect(() => {
  fetchUnreadNotifications();

  const interval = setInterval(fetchUnreadNotifications, 15000);

  return () => clearInterval(interval);
}, []);

   

  if (showNewOrder && selectedOrder) {
  return (
    <NewOrderScreen
      order={selectedOrder}
      onAccept={() => {
        setShowNewOrder(false);
        setShowOrderDetails(true);
        fetchAvailableOrders();
      }}
      onReject={() => setShowNewOrder(false)}
    />
  );
}
 if (showOrderDetails && selectedOrder) {
  return (
    <OrderDetailsScreen
      order={selectedOrder}
      onBack={() => setShowOrderDetails(false)}
      onNavigate={() => {
        setShowOrderDetails(false);
        setShowNavigation(true);
      }}
    />
  );
}
  
  
  if (showNavigation) {
    return (
      <NavigationScreen
        order={selectedOrder!}
        onBack={() => {
          setShowNavigation(false);
          setShowOrderDetails(true);
        }}
        onArrived={() => {
          setShowNavigation(false);
          setShowDeliveryConfirmation(true);
        }}
      />
    );
  }

  if (showDeliveryConfirmation) {
    return (
      <DeliveryConfirmationScreen
        order={selectedOrder!}
        onBack={() => {
          setShowDeliveryConfirmation(false);
          setShowNavigation(true);
        }}
        onConfirm={() => {
         setShowDeliveryConfirmation(false);
         setSelectedOrder(null);
         fetchAvailableOrders();
         fetchDashboardDetails();
      }}
      />
    );
  }

  if (showEarnings) {
    return <EarningsScreen onBack={() => setShowEarnings(false)} />;
  }


  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
              <Lucide name="settings" size={25} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={{ position: 'relative', padding: 4 }}
              >
              <Lucide name="bell" size={23} color="#FFFFFF" />

              {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
               <Text style={styles.notificationBadgeText}>
                 {unreadCount > 99 ? '99+' : unreadCount}
               </Text>
              </View>
             )}
            </TouchableOpacity>
              <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                <Lucide name="user-round" size={23} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.welcome}>Hello, {riderName} 👋</Text>
          <Text style={styles.subtitle}>Ready to deliver?</Text>

          <Image
            source={require('../assets/images/rider-illustration.png')}
            style={styles.deliveryImage}
            resizeMode="contain"
           />

        </View>

        {/* Statistics */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Lucide name="package" size={25} color="#00852B" />
            <Text style={styles.statValue}>{totalOrders}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>

          <View style={styles.statCard}>
            <Lucide name="wallet" size={25} color="#00852B" />
            <Text style={styles.statValue}>₹{totalEarnings.toLocaleString('en-IN')}</Text>
            <Text style={styles.statLabel}>Total Earnings</Text>
          </View>

          <View style={styles.statCard}>
            <Lucide name="star" size={25} color="#00852B" />
            <Text style={styles.statValue}>4.8</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>

        {/* Online Toggle */}
        <View style={styles.onlineCard}>
          <View style={styles.onlineLeft}>
            <View style={styles.onlineIcon}>
              <Lucide
                name="wifi"
                size={24}
                color={isOnline ? '#00852B' : '#888888'}
              />
            </View>

            <View>
              <Text style={styles.onlineTitle}>
                {isOnline ? "You're Online" : "You're Offline"}
              </Text>

              <Text style={styles.onlineSubtitle}>
                {isOnline
                  ? 'Ready to receive orders'
                  : 'Turn on to receive orders'}
              </Text>
            </View>
          </View>

          <Switch
             value={isOnline}
             onValueChange={handleToggleOnline}
             disabled={isUpdatingStatus || isOnDelivery}
             trackColor={{ false: '#999999', true: '#A5E6B5' }}
             thumbColor="#FFFFFF"
          />
        </View>

{/* Recent Orders */}
<View style={styles.sectionHeader}>
  <Text style={styles.sectionTitle}>Available Orders</Text>

  <TouchableOpacity onPress={fetchAvailableOrders}>
    <Text style={styles.viewAll}>Refresh ↻</Text>
  </TouchableOpacity>
</View>

{isLoadingOrders ? (
  <ActivityIndicator
    size="large"
    color="#00852B"
    style={{ marginVertical: 25 }}
  />
) : orderError ? (
  <Text style={{ textAlign: 'center', color: 'red', margin: 20 }}>
    {orderError}
  </Text>
) : availableOrders.length === 0 ? (
  <Text style={{ textAlign: 'center', color: '#777', margin: 20 }}>
    No available orders right now.
  </Text>
) : (
  availableOrders.map(order => (
    <View key={order.id} style={styles.orderCard}>
      <View style={styles.productImage}>
                    <Image
                         source={require('../assets/images/basket.png')}
                         style={{
                         width: 85,
                         height: 85,
                         }}
                         resizeMode="contain"
                        />
               </View>
      <View style={styles.orderInfo}>
        <Text style={styles.orderId}>Order #{order.id}</Text>

        <Text style={styles.orderPrice}>
          ₹{Number(order.total_amount).toFixed(2)}
        </Text>

        <Text style={styles.distance}>
          {order.city || 'Address unavailable'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.viewButton}
        onPress={() => {
          setSelectedOrder(order);
          setShowNewOrder(true);
        }}
      >
        <Text style={styles.viewButtonText}>View</Text>
        <Lucide name="chevron-right" size={16} color="#00852B" />
      </TouchableOpacity>
    </View>
  ))
)}

              </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Lucide name="house" size={23} color="#00852B" />
          <Text style={styles.activeNavText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setShowEarnings(true)}
        >
          <Lucide name="wallet" size={23} color="#888888" />
          <Text style={styles.navText}>Earnings</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate('Profile')}
        >
          <Lucide name="user-round" size={23} color="#888888" />
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>

<AnimatedPopup
  visible={showAvailabilityPopup}
  type="success"
  title={isOnline ? "You're Online!" : "You're Offline!"}
  message={
    isOnline
      ? 'You are now available to receive new delivery orders.'
      : 'You are now offline and will not receive new orders.'
  }
  confirmText="Got it"
  onClose={() => setShowAvailabilityPopup(false)}
/>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F3',
  },

  scrollView: {
    backgroundColor: '#F3F8F3',
  },

  header: {
    backgroundColor: '#087A32',
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 55,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
  },

  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  welcome: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  subtitle: {
    color: '#D8F5DF',
    fontSize: 15,
    marginTop: 7,
    fontWeight: '500',
  },

  deliveryImage: {
  width: 245,
  height: 170,
  alignSelf: 'flex-end',
  marginTop: -30,
  marginBottom: -15,
},

  statsContainer: {
    flexDirection: 'row',
    marginHorizontal: 15,
    marginTop: -32,
    gap: 10,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 17,
    paddingHorizontal: 5,
    borderRadius: 18,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#164D29',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 7,
  },

  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -7,
    backgroundColor: '#FF3B30',
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },

  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  onlineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  onlineIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  statIcon: {
    color: '#087A32',
    fontSize: 17,
  },

  statValue: {
    fontSize: 19,
    fontWeight: '800',
    color: '#183D26',
    marginVertical: 7,
  },

  statLabel: {
    fontSize: 10,
    color: '#758477',
    fontWeight: '600',
  },

  onlineCard: {
    backgroundColor: '#087A32',
    marginHorizontal: 16,
    marginTop: 23,
    marginBottom: 23,
    padding: 18,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#087A32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
  },

  onlineTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },

  onlineSubtitle: {
    color: '#D8F5DF',
    fontSize: 12,
    marginTop: 5,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 5,
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#183D26',
  },

  viewAll: {
    color: '#087A32',
    fontWeight: '700',
    fontSize: 13,
  },

  orderCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 13,
    padding: 15,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#164D29',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#EDF4ED',
  },

  productImage: {
  width: 70,
  height: 70,
  borderRadius: 16,
  backgroundColor: '#E8F5E9',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden',
},

  orderInfo: {
    flex: 1,
    marginLeft: 13,
  },

  orderId: {
    fontSize: 14,
    fontWeight: '800',
    color: '#183D26',
  },

  orderPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#087A32',
    marginTop: 5,
  },

  distance: {
    color: '#78877A',
    fontSize: 12,
    marginTop: 4,
  },

  viewButton: {
    backgroundColor: '#087A32',
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },

  viewButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  bottomNav: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#EAF0EA',
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },

  navItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 65,
  },

  activeNavIcon: {
    fontSize: 24,
    color: '#087A32',
  },

  navIcon: {
    fontSize: 22,
    color: '#555555',
  },

  activeNavText: {
    fontSize: 12,
    color: '#087A32',
    fontWeight: '800',
  },

  navText: {
    fontSize: 12,
    color: '#8A948B',
    fontWeight: '500',
  },
});


export default DashboardScreen;
