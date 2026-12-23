import { Product, StockStatus, StoreSettings, DeliveryZone } from '../types';

export function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

export function getEffectivePrice(product: Pick<Product, 'price' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice === 'number' &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return product.discountPrice;
  }
  return product.price;
}

export function getDiscountPercent(product: Pick<Product, 'price' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice === 'number' &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return Math.round(((product.price - product.discountPrice) / product.price) * 100);
  }
  return 0;
}

export function getStockStatus(product: Pick<Product, 'stock' | 'lowStockThreshold'>): StockStatus {
  if (product.stock <= 0) return 'out_of_stock';
  if (product.stock <= (product.lowStockThreshold ?? 8)) return 'low_stock';
  return 'in_stock';
}

export function calculateDeliveryCharge(
  subtotal: number,
  zone: DeliveryZone,
  settings: StoreSettings
): number {
  if (settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold) {
    return 0;
  }
  return zone === 'inside_dhaka'
    ? settings.insideDhakaCharge
    : settings.outsideDhakaCharge;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatFullDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateTrackingId(courier: string): string {
  const prefixMap: Record<string, string> = {
    Steadfast: 'STF',
    Pathao: 'PTH',
    RedX: 'RDX',
    Sundarban: 'SND',
  };
  const prefix = prefixMap[courier] || 'TRK';
  const rand = Math.floor(100000 + Math.random() * 899999);
  return `${prefix}-${rand}`;
}
