import React from 'react';
import { RiderOrder } from '../types/order';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

interface OrderDetailsScreenProps {
  order: RiderOrder;
  onNavigate?: () => void;
  onBack?: () => void;
}

const OrderDetailsScreen: React.FC<OrderDetailsScreenProps> = ({
  order,
  onNavigate,
  onBack,
}) => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Order Details</Text>
          <Text style={styles.orderId}>Order #{order.id}</Text>
        </View>

        {/* Order Status */}
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>ORDER STATUS</Text>

          <View style={styles.statusStep}>
            <View style={styles.completedDot}>
              <Text style={styles.checkMark}>✓</Text>
            </View>
            <View style={styles.statusTextContainer}>
              <Text style={styles.statusTitle}>Order Accepted</Text>
              <Text style={styles.statusSubtitle}>
              You have accepted this delivery request.
              </Text>
            </View>
          </View>

          <View style={styles.statusLine} />

          <View style={styles.statusStep}>
            <View style={styles.pendingDot} />
              <View style={styles.statusTextContainer}>
                <Text style={styles.pendingTitle}>Preparing Order</Text>
                <Text style={styles.statusSubtitle}>
                Waiting for the store to prepare the order.
                </Text>
              </View>
            </View>

            <View style={styles.statusLine} />

            <View style={styles.statusStep}>
              <View style={styles.pendingDot} />
                <View style={styles.statusTextContainer}>
                  <Text style={styles.pendingTitle}>Ready for Pickup</Text>
                  <Text style={styles.statusSubtitle}>
                  The order will be ready for collection.
                  </Text>
                </View>
              </View>
            </View>

        {/* Pickup Information */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Pickup Location</Text>
          <View style={styles.locationRow}>
            <Text style={styles.pickupIcon}>📍</Text>
            <View style={styles.locationDetails}>
              <Text style={styles.locationName}>Store Pickup</Text>
              <Text style={styles.locationAddress}>
               Pickup address will be provided by the store.
              </Text>
              <Text style={styles.locationExtra}>
                Please contact the store for pickup instructions.
              </Text>
            </View>
          </View>
        </View>

        {/* Delivery Information */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Delivery Location</Text>

          <View style={styles.locationRow}>
            <Text style={styles.deliveryIcon}>🏠</Text>

            <View style={styles.locationDetails}>
              <Text style={styles.locationName}>{order.customer_name}</Text>
<Text style={styles.locationAddress}>
  {order.address}
  {order.apartment ? `, ${order.apartment}` : ''}
</Text>
<Text style={styles.locationAddress}>
  {order.city}, {order.state} - {order.postal_code}
</Text>
              <Text style={styles.locationExtra}>
              Deliver the order to the customer.
              </Text>
            </View>
          </View>
        </View>

        {/* Customer Details */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Customer Details</Text>

          <View style={styles.customerRow}>
            <View style={styles.customerAvatar}>
              <Text style={styles.avatarText}>
                {order.customer_name
                ?.split(' ')
                .map(name => name[0])
                .join('')
                .toUpperCase()}
              </Text>
            </View>

            <View style={styles.customerInfo}>
             <Text style={styles.customerName}>{order.customer_name}</Text>
             <Text style={styles.customerPhone}>{order.customer_phone}</Text>
            </View>

            <TouchableOpacity style={styles.callButton}>
              <Text style={styles.callButtonText}>☎ Call</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Order Items */}
<View style={styles.infoCard}>
  <View style={styles.itemsHeader}>
    <Text style={styles.sectionTitle}>Order Items</Text>
    <Text style={styles.itemCount}>
      {order.items.length} Products
    </Text>
  </View>

  {order.items.map((item, index) => (
    <React.Fragment key={`${item.order_id}-${item.product_id}-${index}`}>
      <View style={styles.itemRow}>
        <View style={styles.itemImage}>
          <Text style={styles.itemEmoji}>🛒</Text>
        </View>

        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>
            {item.product_name}
          </Text>

          <Text style={styles.itemQuantity}>
            Qty: {item.quantity}
            {item.product_size ? ` • ${item.product_size}` : ''}
          </Text>
        </View>

        <Text style={styles.itemPrice}>
          ₹{Number(item.subtotal).toFixed(2)}
        </Text>
      </View>

      {index !== order.items.length - 1 && (
        <View style={styles.itemDivider} />
      )}
    </React.Fragment>
  ))}
</View>


       {/* Payment Summary */}
<View style={styles.infoCard}>
  <Text style={styles.sectionTitle}>Payment Summary</Text>

  <View style={styles.paymentRow}>
    <Text style={styles.paymentLabel}>Items Subtotal</Text>
    <Text style={styles.paymentValue}>
      ₹
      {order.items
        .reduce((total, item) => total + Number(item.subtotal), 0)
        .toFixed(2)}
    </Text>
  </View>

  <View style={styles.paymentRow}>
    <Text style={styles.paymentLabel}>Order Total</Text>
    <Text style={styles.paymentValue}>
      ₹{Number(order.total_amount).toFixed(2)}
    </Text>
  </View>

  <View style={styles.paymentRow}>
    <Text style={styles.paymentLabel}>Payment Method</Text>
    <Text style={styles.paymentValue}>
      {order.payment_method?.toUpperCase()}
    </Text>
  </View>

  <View style={styles.paymentRow}>
    <Text style={styles.paymentLabel}>Payment Status</Text>
    <Text style={styles.paymentValue}>
      {order.payment_status?.toUpperCase()}
    </Text>
  </View>
</View>



      </ScrollView>

      {/* Bottom Button */}
      <View style={styles.bottomContainer}>
          <TouchableOpacity
             style={styles.navigateButton}
             onPress={onNavigate}>
             <Text style={styles.navigateButtonText}>
             {order.rider_status === 'picked_up'
               ? 'Navigate to Customer →'
               : 'Navigate to Pickup →'}
             </Text>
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

  header: {
    backgroundColor: '#087A32',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 25,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },

  backButton: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 18,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },

  orderId: {
    color: '#DDF2E2',
    fontSize: 13,
    marginTop: 7,
  },

  statusCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 19,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8F0E8',
    elevation: 3,
  },

  statusLabel: {
    fontSize: 11,
    color: '#849184',
    fontWeight: '800',
    letterSpacing: 1,
  },

  statusValue: {
    fontSize: 17,
    color: '#087A32',
    fontWeight: 'bold',
    marginTop: 10,
  },

  statusHint: {
    fontSize: 12,
    color: '#777777',
    marginTop: 6,
  },

  statusStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
  },

  completedDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#087A32',
    justifyContent: 'center',
    alignItems: 'center',
  },

  checkMark: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  pendingDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#C9D8CC',
    backgroundColor: '#FFFFFF',
  },

  statusLine: {
    height: 22,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#C9D8CC',
    marginLeft: 13,
  },

  statusTextContainer: {
    marginLeft: 13,
    flex: 1,
  },

  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#087A32',
  },

  pendingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#718174',
  },

  statusSubtitle: {
    fontSize: 11,
    color: '#849184',
    marginTop: 4,
    lineHeight: 16,
  },

  infoCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8F0E8',
    elevation: 3,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#203B28',
    marginBottom: 16,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  pickupIcon: {
    fontSize: 23,
    marginRight: 13,
  },

  deliveryIcon: {
    fontSize: 23,
    marginRight: 13,
  },

  locationDetails: {
    flex: 1,
  },

  locationName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#203B28',
  },

  locationAddress: {
    fontSize: 13,
    color: '#647267',
    marginTop: 5,
    lineHeight: 19,
  },

  locationExtra: {
    fontSize: 12,
    color: '#849184',
    marginTop: 7,
  },

  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  customerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#EAF6ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  avatarText: {
    color: '#087A32',
    fontSize: 16,
    fontWeight: '800',
  },

  customerInfo: {
    flex: 1,
  },

  customerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#203B28',
  },

  customerPhone: {
    fontSize: 12,
    color: '#849184',
    marginTop: 5,
  },

  callButton: {
    backgroundColor: '#EAF6ED',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
  },

  callButtonText: {
    color: '#087A32',
    fontSize: 12,
    fontWeight: '700',
  },

  itemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  itemCount: {
    fontSize: 12,
    color: '#087A32',
    fontWeight: '700',
    backgroundColor: '#EAF6ED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },

  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },

  itemImage: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: '#F3F8F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  itemEmoji: {
    fontSize: 25,
  },

  itemInfo: {
    flex: 1,
  },

  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#203B28',
  },

  itemQuantity: {
    fontSize: 12,
    color: '#849184',
    marginTop: 5,
  },

  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#203B28',
  },

  itemDivider: {
    height: 1,
    backgroundColor: '#EDF2ED',
  },

  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 9,
  },

  paymentLabel: {
    fontSize: 13,
    color: '#718174',
  },

  paymentValue: {
    fontSize: 13,
    color: '#203B28',
    fontWeight: '700',
  },

  discountValue: {
    fontSize: 13,
    color: '#087A32',
    fontWeight: '600',
  },

  paymentDivider: {
    height: 1,
    backgroundColor: '#EDF2ED',
    marginVertical: 12,
  },

  totalLabel: {
    fontSize: 14,
    color: '#203B28',
    fontWeight: 'bold',
  },

  totalValue: {
    fontSize: 15,
    color: '#087A32',
    fontWeight: 'bold',
  },

  paymentMethod: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EDF2ED',
  },

  paymentMethodValue: {
    fontSize: 12,
    color: '#087A32',
    fontWeight: 'bold',
  },

  riderEarningCard: {
    backgroundColor: '#EAF6ED',
    padding: 14,
    borderRadius: 12,
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  riderEarningLabel: {
    fontSize: 13,
    color: '#203B28',
    fontWeight: '600',
  },

  riderEarningValue: {
    fontSize: 20,
    color: '#087A32',
    fontWeight: 'bold',
  },

  bottomContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    elevation: 8,
    borderTopWidth: 1,
    borderTopColor: '#E8F0E8',
  },

  navigateButton: {
    backgroundColor: '#087A32',
    padding: 16,
    borderRadius: 15,
    alignItems: 'center',
  },

  navigateButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});


export default OrderDetailsScreen;