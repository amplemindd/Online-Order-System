
import { Product } from '../../context/CartContext';

const API_BASE_URL =
  'https://online-order-system-1.onrender.com/api';

const IMAGE_BASE_URL =
  'https://online-order-system-1.onrender.com';

interface BackendProduct {
  id: number;
  category_id: number | null;
  name: string;
  price: string | number;
  image_path: string | null;
  description: string | null;
  stock: number;
  pricing_type: string;
  image_url?: string | null;
image_2?: string | null;
image_3?: string | null;
}

interface ProductsResponse {
  success: boolean;
  count: number;
  products: BackendProduct[];
}

export const fetchProducts = async (): Promise<Product[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/products`);

    if (!response.ok) {
      throw new Error(
        `Server error: ${response.status}`
      );
    }

    const data: ProductsResponse = await response.json();

    if (!data.success || !Array.isArray(data.products)) {
      throw new Error('Invalid products response from server.');
    }

    return data.products.map(item => {
      const imagePath = item.image_path?.trim() || '';

      const imageUrl = imagePath
        ? /^https?:\/\//i.test(imagePath)
          ? imagePath
          : `${IMAGE_BASE_URL}/${imagePath.replace(/^\/+/, '')}`
        : '';

      return {
  ...item,
  id: Number(item.id),
  name: item.name,
  price: Number(item.price),
  image: imageUrl
    ? { uri: imageUrl }
    : require('../../assets/images/apples-p.jpg'),
  categoryId: item.category_id,
  description: item.description,
  stock: Number(item.stock),
  pricingType: item.pricing_type,
};
    });
  } catch (error) {
    console.error('Product fetching failed:', error);
    throw error;
  }
};
