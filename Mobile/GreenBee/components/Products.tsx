import { CustomAlertHost, Alert } from './CustomAlert';
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native';

import MaterialIcons from '@react-native-vector-icons/material-icons';
import { Product, useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { fetchProducts } from './services/ProductService';

type ApiProduct = {
  id: number;
  name: string;
  price: string | number;
  image_path: string | null;
  description?: string;
  stock?: number;
  pricing_type?: string;
  category?: string;
  category_name?: string;
  category_id?: number | string | null;
  categoryId?: number | string | null;
  images?: Array<string | { image_path?: string; url?: string }>;
  [key: string]: any;
};

type ProductsProps = {
  categoryId?: number | string | null;
  categoryName?: string | null;
  onBack?: () => void;
  onProductPress?: (product: Product) => void;
};

const Products: React.FC<ProductsProps> = ({
  categoryId,
  categoryName,
  onBack,
  onProductPress,
}) => {
  const { addToCart, decreaseQuantity, cartItems, cartCount } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [selectedSize, setSelectedSize] = useState('Medium');
  const [quantity, setQuantity] = useState(1);

  // Load products through the shared ProductService.
  // This keeps the deployed API URL and image URL handling centralized.
  const loadProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await fetchProducts();
      setProducts(data || []);
    } catch (err) {
      console.error('Unable to load products:', err);
      setError('Unable to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Support both category ID filtering and the older category-name filtering.
  const filteredProducts = useMemo(() => {
  return products.filter(product => {
    const item = product as any;

    if (categoryId !== undefined && categoryId !== null) {
      const productCategoryId =
        item.categoryId ?? item.category_id;

      return String(productCategoryId) === String(categoryId);
    }

    if (categoryName) {
      const productCategoryName =
        item.category_name ?? item.category ?? '';

      return (
        String(productCategoryName).toLowerCase() ===
        categoryName.toLowerCase()
      );
    }

    return true;
  });
}, [products, categoryId, categoryName]);

  // Check whether product is Banana
  const isBanana = (product: Product) =>
    product.name.toLowerCase().includes('banana');

  // Add product to cart
  const handleAddToCart = (product: Product) => {
    const stock = Number((product as any).stock);
    if ((product as any).stock !== undefined && stock <= 0) {
      Alert.alert('Out of Stock', `${product.name} is currently unavailable.`);
      return;
    }

    if (isBanana(product)) {
      setSelectedProduct(product);
      setSelectedSize('Medium');
      setQuantity(1);
      return;
    }

    addToCart(product);

    Alert.alert(
      'Added to Cart',
      `${product.name} added successfully!`,
    );
  };

  // Add Banana with selected size and quantity
  const handleBananaAddToCart = () => {
    if (!selectedProduct) return;

    const stock = Number((selectedProduct as any).stock);
    if ((selectedProduct as any).stock !== undefined && quantity > stock) {
      Alert.alert(
        'Insufficient Stock',
        `Only ${stock} ${selectedProduct.name} available.`,
      );
      return;
    }

    for (let i = 0; i < quantity; i++) {
      addToCart(selectedProduct, selectedSize);
    }

    Alert.alert(
      'Added to Cart',
      `${quantity} ${selectedProduct.name} added successfully!`,
    );

    setSelectedProduct(null);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <CustomAlertHost />
      {/* Heading */}
      <View style={styles.headingContainer}>
        {onBack && <TouchableOpacity onPress={onBack} style={styles.backButton}><Text style={styles.backButtonText}>‹  Back</Text></TouchableOpacity>}
        <Text style={styles.heading}>{categoryName ? categoryName.toUpperCase() : 'OUR PRODUCTS'}</Text>

        <Text style={styles.subheading}>
          Freshness delivered to your doorstep
        </Text>
      </View>

      {/* Cart Information */}
      <View style={styles.cartInfo}>
        <Text style={styles.cartText}>
          Cart Items: {cartCount}
        </Text>
      </View>

      {/* Loading */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#238B45" />

          <Text style={styles.loadingText}>
            Loading products...
          </Text>
        </View>
      )}

      {/* Error */}
      {!loading && error !== '' && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadProducts}
          >
            <Text style={styles.addButtonText}>RETRY</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Product Grid */}
      {!loading && !error && (
        <View style={styles.productGrid}>
          {filteredProducts.map(product => (
              <View style={styles.productCard} key={product.id}>
                {/* Product image */}
                <TouchableOpacity
                  style={styles.productImageWrap}
                  activeOpacity={0.9}
                  onPress={() =>
                    onProductPress?.(product as ApiProduct & Product)
                  }
                >
                  <Image
                    source={product.image}
                    style={styles.productImage}
                    resizeMode="contain"
                  />
                </TouchableOpacity>

                {/* Wishlist heart */}
                <TouchableOpacity
                  style={styles.heartButton}
                  onPress={() => toggleWishlist(product)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isWishlisted(product.id)
                      ? `Remove ${product.name} from wishlist`
                      : `Add ${product.name} to wishlist`
                  }
                >
                  <MaterialIcons
                    name={isWishlisted(product.id) ? 'favorite' : 'favorite-border'}
                    size={19}
                    color={isWishlisted(product.id) ? '#E53935' : '#777777'}
                  />
                </TouchableOpacity>

                <Text style={styles.productName} numberOfLines={1}>
                  {product.name}
                </Text>

                <View style={styles.productBottomRow}>
                  <Text style={styles.productPrice} numberOfLines={1}>
                    ₹{product.price.toFixed(2)}
                  </Text>

                  {(() => {
                    const matchingCartItems = cartItems.filter(item => item.id === product.id);
                    const itemQuantity = matchingCartItems.reduce((sum, item) => sum + item.quantity, 0);
                    const quantityItem = matchingCartItems[0];

                    if (itemQuantity > 0 && quantityItem) {
                      return (
                        <View style={styles.quantityStepper}>
                          <TouchableOpacity
                            style={styles.stepperButton}
                            onPress={() => decreaseQuantity(product.id, quantityItem.size)}
                            activeOpacity={0.7}
                            accessibilityLabel={`Decrease ${product.name} quantity`}
                          >
                            <MaterialIcons name="remove" size={17} color="#238B45" />
                          </TouchableOpacity>
                          <Text style={styles.stepperCount}>{itemQuantity}</Text>
                          <TouchableOpacity
                            style={[styles.stepperButton, styles.stepperPlusButton]}
                            onPress={() => {
                              const stock = Number((product as any).stock);
                              if ((product as any).stock !== undefined && itemQuantity >= stock) {
                                Alert.alert('Stock Limit', `Only ${stock} ${product.name} available.`);
                                return;
                              }
                              addToCart(product, quantityItem.size);
                            }}
                            activeOpacity={0.7}
                            accessibilityLabel={`Increase ${product.name} quantity`}
                          >
                            <MaterialIcons name="add" size={17} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      );
                    }

                    return (
                      <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => handleAddToCart(product)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={`Add ${product.name} to cart`}
                      >
                        <MaterialIcons name="add" size={21} color="#FFFFFF" />
                      </TouchableOpacity>
                    );
                  })()}
                </View>
              </View>
            ))}

          {filteredProducts.length === 0 && (
            <Text style={styles.emptyText}>No products available.</Text>
          )}
        </View>
      )}

      {/* Banana Size and Quantity Modal */}
      <Modal
        visible={selectedProduct !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedProduct(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Select Banana Options
            </Text>

            {/* Size Selection */}
            <Text style={styles.modalLabel}>
              Choose Size
            </Text>

            <View style={styles.sizeContainer}>
              {['Small', 'Medium', 'Large'].map(size => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.sizeButton,
                    selectedSize === size &&
                      styles.selectedSizeButton,
                  ]}
                  onPress={() => setSelectedSize(size)}
                >
                  <Text
                    style={[
                      styles.sizeText,
                      selectedSize === size &&
                        styles.selectedSizeText,
                    ]}
                  >
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Quantity Selection */}
            <Text style={styles.modalLabel}>
              Quantity
            </Text>

            <View style={styles.quantityContainer}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() =>
                  setQuantity(Math.max(1, quantity - 1))
                }
              >
                <Text style={styles.quantityButtonText}>
                  −
                </Text>
              </TouchableOpacity>

              <Text style={styles.quantityText}>
                {quantity}
              </Text>

              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(quantity + 1)}
              >
                <Text style={styles.quantityButtonText}>
                  +
                </Text>
              </TouchableOpacity>
            </View>

            {/* Add Banana */}
            <TouchableOpacity
              style={styles.modalAddButton}
              onPress={handleBananaAddToCart}
            >
              <Text style={styles.addButtonText}>
                ADD TO CART
              </Text>
            </TouchableOpacity>

            {/* Cancel */}
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setSelectedProduct(null)}
            >
              <Text style={styles.cancelText}>
                CANCEL
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    padding: 15,
    paddingBottom: 30,
  },

  backButton: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 4 },
  backButtonText: { color: '#238B45', fontSize: 14, fontWeight: '700' },

  headingContainer: {
    alignItems: 'center',
    marginVertical: 15,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#238B45',
  },

  subheading: {
    fontSize: 13,
    color: '#777',
    marginTop: 5,
  },

  cartInfo: {
    alignItems: 'flex-end',
    marginBottom: 15,
  },

  cartText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#238B45',
  },

  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  productCard: {
    width: '32%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 9,
    paddingBottom: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#EEF1EE',
    position: 'relative',
    elevation: 2,
  },

  productImageWrap: {
    width: '100%',
    height: 115,
    backgroundColor: '#F8FAF8',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  heartButton: {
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

  productImage: {
    width: '100%',
    height: '100%',
  },

  productName: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 9,
    color: '#263238',
  },

  productBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    minHeight: 32,
  },

  productPrice: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#238B45',
    marginTop: 0,
    marginRight: 8,
  },

  addButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#238B45',
    alignItems: 'center',
    justifyContent: 'center',
  },

  quantityStepper: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#238B45',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },

  stepperButton: {
    width: 30,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  stepperPlusButton: {
    backgroundColor: '#238B45',
  },

  stepperCount: {
    minWidth: 25,
    textAlign: 'center',
    color: '#238B45',
    fontSize: 13,
    fontWeight: '700',
  },

  addButtonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },

  loadingContainer: {
    padding: 30,
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 10,
    color: '#777',
  },

  errorContainer: {
    padding: 20,
    alignItems: 'center',
  },

  errorText: {
    color: 'red',
    marginBottom: 10,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: '#238B45',
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 25,
  },

  emptyText: {
    width: '100%',
    textAlign: 'center',
    color: '#777',
    padding: 20,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContent: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 22,
    alignItems: 'center',
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#238B45',
    marginBottom: 20,
  },

  modalLabel: {
    fontSize: 15,
    fontWeight: '600',
    alignSelf: 'flex-start',
    marginBottom: 10,
  },

  sizeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },

  sizeButton: {
    borderWidth: 1,
    borderColor: '#238B45',
    borderRadius: 7,
    padding: 10,
    minWidth: 75,
    alignItems: 'center',
  },

  selectedSizeButton: {
    backgroundColor: '#238B45',
  },

  sizeText: {
    color: '#238B45',
    fontWeight: '600',
  },

  selectedSizeText: {
    color: '#fff',
  },

  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  quantityButton: {
    backgroundColor: '#238B45',
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quantityButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },

  quantityText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 25,
  },

  modalAddButton: {
    backgroundColor: '#238B45',
    padding: 14,
    borderRadius: 7,
    width: '100%',
    alignItems: 'center',
  },

  cancelButton: {
    marginTop: 15,
    padding: 10,
  },

  cancelText: {
    color: '#777',
    fontWeight: 'bold',
  },
});

export default Products;
