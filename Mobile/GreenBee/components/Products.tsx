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
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';

import MaterialIcons from '@react-native-vector-icons/material-icons';
import { Product, useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

const API_BASE_URL = 'https://online-order-system-1.onrender.com';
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
  
  images?: Array<string | { image_path?: string; url?: string }>;
  [key: string]: any;
};

type ProductsProps = {
  categoryName?: string | null;
  onBack?: () => void;
  onProductPress?: (product: ApiProduct & Product) => void;
};

const Products: React.FC<ProductsProps> = ({ categoryName, onBack, onProductPress }) => {
  const { addToCart, increaseQuantity, decreaseQuantity, cartItems, cartCount } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [selectedSize, setSelectedSize] = useState('Medium');

  // Product filtering and sorting
  const [activeCategory, setActiveCategory] = useState<string>(
    categoryName || 'All'
  );
  const [filterVisible, setFilterVisible] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedWeight, setSelectedWeight] = useState('All');
  const [sortBy, setSortBy] = useState('Recommended');

  useEffect(() => {
    setActiveCategory(categoryName || 'All');
  }, [categoryName]);

  // Load products through the shared ProductService
  const loadProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await fetchProductsFromService();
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

  const getProductCategory = (product: Product) =>
    String(
      (product as any).category_name ||
      (product as any).category ||
      ''
    ).trim();

  const getProductWeight = (product: Product) => {
    const value =
      (product as any).weight ??
      (product as any).net_weight ??
      (product as any).quantity_label ??
      (product as any).unit ??
      (product as any).size ??
      '';

    return String(value).trim();
  };

  // Category ID and category name filtering
  const scopedProducts = useMemo(() => {
    return products.filter(product => {
      const item = product as any;

      if (categoryId !== undefined && categoryId !== null) {
        const productCategoryId =
          item.categoryId ?? item.category_id;

        return String(productCategoryId) === String(categoryId);
      }

      if (categoryName) {
        return (
          getProductCategory(product).toLowerCase() ===
          categoryName.trim().toLowerCase()
        );
      }

      return true;
    });
  }, [products, categoryId, categoryName]);

  const categoryOptions = categoryName
    ? [categoryName]
    : [
        'All',
        ...Array.from(
          new Set(products.map(getProductCategory).filter(Boolean))
        ),
      ];

  const weightOptions = [
    'All',
    ...Array.from(
      new Set(scopedProducts.map(getProductWeight).filter(Boolean))
    ),
  ];

  // Price, weight and category filters
  const filteredProducts = useMemo(() => {
    return scopedProducts.filter(product => {
      const categoryMatches =
        categoryName || categoryId !== undefined && categoryId !== null
          ? true
          : activeCategory === 'All' ||
            getProductCategory(product).toLowerCase() ===
              activeCategory.toLowerCase();

      const price = Number(product.price || 0);

      const minMatches =
        minPrice.trim() === '' || price >= Number(minPrice);

      const maxMatches =
        maxPrice.trim() === '' || price <= Number(maxPrice);

      const productWeight = getProductWeight(product);

      const weightMatches =
        selectedWeight === 'All' ||
        productWeight.toLowerCase() === selectedWeight.toLowerCase();

      return (
        categoryMatches &&
        minMatches &&
        maxMatches &&
        weightMatches
      );
    });
  }, [
    scopedProducts,
    categoryName,
    categoryId,
    activeCategory,
    minPrice,
    maxPrice,
    selectedWeight,
  ]);

  // Sorting
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      if (sortBy === 'Price: Low to High') {
        return Number(a.price) - Number(b.price);
      }

      if (sortBy === 'Price: High to Low') {
        return Number(b.price) - Number(a.price);
      }

      return 0;
    });
  }, [filteredProducts, sortBy]);

  // Clear all filters
  const clearFilters = () => {
    setActiveCategory(categoryName || 'All');
    setMinPrice('');
    setMaxPrice('');
    setSelectedWeight('All');
    setSortBy('Recommended');
  };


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

      {/* Category shortcuts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryFilterRow}
      >
        {categoryOptions.map(category => (
          <TouchableOpacity
            key={category}
            onPress={() => setActiveCategory(category)}
            style={[
              styles.categoryFilterChip,
              activeCategory === category && styles.categoryFilterChipActive,
            ]}
          >
            <Text style={[
              styles.categoryFilterText,
              activeCategory === category && styles.categoryFilterTextActive,
            ]}>
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Filter and result count */}
      <View style={styles.filterToolbar}>
        <Text style={styles.resultCount}>{filteredProducts.length} products</Text>
        <TouchableOpacity
          style={styles.openFilterButton}
          onPress={() => setFilterVisible(true)}
          activeOpacity={0.8}
        >
          <MaterialIcons name="tune" size={18} color="#238B45" />
          <Text style={styles.openFilterText}>Filters</Text>
          {(minPrice !== '' || maxPrice !== '' || selectedWeight !== 'All' || sortBy !== 'Recommended') && (
            <View style={styles.filterDot} />
          )}
        </TouchableOpacity>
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
          {sortedProducts.map(product => (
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

      {/* Product Filters Modal */}
      <Modal
        visible={filterVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterVisible(false)}
      >
        <View style={styles.filterOverlay}>
          <View style={styles.filterModal}>
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Filter Products</Text>
              <TouchableOpacity onPress={() => setFilterVisible(false)} style={styles.filterCloseButton}>
                <MaterialIcons name="close" size={23} color="#263238" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterSectionTitle}>Price Range (₹)</Text>
            <View style={styles.priceInputsRow}>
              <TextInput
                value={minPrice}
                onChangeText={setMinPrice}
                keyboardType="numeric"
                placeholder="Min price"
                placeholderTextColor="#9AA49E"
                style={styles.priceInput}
              />
              <Text style={styles.priceRangeDash}>—</Text>
              <TextInput
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="numeric"
                placeholder="Max price"
                placeholderTextColor="#9AA49E"
                style={styles.priceInput}
              />
            </View>

            <Text style={styles.filterSectionTitle}>Weight / Pack Size</Text>
            <View style={styles.weightOptionsWrap}>
              {weightOptions.map(weight => (
                <TouchableOpacity
                  key={weight}
                  onPress={() => setSelectedWeight(weight)}
                  style={[
                    styles.weightChip,
                    selectedWeight === weight && styles.weightChipActive,
                  ]}
                >
                  <Text style={[
                    styles.weightChipText,
                    selectedWeight === weight && styles.weightChipTextActive,
                  ]}>{weight}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterSectionTitle}>Sort By</Text>
            <View style={styles.weightOptionsWrap}>
              {['Recommended', 'Price: Low to High', 'Price: High to Low'].map(option => (
                <TouchableOpacity
                  key={option}
                  onPress={() => setSortBy(option)}
                  style={[
                    styles.weightChip,
                    sortBy === option && styles.weightChipActive,
                  ]}
                >
                  <Text style={[
                    styles.weightChipText,
                    sortBy === option && styles.weightChipTextActive,
                  ]}>{option}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.filterActionRow}>
              <TouchableOpacity
                style={styles.clearFilterButton}
                onPress={clearFilters}
              >
                <Text style={styles.clearFilterText}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyFilterButton}
                onPress={() => setFilterVisible(false)}
              >
                <Text style={styles.applyFilterText}>Show {filteredProducts.length} products</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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

  categoryFilterRow: {
    paddingVertical: 5,
    paddingBottom: 13,
    gap: 8,
  },
  categoryFilterChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    backgroundColor: '#F1F5F2',
    borderWidth: 1,
    borderColor: '#E3EBE5',
  },
  categoryFilterChipActive: {
    backgroundColor: '#238B45',
    borderColor: '#238B45',
  },
  categoryFilterText: {
    color: '#526158',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryFilterTextActive: {
    color: '#FFFFFF',
  },
  filterToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  resultCount: {
    color: '#748078',
    fontSize: 12,
    fontWeight: '600',
  },
  openFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#B9D8C3',
    backgroundColor: '#F4FAF6',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
  },
  openFilterText: {
    color: '#238B45',
    fontSize: 13,
    fontWeight: '700',
  },
  filterDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E08A24',
  },
  filterOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
  },
  filterModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 30,
  },
  filterModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  filterModalTitle: {
    color: '#263238',
    fontSize: 19,
    fontWeight: '800',
  },
  filterCloseButton: {
    padding: 5,
  },
  filterSectionTitle: {
    color: '#263238',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 11,
    marginTop: 4,
  },
  priceInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#DCE5DE',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: '#263238',
    fontSize: 14,
  },
  priceRangeDash: {
    marginHorizontal: 10,
    color: '#8B968F',
  },
  weightOptionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 25,
  },
  weightChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DCE5DE',
    backgroundColor: '#FFFFFF',
  },
  weightChipActive: {
    backgroundColor: '#E8F5EC',
    borderColor: '#238B45',
  },
  weightChipText: {
    color: '#59665E',
    fontSize: 12,
    fontWeight: '600',
  },
  weightChipTextActive: {
    color: '#238B45',
  },
  filterActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearFilterButton: {
    paddingHorizontal: 17,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C8D8CD',
  },
  clearFilterText: {
    color: '#238B45',
    fontSize: 13,
    fontWeight: '700',
  },
  applyFilterButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#238B45',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 10,
  },
  applyFilterText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
  width: '31.5%', // 3 products in one row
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
