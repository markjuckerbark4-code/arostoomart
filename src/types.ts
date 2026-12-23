export type ProductBadge =
  | 'Flash Sale'
  | 'Mall Verified'
  | 'Free Delivery'
  | 'Best Selling'
  | 'New Arrival'
  | 'Offer';

export type CourierPartner = '' | 'Steadfast' | 'Pathao' | 'RedX' | 'Sundarban';

export type DeliveryZone = 'inside_dhaka' | 'outside_dhaka';

export type PaymentMethod = 'cod' | 'bkash_nagad';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  title: string;
  titleBn: string;
  brand: string;
  category: string;
  price: number;
  discountPrice?: number;
  unit: string;
  image: string;
  images: string[];
  variants: string[];
  subtitle?: string;
  description: string;
  origin?: string;
  storageInfo?: string;
  specs: ProductSpec[];
  tags: string[];
  rating: number;
  reviewCount: number;
  stock: number;
  lowStockThreshold: number;
  badges: ProductBadge[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  image: string;
  order: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
  variant?: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  titleBn?: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
  sku?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  discountAmount?: number;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  courier: CourierPartner;
  trackingId: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderTrackingRecord {
  orderNumber: string;
  status: OrderStatus;
  courier: CourierPartner;
  trackingId: string;
  deliveryZone: DeliveryZone;
  itemCount: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  description: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  storeNameBn: string;
  tagline: string;
  hotline: string;
  whatsapp: string;
  email: string;
  address: string;
  announcementEnabled: boolean;
  announcementText: string;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  insideDhakaEta: string;
  outsideDhakaEta: string;
  freeDeliveryThreshold: number;
  aboutUs: string;
  smsEnabled: boolean;
  smsSenderId: string;
  updatedAt: string;
}

export interface SmsLog {
  id: string;
  phone: string;
  orderNumber?: string;
  message: string;
  status: 'sent' | 'simulated' | 'failed';
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  category: string;
  image: string;
  accentNote: string;
}

export interface CustomerProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  photoURL?: string;
  isGoogle: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}
