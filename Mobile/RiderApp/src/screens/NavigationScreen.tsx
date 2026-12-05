import React, {useEffect, useState} from 'react';
import {RiderOrder} from '../types/order';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {apiRequest} from '../services/api';
import {
  startLocationTracking,
  stopLocationTracking,
} from '../services/locationService';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Linking,
  ScrollView,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AnimatedPopup from '../components/AnimatedPopup';

interface NavigationScreenProps {
  order: RiderOrder;
  onBack?: () => void;
  onArrived?: () => void;
  onPickupConfirmed?: () => void;
}

const NavigationScreen: React.FC<NavigationScreenProps> = ({
  order,
  onBack,
  onArrived,
  onPickupConfirmed,
}) => {
  const [navigationStage, setNavigationStage] = useState<'pickup' | 'delivery'>(
    order.rider_status === 'picked_up' ? 'delivery' : 'pickup',
  );

  const [isUpdating, setIsUpdating] = useState(false);
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  useEffect(() => {
    let isActive = true;

    const beginTracking = async () => {
      try {
        const token = await AsyncStorage.getItem('riderToken');

        if (!token || !isActive) {
          return;
        }

        await startLocationTracking(token, message => {
          if (isActive) {
            console.warn('Location tracking:', message);
          }
        });
      } catch (error: any) {
        console.error('Unable to initialize GPS:', error.message);
      }
    };

    beginTracking();

    return () => {
      isActive = false;
      stopLocationTracking();
    };
  }, [order.id]);

  const handleConfirmPickup = async () => {
    try {
      setIsUpdating(true);

      const token = await AsyncStorage.getItem('riderToken');

      if (!token) {
        throw new Error('Please log in again.');
      }

      const response = await apiRequest(
        `/rider/orders/${order.id}/pickup`,
        {
          method: 'PUT',
        },
        token,
      );

      if (!response.success) {
        throw new Error(response.message || 'Unable to confirm pickup.');
      }

      setNavigationStage('delivery');
      setShowSuccessPopup(true);
    } catch (error: any) {
      Alert.alert(
        'Pickup Failed',
        error.message || 'Unable to update order status.',
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePickupSuccessClose = () => {
    setShowSuccessPopup(false);
    onPickupConfirmed?.();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Navigation</Text>
      </View>

      <View style={styles.navigationProgress}>
        <View style={styles.progressActive} />
        <View
          style={
            navigationStage === 'delivery'
              ? styles.progressActive
              : styles.progressInactive
          }
        />
        <Text style={styles.progressText}>
          {navigationStage === 'pickup'
            ? 'Going to pickup'
            : 'Going to customer'}
        </Text>
      </View>

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.mapContainer}>
          <Text style={styles.mapEmoji}>🗺️</Text>
          <Text style={styles.mapTitle}>Live Navigation</Text>
          <Text style={styles.mapSubtitle}>Your route will appear here</Text>

          <View style={styles.mapLocation}>
            <Text style={styles.locationEmoji}>📍</Text>
            <Text style={styles.mapLocationText}>
              {navigationStage === 'pickup'
                ? 'Green Fresh Store'
                : 'Customer Address'}
            </Text>
          </View>
        </View>

        <View style={styles.tripInfoCard}>
          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>DISTANCE</Text>
            <Text style={styles.tripInfoValue}>3.5 km</Text>
          </View>

          <View style={styles.tripDivider} />

          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>ESTIMATED TIME</Text>
            <Text style={styles.tripInfoValue}>12 mins</Text>
          </View>
        </View>

        <View style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <Text style={styles.pickupIcon}>📍</Text>

            <View style={styles.locationDetails}>
              <Text style={styles.locationType}>PICKUP LOCATION</Text>
              <Text style={styles.locationName}>Store Pickup</Text>
              <Text style={styles.locationAddress}>
                Pickup address will be provided by the store.
              </Text>
            </View>
          </View>

          <View style={styles.locationFooter}>
            <Text style={styles.locationHint}>
              {navigationStage === 'pickup'
                ? 'Navigate to the store to collect the order.'
                : 'Order collected successfully.'}
            </Text>
          </View>
        </View>

        <View style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <Text style={styles.pickupIcon}>🏠</Text>

            <View style={styles.locationDetails}>
              <Text style={styles.deliveryType}>DELIVERY LOCATION</Text>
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

          <View style={styles.locationFooter}>
            <Text style={styles.locationHint}>
              {navigationStage === 'pickup'
                ? 'Your next destination after pickup.'
                : 'Navigate to the customer to complete delivery.'}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.navigateButton}
          onPress={() => {
            const destination =
              navigationStage === 'pickup'
                ? 'Green Fresh Store, Dharampeth, Nagpur'
                : 'Customer Address, Civil Lines, Nagpur';

            Linking.openURL(
              `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                destination,
              )}`,
            );
          }}>
          <Text style={styles.navigateButtonText}>➤ Start Navigation</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.arrivedButton,
            isUpdating && styles.disabledButton,
          ]}
          disabled={isUpdating}
          onPress={() => {
            if (navigationStage === 'pickup') {
              setShowConfirmPopup(true);
            } else {
              onArrived?.();
            }
          }}>
          <Text style={styles.arrivedButtonText}>
            {isUpdating
              ? 'Please wait...'
              : navigationStage === 'pickup'
                ? "I've Arrived at Store"
                : "I've Arrived at Customer"}
          </Text>
        </TouchableOpacity>
      </View>

      <AnimatedPopup
        visible={showConfirmPopup}
        type="confirm"
        title="Confirm Pickup?"
        message="Have you collected the order from Green Fresh Store?"
        confirmText="Yes, Collected"
        cancelText="Not Yet"
        onConfirm={() => {
          setShowConfirmPopup(false);
          handleConfirmPickup();
        }}
        onClose={() => setShowConfirmPopup(false)}
      />

      <AnimatedPopup
        visible={showSuccessPopup}
        type="success"
        title="Pickup Confirmed!"
        message="Order collected successfully. You can now proceed to the customer."
        confirmText="Continue"
        onClose={handlePickupSuccessClose}
      />
    </SafeAreaView>
  );
};

