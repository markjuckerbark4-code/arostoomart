export type ProductCategory =
  | 'Winter Fashion'
  | 'Dates & Nuts'
  | 'Electronics'
  | 'Combo Offers';

export type CategoryFilter = 'All' | ProductCategory;

export interface Product {
  id: string;
  title: string;
  category: ProductCategory;
  price: number;
  discountPrice?: number;
  image: string;
  description: string;
  subtitle?: string;
  stock: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type DeliveryZone = 'inside_dhaka' | 'outside_dhaka';

export type OrderStatus = 'Pending' | 'Processing' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  category: ProductCategory;
  image: string;
  accentNote: string;
}
