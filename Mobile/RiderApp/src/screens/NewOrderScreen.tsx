import React, {useState} from 'react';
import { RiderOrder } from '../types/order';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { apiRequest } from '../services/api';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

interface NewOrderScreenProps {
  order: RiderOrder;
  onAccept?: () => void;
  onReject?: () => void;
}

const NewOrderScreen: React.FC<NewOrderScreenProps> = ({
  order,
  onAccept,
  onReject,
}) => {
    const [isAccepting, setIsAccepting] = useState(false);

    const handleAccept = async () => {
  try {
    setIsAccepting(true);

    const token = await AsyncStorage.getItem('riderToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const response = await apiRequest(
      `/rider/orders/${order.id}/accept`,
      {
        method: 'POST',
      },
      token,
    );

    if (!response.success) {
      throw new Error(response.message || 'Unable to accept order.');
    }

    onAccept?.();

  } catch (error: any) {
    Alert.alert(
      'Unable to Accept Order',
      error.message || 'Please try again.',
    );
  } finally {
    setIsAccepting(false);
  }
};


  return (
    // <View style={styles.container}>
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar barStyle="light-content" />

      <ScrollView
      style={styles.scrollView}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      >

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.notificationIcon}>
               <MaterialIcons name="notifications-active" size={27} color="#087A32" />
            </View>

            <View style={styles.headerTextContainer}>
              <Text style={styles.headerTitle}>New Order Received!</Text>
              <Text style={styles.headerSubtitle}>
              A new delivery request is waiting for you.
              </Text>
            </View>
          </View>

          <View style={styles.newOrderBadge}>
            <View style={styles.onlineDot} />
              <Text style={styles.badgeText}>NEW DELIVERY REQUEST</Text>
            </View>
          </View>

          {/* Order Summary */}
<View style={styles.orderCard}>
  <Text style={styles.sectionTitle}>Delivery Information</Text>

  {/* Delivery Location */}
  <View style={styles.routeRow}>
    <View style={styles.routeIcons}>
      <MaterialIcons name="location-on" size={27} color="#087A32" />
    </View>

    <View style={styles.locationDetails}>
      <Text style={styles.locationLabel}>DELIVERY LOCATION</Text>
      <Text style={styles.locationName}>{order.customer_name}</Text>
      <Text style={styles.locationAddress}>
        {order.address}
        {order.apartment ? `, ${order.apartment}` : ''}
      </Text>
      <Text style={styles.locationAddress}>
        {order.city}, {order.state} - {order.postal_code}
      </Text>
      <Text style={styles.locationAddress}>
        Phone: {order.customer_phone}
      </Text>
    </View>
  </View>

  <View style={styles.orderSummary}>
    <Text style={styles.summaryLabel}>Order ID</Text>
    <Text style={styles.summaryValue}>#{order.id}</Text>
  </View>

  <View style={styles.orderSummary}>
    <Text style={styles.summaryLabel}>Total Items</Text>
    <Text style={[styles.summaryValue, styles.amountValue]}>
  ₹{Number(order.total_amount).toFixed(2)}</Text>
  </View>

  <View style={styles.orderSummary}>
    <Text style={styles.summaryLabel}>Payment Method</Text>
    <Text style={styles.summaryValue}>
      {order.payment_method?.toUpperCase()}
    </Text>
  </View>

  <View style={styles.orderSummary}>
    <Text style={styles.summaryLabel}>Order Amount</Text>
    <Text style={styles.summaryValue}>
      ₹{Number(order.total_amount).toFixed(2)}
    </Text>
  </View>
</View>
      </ScrollView>



      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
        style={styles.rejectButton}
        onPress={onReject}
        disabled={isAccepting}
        activeOpacity={0.7}
        >
            <View style={styles.buttonLabel}>
               <MaterialIcons name="close" size={19} color="#D94343" />
               <Text style={styles.rejectText}>Reject</Text>
            </View>
        </TouchableOpacity>

        <TouchableOpacity
         style={styles.acceptButton}
         onPress={handleAccept}
         disabled={isAccepting}
         activeOpacity={0.8}
        >

        <View style={styles.buttonLabel}>
            <MaterialIcons name="check" size={19} color="#FFFFFF" />
            <Text style={styles.acceptText}>
            {isAccepting ? 'Accepting...' : 'Accept Order'}
            </Text>
        </View>


        </TouchableOpacity>
       </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F3',
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 20,
  },

  header: {
    backgroundColor: '#087A32',
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 24,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  notificationIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#E5F5EA',
    marginTop: 6,
    lineHeight: 18,
  },

  newOrderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#26945D',
    alignSelf: 'flex-start',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 19,
  },

  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: '#B9F6CA',
    marginRight: 8,
  },

  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },

  orderCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    marginTop: 22,
    marginBottom: 15,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EAF2EA',
    elevation: 4,
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.08,
    shadowRadius: 7,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#183D26',
    marginBottom: 22,
  },

  routeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 18,
  },

  routeIcons: {
    width: 38,
    alignItems: 'flex-start',
    paddingTop: 2,
  },

  locationDetails: {
    flex: 1,
  },

  locationLabel: {
    fontSize: 11,
    color: '#879487',
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 7,
  },

  locationName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#183D26',
  },

  locationAddress: {
    fontSize: 13,
    color: '#758477',
    marginTop: 6,
    lineHeight: 19,
  },

  orderSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: '#EDF2ED',
  },

  summaryLabel: {
    color: '#849187',
    fontSize: 13,
  },

  summaryValue: {
    color: '#263B2B',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },

  amountValue: {
    color: '#087A32',
    fontSize: 17,
    fontWeight: '800',
  },

  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EAF0EA',
    alignItems: 'center',
  },

  rejectButton: {
    flex: 1,
    height: 55,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#D94343',
    backgroundColor: '#FFF8F8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  acceptButton: {
    flex: 2,
    height: 55,
    borderRadius: 15,
    backgroundColor: '#087A32',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#087A32',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },

  buttonLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  rejectText: {
    color: '#D94343',
    fontSize: 15,
    fontWeight: '800',
  },

  acceptText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});

export default NewOrderScreen;