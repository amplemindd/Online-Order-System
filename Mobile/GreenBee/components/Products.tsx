import React, { useEffect, useState } from 'react';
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
} from 'react-native';

import MaterialIcons from '@react-native-vector-icons/material-icons';
import { Product, useCart } from '../context/CartContext';

const API_BASE_URL = 'https://online-order-system-1.onrender.com';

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
  images?: Array<string | { image_path?: string; url?: string }>;
  [key: string]: any;
};

type ProductsProps = {
  categoryName?: string | null;
  onBack?: () => void;
  onProductPress?: (product: ApiProduct & Product) => void;
};

const Products: React.FC<ProductsProps> = ({ categoryName, onBack, onProductPress }) => {
  const { addToCart, cartCount } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
const filteredProducts = categoryId
  ? products.filter(
      product =>
        String(product.categoryId) === String(categoryId),
    )
  : products;

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      console.error('Unable to load products:', err);
      setError('Unable to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: Product) => {
    if (product.stock !== undefined && product.stock <= 0) {
      Alert.alert('Out of Stock', `${product.name} is currently unavailable.`);
      return;
    }

    addToCart(product);

    Alert.alert(
      'Added to Cart',
      `${product.name} added successfully!`,
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Heading */}
      <View style={styles.headingContainer}>
        <Text style={styles.heading}>OUR PRODUCTS</Text>
        <Text style={styles.subheading}>
          Freshness delivered to your doorstep
        </Text>
      </View>

      <View style={styles.cartInfo}>
        <Text style={styles.cartText}>
          Cart Items: {cartCount}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#238B45" />
      ) : error ? (
        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <Text style={{ color: '#E53935', marginBottom: 12 }}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.addButton}
            onPress={loadProducts}
          >
            <Text style={styles.addButtonText}>TRY AGAIN</Text>
          </TouchableOpacity>
        </View>
      ) : filteredProducts.length === 0 ? (
        <Text style={{ textAlign: 'center', color: '#777' }}>
          No products available.
        </Text>
      ) : (
        <View style={styles.productGrid}>
          {products.filter(product => !categoryName || String((product as any).category_name || (product as any).category || '').toLowerCase() === categoryName.toLowerCase()).map(product => {
            return (
              <TouchableOpacity
                style={styles.productCard}
                key={product.id}
                activeOpacity={0.88}
                onPress={() => onProductPress?.(product as ApiProduct & Product)}
              >

                {/* Product Image */}
                <Image
                  source={product.image}
                  style={styles.productImage}
                  resizeMode="cover"
                />

                {/* Product Name */}
                <Text style={styles.productName}>
                  {product.name}
                </Text>
                </TouchableOpacity>


                {/* Product Price */}
                <Text style={styles.productPrice}>
                  ₹{product.price.toFixed(2)}
                </Text>

                {/* Add to Cart */}
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => handleAddToCart(product)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addButtonText}>
                    {isBanana(product)
                      ? 'SELECT OPTIONS'
                      : 'ADD TO CART'}
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}

          {products.length === 0 && (
            <Text style={styles.emptyText}>
              No products available.
            </Text>
          )}
        </View>
      )}
    </ScrollView>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    padding: 15,
    paddingBottom: 30,
  },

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

productPressArea: {
  width: '100%',
  alignItems: 'center',
},

  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  productCard: {
    width: '48%',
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
