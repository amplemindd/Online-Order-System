import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {apiRequest} from '../services/api';
import {RiderOrder} from '../types/order';

import OrderDetailsScreen from './OrderDetailsScreen';
import NavigationScreen from './NavigationScreen';
import DeliveryConfirmationScreen from './DeliveryConfirmationScreen';

interface ActiveOrdersScreenProps {
  onBack?: () => void;
}

const ActiveOrdersScreen: React.FC<ActiveOrdersScreenProps> = ({
  onBack,
}) => {
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<RiderOrder | null>(null);

  const [currentScreen, setCurrentScreen] = useState<
    'list' | 'details' | 'navigation' | 'confirmation'
  >('list');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchActiveOrders = async () => {
    try {
      setError('');

      const token = await AsyncStorage.getItem('riderToken');

      if (!token) {
        throw new Error('Please log in again.');
      }

      const response = await apiRequest(
        '/rider/active-orders',
        {},
        token,
      );

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to fetch active orders.',
        );
      }

      setOrders(response.orders || []);
      setSelectedOrder(prev => {
        if (!prev) return prev;

        const updatedOrder = (response.orders || []).find(
          (order: RiderOrder) => order.id === prev.id,
        );

        return updatedOrder || prev;
        });

    } catch (err: any) {
      setError(err.message || 'Unable to fetch active orders.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveOrders();
  }, []);

  if (selectedOrder && currentScreen === 'details') {
    return (
      <OrderDetailsScreen
        order={selectedOrder}
        onBack={() => setCurrentScreen('list')}
        onNavigate={() => setCurrentScreen('navigation')}
      />
    );
  }

  if (selectedOrder && currentScreen === 'navigation') {
  return (
    <NavigationScreen
      order={selectedOrder}
      onBack={async () => {
            await fetchActiveOrders();
            setCurrentScreen('details');
      }}
      onArrived={() => setCurrentScreen('confirmation')}
      onPickupConfirmed={() => {
        setSelectedOrder(prev =>
          prev ? {...prev, rider_status: 'picked_up'} : null,
        );
      }}
    />
  );
}

  if (selectedOrder && currentScreen === 'confirmation') {
    return (
      <DeliveryConfirmationScreen
        order={selectedOrder}
        onBack={() => setCurrentScreen('navigation')}
        onConfirm={async () => {
          setSelectedOrder(null);
          setCurrentScreen('list');
          setIsLoading(true);
          await fetchActiveOrders();
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Active Orders</Text>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#00852B" />
          <Text style={styles.infoText}>Loading active orders...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setIsLoading(true);
              fetchActiveOrders();
            }}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyTitle}>No Active Orders</Text>
          <Text style={styles.infoText}>
            Orders you accept will appear here until delivery is completed.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer}>
          <Text style={styles.sectionTitle}>
            Active Deliveries ({orders.length})
          </Text>

          {orders.map(order => (
            <TouchableOpacity
              key={order.id}
              style={styles.orderCard}
              activeOpacity={0.8}
              onPress={() => {
                setSelectedOrder(order);
                setCurrentScreen('details');
              }}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderId}>Order #{order.id}</Text>

                <View
                  style={[
                    styles.statusBadge,
                    order.rider_status === 'picked_up'
                      ? styles.pickedUpBadge
                      : styles.acceptedBadge,
                  ]}>
                  <Text style={styles.statusText}>
                    {order.rider_status === 'picked_up'
                      ? 'PICKED UP'
                      : 'ACCEPTED'}
                  </Text>
                </View>
              </View>

              <Text style={styles.customerName}>
                {order.customer_name}
              </Text>

              <Text style={styles.address} numberOfLines={2}>
                {order.address}, {order.city}
              </Text>

              <View style={styles.orderFooter}>
                <Text style={styles.amount}>
                  ₹{Number(order.total_amount).toFixed(2)}
                </Text>

                <Text style={styles.viewDetails}>
                  {order.rider_status === 'picked_up'
                    ? 'Continue Delivery →'
                    : 'View Details →'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default ActiveOrdersScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F3',
  },

  header: {
    backgroundColor: '#087A32',
    paddingHorizontal: 20,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
  },

  backButton: {
    color: '#FFFFFF',
    fontSize: 28,
    marginRight: 17,
    fontWeight: '500',
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },

  listContainer: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 30,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#203B28',
    marginBottom: 16,
  },

  orderCard: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8F0E8',
    elevation: 2,
  },

  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  orderId: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#203B28',
  },

  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
  },

  acceptedBadge: {
    backgroundColor: '#FFF4D8',
  },

  pickedUpBadge: {
    backgroundColor: '#E2F4E7',
  },

  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#087A32',
  },

  customerName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#203B28',
    marginBottom: 7,
  },

  address: {
    fontSize: 13,
    color: '#718073',
    lineHeight: 20,
  },

  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#EAF0EA',
  },

  amount: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#087A32',
  },

  viewDetails: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#087A32',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  emptyIcon: {
    fontSize: 55,
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#203B28',
    marginBottom: 8,
  },

  infoText: {
    fontSize: 14,
    color: '#718073',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },

  errorText: {
    fontSize: 14,
    color: '#D32F2F',
    textAlign: 'center',
    lineHeight: 21,
  },

  retryButton: {
    backgroundColor: '#087A32',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});