export default NavigationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F3',
  },
  header: {
    backgroundColor: '#087A32',
    paddingHorizontal: 18,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  backButton: {
    color: '#FFFFFF',
    fontSize: 28,
    marginRight: 16,
    fontWeight: '500',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  navigationProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 15,
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  progressActive: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#087A32',
  },
  progressInactive: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D5E2D6',
    marginLeft: 8,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#087A32',
    marginLeft: 10,
  },
  content: {
    paddingBottom: 15,
  },
  placeholder: {
    fontSize: 18,
    color: '#777777',
  },
  mapContainer: {
    height: 250,
    width: '100%',
    backgroundColor: '#E8F3E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    padding: 15,
  },
  mapEmoji: {
    fontSize: 55,
  },
  mapTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#245C35',
    marginTop: 12,
  },
  mapSubtitle: {
    fontSize: 13,
    color: '#718574',
    marginTop: 5,
  },
  mapLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    marginTop: 22,
    elevation: 2,
  },
  locationEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  mapLocationText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#203B28',
  },
  tripInfoCard: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: 19,
    borderRadius: 17,
    marginHorizontal: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8F0E8',
    elevation: 3,
  },
  tripInfoItem: {
    alignItems: 'center',
    flex: 1,
  },
  tripInfoLabel: {
    fontSize: 11,
    color: '#849184',
    fontWeight: '700',
  },
  tripInfoValue: {
    fontSize: 20,
    color: '#087A32',
    fontWeight: '800',
    marginTop: 7,
  },
  tripDivider: {
    width: 1,
    height: 38,
    backgroundColor: '#E5EDE5',
  },
  locationCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 15,
    padding: 17,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E8F0E8',
    elevation: 3,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pickupIcon: {
    fontSize: 27,
    marginRight: 14,
  },
  locationDetails: {
    flex: 1,
  },
  locationType: {
    fontSize: 10,
    color: '#087A32',
    fontWeight: '800',
    letterSpacing: 1,
  },
  locationName: {
    fontSize: 16,
    color: '#203B28',
    fontWeight: '700',
    marginTop: 5,
  },
  locationAddress: {
    fontSize: 12,
    color: '#718174',
    marginTop: 5,
    lineHeight: 18,
  },
  locationFooter: {
    borderTopWidth: 1,
    borderTopColor: '#EDF2ED',
    marginTop: 14,
    paddingTop: 11,
  },
  locationHint: {
    fontSize: 12,
    color: '#718174',
    lineHeight: 18,
  },
  deliveryType: {
    fontSize: 10,
    color: '#D18A21',
    fontWeight: '800',
    letterSpacing: 1,
  },
  bottomContainer: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E8F0E8',
    elevation: 8,
  },
  arrivedButton: {
    backgroundColor: '#087A32',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  navigateButton: {
    backgroundColor: '#EAF6ED',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#087A32',
  },
  navigateButtonText: {
    color: '#087A32',
    fontSize: 15,
    fontWeight: '800',
  },
  arrivedButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});