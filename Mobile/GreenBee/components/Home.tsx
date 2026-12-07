import { CustomAlertHost } from './CustomAlert';
import { Alert } from './CustomAlert';
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Modal,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Animated,
  Dimensions,
  Linking,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@react-native-vector-icons/feather';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import { useAuth } from '../context/AuthContext';
import Navbar from './Navbar';
import Banner from './Banner';
import CategorySidebar from './CategorySidebar';
import Products from './Products';
import Cart from './Cart';
import { Product, useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import Wishlist from './Wishlist';
import Checkout from './Checkout';
import Login from './Login';
import Registration from './Registration';
import AboutUs from './AboutUs';
import ContactUs from './ContactUs';
import FAQs from './FAQs';
import TermsAndServices from './TermsAndServices';
import PrivacyPolicy from './PrivacyPolicy';
import Testimonials from './Testimonials';
import Ourteam from './Ourteam';
import NotFound from './NotFound';
import OrderHistory from './OrderHistory';
import ProductDetails from './ProductDetails';
import ProfileScreen from './ProfileScreen';
import SettingsScreen from './SettingsScreen';
import HomeOrderTracking from './HomeOrderTracking';
import NotificationsScreen from './NotificationsScreen';

const API_BASE = "https://online-order-system-1.onrender.com/api";
const SCREEN_WIDTH = Dimensions.get('window').width;
const SIDEBAR_WIDTH = Math.min(SCREEN_WIDTH * 0.78, 320);


const SERVER_URL = "https://online-order-system-1.onrender.com";

const getImageUrl = (imagePath?: string | null) => {
  if (!imagePath) return undefined;

  if (imagePath.startsWith("http")) {
    return imagePath;
  }

  return `${SERVER_URL}/${imagePath.replace(/^\/+/, "")}`;
};

type HomeCategory = {
  id: number | string;
  name: string;
  image_path?: string | null;
  description?: string | null;
  product_count?: number;
};

type HomeProduct = {
  id: number | string;
  name: string;
  price: number | string;
  image_path?: string | null;
  pricing_type?: string | null;
  [key: string]: any;
};

// Supports common API field names for category and discount information.
const getProductDiscountPercent = (product: HomeProduct): number => {
  const directDiscount =
    product.discount_percentage ??
    product.discountPercentage ??
    product.discount_percent ??
    product.discountPercent;

  if (directDiscount !== undefined && directDiscount !== null && directDiscount !== '') {
    const parsed = Number(String(directDiscount).replace('%', '').trim());
    if (Number.isFinite(parsed)) return Math.max(0, parsed);
  }

  const originalPrice = Number(
    product.original_price ?? product.originalPrice ?? product.mrp ??
    product.old_price ?? product.oldPrice ?? product.compare_at_price ?? 0,
  );
  const currentPrice = Number(product.price ?? 0);

  if (originalPrice > currentPrice && originalPrice > 0 && currentPrice >= 0) {
    return ((originalPrice - currentPrice) / originalPrice) * 100;
  }

  return 0;
};



const productBelongsToCategory = (product: HomeProduct, category: HomeCategory): boolean => {
  const productCategoryId =
    product.category_id ?? product.categoryId ?? product.category?.id ?? product.category?.category_id;
  const productCategoryName =
    product.category_name ?? product.categoryName ??
    (typeof product.category === 'string' ? product.category : product.category?.name);

  return (
    (productCategoryId !== undefined && String(productCategoryId) === String(category.id)) ||
    (typeof productCategoryName === 'string' &&
      productCategoryName.trim().toLowerCase() === category.name.trim().toLowerCase())
  );
};


// Shows a live countdown only when the CMS item has an end date.
const HomepageCountdown: React.FC<{ endsAt?: string | null }> = ({ endsAt }) => {
  const getRemaining = () => {
    if (!endsAt) return null;
    const endTime = new Date(String(endsAt).replace(' ', 'T')).getTime();
    if (!Number.isFinite(endTime)) return null;
    return Math.max(0, endTime - Date.now());
  };

  const [remaining, setRemaining] = useState<number | null>(getRemaining);

  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => setRemaining(getRemaining()), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (!endsAt || remaining === null || remaining <= 0) return null;

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');

  return (
    <View style={styles.homepageCountdown}>
      <Text style={styles.homepageCountdownLabel}>Offer ends in</Text>
      <Text style={styles.homepageCountdownValue}>
        {days > 0 ? `${days}d ` : ''}{pad(hours)}:{pad(minutes)}:{pad(seconds)}
      </Text>
    </View>
  );
};

type HomepageCarouselAd = {
  id: number | string;
  image_path?: string | null;
  target_url?: string | null;
};

// Admin-managed advertisement ticker. Square creatives move continuously from right to left.
const HomepageAdvertisementCarousel: React.FC<{
  items: HomepageCarouselAd[];
  onOpen: (url?: string | null) => void;
}> = ({ items, onOpen }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [trackWidth, setTrackWidth] = useState(0);
  const [imageRatios, setImageRatios] = useState<Record<string, number>>({});
  const cardHeight = 140;
  const cardGap = 10;

  useEffect(() => {
    if (items.length < 2 || trackWidth <= 0) {
      translateX.setValue(0);
      return;
    }
    translateX.setValue(0);
    const duration = Math.max(12000, (trackWidth / 28) * 1000);
    const animation = Animated.loop(
      Animated.timing(translateX, {
        toValue: -trackWidth,
        duration,
        easing: (value) => value,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [items.length, trackWidth, translateX]);

  if (!items.length) return null;

  const renderAd = (item: HomepageCarouselAd, index: number, copy: string) => {
    const imageUrl = getImageUrl(item.image_path);
    const ratio = imageRatios[String(item.id)] || 1;
    const imageWidth = cardHeight * ratio;
    return (
      <TouchableOpacity
        key={`extra-ad-${copy}-${item.id}-${index}`}
        activeOpacity={item.target_url ? 0.88 : 1}
        onPress={() => onOpen(item.target_url)}
        style={{ width: imageWidth, height: cardHeight, marginRight: cardGap, borderRadius: 12, overflow: 'hidden' }}
      >
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="contain"
            onLoad={(event) => {
              const { width, height } = event.nativeEvent.source;
              if (width > 0 && height > 0) {
                const nextRatio = width / height;
                setImageRatios((current) => current[String(item.id)] === nextRatio ? current : { ...current, [String(item.id)]: nextRatio });
              }
            }}
          />
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.extraAdCarouselSection}>
      <View style={styles.extraAdCarouselHeading}>
        <Feather name="volume-2" size={17} color="#087A43" />
        <Text style={styles.extraAdCarouselTitle}>Advertisements</Text>
      </View>
      <View style={{ overflow: 'hidden' }}>
        <Animated.View style={{ flexDirection: 'row', transform: [{ translateX }] }}>
          <View style={{ flexDirection: 'row' }} onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}>
            {items.map((item, index) => renderAd(item, index, 'first'))}
          </View>
          {items.length > 1 && (
            <View style={{ flexDirection: 'row' }}>
              {items.map((item, index) => renderAd(item, index, 'duplicate'))}
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  );
};

const Home: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [showProducts, setShowProducts] = useState(false);
  const [showAllNewArrivals, setShowAllNewArrivals] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);

  const [showCart, setShowCart] = useState(false);
  const { cartCount, cartItems, addToCart, decreaseQuantity } = useCart();

  const { toggleWishlist, isWishlisted } = useWishlist();
  const [showWishlist, setShowWishlist] = useState(false);

  const [showCheckout, setShowCheckout] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
const [unreadCount, setUnreadCount] = useState(0);
 const { user, logout, authToken } = useAuth();

  const [showLogin, setShowLogin] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);

  const [showAboutUs, setShowAboutUs] = useState(false);
  const [showContactUs, setShowContactUs] = useState(false);
  const [showFAQs, setShowFAQs] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [showTestimonials, setShowTestimonials] = useState(false);
  const [showOurTeam, setShowOurTeam] = useState(false);
  const [showNotFound, setShowNotFound] = useState(false);
  const [showOrderHistory, setShowOrderHistory] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<number | string | null>(null);

  // Home page category and product data
  const [categories, setCategories] = useState<HomeCategory[]>([]);
  const [homeProducts, setHomeProducts] = useState<HomeProduct[]>([]);
  const [homeLoading, setHomeLoading] = useState<boolean>(true);
  const [homeError, setHomeError] = useState<string>('');

  // Continue with the remaining existing code...
  const [homepageBanners, setHomepageBanners] = useState<any[]>([]);
  const [homepageOffers, setHomepageOffers] = useState<any[]>([]);
  const [homepageAdvertisements, setHomepageAdvertisements] = useState<any[]>([]);
  

  const insets = useSafeAreaInsets();

  const [selectedCategory, setSelectedCategory] =
  useState<string | null>(null);

  const getImageUrl = (imagePath?: string | null): string | null => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    return `https://online-order-system-1.onrender.com/${imagePath.replace(/^\/+/, '')}`;
  };

  useEffect(() => {
    let isMounted = true;

    const loadHomeData = async () => {
      try {
        setHomeLoading(true);
        setHomeError('');

        const [categoryResponse, productResponse] = await Promise.all([
          fetch(`${API_BASE}/categories`),
          fetch(`${API_BASE}/products`),
        ]);

        if (!categoryResponse.ok || !productResponse.ok) {
          throw new Error('Unable to load categories and products.');
        }

        const categoryData = await categoryResponse.json();
        const productData = await productResponse.json();

        const fetchedCategories = Array.isArray(categoryData)
          ? categoryData
          : categoryData.categories || [];

        const fetchedProducts = Array.isArray(productData)
          ? productData
          : productData.products || [];

        // Keep categories in the order they were added (oldest first).
        // This assumes category IDs are numeric and auto-incrementing.
        const sortedCategories = [...fetchedCategories].sort(
          (a, b) => Number(a.id) - Number(b.id),
        );

        if (isMounted) {
          setCategories(sortedCategories);
          setHomeProducts(fetchedProducts);
        }
      } catch (error: any) {
        console.log("HOME API ERROR:", error);
        if (isMounted) {
          setHomeError(error?.message || 'Unable to load home page data.');
        }
      } finally {
        if (isMounted) setHomeLoading(false);
      }
    };

    loadHomeData();


    useEffect(() => {
  if (!authToken) return;

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch(
        `${API_BASE}/customer/notifications/unread-count`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setUnreadCount(Number(result.unreadCount || 0));
      }
    } catch (error) {
      console.error('Unread notification count error:', error);
    }
  };

  fetchUnreadCount();
}, [authToken]);

    // Admin-managed homepage content loads independently from products/categories.
    const loadHomepageContent = async () => {
      try {
        const response = await fetch(`${API_BASE}/homepage-content`, {
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error(`Homepage content API failed (${response.status})`);
        const payload = await response.json();
        const items = Array.isArray(payload?.items) ? payload.items : [];
        if (!isMounted) return;
        setHomepageBanners(items.filter((item: any) => item?.content_type === 'banner'));
        setHomepageOffers(items.filter((item: any) => item?.content_type === 'offer'));
        setHomepageAdvertisements(items.filter((item: any) => item?.content_type === 'advertisement'));
      } catch (error) {
        console.log('HOMEPAGE CMS API ERROR:', error);
      }
    };
    loadHomepageContent();

    return () => {
      isMounted = false;
    };
  }, []);

  const openCmsTarget = async (targetUrl?: string | null) => {
    if (!targetUrl) return;
    const target = targetUrl.trim();
    if (!target) return;

    // Absolute web links are opened outside the app.
    if (/^https?:\/\//i.test(target)) {
      try { await Linking.openURL(target); }
      catch (error) { console.log('Unable to open homepage target URL:', error); }
      return;
    }

    // Relative paths are handled as in-app destinations.
    const path = target.replace(/^\/+|\/+$/g, '').split(/[?#]/)[0].toLowerCase();
    closeMenu();
    setSelectedProduct(null);
    setShowLogin(false);
    setShowRegistration(false);
    setShowCheckout(false);
    setShowCart(false);
    setShowWishlist(false);
    setShowProducts(false);
    setShowAboutUs(false);
    setShowContactUs(false);
    setShowFAQs(false);
    setShowTerms(false);
    setShowPrivacyPolicy(false);
    setShowTestimonials(false);
    setShowOurTeam(false);
    setShowNotFound(false);

    if (path === '' || path === 'home') {
      scrollToTop();
    } else if (['products', 'shop'].includes(path)) {
      setSelectedCategory(null);
      setShowProducts(true);
      scrollToTop();
    } else if (['categories', 'category'].includes(path)) {
      setCategoryOpen(true);
    } else if (path === 'cart') {
      setShowCart(true);
    } else if (path === 'wishlist') {
      setShowWishlist(true);
    } else if (path === 'login' || path === 'signin') {
      setShowLogin(true);
    } else if (path === 'register' || path === 'registration') {
      setShowRegistration(true);
    } else if (path === 'checkout') {
      if (user) setShowCheckout(true);
      else setShowLogin(true);
    } else if (path === 'about' || path === 'about-us') {
      setShowAboutUs(true);
    } else if (path === 'contact' || path === 'contact-us') {
      setShowContactUs(true);
    } else if (path === 'faq' || path === 'faqs') {
      setShowFAQs(true);
    } else if (path === 'terms' || path === 'terms-and-services') {
      setShowTerms(true);
    } else if (path === 'privacy' || path === 'privacy-policy') {
      setShowPrivacyPolicy(true);
    } else if (path === 'testimonials' || path === 'testimonial') {
      setShowTestimonials(true);
    } else if (path === 'our-team' || path === 'team') {
      setShowOurTeam(true);
    } else {
      setShowNotFound(true);
    }
  };

  const renderHomeProductCard = (product: HomeProduct) => {
    const productImage = getImageUrl(product.image_path);
    const discountPercent = getProductDiscountPercent(product);
    const cartProduct: Product = {
      id: Number(product.id),
      name: product.name,
      price: Number(product.price || 0),
      image: productImage
        ? { uri: productImage }
        : require('../assets/images/apples-p.jpg'),
    };
    const matchingCartItems = cartItems.filter(item => item.id === cartProduct.id);
    const itemQuantity = matchingCartItems.reduce((sum, item) => sum + item.quantity, 0);
    const quantityItem = matchingCartItems[0];

    return (
      <View key={String(product.id)} style={styles.homeHorizontalProductCard}>
        <TouchableOpacity
          style={styles.homeProductImageWrap}
          activeOpacity={0.9}
          onPress={() => setSelectedProduct(product)}
        >
          {productImage ? (
            <Image source={{ uri: productImage }} style={styles.homeProductImage} resizeMode="contain" />
          ) : (
            <Text style={styles.productPlaceholder}>🛒</Text>
          )}
        </TouchableOpacity>

        {discountPercent > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>{Math.round(discountPercent)}% OFF</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.homeHeartButton}
          onPress={() => toggleWishlist(cartProduct)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={isWishlisted(cartProduct.id)
            ? `Remove ${product.name} from wishlist`
            : `Add ${product.name} to wishlist`}
        >
          <MaterialIcons
            name={isWishlisted(cartProduct.id) ? 'favorite' : 'favorite-border'}
            size={19}
            color={isWishlisted(cartProduct.id) ? '#E53935' : '#777777'}
          />
        </TouchableOpacity>

        <Text style={styles.homeProductName} numberOfLines={1}>{product.name}</Text>
        <View style={styles.homeProductBottomRow}>
          <Text style={styles.homeProductPrice} numberOfLines={1}>
            ₹{Number(product.price || 0).toFixed(2)}
            {product.pricing_type ? ` / ${product.pricing_type}` : ''}
          </Text>
          {itemQuantity > 0 && quantityItem ? (
            <View style={styles.homeQuantityStepper}>
              <TouchableOpacity
                style={styles.homeStepperButton}
                onPress={() => decreaseQuantity(cartProduct.id, quantityItem.size)}
                activeOpacity={0.7}
                accessibilityLabel={`Decrease ${product.name} quantity`}
              >
                <MaterialIcons name="remove" size={17} color="#16845C" />
              </TouchableOpacity>
              <Text style={styles.homeStepperCount}>{itemQuantity}</Text>
              <TouchableOpacity
                style={[styles.homeStepperButton, styles.homeStepperPlus]}
                onPress={() => addToCart(cartProduct, quantityItem.size)}
                activeOpacity={0.7}
                accessibilityLabel={`Increase ${product.name} quantity`}
              >
                <MaterialIcons name="add" size={17} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.homeAddButton}
              onPress={() => {
                addToCart(cartProduct);
                Alert.alert('Added to Cart', `${product.name} added successfully!`);
              }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.name} to cart`}
            >
              <MaterialIcons name="add" size={21} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderHomeGridProductCard = (product: HomeProduct, compactThreeColumn = false) => {
    const productImage = getImageUrl(product.image_path);
    const discountPercent = getProductDiscountPercent(product);
    const cartProduct: Product = {
      id: Number(product.id),
      name: product.name,
      price: Number(product.price || 0),
      image: productImage ? { uri: productImage } : require('../assets/images/apples-p.jpg'),
    };
    const matchingCartItems = cartItems.filter(item => item.id === cartProduct.id);
    const itemQuantity = matchingCartItems.reduce((sum, item) => sum + item.quantity, 0);
    const quantityItem = matchingCartItems[0];

    return (
      <View key={`grid-${String(product.id)}`} style={[styles.homeGridProductCard, compactThreeColumn && styles.newArrivalGridCard]}>
        <TouchableOpacity style={[styles.homeGridProductImageWrap, compactThreeColumn && styles.newArrivalGridImageWrap]} activeOpacity={0.9}
          onPress={() => setSelectedProduct(product)}>
          {productImage ? <Image source={{ uri: productImage }} style={styles.homeProductImage} resizeMode="contain" />
            : <Text style={styles.productPlaceholder}>🛒</Text>}
        </TouchableOpacity>
        {discountPercent > 0 && <View style={styles.discountBadge}><Text style={styles.discountBadgeText}>{Math.round(discountPercent)}% OFF</Text></View>}
        <TouchableOpacity style={styles.homeHeartButton} onPress={() => toggleWishlist(cartProduct)} activeOpacity={0.7}>
          <MaterialIcons name={isWishlisted(cartProduct.id) ? 'favorite' : 'favorite-border'} size={18}
            color={isWishlisted(cartProduct.id) ? '#E53935' : '#777777'} />
        </TouchableOpacity>
        <Text style={[styles.homeProductName, compactThreeColumn && styles.newArrivalGridName]} numberOfLines={2}>{product.name}</Text>
        <View style={styles.homeProductBottomRow}>
          <Text style={[styles.homeProductPrice, compactThreeColumn && styles.newArrivalGridPrice]} numberOfLines={1}>₹{Number(product.price || 0).toFixed(2)}</Text>
          {itemQuantity > 0 && quantityItem ? (
            <View style={styles.homeQuantityStepper}>
              <TouchableOpacity style={styles.homeStepperButton} onPress={() => decreaseQuantity(cartProduct.id, quantityItem.size)}><MaterialIcons name="remove" size={16} color="#16845C" /></TouchableOpacity>
              <Text style={styles.homeStepperCount}>{itemQuantity}</Text>
              <TouchableOpacity style={[styles.homeStepperButton, styles.homeStepperPlus]} onPress={() => addToCart(cartProduct, quantityItem.size)}><MaterialIcons name="add" size={16} color="#FFFFFF" /></TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.homeAddButton} onPress={() => { addToCart(cartProduct); Alert.alert('Added to Cart', `${product.name} added successfully!`); }}>
              <MaterialIcons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const scrollViewRef =
    useRef<React.ElementRef<typeof ScrollView>>(null);

  // Main sidebar starts outside the screen on the RIGHT.
  const translateX = useRef(
    new Animated.Value(SIDEBAR_WIDTH),
  ).current;

  // Prevent multiple close animations from running together.
  const isClosing = useRef(false);

  const menuItems = ['Home', 'Products', 'Categories', 'Pages', 'Blog'];
  
  const pageItems = ['About Us', 'Contact Us', 'FAQs Page', 'Terms and Services', 'Privacy Policy', 'Testimonial Page', 'Our Team', '404 Error Page',
  ];

  // Open the main sidebar from the RIGHT.
  const openMenu = (): void => {
    isClosing.current = false;
    translateX.stopAnimation();
    translateX.setValue(SIDEBAR_WIDTH);

    setMenuOpen(true);

    Animated.timing(translateX, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  // Close the main sidebar towards the RIGHT.
  const closeMenu = (): void => {
    if (!menuOpen || isClosing.current) {
      return;
    }

    isClosing.current = true;
    translateX.stopAnimation();

    Animated.timing(translateX, {
      toValue: SIDEBAR_WIDTH,
      duration: 240,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setMenuOpen(false);
      }

      isClosing.current = false;
    });
  };

  // Handle Android hardware back button in the same order as the visible screens.
  useEffect(() => {
    const backAction = () => {
      // Close overlays first.
      if (categoryOpen) {
        setCategoryOpen(false);
        return true;
      }
      if (accountMenuOpen) {
        setAccountMenuOpen(false);
        return true;
      }
      if (menuOpen) {
        closeMenu();
        return true;
      }
      if (showNotifications) {
  setShowNotifications(false);
  return true;
}

      // Return through nested screens before leaving the Home screen.
      if (showSettings) {
        setShowSettings(false);
        setShowProfile(true);
        return true;
      }
      if (showProfile) {
        setShowProfile(false);
        return true;
      }
      if (selectedProduct) {
        setSelectedProduct(null);
        return true;
      }
      if (showCheckout) {
        setShowCheckout(false);
        setShowCart(true);
        return true;
      }
      if (showLogin || showRegistration) {
        setShowLogin(false);
        setShowRegistration(false);
        return true;
      }
      if (showCart || showWishlist || showOrderHistory) {
        setShowCart(false);
        setShowWishlist(false);
        setShowOrderHistory(false);
        return true;
      }
      if (showSearchResults) {
        setShowSearchResults(false);
        setSearchQuery('');
        scrollToTop();
        return true;
      }
      if (showAllNewArrivals) {
        setShowAllNewArrivals(false);
        return true;
      }
      if (showProducts) {
        setShowProducts(false);
        setSelectedCategory(null);
        scrollToTop();
        return true;
      }
      if (
        showPrivacyPolicy || showTestimonials || showOurTeam || showNotFound ||
        showTerms || showFAQs || showContactUs || showAboutUs
      ) {
        setShowPrivacyPolicy(false);
        setShowTestimonials(false);
        setShowOurTeam(false);
        setShowNotFound(false);
        setShowTerms(false);
        setShowFAQs(false);
        setShowContactUs(false);
        setShowAboutUs(false);
        scrollToTop();
        return true;
      }

      // No in-app screen is open; let Android handle the back action (exit app).
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => subscription.remove();
  }, [
    categoryOpen, accountMenuOpen, menuOpen, showSettings, showProfile,
    selectedProduct, showCheckout, showLogin, showRegistration, showCart,
    showWishlist, showOrderHistory, showSearchResults, showAllNewArrivals,
    showProducts, showPrivacyPolicy, showTestimonials, showOurTeam,
    showNotFound, showTerms, showFAQs, showContactUs, showAboutUs,
  ]);

  const scrollToTop = (): void => {
    scrollViewRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const handleSearch = (keyword: string): void => {
    const query = keyword.trim();
    if (!query) {
      setSearchQuery('');
      setShowSearchResults(false);
      return;
    }

    setSearchQuery(query);
    setShowSearchResults(true);
    setSelectedProduct(null);
    setShowProducts(false);
    setShowAllNewArrivals(false);
    setShowCart(false);
    setShowWishlist(false);
    scrollToTop();
  };

  const filteredSearchProducts = homeProducts.filter((product) => {
    const searchableText = [
      product.name,
      product.description,
      product.category_name,
      product.category,
      product.brand,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return searchableText.includes(searchQuery.trim().toLowerCase());
  });


  const handleMenuItem = (item: string): void => {
    if (item === 'Pages') {
    setPagesOpen(prev => !prev);
    return;
  }
  const pageNavigation: Record<string, () => void> = {
  'About Us': () => setShowAboutUs(true),
  'Contact Us': () => setShowContactUs(true),
  'FAQs Page': () => setShowFAQs(true),
  'Terms and Services': () => setShowTerms(true),
  'Privacy Policy': () => setShowPrivacyPolicy(true),
  'Testimonial Page': () => setShowTestimonials(true),
  'Our Team': () => setShowOurTeam(true),
  '404 Error Page': () => setShowNotFound(true),
};

if (pageNavigation[item]) {
  closeMenu();
  setShowLogin(false);
  setShowRegistration(false);
  setShowCheckout(false);
  
  setShowCart(false);
  setShowWishlist(false);
  setShowProducts(false);

  setShowAboutUs(false);
  setShowContactUs(false);
  setShowFAQs(false);
  setShowTerms(false);
  setShowPrivacyPolicy(false);
  setShowTestimonials(false);
  setShowOurTeam(false);
  setShowNotFound(false);

  pageNavigation[item]();
  return;
}
  closeMenu();

  // Reset other screens
  setShowLogin(false);
  setShowRegistration(false);
  setShowCheckout(false);
  setShowCart(false);
  setShowWishlist(false);
  setShowPrivacyPolicy(false);
  setShowTestimonials(false);
  setShowOurTeam(false);
  setShowNotFound(false);

  if (item === 'Home') {
    setShowPrivacyPolicy(false);
    setShowTestimonials(false);
    setShowOurTeam(false);
    setShowNotFound(false);
    setShowTerms(false);
    setShowFAQs(false);
    setShowContactUs(false);
    setShowProducts(false);
    setShowAboutUs(false);
    scrollToTop();
    return;
  }

  if (item === 'Products') {
    setShowTerms(false);
    setShowFAQs(false);
    setShowContactUs(false);
    setShowAboutUs(false);
    setShowProducts(true);
    scrollToTop();
    return;
  }

  if (item === 'Categories') {
    setCategoryOpen(true);
    return;
  }

  if (item === 'Blog') {
    Alert.alert('Blog', 'Blog page coming soon!');
    return;
  }
};

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <CustomAlertHost />

      {showProfile ? (
        <ProfileScreen
          onBack={() => setShowProfile(false)}
          userName={`${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'GreenBee User'}
          phone={user?.phone || ''}
          email={user?.email || ''}
          onLogout={async () => {
            setShowProfile(false);
            await logout();
          }}
          onMenuPress={(item) => {
            if (item === 'Settings' || item === 'Setting') {
              setShowProfile(false);
              setShowSettings(true);
            } else if (item === 'Home') {
              setShowProfile(false);
            } else if (item === 'Wishlist') {
              setShowProfile(false);
              setShowWishlist(true);
            } else if (item === 'Cart') {
              setShowProfile(false);
              setShowCart(true);
            }
          }}
        />
      ) : showSettings ? (
        <SettingsScreen
          onBack={() => {
            setShowSettings(false);
            setShowProfile(true);
          }}
          onOpenProfile={() => {
            setShowSettings(false);
            setShowProfile(true);
          }}
          onLogout={async () => {
            setShowSettings(false);
            await logout();
          }}
          onNavigate={(item) => {
            setShowSettings(false);
            if (item === 'Home') {
              setShowProfile(false);
            } else if (item === 'Wishlist') {
              setShowWishlist(true);
            } else if (item === 'Cart') {
              setShowCart(true);
            }
          }}
        />
      ) : (
        <>
      {!selectedProduct && !showNotifications && (
        <View style={{ paddingTop: insets.top }}>
          <Navbar
            onMenuPress={openMenu}
            onCategoryPress={() => setCategoryOpen(true)}
            onSearch={handleSearch}
            onProfilePress={() => {
              setAccountMenuOpen(false);
              setMenuOpen(false);
              setShowProfile(true);
            }}
            onNotificationPress={() => {
  setMenuOpen(false);
  setAccountMenuOpen(false);
  setShowNotifications(true);
}}
unreadCount={unreadCount}
          />
        </View>
      )}

      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

      {selectedProduct ? (
        <ProductDetails
          product={selectedProduct}
          onBack={() => setSelectedProduct(null)}
          onOpenCart={() => {
            setSelectedProduct(null);
            setShowCart(true);
          }}
        />
      ) : showLogin ? (
        <Login
        onBack={() => {
          setShowLogin(false);
          setShowProducts(false);
          setShowCart(false);
          setShowWishlist(false);
          setShowCheckout(false);
          scrollToTop();
        }}
        onRegisterPress={() => {
          setShowLogin(false);
          setShowRegistration(true);
        }}
        />
      ) : showRegistration ? (
        <Registration
         onLoginPress={() => {
          setShowRegistration(false);
          setShowLogin(true);
        }}
        />
      ) : showCheckout ? (
        <Checkout
        onBackToCart={() => {
          setShowCheckout(false);
          setShowCart(true);
        }}
        onContinueShopping={() => {
          setShowCheckout(false);
          setShowCart(false);
          setShowProducts(true);
        }}
        />
        ) : showNotifications ? (
  <NotificationsScreen
    authToken={authToken}
    apiBase={API_BASE}
    onBack={() => setShowNotifications(false)}
    onUnreadCountChange={setUnreadCount}
  />

        ) : showOrderHistory ? (
  <OrderHistory
    onBack={() => setShowOrderHistory(false)}
  />
      ) : showCart ? (
      <Cart
      onContinueShopping={() => {
        setShowCart(false);
        setShowProducts(true);
      }}
      onProceedToCheckout={() => {
        setShowCart(false);
        setShowCheckout(true);
      }}
      />
    ) : showWishlist ? (
    <Wishlist
    onContinueShopping={() => {
      setShowWishlist(false);
      setShowProducts(true);
    }}
    />
  ) : showPrivacyPolicy ? (
    <PrivacyPolicy />
  ) : showTestimonials ? (
    <Testimonials />
  ) : showOurTeam ? (
    <Ourteam />
  ) : showNotFound ? (
    <NotFound />
  ) : showTerms ? (
    <TermsAndServices />
  ) : showFAQs ? (
    <FAQs />
  ) : showContactUs ? (
    <ContactUs />
  ) : showAboutUs ? (
    <AboutUs />
  ) : showSearchResults ? (
    <View style={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Search Results</Text>
          <Text style={styles.sectionSubtitle}>Results for "{searchQuery}"</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            setShowSearchResults(false);
            setSearchQuery('');
            scrollToTop();
          }}
          style={{ padding: 10, borderRadius: 20, backgroundColor: '#EAF5EF' }}
        >
          <Feather name="x" size={20} color="#16845C" />
        </TouchableOpacity>
      </View>
      {homeLoading ? (
        <ActivityIndicator size="large" color="#16845C" style={{ marginTop: 35 }} />
      ) : filteredSearchProducts.length > 0 ? (
        <View style={styles.newArrivalsGridProducts}>
          {filteredSearchProducts.map((product) => renderHomeGridProductCard(product, true))}
        </View>
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: 55 }}>
          <Feather name="search" size={42} color="#9AA6A0" />
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#26352D', marginTop: 14 }}>No products found</Text>
          <Text style={{ fontSize: 13, color: '#78857D', marginTop: 6, textAlign: 'center' }}>Try searching with another product name or category.</Text>
        </View>
      )}
    </View>
  ) : showAllNewArrivals ? (
  <View style={styles.allNewArrivalsPage}>
    <View style={styles.allNewArrivalsHeader}>
      <TouchableOpacity onPress={() => setShowAllNewArrivals(false)} style={styles.newArrivalsBackButton}>
        <Feather name="arrow-left" size={21} color="#182333" />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>New Arrivals</Text>
        <Text style={styles.sectionSubtitle}>Explore all our latest products</Text>
      </View>
    </View>
    <View style={styles.newArrivalsGridProducts}>
      {homeProducts.filter((p: any) => p.is_new_arrival === 1 || p.is_new_arrival === true || p.is_new_arrival === '1').length > 0
        ? homeProducts.filter((p: any) => p.is_new_arrival === 1 || p.is_new_arrival === true || p.is_new_arrival === '1').map(p => renderHomeGridProductCard(p, true))
        : [...homeProducts].filter(p => p.created_at || p.createdAt).sort((a, b) => new Date(b.created_at || b.createdAt || 0).getTime() - new Date(a.created_at || a.createdAt || 0).getTime()).map(p => renderHomeGridProductCard(p, true))}
    </View>
  </View>
) : showProducts ? (
  <Products
    categoryName={selectedCategory}
    onProductPress={(product) => setSelectedProduct(product)}
    onBack={() => {
      setShowProducts(false);
      setSelectedCategory(null);
      scrollToTop();
    }}
  />
) : (
<>
  <Banner banners={homepageBanners} />
  <View style={styles.homeSection}>
    <Text style={styles.sectionTitle}>Shop by Category</Text>
    <Text style={styles.sectionSubtitle}>
      Explore fresh products from your favourite categories
    </Text>

    {homeLoading ? (
      <ActivityIndicator
        size="large"
        color="#16845C"
        style={styles.homeLoader}
      />
    ) : categories.length > 0 ? (
      <View style={styles.categoryGrid}>
        {categories.map((category) => {
          const categoryImage = getImageUrl(category.image_path);

          return (
            <TouchableOpacity
              key={String(category.id)}
              style={styles.categoryCard}
              activeOpacity={0.8}
              onPress={() => {
  setSelectedCategory(category.name);
  setSelectedCategoryId(category.id);
  setShowProducts(true);
  setCategoryOpen(false);
  scrollToTop();
}}
            >
              <View style={styles.categoryImageWrap}>
                {categoryImage ? (
                  <Image
  source={
    category.image_path
      ? { uri: getImageUrl(category.image_path) ?? undefined }
      : undefined
  }
  style={styles.categoryImage}
  resizeMode="contain"
/>
                ) : (
                  <Text style={styles.categoryPlaceholder}>
                    {String(category.name || 'C').charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              <Text style={styles.categoryName} numberOfLines={2}>
                {category.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    ) : (
      <Text style={styles.emptyHomeText}>
        {homeError || 'No categories available yet.'}
      </Text>
    )}
  </View>

  {/* Admin offers: image only, with an optional countdown below the image. */}
  {homepageOffers.length > 0 && (
    <View style={styles.promoBannerSection}>
      <View style={styles.promoBannerGrid}>
        {homepageOffers.map((item: any) => {
          const imageUrl = getImageUrl(item.image_path);
          return (
            <View key={`homepage-offer-${item.id}`} style={styles.promoBannerItem}>
              <TouchableOpacity
                activeOpacity={item.target_url ? 0.88 : 1}
                onPress={() => openCmsTarget(item.target_url)}
                style={styles.promoBannerCard}
              >
                {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.promoBannerImage} resizeMode="stretch" /> : null}
              </TouchableOpacity>
              <HomepageCountdown endsAt={item.ends_at} />
            </View>
          );
        })}
      </View>
    </View>
  )}


  {/* Fresh Deals: actual discounted products in a green feature panel. */}
  {homeProducts.some(product => getProductDiscountPercent(product) > 0) && (
    <View style={styles.freshDealsSection}>
      <View style={styles.freshDealsHeading}>
        <Text style={styles.freshDealsTitle}>Fresh Deals</Text>
        <Text style={styles.freshDealsSubtitle}>Fresh picks at special prices</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.freshDealsProducts}>
        {homeProducts.filter(product => getProductDiscountPercent(product) > 0).slice(0, 6).map(renderHomeProductCard)}
      </ScrollView>
    </View>
  )}

  {/* New Arrivals: use the explicit admin/product flag when available, otherwise newest dated products. */}
  {(() => {
    const flaggedNew = homeProducts.filter((p: any) => p.is_new_arrival === 1 || p.is_new_arrival === true || p.is_new_arrival === '1');
    const datedNew = [...homeProducts].filter(p => p.created_at || p.createdAt)
      .sort((a, b) => new Date(b.created_at || b.createdAt || 0).getTime() - new Date(a.created_at || a.createdAt || 0).getTime());
    const newProducts = flaggedNew.length ? flaggedNew : datedNew;
    if (!newProducts.length) return null;
    return (
      <View style={styles.newArrivalsSection}>
        <View style={styles.productsHeadingRow}>
          <View><Text style={styles.sectionTitle}>New Arrivals</Text><Text style={styles.sectionSubtitle}>Freshly added to GreenBee</Text></View>
          <TouchableOpacity activeOpacity={0.7} onPress={() => { setShowAllNewArrivals(true); scrollToTop(); }}>
            <Text style={styles.viewAllText}>See All</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalProductsContent}>
          {newProducts.slice(0, 5).map(renderHomeProductCard)}
        </ScrollView>
      </View>
    );
  })()}

  {/* Best Sellers are shown when products are marked as best sellers in the product data. */}
  {(() => {
    const bestSellerProducts = homeProducts.filter((p: any) =>
      p.is_best_seller === 1 || p.is_best_seller === true || p.is_best_seller === '1' ||
      p.best_seller === 1 || p.best_seller === true || p.best_seller === '1'
    ).slice(0, 8);
    if (!bestSellerProducts.length) return null;
    return (
      <View style={styles.bestSellersSection}>
        <View style={styles.productsHeadingRow}>
          <View><Text style={styles.sectionTitle}>Best Sellers</Text><Text style={styles.sectionSubtitle}>Customer favourites, picked for you</Text></View>
        </View>
        <View style={styles.homeGridProducts}>{bestSellerProducts.map(product => renderHomeGridProductCard(product))}</View>
      </View>
    );
  })()}

  <View style={styles.homeProductsSection}>
    {homeLoading ? (
      <ActivityIndicator size="small" color="#16845C" style={styles.homeLoader} />
    ) : homeProducts.length > 0 ? (
      <>
        <View style={styles.productsHeadingRow}>
          <View>
            <Text style={styles.sectionTitle}>Popular Products</Text>
            <Text style={styles.sectionSubtitle}>Explore products category wise</Text>
          </View>
        </View>

        {categories.map(category => {
          const categoryProducts = homeProducts.filter(product =>
            productBelongsToCategory(product, category),
          );

          if (categoryProducts.length === 0) return null;

          return (
            <View key={`category-products-${String(category.id)}`} style={styles.homeCategoryProductSection}>
              <View style={styles.productsHeadingRow}>
                <Text style={styles.categoryProductsTitle}>{category.name}</Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedCategory(category.name);
                    setSelectedCategoryId(category.id);
                    setShowProducts(true);
                    scrollToTop();
                  }}
                >
                  <Text style={styles.viewAllText}>See All</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalProductsContent}>
                {categoryProducts.map(renderHomeProductCard)}
              </ScrollView>
            </View>
          );
        })}


      </>
    ) : (
      <Text style={styles.emptyHomeText}>{homeError || 'No products available yet.'}</Text>
    )}
  </View>

  {/* Advertisement carousel appears after every homepage product section. */}
  <HomepageAdvertisementCarousel
    items={homepageAdvertisements.filter((item: any) => item?.image_path)}
    onOpen={openCmsTarget}
  />
</>
)}
      </ScrollView>


      {/* Account Menu */}
      <Modal
      visible={accountMenuOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setAccountMenuOpen(false)}
      >
      <Pressable
      style={styles.accountBackdrop}
      onPress={() => setAccountMenuOpen(false)}
      >
      <View style={styles.accountMenu}>
      <Text style={styles.accountTitle}>My Account</Text>

      {user ? (
  <TouchableOpacity
    style={styles.accountItem}
    onPress={async () => {
      setAccountMenuOpen(false);
      await logout();
    }}
  >
    <Text style={[styles.accountItemText, { color: '#D32F2F' }]}>
      Logout
    </Text>
  </TouchableOpacity>
) : (
  <>
    <TouchableOpacity
      style={styles.accountItem}
      onPress={() => {
        setAccountMenuOpen(false);
        setShowLogin(true);
      }}
    >
      <Text style={styles.accountItemText}>Login</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={styles.accountItem}
      onPress={() => {
        setAccountMenuOpen(false);
        setShowRegistration(true);
      }}
    >
      <Text style={styles.accountItemText}>Register Account</Text>
    </TouchableOpacity>
  </>
)}

      <TouchableOpacity
        style={styles.accountItem}
        onPress={() => {
          setAccountMenuOpen(false);
          setShowLogin(false);
          setShowRegistration(false);
          setShowCart(false);
          setShowWishlist(false);
          setShowCheckout(true);
        }}
      >
        <Text style={styles.accountItemText}>Check Out</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.accountItem}
        onPress={() => {
          setAccountMenuOpen(false);
          setShowLogin(false);
          setShowRegistration(false);
          setShowCheckout(false);
          setShowCart(false);
          setShowWishlist(true);
        }}
      >
        <Text style={styles.accountItemText}>My Wishlist</Text>
      </TouchableOpacity>
<TouchableOpacity
  style={styles.accountItem}
  onPress={() => {
    setAccountMenuOpen(false);
    setShowLogin(false);
    setShowRegistration(false);
    setShowCheckout(false);
    setShowCart(false);
    setShowWishlist(false);
    setShowOrderHistory(true);
  }}
>
  <Text style={styles.accountItemText}>My Orders</Text>
</TouchableOpacity>
      <TouchableOpacity
        style={styles.accountClose}
        onPress={() => setAccountMenuOpen(false)}
      >
        <Text style={styles.accountCloseText}>Close</Text>
        </TouchableOpacity>
        </View>
        </Pressable>
      </Modal>

      {/* Main sidebar */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="none"
        onRequestClose={closeMenu}
        statusBarTranslucent
      >
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.backdrop}
            onPress={closeMenu}
          />

          <Animated.View
            style={[
              styles.sidebar,
              {
                paddingTop: insets.top + 20,
                transform: [{ translateX }],
              },
            ]}
          >
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>
                GreenBee
              </Text>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeMenu}
                accessibilityRole="button"
                accessibilityLabel="Close menu"
              >
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            {menuItems.map((item) => (
              <View key={item}>
                <TouchableOpacity
                style={styles.menuItem}
                activeOpacity={0.7}
                onPress={() => handleMenuItem(item)}
                >
                  <Text style={styles.menuItemText}>
                    {item}
                  </Text>
                  
                  <Text style={styles.arrow}>
                    {item === 'Pages'
                    ? pagesOpen ? '⌄' : '›'
                    : '›'}
                  </Text>
                </TouchableOpacity>
                
                {item === 'Pages' && pagesOpen && (
                  <View style={styles.subMenu}>
                    {pageItems.map((page) => (
                      <TouchableOpacity
                      key={page}
                      style={styles.subMenuItem}
                      activeOpacity={0.7}
                      onPress={() => handleMenuItem(page)}
                    >
                      
                      <Text style={styles.subMenuText}>
                        {page}
                      </Text>
                      </TouchableOpacity>
                    ))}
                    </View>
                  )}
                  </View>
                ))}

          </Animated.View>
        </View>
      </Modal>

      {/* Category sidebar */}
      <CategorySidebar
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
      />
{!selectedProduct && user && (
  <HomeOrderTracking userId={user.id} />
)}
      {/* Fixed bottom navigation */}
      {!selectedProduct && <View
        style={[
          styles.fixedBottom,
          { paddingBottom: Math.max(insets.bottom, 8) },
        ]}
      >
        {/* Home */}
        <TouchableOpacity
          style={styles.bottomItem}
          onPress={() => {
            setShowTerms(false);
            setShowFAQs(false);
            setShowContactUs(false);
            setShowAboutUs(false);
            setShowLogin(false);
            setShowProducts(false);
            setShowCart(false);
            setShowWishlist(false);
            setShowCheckout(false);
            setShowRegistration(false);
            scrollToTop();
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Home"
        >
          <Feather
            name="home"
            size={23}
            color="#555555"
          />
          <Text style={styles.bottomLabel}>Home</Text>
        </TouchableOpacity>

        {/* Wishlist */}
        <TouchableOpacity
          style={styles.bottomItem}
          onPress={() => {
            setShowLogin(false);
            setShowCart(false);
            setShowProducts(false);
            setShowWishlist(true);
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Wishlist"
        >
          <Feather
            name="heart"
            size={23}
            color="#222222"
          />
          <Text style={styles.bottomLabel}>Wishlist</Text>
        </TouchableOpacity>

        {/* Cart */}
        <TouchableOpacity
          style={styles.bottomItem}
          onPress={() => {
            setShowLogin(false);
            setShowProducts(false);
            setShowWishlist(false);
            setShowCart(true);
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Cart"
        >
          <View style={styles.cartIcon}>
            <Feather
              name="shopping-bag"
              size={22}
              color="#555555"
            />

            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          </View>

          <Text style={styles.bottomLabel}>Cart</Text>
        </TouchableOpacity>

        {/* Setting */}
        <TouchableOpacity
          style={styles.bottomItem}
          // onPress={() => {
          //   setShowProducts(false);
          //   setShowCart(false);
          //   setShowWishlist(false);
          //   setShowCheckout(false);
          //   setShowLogin(true);
          // }}
          onPress={() => {
            setAccountMenuOpen(true);
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Setting"
        >
          <Feather
            name="settings"
            size={23}
            color="#555555"
          />
          <Text style={styles.bottomLabel}>Setting</Text>
        </TouchableOpacity>

        {/* On Top */}
        <TouchableOpacity
          style={styles.bottomItem}
          onPress={scrollToTop}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="On Top, scroll to top"
        >
          <MaterialIcons
            name="vertical-align-top"
            size={23}
            color="#111111"
          />

          <Text style={styles.bottomLabel}>On Top</Text>
        </TouchableOpacity>
      </View>}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  content: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 8,
  },

  homeSection: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
  },

  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#182333',
  },

  sectionSubtitle: {
    fontSize: 12,
    color: '#777777',
    marginTop: 4,
    marginBottom: 12,
  },

  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginHorizontal: -4,
  },

  categoryCard: {
    width: '30%',
    marginHorizontal: '1.5%',
    marginBottom: 12,
    alignItems: 'center',
  },

  categoryImageWrap: {
    width: '100%',
    aspectRatio: 1.28,
    backgroundColor: '#F5F7F5',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  categoryImage: {
    width: '100%',
    height: '100%',
  },

  categoryPlaceholder: {
    fontSize: 36,
    fontWeight: '700',
    color: '#16845C',
  },

  categoryName: {
    marginTop: 5,
    fontSize: 12,
    fontWeight: '700',
    color: '#333333',
    textAlign: 'center',
  },

  promoBannerSection: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 2, backgroundColor: '#FFFFFF' },
  promoBannerGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  promoBannerItem: { width: '48.5%', marginBottom: 12 },
  promoBannerCard: { width: '100%', aspectRatio: 1.55, borderRadius: 13, overflow: 'hidden', backgroundColor: '#F5F8F5' },
  promoBannerImage: { width: '100%', height: '100%' },
  advertisementSection: { paddingHorizontal: 16, paddingTop: 5, paddingBottom: 4, backgroundColor: '#FFFFFF' },
  advertisementItem: { width: '100%', marginBottom: 12 },
  advertisementCard: { width: '100%', aspectRatio: 2.65, borderRadius: 14, overflow: 'hidden', backgroundColor: '#F5F7F5' },
  advertisementImage: { width: '100%', height: '100%' },
  homepageCountdown: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 6, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 14, backgroundColor: '#EAF7EF' },
  homepageCountdownLabel: { color: '#276345', fontSize: 10, fontWeight: '700', marginRight: 6 },
  homepageCountdownValue: { color: '#087A43', fontSize: 12, fontWeight: '900', fontVariant: ['tabular-nums'] },
  extraAdCarouselSection: { paddingTop: 8, paddingBottom: 8 },
  extraAdCarouselHeading: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 7 },
  extraAdCarouselTitle: { marginLeft: 8, color: '#202820', fontSize: 15, fontWeight: '800' },
  extraAdCarouselCard: { borderRadius: 18, overflow: 'hidden', elevation: 3, shadowColor: '#000000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 5 },
  extraAdCarouselImage: { width: '100%', height: '100%' },
  extraAdCarouselDots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, gap: 6 },
  extraAdCarouselDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#D9E1DC' },
  extraAdCarouselDotActive: { width: 20, backgroundColor: '#087A43' },
  freshDealsSection: { marginTop: 18, marginBottom: 6, paddingTop: 18, paddingBottom: 18, backgroundColor: '#087A43' },
  freshDealsHeading: { paddingHorizontal: 16, marginBottom: 12 },
  freshDealsTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '900' },
  freshDealsSubtitle: { color: '#E1F5E7', fontSize: 12, marginTop: 3 },
  freshDealsProducts: { paddingHorizontal: 16, paddingBottom: 4 },
  newArrivalsSection: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 18, backgroundColor: '#FFFFFF' },
  allNewArrivalsPage: { flex: 1, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 24, backgroundColor: '#FFFFFF' },
  allNewArrivalsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  newArrivalsBackButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F3F6F3', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  bestSellersSection: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 18, backgroundColor: '#F8F8F4' },
  homeGridProducts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 3 },
  newArrivalsGridProducts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 3 },
  newArrivalGridCard: { width: '31.5%', padding: 5, marginBottom: 10 },
  newArrivalGridImageWrap: { aspectRatio: 0.78, minHeight: 125, borderRadius: 7 },
  newArrivalGridName: { fontSize: 11, marginTop: 6 },
  newArrivalGridPrice: { fontSize: 11, marginRight: 3 },
  homeGridProductCard: { width: '48.5%', marginBottom: 12, backgroundColor: '#FFFFFF', borderRadius: 11, padding: 8, borderWidth: 1, borderColor: '#EEF1EE', position: 'relative', elevation: 2 },
  homeGridProductImageWrap: { width: '100%', aspectRatio: 1.35, backgroundColor: '#F8FAF8', borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },

  homeProductsSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    backgroundColor: '#F8FAF8',
  },

  homeCategoryProductSection: {
    marginTop: 8,
    marginBottom: 18,
  },

  categoryProductsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#182333',
    marginBottom: 10,
  },

  horizontalProductsContent: {
    paddingTop: 4,
    paddingBottom: 8,
    paddingRight: 4,
  },

  homeHorizontalProductCard: {
    width: 165,
    marginRight: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 9,
    paddingBottom: 10,
    borderWidth: 1,
    borderColor: '#EEF1EE',
    position: 'relative',
    elevation: 2,
  },

  discountBadge: {
    position: 'absolute',
    top: 13,
    left: 13,
    zIndex: 2,
    backgroundColor: '#E53935',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 5,
  },

  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },

  productsHeadingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },

  viewAllText: {
    color: '#16845C',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 5,
  },

  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  homeProductCard: {
    width: '32%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 9,
    paddingBottom: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EEF1EE',
    position: 'relative',
    elevation: 2,
  },

  homeProductImageWrap: {
    width: '100%',
    aspectRatio: 1.35,
    height: 115,
    backgroundColor: '#F8FAF8',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  homeHeartButton: {
    position: 'absolute',
    top: 13,
    right: 13,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    zIndex: 2,
  },

  homeProductBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    minHeight: 32,
  },

  homeAddButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#238B45',
    alignItems: 'center',
    justifyContent: 'center',
  },

  homeQuantityStepper: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#16845C',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },

  homeStepperButton: {
    width: 30,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  homeStepperPlus: {
    backgroundColor: '#238B45',
  },

  homeStepperCount: {
    minWidth: 25,
    textAlign: 'center',
    color: '#16845C',
    fontSize: 13,
    fontWeight: '700',
  },

  homeProductImage: {
    width: '100%',
    height: '100%',
  },

  productPlaceholder: {
    fontSize: 34,
  },

  homeProductName: {
    marginTop: 9,
    fontSize: 14,
    fontWeight: '700',
    color: '#263238',
  },

  homeProductPrice: {
    flex: 1,
    marginTop: 0,
    marginRight: 8,
    fontSize: 13,
    fontWeight: '700',
    color: '#16845C',
  },

  homeLoader: {
    marginVertical: 28,
  },

  emptyHomeText: {
    color: '#777777',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 22,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },

  sidebar: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    elevation: 12,
    zIndex: 1,
  },

  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    marginBottom: 12,
  },

  sidebarTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#16845C',
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  closeText: {
    fontSize: 20,
    color: '#222222',
  },

  menuItem: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },

  menuItemText: {
    fontSize: 16,
    color: '#333333',
  },

  arrow: {
    fontSize: 25,
    color: '#16845C',
  },

  fixedBottom: {
    minHeight: 50,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 7,
    paddingHorizontal: 4,
    elevation: 8,
  },

  bottomItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },

  bottomLabel: {
    fontSize: 10,
    color: '#999999',
    marginTop: 3,
  },

  cartIcon: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cartBadge: {
    position: 'absolute',
    right: -7,
    top: -5,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#00875A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: 'bold',
  },
  accountBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },

  accountMenu: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 30,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },

  accountTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#16845C',
    marginBottom: 12,
  },

  accountItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  accountItemText: {
    fontSize: 16,
    color: '#333333',
  },

  accountClose: {
    marginTop: 18,
    backgroundColor: '#16845C',
    paddingVertical: 13,
    alignItems: 'center',
    borderRadius: 5,
  },

  accountCloseText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
 },
 subMenu: {
  backgroundColor: '#F8FBF9',
  paddingLeft: 15,
  paddingVertical: 4,
},

subMenuItem: {
  minHeight: 43,
  justifyContent: 'center',
  paddingHorizontal: 12,
  borderBottomWidth: 1,
  borderBottomColor: '#EEEEEE',
},

subMenuText: {
  fontSize: 14,
  color: '#555555',
},
});

export default Home;
