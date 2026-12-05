import { Alert } from './CustomAlert';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCart } from '../context/CartContext';
import RazorpayCheckout from 'react-native-razorpay';

interface SavedAddress {
  id: number;
  user_id: number;
  full_name: string;
  phone: string;
  address: string;
  apartment: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: number;
}

interface CheckoutProps {
  onBackToCart: () => void;
  onContinueShopping: () => void;
}

const API_URL = 'https://online-order-system-1.onrender.com/api';


const Checkout: React.FC<CheckoutProps> = ({
  onBackToCart,
  onContinueShopping,
}) => {
  const { cartItems, cartTotal, cartCount, clearCart } = useCart();

  // Contact and address form
  const { user } = useAuth();
  const email = user?.email || '';
  const phone = user?.phone || '';
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [apartment, setApartment] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');

  // Saved address states
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressPickerOpen, setAddressPickerOpen] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  // Checkout and backend pricing states
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState<any>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingError, setPricingError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');

  const [paymentMethod, setPaymentMethod] = useState <'cod' | 'online' | 'netbanking' > ('cod');


  const formatPrice = (price: number) => `₹${Number(price || 0).toFixed(2)}`;
  const finalTotal = Number(pricing?.grandTotal || 0);

  const calculateCheckoutPricing = async (couponCode = appliedCoupon) => {
    if (!cartItems.length) { setPricing(null); setPricingLoading(false); return; }
    try {
      setPricingLoading(true);
      setPricingError('');
      const token = await getToken();
      if (!token) throw new Error('Please login to calculate pricing.');
      const response = await fetch(`${API_URL}/pricing/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        body: JSON.stringify({
          items: cartItems.map(item => ({ id: Number(item.id), quantity: Number(item.quantity) })),
          ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.pricing) {
        throw new Error(data.message || 'Unable to calculate pricing.');
      }
      setPricing(data.pricing);
    } catch (error: any) {
      setPricing(null);
      setPricingError(error?.message || 'Unable to calculate pricing.');
    } finally {
      setPricingLoading(false);
    }
  };

  useEffect(() => {
    calculateCheckoutPricing(appliedCoupon);
  }, [cartItems]);

  const getToken = async () => {
     return await AsyncStorage.getItem('greenbee_auth_token');
  };

  // Select an address
  const selectSavedAddress = (item: SavedAddress) => {
    const nameParts = item.full_name.trim().split(/\s+/);

    setSelectedAddressId(item.id);
    setEditingAddressId(null);
    setAddressPickerOpen(false);
    setShowAddressForm(false);
    setFirstName(nameParts[0] || '');
    setLastName(nameParts.slice(1).join(' '));
    setAddress(item.address);
    setApartment(item.apartment || '');
    setCity(item.city);
    setState(item.state);
    setPincode(item.postal_code);
  };

  // Fetch saved addresses
  const fetchSavedAddresses = async (selectDefault = true) => {
    try {
      setAddressLoading(true);

      const token = await getToken();

      if (!token) {
        setSavedAddresses([]);
        return;
      }

      const response = await fetch(`${API_URL}/addresses`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch addresses.');
      }

      const addresses: SavedAddress[] = data.addresses || [];
      setSavedAddresses(addresses);

      const defaultAddress =
        addresses.find(item => Number(item.is_default) === 1) ||
        addresses[0];

      if (selectDefault) {
        if (defaultAddress) {
          selectSavedAddress(defaultAddress);
        } else {
          setSelectedAddressId(null);
          setFirstName('');
          setLastName('');
          setAddress('');
          setApartment('');
          setCity('');
          setState('');
          setPincode('');
        }
      }
    } catch (error) {
      console.log('Fetch saved addresses error:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedAddresses();
  }, []);

  // Start editing an address
  const editAddress = (item: SavedAddress) => {
    const nameParts = item.full_name.trim().split(/\s+/);

    setEditingAddressId(item.id);
    setSelectedAddressId(item.id);
    setAddressPickerOpen(false);
    setShowAddressForm(true);
    setFirstName(nameParts[0] || '');
    setLastName(nameParts.slice(1).join(' '));
    setAddress(item.address);
    setApartment(item.apartment || '');
    setCity(item.city);
    setState(item.state);
    setPincode(item.postal_code);
  };

  // Save a new address or update an existing one
  const saveAddress = async () => {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !/^[0-9]{10}$/.test(phone) ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !/^[0-9]{6}$/.test(pincode)
    ) {
      Alert.alert(
        'Invalid Information',
        'Please enter your complete address, valid 10-digit phone number and 6-digit PIN code.',
      );
      return;
    }

    try {
      setSavingAddress(true);

      const token = await getToken();

      if (!token) {
        Alert.alert('Login Required', 'Please login to save your address.');
        return;
      }

      const isEditing = editingAddressId !== null;

      const url = isEditing
        ? `${API_URL}/addresses/${editingAddressId}`
        : `${API_URL}/addresses`;

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: `${firstName.trim()} ${lastName.trim()}`,
          phone: phone.trim(),
          address: address.trim(),
          apartment: apartment.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: pincode.trim(),
          country: 'India',
          isDefault: savedAddresses.length === 0,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save address.');
      }

      setEditingAddressId(null);
      setShowAddressForm(false);
      setAddressPickerOpen(false);

      Alert.alert(
        'Success',
        isEditing
          ? 'Address updated successfully.'
          : 'Address saved successfully.',
      );

      await fetchSavedAddresses(false);
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Unable to save address. Please try again.',
      );
    } finally {
      setSavingAddress(false);
    }
  };

  // Set an address as default
  const setDefaultAddress = async (id: number) => {
    try {
      const token = await getToken();

      if (!token) {
        Alert.alert('Login Required', 'Please login first.');
        return;
      }

      const response = await fetch(`${API_URL}/addresses/${id}/default`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to set default address.');
      }

      await fetchSavedAddresses();
      Alert.alert('Success', 'Default address updated.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to update default address.');
    }
  };

  // Delete an address
  const deleteAddress = (id: number) => {
    Alert.alert(
      'Delete Address',
      'Are you sure you want to delete this address?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getToken();

              if (!token) {
                Alert.alert('Login Required', 'Please login first.');
                return;
              }

              const response = await fetch(`${API_URL}/addresses/${id}`, {
                method: 'DELETE',
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              });

              const data = await response.json();

              if (!response.ok) {
                throw new Error(data.message || 'Unable to delete address.');
              }

              if (editingAddressId === id) {
                setEditingAddressId(null);
              }

              await fetchSavedAddresses();

              Alert.alert('Success', 'Address deleted successfully.');
            } catch (error: any) {
              Alert.alert(
                'Error',
                error.message || 'Unable to delete address.',
              );
            }
          },
        },
      ],
    );
  };

  // Place COD order
  const handlePayNow = async () => {
  if (cartItems.length === 0) {
    Alert.alert('Empty Cart', 'Please add products before checkout.');
    return;
  }

  if (
    !email.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !/^[0-9]{10}$/.test(phone) ||
    !firstName.trim() ||
    !lastName.trim() ||
    !address.trim() ||
    !city.trim() ||
    !state.trim() ||
    !/^[0-9]{6}$/.test(pincode)
  ) {
    Alert.alert(
      'Invalid Information',
      'Please enter valid contact and delivery details.',
    );
    return;
  }

  if (pricingLoading || !pricing || pricingError) {
    Alert.alert(
      'Pricing unavailable',
      pricingError || 'Please wait while your bill is calculated.',
    );
    return;
  }

  setLoading(true);

  try {
    const token = await getToken();

    if (!token) {
      Alert.alert('Login Required', 'Please login before placing an order.');
      return;
    }

    const orderPayload = {
      customer: {
        email: email.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        apartment: apartment.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: pincode.trim(),
        country: 'India',
      },
      items: cartItems.map(item => ({
        id: item.id,
        quantity: item.quantity,
        size: item.size || null,
      })),
      ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
    };

    // 1. CASH ON DELIVERY
    if (paymentMethod === 'cod') {
    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Please add products before checkout.');
      return;
    }

    if (
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !/^[0-9]{10}$/.test(phone) ||
      !firstName.trim() ||
      !lastName.trim() ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !/^[0-9]{6}$/.test(pincode)
    ) {
      Alert.alert(
        'Invalid Information',
        'Please enter valid contact and delivery details.',
      );
      return;
    }

    if (pricingLoading || !pricing || pricingError) {
      Alert.alert('Pricing unavailable', pricingError || 'Please wait while your bill is calculated.');
      return;
    }

    setLoading(true);

    try {
      const token = await getToken();

      if (!token) {
        Alert.alert('Login Required', 'Please login before placing an order.');
        return;
      }

      const response = await fetch(`${API_URL}/orders/cod`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderPayload),
        body: JSON.stringify({
          customer: {
            email: email.trim().toLowerCase(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            apartment: apartment.trim(),
            city: city.trim(),
            state: state.trim(),
            postalCode: pincode.trim(),
            country: 'India',
          },
          items: cartItems.map(item => ({
            id: item.id,
            quantity: item.quantity,
            size: item.size || null,
          })),
          ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to place order.');
        Alert.alert('Order Failed', data.message || 'Unable to place order.');
        return;
      }

      Alert.alert(
        'Order Placed Successfully!',
        `Order ID: ${data.orderId}\nTotal: ₹${Number(data.total).toFixed(2)}\nPayment: Cash on Delivery`,
        [
          {
            text: 'Continue Shopping',
            onPress: () => {
              clearCart();
              onContinueShopping();
            },
          },
        ],
      );

      return;
    }

    // 2. CREATE RAZORPAY ORDER THROUGH BACKEND
    const orderResponse = await fetch(
      `${API_URL}/payments/razorpay/order`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderPayload),
      },
    );

    const orderData = await orderResponse.json();

    if (!orderResponse.ok) {
      throw new Error(
        orderData.message || 'Unable to create payment order.',
      );
    }

    // 3. OPEN RAZORPAY CHECKOUT
    const razorpayResult = await RazorpayCheckout.open({
      description: 'Payment for GreenBee order',
      currency: 'INR',
      key: orderData.keyId,
      amount: String(orderData.amount),
      name: 'GreenBee',
      order_id: orderData.razorpayOrderId,

      prefill: {
        name: orderData.customer.name,
        email: orderData.customer.email,
        contact: orderData.customer.contact,
      },

      theme: {
        color: '#36864B',
      },
    });

    // 4. VERIFY PAYMENT ON BACKEND
    const verifyResponse = await fetch(
      `${API_URL}/payments/razorpay/verify`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: orderData.orderId,
          razorpay_order_id: razorpayResult.razorpay_order_id,
          razorpay_payment_id: razorpayResult.razorpay_payment_id,
          razorpay_signature: razorpayResult.razorpay_signature,
        }),
      },
    );

    const verifyData = await verifyResponse.json();

    if (!verifyResponse.ok || !verifyData.success) {
      throw new Error(
        verifyData.message ||
          'Payment verification failed. Please contact support.',
      );
    }

    // 5. PAYMENT SUCCESS
    Alert.alert(
      'Payment Successful!',
      `Order ID: ${orderData.orderId}\nAmount: ₹${(Number(orderData.amount) / 100).toFixed(2)}\nPayment ID: ${razorpayResult.razorpay_payment_id}`,
      [
        {
          text: 'Continue Shopping',
          onPress: () => {
            clearCart();
            onContinueShopping();
          },
        },
      ],
    );

  } catch (error: any) {
    console.log('Checkout error:', error);

    Alert.alert(
      'Payment / Order Error',
      error?.description ||
        error?.message ||
        'Unable to complete your order. Please try again.',
    );
  } finally {
    setLoading(false);
  }
};
    } catch (error) {
      Alert.alert('Connection Error', 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBackToCart}>
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.pageTitle}>Checkout</Text>
            <Text style={styles.subtitle}>Review your order and delivery details</Text>
          </View>
        </View>

        {/* Contact Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact information</Text>
          <Text style={styles.label}>Email address *</Text>
         <TextInput
  style={styles.input}
  placeholder="Email Address"
  placeholderTextColor="#9AA0AA"
  value={email}
  editable={false}
  keyboardType="email-address"
/>
          <Text style={styles.label}>Phone number *</Text>
          <TextInput
  style={styles.input}
  placeholder="Phone Number"
  placeholderTextColor="#9AA0AA"
  value={phone}
  editable={false}
  keyboardType="phone-pad"
/>
        </View>

        {/* Delivery Address */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery address</Text>

          {addressLoading ? (
            <Text style={styles.optionSubtitle}>Loading saved addresses...</Text>
          ) : (
            <>
              {selectedAddressId !== null || address.trim() ? (
                <View style={styles.selectedAddressCard}>
                  <View style={styles.selectedAddressTop}>
                    <View style={styles.selectedAddressHeading}>
                      <Text style={styles.selectedAddressName}>
                        {`${firstName} ${lastName}`.trim() || 'Delivery address'}
                      </Text>
                      {Number(savedAddresses.find(item => item.id === selectedAddressId)?.is_default) === 1 && (
                        <Text style={styles.defaultBadge}>DEFAULT</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      style={styles.changeAddressButton}
                      onPress={() => {
                        setShowAddressForm(false);
                        setAddressPickerOpen(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.changeAddressText}>CHANGE</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.selectedAddressLine}>
                    {address}
                    {apartment ? `, ${apartment}` : ''}
                  </Text>
                  <Text style={styles.selectedAddressLine}>
                    {city}, {state} - {pincode}
                  </Text>
                  <Text style={styles.selectedAddressPhone}>
                    Phone: {phone}
                  </Text>
                  <Text style={styles.selectedAddressTick}>✓ Selected for delivery</Text>
                </View>
              ) : (
                <View style={styles.noAddressCard}>
                  <Text style={styles.noAddressText}>
                    No delivery address selected.
                  </Text>
                  <TouchableOpacity
                    style={styles.addAddressPrimaryButton}
                    onPress={() => {
                      setAddressPickerOpen(false);
                      setShowAddressForm(true);
                      setEditingAddressId(null);
                      setFirstName(user?.first_name || '');
                      setLastName(user?.last_name || '');
                      setAddress('');
                      setApartment('');
                      setCity('');
                      setState('');
                      setPincode('');
                    }}
                  >
                    <Text style={styles.addAddressPrimaryText}>+ ADD ADDRESS</Text>
                  </TouchableOpacity>
                </View>
              )}

              {addressPickerOpen && (
                <View style={styles.addressPickerPanel}>
                  <View style={styles.addressPickerHeader}>
                    <Text style={styles.savedAddressTitle}>Choose a saved address</Text>
                    <TouchableOpacity onPress={() => setAddressPickerOpen(false)}>
                      <Text style={styles.closePickerText}>CLOSE</Text>
                    </TouchableOpacity>
                  </View>

                  {savedAddresses.length > 0 ? (
                    savedAddresses.map(item => (
                      <View
                        key={item.id}
                        style={[
                          styles.addressOption,
                          selectedAddressId === item.id && styles.addressOptionSelected,
                        ]}
                      >
                        <TouchableOpacity
                          onPress={() => selectSavedAddress(item)}
                          activeOpacity={0.8}
                        >
                          <View style={styles.addressOptionHeader}>
                            <Text style={styles.addressName}>{item.full_name}</Text>
                            {Number(item.is_default) === 1 && (
                              <Text style={styles.defaultBadge}>DEFAULT</Text>
                            )}
                          </View>
                          <Text style={styles.savedAddressSubtitle}>
                            {item.address}
                            {item.apartment ? `, ${item.apartment}` : ''}
                            {`, ${item.city}, ${item.state} - ${item.postal_code}`}
                          </Text>
                          <Text style={styles.savedAddressSubtitle}>
                            Phone: {item.phone}
                          </Text>
                          {selectedAddressId === item.id && (
                            <Text style={styles.selectedAddressText}>✓ Currently selected</Text>
                          )}
                        </TouchableOpacity>

                        <View style={styles.addressActions}>
                          <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => editAddress(item)}
                          >
                            <Text style={styles.editText}>EDIT</Text>
                          </TouchableOpacity>
                          {Number(item.is_default) !== 1 && (
                            <TouchableOpacity
                              style={styles.actionButton}
                              onPress={() => setDefaultAddress(item.id)}
                            >
                              <Text style={styles.defaultText}>SET DEFAULT</Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => deleteAddress(item.id)}
                          >
                            <Text style={styles.deleteText}>DELETE</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.optionSubtitle}>You have no saved addresses yet.</Text>
                  )}

                  <TouchableOpacity
                    style={styles.addAddressButton}
                    onPress={() => {
                      setEditingAddressId(null);
                      setAddressPickerOpen(false);
                      setShowAddressForm(true);
                      setFirstName(user?.first_name || '');
                      setLastName(user?.last_name || '');
                      setAddress('');
                      setApartment('');
                      setCity('');
                      setState('');
                      setPincode('');
                    }}
                  >
                    <Text style={styles.addAddressButtonText}>+ ADD NEW ADDRESS</Text>
                  </TouchableOpacity>
                </View>
              )}

              {showAddressForm && (
                <View style={styles.addressFormPanel}>
                  <View style={styles.addressPickerHeader}>
                    <Text style={styles.formHeading}>
                      {editingAddressId !== null ? 'Edit address' : 'Add new address'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setShowAddressForm(false);
                        setEditingAddressId(null);
                        if (selectedAddressId !== null) {
                          const selected = savedAddresses.find(item => item.id === selectedAddressId);
                          if (selected) selectSavedAddress(selected);
                        }
                      }}
                    >
                      <Text style={styles.closePickerText}>CANCEL</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.nameRow}>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>First name *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="First name"
                        placeholderTextColor="#9AA0AA"
                        value={firstName}
                        onChangeText={setFirstName}
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>Last name *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Last name"
                        placeholderTextColor="#9AA0AA"
                        value={lastName}
                        onChangeText={setLastName}
                      />
                    </View>
                  </View>

                  <Text style={styles.label}>Address *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="House number and street"
                    placeholderTextColor="#9AA0AA"
                    value={address}
                    onChangeText={setAddress}
                  />
                  <Text style={styles.label}>Apartment / landmark</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Apartment, suite, etc. (optional)"
                    placeholderTextColor="#9AA0AA"
                    value={apartment}
                    onChangeText={setApartment}
                  />
                  <View style={styles.nameRow}>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>City *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="City"
                        placeholderTextColor="#9AA0AA"
                        value={city}
                        onChangeText={setCity}
                      />
                    </View>
                    <View style={styles.nameField}>
                      <Text style={styles.label}>State *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="State"
                        placeholderTextColor="#9AA0AA"
                        value={state}
                        onChangeText={setState}
                      />
                    </View>
                  </View>
                  <Text style={styles.label}>PIN code *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="6-digit PIN code"
                    placeholderTextColor="#9AA0AA"
                    value={pincode}
                    onChangeText={text => setPincode(text.replace(/[^0-9]/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    maxLength={6}
                  />

                  <TouchableOpacity
                    style={styles.saveAddressButton}
                    onPress={saveAddress}
                    disabled={savingAddress}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.saveAddressButtonText}>
                      {savingAddress
                        ? 'SAVING...'
                        : editingAddressId !== null
                          ? 'UPDATE ADDRESS'
                          : 'SAVE ADDRESS'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>

        {/* Delivery information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery option</Text>
          <View style={styles.shippingOption}>
            <View style={styles.shippingText}>
              <Text style={styles.optionTitle}>Standard delivery</Text>
              <Text style={styles.optionSubtitle}>Delivery charges are calculated by the server</Text>
            </View>
            <Text style={styles.optionPrice}>As applicable</Text>
          </View>
        </View>

        {/* Payment Method */}
<View style={styles.section}>
  <Text style={styles.sectionTitle}>Payment method</Text>

  {[
    { value: 'cod', title: 'Cash on Delivery', subtitle: 'Pay when your order arrives' },
    { value: 'online', title: 'Online Payment', subtitle: 'Pay securely using Razorpay' },
    { value: 'netbanking', title: 'Net Banking', subtitle: 'Pay through your bank' },
  ].map(option => (
    <TouchableOpacity
      key={option.value}
      style={[
        styles.paymentOption,
        paymentMethod === option.value && styles.paymentOptionSelected,
      ]}
      onPress={() => setPaymentMethod(option.value as any)}
      activeOpacity={0.8}
    >
      <View style={styles.paymentRadio}>
        {paymentMethod === option.value && (
          <View style={styles.paymentRadioInner} />
        )}
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.paymentTitle}>{option.title}</Text>
        <Text style={styles.paymentSubtitle}>{option.subtitle}</Text>
      </View>
    </TouchableOpacity>
  ))}
</View>

        {/* Order Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your order ({cartCount} items)</Text>
          {cartItems.map((item, index) => (
            <View
              key={`${item.id}-${item.size ?? ''}-${index}`}
              style={styles.orderItem}
            >
              <View style={styles.orderItemDetails}>
                <Text style={styles.orderItemName}>{item.name}</Text>
                {!!item.size && (
                  <Text style={styles.orderItemQuantity}>Size: {item.size}</Text>
                )}
                <Text style={styles.orderItemQuantity}>
                  Qty: {item.quantity}
                </Text>
              </View>
              <Text style={styles.orderItemPrice}>
                {formatPrice(item.price * item.quantity)}
              </Text>
            </View>
          ))}
        </View>

        {/* Bill Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bill details</Text>
          <Text style={styles.label}>Have a coupon?</Text>
          <View style={styles.couponRow}>
            <TextInput
              style={styles.couponInput}
              placeholder="Enter coupon code"
              placeholderTextColor="#9AA0AA"
              autoCapitalize="characters"
              value={couponInput}
              onChangeText={setCouponInput}
              editable={!pricingLoading && !loading}
            />
            <TouchableOpacity
              style={styles.couponButton}
              onPress={async () => {
                const code = couponInput.trim().toUpperCase();
                if (!code) {
                  Alert.alert('Coupon required', 'Please enter a coupon code.');
                  return;
                }
                setAppliedCoupon(code);
                await calculateCheckoutPricing(code);
              }}
              disabled={pricingLoading || loading}
            >
              <Text style={styles.couponButtonText}>{pricingLoading ? 'WAIT' : 'APPLY'}</Text>
            </TouchableOpacity>
          </View>
          {!!appliedCoupon && (
            <TouchableOpacity
              onPress={async () => {
                setAppliedCoupon('');
                setCouponInput('');
                await calculateCheckoutPricing('');
              }}
              style={styles.removeCouponButton}
            >
              <Text style={styles.removeCouponText}>Remove coupon ({appliedCoupon})</Text>
            </TouchableOpacity>
          )}
          {pricingLoading ? (
            <Text style={styles.pricingInfo}>Calculating your bill...</Text>
          ) : pricingError ? (
            <Text style={styles.pricingError}>{pricingError}</Text>
          ) : pricing ? (
            <>
              <View style={styles.totalRow}><Text style={styles.totalLabel}>Items total</Text><Text style={styles.totalValue}>{formatPrice(pricing.subtotal)}</Text></View>
              {Number(pricing.productTax) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Product GST</Text><Text style={styles.totalValue}>{formatPrice(pricing.productTax)}</Text></View>}
              {Number(pricing.productTaxAdded) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>GST added to total</Text><Text style={styles.totalValue}>{formatPrice(pricing.productTaxAdded)}</Text></View>}
              {Number(pricing.couponDiscount) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Coupon discount</Text><Text style={styles.freeValue}>−{formatPrice(pricing.couponDiscount)}</Text></View>}
              <View style={styles.totalRow}><Text style={styles.totalLabel}>Delivery charge</Text><Text style={Number(pricing.deliveryFee) === 0 ? styles.freeValue : styles.totalValue}>{Number(pricing.deliveryFee) === 0 ? 'FREE' : formatPrice(pricing.deliveryFee)}</Text></View>
              {Number(pricing.smallCartFee) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Small cart fee</Text><Text style={styles.totalValue}>{formatPrice(pricing.smallCartFee)}</Text></View>}
              {Number(pricing.handlingFee) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Handling fee</Text><Text style={styles.totalValue}>{formatPrice(pricing.handlingFee)}</Text></View>}
              {Number(pricing.platformFee) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Platform fee</Text><Text style={styles.totalValue}>{formatPrice(pricing.platformFee)}</Text></View>}
              {Number(pricing.serviceFeeTax) > 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Service fee GST</Text><Text style={styles.totalValue}>{formatPrice(pricing.serviceFeeTax)}</Text></View>}
              {Number(pricing.roundingAdjustment) !== 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Rounding adjustment</Text><Text style={styles.totalValue}>{formatPrice(pricing.roundingAdjustment)}</Text></View>}
              <View style={styles.divider} />
              <View style={styles.grandTotalRow}><Text style={styles.grandTotalLabel}>Grand total</Text><Text style={styles.grandTotalValue}>{formatPrice(pricing.grandTotal)}</Text></View>
              <Text style={styles.taxNote}>Taxes and charges are calculated using current server pricing settings.</Text>
            </>
          ) : <Text style={styles.pricingInfo}>Pricing will appear here.</Text>}
        </View>

        <Text style={styles.footerNote}>

  Secure payments powered by Razorpay. Choose your preferred payment method.
</Text>

      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomTotalRow}>
          <Text style={styles.bottomTotalLabel}>Payable amount</Text>
          <Text style={styles.bottomTotalValue}>{formatPrice(finalTotal)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.payButton, loading && styles.disabledButton]}
          onPress={handlePayNow}
          activeOpacity={0.8}
          disabled={loading || pricingLoading || !pricing || !!pricingError}
        >
          <Text style={styles.payButtonText}>

  {loading
    ? 'PROCESSING...'
    : pricingLoading
      ? 'CALCULATING...'
      : `PLACE ORDER · ${formatPrice(finalTotal)}`}
</Text>

        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  couponRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8},
  couponInput: {flex: 1, borderWidth: 1, borderColor: '#DDE4DA', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: '#303238', backgroundColor: '#FAFBFD'},
  couponButton: {backgroundColor: '#36864B', paddingHorizontal: 16, paddingVertical: 13, borderRadius: 10},
  couponButtonText: {color: '#FFFFFF', fontWeight: '800', fontSize: 12},
  removeCouponButton: {alignSelf: 'flex-start', paddingVertical: 5, marginBottom: 8},
  removeCouponText: {color: '#B42318', fontSize: 12, fontWeight: '700'},
  pricingInfo: {color: '#7B8290', fontSize: 12, marginVertical: 12},
  pricingError: {color: '#B42318', fontSize: 12, marginVertical: 12},
  screen: {
    flex: 1,
    backgroundColor: '#F3F4F9',
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EAF0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  backText: {
    color: '#333840',
    fontSize: 30,
    lineHeight: 34,
    marginTop: -4,
  },
  headerTextWrap: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#303238',
  },
  subtitle: {
    fontSize: 13,
    color: '#7B8290',
    marginTop: 3,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#303238',
    marginBottom: 16,
  },
  formHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#303238',
    marginTop: 14,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#515865',
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E3E6EC',
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 14,
    color: '#303238',
    backgroundColor: '#FAFBFD',
    marginBottom: 14,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 10,
  },
  nameField: {
    flex: 1,
    minWidth: 0,
  },
  savedAddressInfo: {
    marginBottom: 14,
  },
  selectedAddressCard: {
    borderWidth: 1,
    borderColor: '#278719',
    borderRadius: 13,
    backgroundColor: '#F5FBF3',
    padding: 13,
  },
  selectedAddressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  selectedAddressHeading: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedAddressName: {
    color: '#303238',
    fontSize: 15,
    fontWeight: '800',
    marginRight: 8,
  },
  changeAddressButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#E6F3E2',
  },
  changeAddressText: {
    color: '#278719',
    fontSize: 11,
    fontWeight: '900',
  },
  selectedAddressLine: {
    color: '#626A78',
    fontSize: 13,
    lineHeight: 19,
  },
  selectedAddressPhone: {
    color: '#737B89',
    fontSize: 12,
    marginTop: 5,
  },
  selectedAddressTick: {
    color: '#278719',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },
  noAddressCard: {
    borderWidth: 1,
    borderColor: '#E3E6EC',
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#FAFBFD',
  },
  noAddressText: {
    color: '#687184',
    fontSize: 13,
    marginBottom: 12,
  },
  addAddressPrimaryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#278719',
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addAddressPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  addressPickerPanel: {
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EAEDEF',
  },
  addressFormPanel: {
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EAEDEF',
  },
  addressPickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  closePickerText: {
    color: '#278719',
    fontSize: 11,
    fontWeight: '900',
  },
  addAddressButton: {
    borderWidth: 1,
    borderColor: '#278719',
    borderRadius: 11,
    padding: 13,
    alignItems: 'center',
    marginTop: 13,
  },
  addAddressButtonText: {
    color: '#278719',
    fontSize: 13,
    fontWeight: '800',
  },
  savedAddressTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#303238',
    marginBottom: 4,
  },
  savedAddressSubtitle: {
    fontSize: 12,
    color: '#737B89',
    marginTop: 5,
    lineHeight: 18,
  },
  addressOption: {
    borderWidth: 1,
    borderColor: '#E3E6EC',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  addressOptionSelected: {
    borderColor: '#278719',
    backgroundColor: '#F3FAF1',
  },
  addressOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addressName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#303238',
    flex: 1,
  },
  defaultBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#278719',
    marginLeft: 8,
  },
  selectedAddressText: {
    fontSize: 12,
    color: '#278719',
    fontWeight: '800',
    marginTop: 8,
  },
  addressActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EAEDEF',
    marginTop: 12,
    paddingTop: 8,
    gap: 16,
  },
  actionButton: {
    paddingVertical: 5,
  },
  editText: {
    color: '#278719',
    fontSize: 11,
    fontWeight: '800',
  },
  defaultText: {
    color: '#59616D',
    fontSize: 11,
    fontWeight: '800',
  },
  deleteText: {
    color: '#C0392B',
    fontSize: 11,
    fontWeight: '800',
  },
  saveAddressButton: {
    borderWidth: 1,
    borderColor: '#278719',
    borderRadius: 11,
    padding: 13,
    alignItems: 'center',
    marginTop: 2,
  },
  saveAddressButtonText: {
    color: '#278719',
    fontSize: 13,
    fontWeight: '800',
  },
  cancelEditButton: {
    alignItems: 'center',
    padding: 10,
    marginTop: 5,
  },
  cancelEditText: {
    color: '#737B89',
    fontSize: 12,
    fontWeight: '700',
  },
  shippingOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E3E6EC',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  selectedOption: {
    borderColor: '#278719',
    backgroundColor: '#F3FAF1',
  },
  shippingText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#303238',
  },
  optionSubtitle: {
    fontSize: 12,
    color: '#737B89',
    marginTop: 4,
  },
  freeValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2677D9',
  },
  optionPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#278719',
    marginLeft: 8,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEF0F4',
  },
  orderItemDetails: {
    flex: 1,
    paddingRight: 10,
  },
  orderItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#343840',
  },
  orderItemQuantity: {
    fontSize: 12,
    color: '#737B89',
    marginTop: 4,
  },
  orderItemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#303238',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  totalLabel: {
    fontSize: 14,
    color: '#626A78',
  },
  totalValue: {
    fontSize: 14,
    color: '#303238',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEEF2',
    marginHorizontal: -16,
    marginTop: 2,
    marginBottom: 16,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: '#303238',
  },
  grandTotalValue: {
    fontSize: 21,
    fontWeight: '800',
    color: '#303238',
  },
  taxNote: {
    fontSize: 11,
    color: '#8A909C',
    marginTop: 9,
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E9EBF0',
  },
  bottomTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  bottomTotalLabel: {
    fontSize: 13,
    color: '#737B89',
  },
  bottomTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#303238',
  },
  payButton: {
    minHeight: 54,
    borderRadius: 13,
    backgroundColor: '#278719',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 11,
    color: '#858C98',
    marginTop: 4,
    lineHeight: 17,
  },
  paymentOption: {
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#E3E6EC',
  borderRadius: 12,
  padding: 14,
  marginBottom: 10,
  backgroundColor: '#FFFFFF',
},

paymentOptionSelected: {
  borderColor: '#36864B',
  backgroundColor: '#F3FAF4',
},

paymentRadio: {
  width: 20,
  height: 20,
  borderRadius: 10,
  borderWidth: 2,
  borderColor: '#36864B',
  alignItems: 'center',
  justifyContent: 'center',
  marginRight: 12,
},

paymentRadioInner: {
  width: 10,
  height: 10,
  borderRadius: 5,
  backgroundColor: '#36864B',
},

paymentTitle: {
  fontSize: 14,
  fontWeight: '700',
  color: '#303238',
},

paymentSubtitle: {
  fontSize: 12,
  color: '#7B8290',
  marginTop: 4,
},
});

export default Checkout;
