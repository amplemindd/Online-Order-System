
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { ImageSourcePropType } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAuth } from './AuthContext';

const API_BASE = 'https://online-order-system-1.onrender.com/api';
const IMAGE_BASE = 'https://online-order-system-1.onrender.com';
const TOKEN_KEY = 'greenbee_auth_token';

export type Product = {
  id: number;
  name: string;
  price: number;
  image: ImageSourcePropType;
};

export type CartItem = Product & {
  quantity: number;
  size?: string;
  cartItemId?: number;
};

type CartContextType = {
  cartItems: CartItem[];
  addToCart: (product: Product, size?: string) => Promise<void>;
  increaseQuantity: (id: number, size?: string) => Promise<void>;
  decreaseQuantity: (id: number, size?: string) => Promise<void>;
  removeFromCart: (id: number, size?: string) => Promise<void>;
  cartCount: number;
  cartTotal: number;
  clearCart: () => Promise<void>;
  isCartLoading: boolean;
};

type ApiCartItem = {
  cart_item_id: number;
  product_id: number;
  name: string;
  price: number | string;
  image_path?: string | null;
  quantity: number;
  size?: string | null;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isCheckingAuth } = useAuth();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartLoading, setIsCartLoading] = useState(false);

  // Get the current logged-in user's token.
  const getToken = async () => {
    return await AsyncStorage.getItem(TOKEN_KEY);
  };

  // Common authenticated API request.
  const cartRequest = async (
    endpoint: string,
    method: string = 'GET',
    body?: object,
  ) => {
    const token = await getToken();

    if (!token) {
      throw new Error('Please log in to access your cart.');
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Cart request failed.');
    }

    return data;
  };

  // Convert backend cart response into the existing app format.
  const mapCartItem = (item: ApiCartItem): CartItem => {
    const imagePath = item.image_path || '';

    const imageUrl = imagePath
      ? imagePath.startsWith('http')
        ? imagePath
        : `${IMAGE_BASE}/${imagePath.replace(/^\/+/, '')}`
      : '';

    return {
      id: Number(item.product_id),
      name: item.name,
      price: Number(item.price),
      image: imageUrl ? { uri: imageUrl } : { uri: '' },
      quantity: Number(item.quantity),
      size: item.size || undefined,
      cartItemId: Number(item.cart_item_id),
    };
  };

  // Fetch only the logged-in user's cart.
  const fetchCart = useCallback(async () => {
    if (!user?.id) {
      setCartItems([]);
      return;
    }

    try {
      setIsCartLoading(true);

      const data = await cartRequest('/cart');

      if (data.success) {
        const items = (data.items || []).map(mapCartItem);
        setCartItems(items);
      }
    } catch (error) {
      console.error('Load cart error:', error);
      setCartItems([]);
    } finally {
      setIsCartLoading(false);
    }
  }, [user?.id]);

  // Load cart after login and whenever the account changes.
  useEffect(() => {
    let isActive = true;

    const loadUserCart = async () => {
      if (isCheckingAuth) return;

      if (!user?.id) {
        setCartItems([]);
        setIsCartLoading(false);
        return;
      }

      try {
        setIsCartLoading(true);

        const data = await cartRequest('/cart');

        if (isActive && data.success) {
          setCartItems((data.items || []).map(mapCartItem));
        }
      } catch (error) {
        console.error('Load user cart error:', error);

        if (isActive) {
          setCartItems([]);
        }
      } finally {
        if (isActive) {
          setIsCartLoading(false);
        }
      }
    };

    loadUserCart();

    return () => {
      isActive = false;
    };
  }, [user?.id, isCheckingAuth]);

  // Add product to the logged-in user's database cart.
  const addToCart = async (product: Product, size?: string) => {
    if (!user?.id) {
      throw new Error('Please log in before adding products to your cart.');
    }

    await cartRequest('/cart', 'POST', {
      product_id: product.id,
      quantity: 1,
      size: size || '',
    });

    await fetchCart();
  };

  // Increase quantity.
  const increaseQuantity = async (id: number, size?: string) => {
    const item = cartItems.find(
      item => item.id === id && (item.size || '') === (size || ''),
    );

    if (!item?.cartItemId) return;

    await cartRequest(`/cart/${item.cartItemId}`, 'PUT', {
      quantity: item.quantity + 1,
    });

    await fetchCart();
  };

  // Decrease quantity.
  const decreaseQuantity = async (id: number, size?: string) => {
    const item = cartItems.find(
      item => item.id === id && (item.size || '') === (size || ''),
    );

    if (!item?.cartItemId) return;

    if (item.quantity <= 1) {
      await cartRequest(`/cart/${item.cartItemId}`, 'DELETE');
    } else {
      await cartRequest(`/cart/${item.cartItemId}`, 'PUT', {
        quantity: item.quantity - 1,
      });
    }

    await fetchCart();
  };

  // Remove a product from the logged-in user's cart.
  const removeFromCart = async (id: number, size?: string) => {
    const item = cartItems.find(
      item => item.id === id && (item.size || '') === (size || ''),
    );

    if (!item?.cartItemId) return;

    await cartRequest(`/cart/${item.cartItemId}`, 'DELETE');

    await fetchCart();
  };

  // Clear only the current user's cart.
  const clearCart = async () => {
    if (!user?.id) {
      setCartItems([]);
      return;
    }

    await cartRequest('/cart', 'DELETE');
    setCartItems([]);
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const cartTotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        cartCount,
        cartTotal,
        clearCart,
        isCartLoading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used inside CartProvider');
  }

  return context;
};
