import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_ORDERS, INITIAL_PRODUCTS } from '../data/initialData';
import { CartItem, DeliveryZone, Order, OrderStatus, Product } from '../types';
import { getEffectivePrice } from '../utils/format';

const STORAGE_KEYS = {
  PRODUCTS: 'arostoo_mart_products_v1',
  ORDERS: 'arostoo_mart_orders_v1',
  CART: 'arostoo_mart_cart_v1',
  ADMIN_AUTH: 'arostoo_mart_admin_auth_v1',
};

export interface NewProductInput {
  title: string;
  category: Product['category'];
  price: number;
  discountPrice?: number;
  image: string;
  description: string;
  subtitle?: string;
  stock?: number;
}

export interface PlaceOrderInput {
  customerName: string;
  phone: string;
  address: string;
  deliveryZone: DeliveryZone;
  directItem?: { productId: string; quantity: number };
}

interface StoreContextValue {
  products: Product[];
  orders: Order[];
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isAdminAuthenticated: boolean;
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  placeOrder: (input: PlaceOrderInput) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  addProduct: (input: NewProductInput) => Product;
  deleteProduct: (productId: string) => void;
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readStorage<Product[] | null>(STORAGE_KEYS.PRODUCTS, null);
    if (stored && Array.isArray(stored) && stored.length > 0) {
      return stored;
    }
    writeStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const stored = readStorage<Order[] | null>(STORAGE_KEYS.ORDERS, null);
    if (stored && Array.isArray(stored)) {
      return stored;
    }
    writeStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    return INITIAL_ORDERS;
  });

  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.CART, [])
  );

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.ADMIN_AUTH, false)
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.PRODUCTS, products);
  }, [products]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ORDERS, orders);
  }, [orders]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.CART, cart);
  }, [cart]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ADMIN_AUTH, isAdminAuthenticated);
  }, [isAdminAuthenticated]);

  // Keep state synced across browser tabs in real time
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.PRODUCTS && event.newValue) {
        try {
          setProducts(JSON.parse(event.newValue));
        } catch {
          // ignore
        }
      } else if (event.key === STORAGE_KEYS.ORDERS && event.newValue) {
        try {
          setOrders(JSON.parse(event.newValue));
        } catch {
          // ignore
        }
      } else if (event.key === STORAGE_KEYS.CART && event.newValue) {
        try {
          setCart(JSON.parse(event.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addToCart = (productId: string, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { productId, quantity }];
    });
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return sum;
      return sum + getEffectivePrice(product) * item.quantity;
    }, 0);
  }, [cart, products]);

  const placeOrder = (input: PlaceOrderInput): Order | null => {
    const sourceItems = input.directItem ? [input.directItem] : cart;
    if (sourceItems.length === 0) return null;

    const resolvedItems = sourceItems
      .map((ci) => {
        const product = products.find((p) => p.id === ci.productId);
        if (!product) return null;
        return {
          productId: product.id,
          title: product.title,
          price: getEffectivePrice(product),
          quantity: ci.quantity,
          image: product.image,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (resolvedItems.length === 0) return null;

    const subtotal = resolvedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const deliveryCharge = input.deliveryZone === 'inside_dhaka' ? 60 : 120;
    const total = subtotal + deliveryCharge;

    // Generate sequential-looking Order ID
    const numericSuffix =
      1045 +
      orders.length +
      Math.floor(Math.random() * 90);
    const newOrder: Order = {
      id: `ARM-${numericSuffix}`,
      customerName: input.customerName.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      deliveryZone: input.deliveryZone,
      deliveryCharge,
      items: resolvedItems,
      subtotal,
      total,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    if (!input.directItem) {
      setCart([]);
    }
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );
  };

  const addProduct = (input: NewProductInput): Product => {
    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      title: input.title.trim(),
      category: input.category,
      price: Number(input.price),
      discountPrice:
        input.discountPrice && input.discountPrice > 0 && input.discountPrice < input.price
          ? Number(input.discountPrice)
          : undefined,
      image: input.image.trim(),
      description: input.description.trim(),
      subtitle: input.subtitle?.trim() || `${input.category} · In Stock`,
      stock: input.stock ?? 25,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    return newProduct;
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const loginAdmin = (password: string): boolean => {
    if (password === 'admin123') {
      setIsAdminAuthenticated(true);
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
    setIsAdminAuthenticated(false);
  };

  const value: StoreContextValue = {
    products,
    orders,
    cart,
    cartCount,
    cartSubtotal,
    isAdminAuthenticated,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    updateOrderStatus,
    addProduct,
    deleteProduct,
    loginAdmin,
    logoutAdmin,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
