import React, {useState, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useCart, Product} from '../context/CartContext';
import {useWishlist} from '../context/WishlistContext';

type CartProps = {
  onContinueShopping: () => void;
  onProceedToCheckout: () => void;
};

type ApiProduct = {
  id: number;
  name: string;
  price: number | string;
  image_path?: string | null;
};

const API_BASE = 'https://online-order-system-1.onrender.com/api';
const IMAGE_BASE = 'https://online-order-system-1.onrender.com';

const Cart: React.FC<CartProps> = ({
  onContinueShopping,
  onProceedToCheckout,
}) => {
  const {
    cartItems,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    cartCount,
    cartTotal,
  } = useCart();

  const {addToWishlist} = useWishlist();
  const insets = useSafeAreaInsets();

  const [giftSelected, setGiftSelected] = useState(false);
  const [dealItems, setDealItems] = useState<ApiProduct[]>([]);
  const [dealsLoading, setDealsLoading] = useState(false);
  const [busyItem, setBusyItem] = useState<string | null>(null);
  const [pricing, setPricing] = useState<any>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingError, setPricingError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDeals = async () => {
      try {
        setDealsLoading(true);
        const response = await fetch(`${API_BASE}/products`);
        if (!response.ok) return;

        const data = await response.json();
        const products: ApiProduct[] = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
            ? data.products
            : Array.isArray(data.data)
              ? data.data
              : [];

        if (active) {
          const inCart = new Set(cartItems.map(item => item.id));
          setDealItems(
            products.filter(p => !inCart.has(Number(p.id))).slice(0, 8),
          );
        }
      } catch (error) {
        console.warn('Could not load cart recommendations:', error);
      } finally {
        if (active) setDealsLoading(false);
      }
    };

    loadDeals();
    return () => {
      active = false;
    };
  }, []); // fixed: was "}, [];"

  useEffect(() => {
    let active = true;
    const calculate = async () => {
      if (!cartItems.length) { setPricing(null); setPricingError(''); setPricingLoading(false); return; }
      try {
        setPricingLoading(true);
        setPricingError('');
        const token = await AsyncStorage.getItem('greenbee_auth_token');
        if (!token) throw new Error('Please login to calculate pricing.');
        const response = await fetch(`${API_BASE}/pricing/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, Accept: 'application/json' },
          body: JSON.stringify({ items: cartItems.map(item => ({ id: Number(item.id), quantity: Number(item.quantity) })) }),
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.pricing) throw new Error(data.message || 'Unable to calculate pricing.');
        if (active) setPricing(data.pricing);
      } catch (error: any) {
        if (active) { setPricing(null); setPricingError(error?.message || 'Unable to calculate pricing.'); }
      } finally { if (active) setPricingLoading(false); }
    };
    calculate();
    return () => { active = false; };
  }, [cartItems]);

  const subtotal = pricing?.subtotal ?? cartTotal;
  const itemCount = cartCount;
  const total = pricing?.grandTotal ?? 0;
  const money = (value: number) => `₹${Number(value || 0).toFixed(2)}`;

  const getImageUri = (imagePath: string | null | undefined) => {
    if (!imagePath) return null;
    return imagePath.startsWith('http')
      ? imagePath
      : `${IMAGE_BASE}/${imagePath.replace(/^\/+/, '')}`;
  };

  const getProductImage = (image: Product['image']) => {
    if (typeof image === 'number') return image;
    return image;
  };

  const handleQuantity = async (
    action: 'increase' | 'decrease' | 'remove',
    id: number,
    size?: string,
  ) => {
    const key = `${id}-${size || ''}`;
    try {
      setBusyItem(key);
      if (action === 'increase') await increaseQuantity(id, size);
      if (action === 'decrease') await decreaseQuantity(id, size);
      if (action === 'remove') await removeFromCart(id, size);
    } catch (error: any) {
      Alert.alert('Cart update failed', error?.message || 'Please try again.');
    } finally {
      setBusyItem(null);
    }
  };

  const handleAddDeal = async (product: ApiProduct) => {
    try {
      setBusyItem(`deal-${product.id}`);
      const imageUri = getImageUri(product.image_path);
      const cartProduct: Product = {
        id: Number(product.id),
        name: product.name,
        price: Number(product.price),
        image: imageUri ? {uri: imageUri} : {uri: ''},
      };
      await addToCart(cartProduct);
      Alert.alert('Added to cart', `${product.name} added successfully.`);
    } catch (error: any) {
      Alert.alert(
        'Unable to add product',
        error?.message || 'Please try again.',
      );
    } finally {
      setBusyItem(null);
    }
  };

  const moveToWishlist = async (item: (typeof cartItems)[number]) => {
    try {
      await addToWishlist({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
      });
      await removeFromCart(item.id, item.size);
      Alert.alert('Added to Wishlist', `${item.name} moved to your wishlist.`);
    } catch (error: any) {
      Alert.alert('Unable to move item', error?.message || 'Please try again.');
    }
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      Alert.alert('Your cart is empty', 'Please add some items first.');
      return;
    }

    onProceedToCheckout();
  };

  const renderProduct = (item: (typeof cartItems)[number]) => {
    const key = `${item.id}-${item.size || ''}`;
    const imageSource = getProductImage(item.image);

    return (
      <View key={key} style={styles.productRow}>
        <View style={styles.imagePlaceholder}>
          {imageSource ? (
            <Image
              source={imageSource}
              style={styles.productImage}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.placeholderLeaf}>❋</Text>
          )}
        </View>

        <View style={styles.productDetails}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.productDescription}>
            {item.size || 'GreenBee product'}
          </Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{Number(item.price).toFixed(2)}</Text>
          </View>
          <Pressable onPress={() => moveToWishlist(item)} hitSlop={6}>
            <Text style={styles.wishlistText}>Move to wishlist</Text>
          </Pressable>
        </View>

        <View style={styles.quantityBox}>
          <Pressable
            style={styles.quantityButton}
            onPress={() => handleQuantity('decrease', item.id, item.size)}
            disabled={busyItem === key}
            hitSlop={8}>
            <Text style={styles.quantitySymbol}>−</Text>
          </Pressable>

          {busyItem === key ? (
            <ActivityIndicator size="small" color="#36864B" />
          ) : (
            <Text style={styles.quantityText}>{item.quantity}</Text>
          )}

          <Pressable
            style={styles.quantityButton}
            onPress={() => handleQuantity('increase', item.id, item.size)}
            disabled={busyItem === key}
            hitSlop={8}>
            <Text style={styles.quantitySymbol}>+</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderDeal = (deal: ApiProduct) => {
    const imageUri = getImageUri(deal.image_path);

    return (
      <View key={deal.id} style={styles.dealItem}>
        <View style={styles.dealImageBox}>
          {imageUri ? (
            <Image
              source={{uri: imageUri}}
              style={styles.dealImage}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.dealPlaceholder}>❋</Text>
          )}
          <Pressable
            style={styles.dealAddButton}
            onPress={() => handleAddDeal(deal)}
            disabled={busyItem === `deal-${deal.id}`}>
            {busyItem === `deal-${deal.id}` ? (
              <ActivityIndicator size="small" color="#36864B" />
            ) : (
              <Text style={styles.dealAddText}>+</Text>
            )}
          </Pressable>
        </View>
        <View style={styles.dealPriceRow}>
          <View style={styles.dealCurrentPriceBox}>
            <Text style={styles.dealCurrentPrice}>
              ₹{Number(deal.price).toFixed(2)}
            </Text>
          </View>
        </View>
        <Text style={styles.dealName} numberOfLines={2}>
          {deal.name}
        </Text>
      </View>
    );
  };

  return (
    // 'top' edge removed so the header controls its own (smaller) top spacing
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <View
        style={[
          styles.header,
          {paddingTop: Math.max(insets.top - 10, 4)},
        ]}>
        <View>
          <Text style={styles.headerTitle}>My Cart</Text>
          <Text style={styles.headerSubtitle}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
          </Text>
        </View>
        <View style={styles.cartIcon}>
          <Text style={styles.cartIconText}>🛒</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.cartCard}>
          {cartItems.length > 0 ? (
            cartItems.map(renderProduct)
          ) : (
            <View style={styles.loadingBox}>
              <Text style={styles.emptyCartIcon}>🛒</Text>
              <Text style={styles.emptyTitle}>Your cart is empty</Text>
              <Text style={styles.emptyText}>
                Add fresh products to get started.
              </Text>
            </View>
          )}

          <Pressable style={styles.addMore} onPress={onContinueShopping}>
            <Text style={styles.addMoreText}>
              Want something else?{' '}
              <Text style={styles.greenText}>Add More Items</Text>
            </Text>
          </Pressable>
        </View>

        <View style={styles.scheduleCard}>
          <View style={styles.scheduleHeader}>
            <View style={styles.scheduleIcon}>
              <Text style={styles.scheduleEmoji}>✓</Text>
            </View>
            <View style={styles.scheduleInfo}>
              <Text style={styles.scheduleTitle}>Delivery information</Text>
              <Text style={styles.scheduleSubtitle}>
                Confirm your delivery address and delivery option at checkout.
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          style={styles.giftCard}
          onPress={() => setGiftSelected(!giftSelected)}>
          <View style={styles.giftIcon}>
            <Text style={styles.giftEmoji}>🎁</Text>
          </View>
          <View style={styles.giftInfo}>
            <Text style={styles.giftTitle}>Ordering a gift?</Text>
            <Text style={styles.giftSubtitle}>
              {giftSelected ? 'Gift option selected' : 'Make your order special'}
            </Text>
          </View>
          <Text style={styles.giftArrow}>{giftSelected ? '✓' : '›'}</Text>
        </Pressable>

        <View style={styles.billCard}>
          <View style={styles.billHeader}>
            <View style={styles.billIcon}>
              <Text style={styles.billIconText}>▤</Text>
            </View>
            <Text style={styles.billTitle}>Bill Summary</Text>
          </View>

          <View style={styles.billContent}>
            {pricingLoading ? (
              <View style={styles.pricingStatus}><ActivityIndicator size="small" color="#36864B" /><Text style={styles.pricingStatusText}>Calculating bill...</Text></View>
            ) : pricingError ? (
              <Text style={styles.pricingError}>{pricingError}</Text>
            ) : pricing ? (
              <>
                <View style={styles.billRow}><Text style={styles.billLabel}>Item Total</Text><Text style={styles.billValue}>{money(pricing.subtotal)}</Text></View>
                {pricing.productTax > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Product GST</Text><Text style={styles.billValue}>{money(pricing.productTax)}</Text></View>}
                {pricing.productTaxAdded > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>GST added to total</Text><Text style={styles.billValue}>{money(pricing.productTaxAdded)}</Text></View>}
                {pricing.couponDiscount > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Coupon discount</Text><Text style={styles.freeText}>−{money(pricing.couponDiscount)}</Text></View>}
                <View style={styles.billRow}><Text style={styles.billLabel}>Delivery Fee</Text><Text style={pricing.deliveryFee === 0 ? styles.freeText : styles.billValue}>{pricing.deliveryFee === 0 ? 'FREE' : money(pricing.deliveryFee)}</Text></View>
                {pricing.smallCartFee > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Small cart fee</Text><Text style={styles.billValue}>{money(pricing.smallCartFee)}</Text></View>}
                {pricing.handlingFee > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Handling fee</Text><Text style={styles.billValue}>{money(pricing.handlingFee)}</Text></View>}
                {pricing.platformFee > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Platform fee</Text><Text style={styles.billValue}>{money(pricing.platformFee)}</Text></View>}
                {pricing.serviceFeeTax > 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Service fee GST</Text><Text style={styles.billValue}>{money(pricing.serviceFeeTax)}</Text></View>}
                {pricing.roundingAdjustment !== 0 && <View style={styles.billRow}><Text style={styles.billLabel}>Rounding adjustment</Text><Text style={styles.billValue}>{money(pricing.roundingAdjustment)}</Text></View>}
                <View style={styles.billDivider} />
                <View style={styles.billRow}><Text style={styles.grandTotalLabel}>Grand total</Text><Text style={styles.grandTotalValue}>{money(pricing.grandTotal)}</Text></View>
              </>
            ) : <Text style={styles.pricingStatusText}>Add products to calculate your bill.</Text>}
          </View>
        </View>

        <View style={styles.savingsCard}>
          <View style={styles.savingsHeader}>
            <Text style={styles.savingsTitle}>Delivery charge</Text>
            <View style={styles.savingsAmountBox}>
              <Text style={styles.savingsAmount}>{pricing ? (pricing.deliveryFee === 0 ? 'FREE' : money(pricing.deliveryFee)) : '—'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.dealsCard}>
          <View style={styles.dealsHeader}>
            <View style={styles.dealsIcon}>
              <Text style={styles.dealsIconText}>％</Text>
            </View>
            <Text style={styles.dealsTitle}>You may also like</Text>
          </View>
          {dealsLoading ? (
            <ActivityIndicator
              style={styles.dealsLoader}
              size="small"
              color="#36864B"
            />
          ) : dealItems.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dealsScrollContent}>
              {dealItems
                .filter(p => !cartItems.some(item => item.id === Number(p.id)))
                .map(renderDeal)}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No recommendations available.</Text>
          )}
        </View>
      </ScrollView>

      {/* Floating checkout bar */}
      <View
        style={[styles.bottomBar, {paddingBottom: Math.max(insets.bottom, 12)}]}>
        <Pressable
          style={[
            styles.checkoutButton,
            cartItems.length === 0 &&
              styles.checkoutButtonDisabled,
          ]}
          onPress={handleCheckout}
          disabled={cartItems.length === 0 || pricingLoading || !pricing}>
          <Text style={styles.checkoutText}>{pricingLoading ? 'Calculating total...' : 'Proceed to checkout'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default Cart;

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F3F8F2'},
  pricingStatus: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 8},
  pricingStatusText: {color: '#7A8C7E', fontSize: 12},
  pricingError: {color: '#B42318', fontSize: 12, paddingVertical: 10},
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EAF0E8',
  },
  headerTitle: {fontSize: 20, fontWeight: '800', color: '#183D27'},
  headerSubtitle: {fontSize: 11, color: '#7A8C7E', marginTop: 3},
  cartIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EAF5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartIconText: {fontSize: 19},
  scroll: {flex: 1},
  scrollContent: {padding: 11, paddingTop: 8, paddingBottom: 110},
  cartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7EEE5',
    overflow: 'hidden',
    marginBottom: 11,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 88,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EC',
  },
  imagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#F0F6EE',
    borderWidth: 1,
    borderColor: '#E1EBDD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productImage: {width: '90%', height: '90%'},
  placeholderLeaf: {color: '#80AD78', fontSize: 25},
  productDetails: {
    flex: 1,
    marginLeft: 9,
    marginRight: 4,
    justifyContent: 'center',
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#202B22',
    lineHeight: 18,
  },
  productDescription: {fontSize: 10, color: '#7C877D', marginTop: 3},
  wishlistText: {
    fontSize: 10,
    color: '#36864B',
    fontWeight: '700',
    marginTop: 4,
  },
  priceRow: {flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 5},
  price: {color: '#32834B', fontSize: 14, fontWeight: '800'},
  quantityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: 78,
    height: 32,
    backgroundColor: '#F0F8EF',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#D8EBD5',
  },
  quantityButton: {
    width: 24,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantitySymbol: {color: '#36864B', fontSize: 19, fontWeight: '500'},
  quantityText: {color: '#214B2D', fontSize: 13, fontWeight: '700'},
  addMore: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  addMoreText: {fontSize: 12, fontWeight: '700', color: '#263A2B'},
  greenText: {color: '#398A4D'},
  emptyText: {color: '#7A8C7E', padding: 20, textAlign: 'center'},
  loadingBox: {padding: 20, alignItems: 'center', justifyContent: 'center'},
  emptyCartIcon: {fontSize: 28, marginBottom: 6},
  emptyTitle: {fontSize: 13, fontWeight: '800', color: '#263A2B'},
  scheduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7EEE5',
    overflow: 'hidden',
    marginBottom: 11,
  },
  scheduleHeader: {
    minHeight: 72,
    backgroundColor: '#F6FAF1',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EAF0E8',
  },
  scheduleIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#E9F3E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleEmoji: {fontSize: 21, color: '#438B4C'},
  scheduleInfo: {flex: 1, marginLeft: 8},
  scheduleTitle: {color: '#243B29', fontSize: 14, fontWeight: '800'},
  scheduleSubtitle: {
    color: '#7C897D',
    fontSize: 10,
    marginTop: 3,
    flexShrink: 1,
  },
  scheduleButton: {
    borderWidth: 1,
    borderColor: '#A9CBA4',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  scheduleButtonActive: {backgroundColor: '#E7F4E4'},
  scheduleButtonText: {color: '#3C8247', fontSize: 10, fontWeight: '800'},
  confirmedScheduleBox: {
    backgroundColor: '#F0F8EF',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#D8EBD5',
  },
  confirmedScheduleTitle: {color: '#32834B', fontSize: 11, fontWeight: '800'},
  confirmedScheduleText: {color: '#526052', fontSize: 10, marginTop: 3},
  giftCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7EEE5',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  giftIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#F2F8E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftEmoji: {fontSize: 21},
  giftInfo: {flex: 1, marginLeft: 9},
  giftTitle: {color: '#243B29', fontSize: 14, fontWeight: '800'},
  giftSubtitle: {color: '#89958A', fontSize: 10, marginTop: 3},
  giftArrow: {fontSize: 24, color: '#398A4D', paddingHorizontal: 8},
  billCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E7E0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  billHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EAE5',
  },
  billIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E7EEE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  billIconText: {color: '#263D2B', fontSize: 21},
  billTitle: {fontSize: 16, fontWeight: '800', color: '#202B22'},
  billContent: {paddingHorizontal: 13, paddingVertical: 10},
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  billLabel: {color: '#727D85', fontSize: 13},
  billValue: {color: '#515D69', fontSize: 13, fontWeight: '700'},
  freeText: {color: '#388B4B', fontSize: 13, fontWeight: '800'},
  billDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#D9E0DC',
    borderStyle: 'dashed',
    marginVertical: 6,
  },
  grandTotalLabel: {color: '#202B22', fontSize: 16, fontWeight: '900'},
  grandTotalValue: {color: '#202B22', fontSize: 13, fontWeight: '900'},
  savingsCard: {
    backgroundColor: '#E3F7E9',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D0EBD7',
    padding: 9,
    marginBottom: 11,
  },
  savingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  savingsTitle: {color: '#1F3827', fontSize: 14, fontWeight: '800'},
  savingsAmountBox: {
    backgroundColor: '#32994B',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 11,
  },
  savingsAmount: {color: '#FFFFFF', fontSize: 13, fontWeight: '900'},
  savingsInnerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  savingRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savingLeft: {flexDirection: 'row', alignItems: 'center', flex: 1},
  savingIcon: {
    width: 23,
    height: 23,
    borderRadius: 6,
    backgroundColor: '#36A653',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  savingIconText: {color: '#FFFFFF', fontSize: 17, fontWeight: '900'},
  savingLabel: {color: '#27332A', fontSize: 12, fontWeight: '600'},
  savingValue: {color: '#26342A', fontSize: 13, fontWeight: '800'},
  dealsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E1E9E1',
    paddingTop: 10,
    paddingBottom: 11,
    marginBottom: 12,
    overflow: 'hidden',
  },
  dealsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    marginBottom: 10,
  },
  dealsIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E7EEE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dealsIconText: {fontSize: 25, color: '#263D2B'},
  dealsTitle: {fontSize: 16, fontWeight: '800', color: '#202B22'},
  dealsScrollContent: {paddingHorizontal: 12, gap: 12},
  dealsLoader: {padding: 20},
  dealItem: {width: 112},
  dealImageBox: {
    width: 112,
    height: 112,
    borderRadius: 15,
    backgroundColor: '#F0F6EE',
    borderWidth: 1,
    borderColor: '#E1EBDD',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  dealImage: {width: '88%', height: '88%'},
  dealPlaceholder: {fontSize: 48, color: '#83AF7B'},
  dealAddButton: {
    position: 'absolute',
    right: 5,
    bottom: 5,
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#398A4D',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  dealAddText: {
    fontSize: 23,
    color: '#36864B',
    fontWeight: '500',
    lineHeight: 34,
  },
  dealPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
    gap: 6,
  },
  dealCurrentPriceBox: {
    backgroundColor: '#36864B',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dealCurrentPrice: {color: '#FFFFFF', fontSize: 13, fontWeight: '900'},
  dealName: {
    color: '#28382B',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  // Floating, fixed checkout bar
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopColor: '#E6EEE4',
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: -3},
    shadowOpacity: 0.07,
    shadowRadius: 7,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 16,
  },
  checkoutButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: '#36864B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutButtonDisabled: {opacity: 0.45},
  checkoutText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});