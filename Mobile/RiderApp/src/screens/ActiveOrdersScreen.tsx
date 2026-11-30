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
    backgroundColor: '#F5F7F5',
  },
  header: {
    backgroundColor: '#00852B',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    color: '#FFFFFF',
    fontSize: 30,
    marginRight: 15,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },
  listContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 15,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
  },
  acceptedBadge: {
    backgroundColor: '#FFF3CD',
  },
  pickedUpBadge: {
    backgroundColor: '#D1ECF1',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333333',
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 6,
  },
  address: {
    fontSize: 13,
    color: '#777777',
    lineHeight: 19,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#16834A',
  },
  viewDetails: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#00852B',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyIcon: {
    fontSize: 55,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#777777',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 21,
  },
  errorText: {
    fontSize: 14,
    color: '#D32F2F',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#00852B',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 18,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});