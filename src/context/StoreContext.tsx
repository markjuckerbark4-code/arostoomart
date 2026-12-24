import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  DEFAULT_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SMS_LOGS,
} from '../data/initialData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import {
  CartItem,
  Category,
  Coupon,
  CourierPartner,
  CustomerProfile,
  DeliveryZone,
  Order,
  OrderStatus,
  OrderTrackingRecord,
  PaymentMethod,
  Product,
  SmsLog,
  StoreSettings,
  ToastMessage,
} from '../types';
import { calculateDeliveryCharge, getEffectivePrice } from '../utils/format';
import { generateSalt, hashPasswordWithSalt, sanitizeSlug } from '../utils/security';

const STORAGE_KEYS = {
  PRODUCTS: 'arostoo_mart_products_v2',
  CATEGORIES: 'arostoo_mart_categories_v2',
  ORDERS: 'arostoo_mart_orders_v2',
  COUPONS: 'arostoo_mart_coupons_v2',
  SETTINGS: 'arostoo_mart_settings_v2',
  SMS_LOGS: 'arostoo_mart_sms_logs_v2',
  CART: 'arostoo_mart_cart_v2',
  WISHLIST: 'arostoo_mart_wishlist_v2',
  ADMIN_SEC: 'arostoo_mart_admin_sec_v2',
  CUSTOMER_LOCAL: 'arostoo_mart_customer_local_v2',
};

const ADMIN_OWNER_EMAIL = 'markjuckerbark4@gmail.com';
const SYNC_CHANNEL_NAME = 'arostoo_mart_sync_v2';

// Pre-configured salted SHA-256 hash of the store's admin lock password (never stored in plaintext)
const DEFAULT_ADMIN_SECURITY: AdminSecurityRecord = {
  salt: 'arostoo_mart_admin_salt_2026',
  passwordHash: '856bf253b772073cbfa654ec986a9d869e719f41ff1785271103365dbc402679',
  updatedAt: '2026-12-24T00:00:00.000Z',
};

interface AdminSecurityRecord {
  passwordHash: string;
  salt: string;
  updatedAt: string;
}

export interface PlaceOrderInput {
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  directItem?: { productId: string; quantity: number; variant?: string };
}

interface BackupPayload {
  version: number;
  exportedAt: string;
  products: Product[];
  categories: Category[];
  orders: Order[];
  coupons: Coupon[];
  settings: StoreSettings;
  smsLogs: SmsLog[];
}

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  orders: Order[];
  coupons: Coupon[];
  settings: StoreSettings;
  smsLogs: SmsLog[];
  cart: CartItem[];
  wishlist: string[];
  cartCount: number;
  cartSubtotal: number;
  toasts: ToastMessage[];
  cloudConnected: boolean;
  isCloudAdmin: boolean;
  authReady: boolean;
  firebaseUser: User | null;
  customerProfile: CustomerProfile | null;
  isAdminSessionUnlocked: boolean;
  hasAdminPasswordConfigured: boolean;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  addToCart: (productId: string, quantity?: number, variant?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, variant?: string) => void;
  removeFromCart: (productId: string, variant?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  validateCoupon: (code: string, subtotal: number) => { coupon: Coupon | null; discount: number; error?: string };
  placeOrder: (input: PlaceOrderInput) => Promise<Order | null>;
  lookupOrderTracking: (orderNumber: string) => Promise<OrderTrackingRecord | null>;
  // Customer auth
  signInWithGoogle: () => Promise<boolean>;
  signInCustomerLocal: (name: string, email: string, phone?: string) => void;
  signOutAccount: () => Promise<void>;
  // Admin auth
  setupAdminPassword: (password: string) => Promise<boolean>;
  unlockAdminWithPassword: (password: string) => Promise<boolean>;
  changeAdminPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  lockAdminSession: () => void;
  // Admin CRUD
  saveProduct: (product: Omit<Product, 'id' | 'createdAt' | 'slug'> & { id?: string; slug?: string }) => Promise<Product>;
  deleteProduct: (productId: string) => Promise<void>;
  quickRestockProduct: (productId: string, amount?: number) => Promise<void>;
  saveCategory: (cat: Omit<Category, 'id' | 'slug'> & { id?: string; slug?: string }) => Promise<Category>;
  deleteCategory: (categoryId: string) => Promise<void>;
  reorderCategory: (categoryId: string, direction: 'up' | 'down') => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  assignOrderCourier: (orderId: string, courier: CourierPartner, trackingId: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  syncOrdersNow: () => Promise<void>;
  saveCoupon: (coupon: Omit<Coupon, 'id' | 'createdAt'> & { id?: string }) => Promise<Coupon>;
  deleteCoupon: (couponId: string) => Promise<void>;
  toggleCouponActive: (couponId: string) => Promise<void>;
  updateSettings: (next: Partial<StoreSettings>) => Promise<void>;
  sendSmsNotification: (phone: string, message: string, orderNumber?: string) => Promise<SmsLog>;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
  syncLocalToCloud: () => Promise<void>;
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
    // Ignore quota errors
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) result[k] = v;
  });
  return result;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readStorage<Product[] | null>(STORAGE_KEYS.PRODUCTS, null);
    return Array.isArray(stored) ? stored : INITIAL_PRODUCTS;
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    const stored = readStorage<Category[] | null>(STORAGE_KEYS.CATEGORIES, null);
    return Array.isArray(stored)
      ? [...stored].sort((a, b) => a.order - b.order)
      : INITIAL_CATEGORIES;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const stored = readStorage<Order[] | null>(STORAGE_KEYS.ORDERS, null);
    return Array.isArray(stored) ? stored : INITIAL_ORDERS;
  });

  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    const stored = readStorage<Coupon[] | null>(STORAGE_KEYS.COUPONS, null);
    return Array.isArray(stored) ? stored : INITIAL_COUPONS;
  });

  const [settings, setSettings] = useState<StoreSettings>(() => {
    const stored = readStorage<StoreSettings | null>(STORAGE_KEYS.SETTINGS, null);
    return stored ? { ...DEFAULT_SETTINGS, ...stored } : DEFAULT_SETTINGS;
  });

  const [smsLogs, setSmsLogs] = useState<SmsLog[]>(() => {
    const stored = readStorage<SmsLog[] | null>(STORAGE_KEYS.SMS_LOGS, null);
    return Array.isArray(stored) ? stored : INITIAL_SMS_LOGS;
  });

  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.WISHLIST, [])
  );
  const [adminSecurity, setAdminSecurity] = useState<AdminSecurityRecord>(() => {
    const stored = readStorage<AdminSecurityRecord | null>(STORAGE_KEYS.ADMIN_SEC, null);
    if (stored && stored.passwordHash && stored.salt) return stored;
    return DEFAULT_ADMIN_SECURITY;
  });
  const [localCustomer, setLocalCustomer] = useState<CustomerProfile | null>(() =>
    readStorage<CustomerProfile | null>(STORAGE_KEYS.CUSTOMER_LOCAL, null)
  );

  // Admin unlock stays strictly in JS/React memory so leaving /admin auto-locks!
  const [isAdminSessionUnlocked, setIsAdminSessionUnlocked] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const cloudSeedCheckedRef = useRef(false);
  const ordersInitializedRef = useRef(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());

  const isCloudAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email === ADMIN_OWNER_EMAIL
  );

  const customerProfile: CustomerProfile | null = useMemo(() => {
    if (firebaseUser) {
      return {
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || 'Customer',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || undefined,
        isGoogle: true,
      };
    }
    return localCustomer;
  }, [firebaseUser, localCustomer]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const broadcastSync = useCallback((type: string) => {
    try {
      channelRef.current?.postMessage({ type, ts: Date.now() });
    } catch {
      // ignore BroadcastChannel errors
    }
  }, []);

  // Persist to localStorage
  useEffect(() => writeStorage(STORAGE_KEYS.PRODUCTS, products), [products]);
  useEffect(() => writeStorage(STORAGE_KEYS.CATEGORIES, categories), [categories]);
  useEffect(() => writeStorage(STORAGE_KEYS.ORDERS, orders), [orders]);
  useEffect(() => writeStorage(STORAGE_KEYS.COUPONS, coupons), [coupons]);
  useEffect(() => writeStorage(STORAGE_KEYS.SETTINGS, settings), [settings]);
  useEffect(() => writeStorage(STORAGE_KEYS.SMS_LOGS, smsLogs), [smsLogs]);
  useEffect(() => writeStorage(STORAGE_KEYS.CART, cart), [cart]);
  useEffect(() => writeStorage(STORAGE_KEYS.WISHLIST, wishlist), [wishlist]);
  useEffect(() => {
    if (adminSecurity) writeStorage(STORAGE_KEYS.ADMIN_SEC, adminSecurity);
  }, [adminSecurity]);
  useEffect(() => {
    if (localCustomer) {
      writeStorage(STORAGE_KEYS.CUSTOMER_LOCAL, localCustomer);
    } else {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_LOCAL);
    }
  }, [localCustomer]);

  // Multi-tab BroadcastChannel + storage sync
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      channelRef.current = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channelRef.current.onmessage = (event) => {
        const type = event.data?.type as string | undefined;
        if (type === 'products') {
          const next = readStorage<Product[] | null>(STORAGE_KEYS.PRODUCTS, null);
          if (Array.isArray(next)) setProducts(next);
        }
        if (type === 'categories') {
          const next = readStorage<Category[] | null>(STORAGE_KEYS.CATEGORIES, null);
          if (Array.isArray(next)) setCategories([...next].sort((a, b) => a.order - b.order));
        }
        if (type === 'orders') {
          const next = readStorage<Order[] | null>(STORAGE_KEYS.ORDERS, null);
          if (Array.isArray(next)) setOrders(next);
        }
        if (type === 'coupons') {
          const next = readStorage<Coupon[] | null>(STORAGE_KEYS.COUPONS, null);
          if (Array.isArray(next)) setCoupons(next);
        }
        if (type === 'settings') {
          const next = readStorage<StoreSettings | null>(STORAGE_KEYS.SETTINGS, null);
          if (next) setSettings({ ...DEFAULT_SETTINGS, ...next });
        }
        if (type === 'smsLogs') {
          const next = readStorage<SmsLog[] | null>(STORAGE_KEYS.SMS_LOGS, null);
          if (Array.isArray(next)) setSmsLogs(next);
        }
        if (type === 'adminSecurity') {
          const sec = readStorage<AdminSecurityRecord | null>(STORAGE_KEYS.ADMIN_SEC, null);
          if (sec && sec.passwordHash && sec.salt) setAdminSecurity(sec);
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PRODUCTS && e.newValue) {
        try { setProducts(JSON.parse(e.newValue)); } catch { /* ignore */ }
      } else if (e.key === STORAGE_KEYS.ORDERS && e.newValue) {
        try { setOrders(JSON.parse(e.newValue)); } catch { /* ignore */ }
      } else if (e.key === STORAGE_KEYS.CATEGORIES && e.newValue) {
        try { setCategories(JSON.parse(e.newValue)); } catch { /* ignore */ }
      } else if (e.key === STORAGE_KEYS.SETTINGS && e.newValue) {
        try { setSettings(JSON.parse(e.newValue)); } catch { /* ignore */ }
      } else if (e.key === STORAGE_KEYS.COUPONS && e.newValue) {
        try { setCoupons(JSON.parse(e.newValue)); } catch { /* ignore */ }
      } else if (e.key === STORAGE_KEYS.CART && e.newValue) {
        try { setCart(JSON.parse(e.newValue)); } catch { /* ignore */ }
      } else if (e.key === STORAGE_KEYS.WISHLIST && e.newValue) {
        try { setWishlist(JSON.parse(e.newValue)); } catch { /* ignore */ }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      channelRef.current?.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Firebase Auth listener + initial connection check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    testFirestoreConnection().then((ok) => setCloudConnected(ok));
    return unsub;
  }, []);

  // Public real-time Firestore listeners (products, categories, coupons, storeSettings)
  useEffect(() => {
    if (!authReady) return;

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), limit(150)),
      (snap) => {
        setCloudConnected(true);
        if (!snap.empty || !snap.metadata.fromCache) {
          const cloudItems = snap.docs.map((d) => d.data() as Product);
          // Only overwrite initial local catalog with an empty server snapshot if already seeded
          if (cloudItems.length > 0 || localStorage.getItem('arostoo_cloud_seeded_v2') === 'true') {
            cloudItems.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setProducts(cloudItems);
            writeStorage(STORAGE_KEYS.PRODUCTS, cloudItems);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products')
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'categories'), limit(80)),
      (snap) => {
        if (!snap.empty || !snap.metadata.fromCache) {
          const cloudItems = snap.docs
            .map((d) => d.data() as Category)
            .sort((a, b) => a.order - b.order);
          if (cloudItems.length > 0 || localStorage.getItem('arostoo_cloud_seeded_v2') === 'true') {
            setCategories(cloudItems);
            writeStorage(STORAGE_KEYS.CATEGORIES, cloudItems);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
    );

    const unsubCoupons = onSnapshot(
      query(collection(db, 'coupons'), limit(80)),
      (snap) => {
        if (!snap.empty || !snap.metadata.fromCache) {
          const cloudItems = snap.docs.map((d) => d.data() as Coupon);
          if (cloudItems.length > 0 || localStorage.getItem('arostoo_cloud_seeded_v2') === 'true') {
            setCoupons(cloudItems);
            writeStorage(STORAGE_KEYS.COUPONS, cloudItems);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'coupons')
    );

    const unsubSettings = onSnapshot(
      doc(db, 'storeSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          const merged = { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
          setSettings(merged);
          writeStorage(STORAGE_KEYS.SETTINGS, merged);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'storeSettings/main')
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubCoupons();
      unsubSettings();
    };
  }, [authReady]);

  // One-time cloud seed when owner connects Google Admin for the first time
  useEffect(() => {
    if (!authReady || !isCloudAdmin || cloudSeedCheckedRef.current) return;
    cloudSeedCheckedRef.current = true;

    const ensureCloudSeeded = async () => {
      try {
        const seedSnap = await getDoc(doc(db, 'adminSecurity', 'seedState'));
        if (seedSnap.exists() && seedSnap.data()?.seeded === true) {
          localStorage.setItem('arostoo_cloud_seeded_v2', 'true');
          return;
        }

        const [prodSnap, catSnap, cpnSnap, settingsSnap, secSnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), limit(1))),
          getDocs(query(collection(db, 'categories'), limit(1))),
          getDocs(query(collection(db, 'coupons'), limit(1))),
          getDoc(doc(db, 'storeSettings', 'main')),
          getDoc(doc(db, 'adminSecurity', 'config')),
        ]);

        const tasks: Array<Promise<unknown>> = [];

        if (prodSnap.empty) {
          const localProds = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
          localProds.forEach((p) => {
            tasks.push(
              setDoc(
                doc(db, 'products', p.id),
                stripUndefined(p as unknown as Record<string, unknown>)
              )
            );
          });
        }
        if (catSnap.empty) {
          const localCats = readStorage<Category[]>(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
          localCats.forEach((c) => {
            tasks.push(
              setDoc(
                doc(db, 'categories', c.id),
                stripUndefined(c as unknown as Record<string, unknown>)
              )
            );
          });
        }
        if (cpnSnap.empty) {
          const localCpns = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
          localCpns.forEach((c) => {
            tasks.push(
              setDoc(
                doc(db, 'coupons', c.id),
                stripUndefined(c as unknown as Record<string, unknown>)
              )
            );
          });
        }
        if (!settingsSnap.exists()) {
          const localSet = readStorage<StoreSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
          tasks.push(
            setDoc(
              doc(db, 'storeSettings', 'main'),
              stripUndefined({ ...DEFAULT_SETTINGS, ...localSet } as unknown as Record<string, unknown>)
            )
          );
        }
        if (!secSnap.exists()) {
          tasks.push(setDoc(doc(db, 'adminSecurity', 'config'), DEFAULT_ADMIN_SECURITY));
        }

        await Promise.all(tasks);
        await setDoc(doc(db, 'adminSecurity', 'seedState'), {
          seeded: true,
          seededAt: new Date().toISOString(),
        });
        localStorage.setItem('arostoo_cloud_seeded_v2', 'true');
        showToast('Cloud Firestore connected & live sync active!', 'success');
      } catch (err) {
        cloudSeedCheckedRef.current = false;
        handleFirestoreError(err, OperationType.WRITE, 'adminSecurity/seedState');
      }
    };

    void ensureCloudSeeded();
  }, [authReady, isCloudAdmin, showToast]);

  // Scoped Orders & Admin listeners (real-time authoritative replace for Cloud Admin)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    ordersInitializedRef.current = false;

    const ordersQuery = isCloudAdmin
      ? query(collection(db, 'orders'), limit(200))
      : query(
          collection(db, 'orders'),
          where('userId', '==', firebaseUser.uid),
          limit(50)
        );

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const cloudOrders = snap.docs
          .map((d) => d.data() as Order)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        if (isCloudAdmin) {
          // Detect brand-new live orders arriving after initial sync
          if (ordersInitializedRef.current) {
            const newlyArrived = cloudOrders.filter((o) => !knownOrderIdsRef.current.has(o.id));
            if (newlyArrived.length > 0) {
              const latest = newlyArrived[0];
              showToast(
                `New Order! ${latest.orderNumber} — ${latest.customerName} (৳${latest.total.toLocaleString('en-US')})`,
                'success'
              );
            }
          }
          knownOrderIdsRef.current = new Set(cloudOrders.map((o) => o.id));
          ordersInitializedRef.current = true;
          // Authoritative replace: deletions and updates reflect immediately across all devices
          if (!snap.metadata.fromCache || cloudOrders.length > 0) {
            setOrders(cloudOrders);
            writeStorage(STORAGE_KEYS.ORDERS, cloudOrders);
          }
        } else if (cloudOrders.length > 0) {
          setOrders(cloudOrders);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    let unsubSms = () => {};
    let unsubSec = () => {};

    if (isCloudAdmin) {
      unsubSms = onSnapshot(
        query(collection(db, 'smsLogs'), limit(100)),
        (snap) => {
          const logs = snap.docs
            .map((d) => d.data() as SmsLog)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          if (!snap.metadata.fromCache || logs.length > 0) {
            setSmsLogs(logs);
            writeStorage(STORAGE_KEYS.SMS_LOGS, logs);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'smsLogs')
      );

      unsubSec = onSnapshot(
        doc(db, 'adminSecurity', 'config'),
        (snap) => {
          if (snap.exists()) {
            const rec = snap.data() as AdminSecurityRecord;
            if (rec.passwordHash && rec.salt) {
              setAdminSecurity(rec);
              writeStorage(STORAGE_KEYS.ADMIN_SEC, rec);
            }
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'adminSecurity/config')
      );
    }

    return () => {
      unsubOrders();
      unsubSms();
      unsubSec();
    };
  }, [authReady, firebaseUser, isCloudAdmin, showToast]);

  // Cart actions
  const addToCart = useCallback(
    (productId: string, quantity = 1, variant?: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        showToast('This product is currently out of stock.', 'error');
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === productId && (i.variant || '') === (variant || '')
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(product.stock, updated[idx].quantity + quantity);
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [
          ...prev,
          { productId, quantity: Math.min(product.stock, quantity), variant },
        ];
      });
      showToast(`Added "${product.title}" to cart`, 'success');
    },
    [products, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number, variant?: string) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? Math.max(1, product.stock) : 99;
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter(
            (i) => !(i.productId === productId && (i.variant || '') === (variant || ''))
          )
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && (i.variant || '') === (variant || '')
            ? { ...i, quantity: Math.min(maxStock, quantity) }
            : i
        )
      );
    },
    [products]
  );

  const removeFromCart = useCallback((productId: string, variant?: string) => {
    setCart((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variant || '') === (variant || ''))
      )
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // Wishlist actions
  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast('Removed from wishlist', 'info');
          return prev.filter((id) => id !== productId);
        }
        showToast('Saved to wishlist', 'success');
        return [...prev, productId];
      });
    },
    [showToast]
  );

  const isInWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return sum;
      return sum + getEffectivePrice(product) * item.quantity;
    }, 0);
  }, [cart, products]);

  // Coupon validation
  const validateCoupon = useCallback(
    (code: string, subtotal: number) => {
      const trimmed = code.trim().toUpperCase();
      if (!trimmed) return { coupon: null, discount: 0 };
      const match = coupons.find((c) => c.code.toUpperCase() === trimmed);
      if (!match) {
        return { coupon: null, discount: 0, error: 'Coupon code not found.' };
      }
      if (!match.active) {
        return { coupon: null, discount: 0, error: 'This coupon is currently inactive.' };
      }
      if (subtotal < match.minOrder) {
        return {
          coupon: null,
          discount: 0,
          error: `Minimum order of ৳${match.minOrder.toLocaleString('en-US')} required.`,
        };
      }
      const discount =
        match.type === 'percent'
          ? Math.round((subtotal * match.value) / 100)
          : Math.min(subtotal, match.value);
      return { coupon: match, discount };
    },
    [coupons]
  );

  // SMS notification helper
  const sendSmsNotification = useCallback(
    async (phone: string, message: string, orderNumber?: string): Promise<SmsLog> => {
      const log: SmsLog = {
        id: `sms-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        phone: phone.trim(),
        orderNumber,
        message: message.slice(0, 480),
        status: settings.smsEnabled ? 'simulated' : 'failed',
        createdAt: new Date().toISOString(),
      };
      const nextLogs = [log, ...smsLogs];
      setSmsLogs(nextLogs);
      writeStorage(STORAGE_KEYS.SMS_LOGS, nextLogs);
      broadcastSync('smsLogs');
      if (isCloudAdmin) {
        try {
          await setDoc(doc(db, 'smsLogs', log.id), stripUndefined(log as unknown as Record<string, unknown>));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `smsLogs/${log.id}`);
        }
      }
      return log;
    },
    [broadcastSync, isCloudAdmin, settings.smsEnabled, smsLogs]
  );

  // Place Order (syncs Order + non-PII OrderTracking doc + decrements stock + SMS log)
  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<Order | null> => {
      const sourceItems = input.directItem ? [input.directItem] : cart;
      if (sourceItems.length === 0) return null;

      const resolvedItems = sourceItems
        .map((ci) => {
          const p = products.find((prod) => prod.id === ci.productId);
          if (!p) return null;
          return {
            productId: p.id,
            title: p.title,
            titleBn: p.titleBn,
            price: getEffectivePrice(p),
            quantity: ci.quantity,
            image: p.image,
            variant: ci.variant,
            sku: p.sku,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (resolvedItems.length === 0) return null;

      const subtotal = resolvedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const couponResult = input.couponCode
        ? validateCoupon(input.couponCode, subtotal)
        : { coupon: null, discount: 0 };
      const discountAmount = couponResult.discount || 0;
      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const deliveryCharge = calculateDeliveryCharge(
        discountedSubtotal,
        input.deliveryZone,
        settings
      );
      const total = discountedSubtotal + deliveryCharge;
      const now = new Date().toISOString();
      // 6-digit order number to prevent Firestore document ID collisions
      const orderNum = `ARM-${Math.floor(100000 + Math.random() * 900000)}`;

      const order: Order = {
        id: orderNum,
        orderNumber: orderNum,
        userId: firebaseUser?.uid,
        customerName: input.customerName.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        note: input.note?.trim() || '',
        deliveryZone: input.deliveryZone,
        deliveryCharge,
        paymentMethod: input.paymentMethod,
        couponCode: couponResult.coupon?.code || '',
        discountAmount,
        items: resolvedItems,
        subtotal,
        total,
        status: 'Pending',
        courier: '',
        trackingId: '',
        createdAt: now,
        updatedAt: now,
      };

      const trackingDoc: OrderTrackingRecord = {
        orderNumber: orderNum,
        status: 'Pending',
        courier: '',
        trackingId: '',
        deliveryZone: input.deliveryZone,
        itemCount: resolvedItems.reduce((s, i) => s + i.quantity, 0),
        total,
        createdAt: now,
        updatedAt: now,
      };

      // Update local state + localStorage synchronously + BroadcastChannel immediately
      const nextOrders = [order, ...orders];
      const nextProducts = products.map((prod) => {
        const ordered = resolvedItems.find((i) => i.productId === prod.id);
        if (!ordered) return prod;
        return { ...prod, stock: Math.max(0, prod.stock - ordered.quantity) };
      });
      setOrders(nextOrders);
      writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
      setProducts(nextProducts);
      writeStorage(STORAGE_KEYS.PRODUCTS, nextProducts);
      if (!input.directItem) {
        setCart([]);
        writeStorage(STORAGE_KEYS.CART, []);
      }
      broadcastSync('orders');
      broadcastSync('products');

      // Log confirmation SMS locally (and to cloud if admin)
      const smsMsg = `Dear ${order.customerName}, your Arostoo Mart order ${order.orderNumber} (৳${order.total.toLocaleString('en-US')}) is confirmed! Track online anytime.`;
      const smsLog: SmsLog = {
        id: `sms-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        phone: order.phone,
        orderNumber: order.orderNumber,
        message: smsMsg,
        status: settings.smsEnabled ? 'simulated' : 'failed',
        createdAt: now,
      };
      const nextSms = [smsLog, ...smsLogs];
      setSmsLogs(nextSms);
      writeStorage(STORAGE_KEYS.SMS_LOGS, nextSms);
      broadcastSync('smsLogs');

      // Persist to Firestore (public create allowed for Pending orders & non-PII tracking)
      try {
        await setDoc(
          doc(db, 'orders', order.id),
          stripUndefined(order as unknown as Record<string, unknown>)
        );
        await setDoc(
          doc(db, 'orderTracking', order.orderNumber),
          stripUndefined(trackingDoc as unknown as Record<string, unknown>)
        );
        setCloudConnected(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${order.id}`);
      }

      showToast(`Order ${order.orderNumber} placed successfully!`, 'success');
      return order;
    },
    [broadcastSync, cart, firebaseUser, orders, products, settings, showToast, smsLogs, validateCoupon]
  );

  const lookupOrderTracking = useCallback(
    async (orderNumber: string): Promise<OrderTrackingRecord | null> => {
      const normalized = orderNumber.trim().toUpperCase();
      if (!normalized) return null;

      // Try local orders first for instant match
      const localOrder = orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === normalized ||
          (o.trackingId && o.trackingId.toUpperCase() === normalized)
      );
      if (localOrder) {
        return {
          orderNumber: localOrder.orderNumber,
          status: localOrder.status,
          courier: localOrder.courier,
          trackingId: localOrder.trackingId,
          deliveryZone: localOrder.deliveryZone,
          itemCount: localOrder.items.reduce((s, i) => s + i.quantity, 0),
          total: localOrder.total,
          createdAt: localOrder.createdAt,
          updatedAt: localOrder.updatedAt || localOrder.createdAt,
        };
      }

      // Query public non-PII tracking projection in Firestore
      try {
        const snap = await getDoc(doc(db, 'orderTracking', normalized));
        if (snap.exists()) {
          return snap.data() as OrderTrackingRecord;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `orderTracking/${normalized}`);
      }
      return null;
    },
    [orders]
  );

  // Account Auth
  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google', 'success');
      return true;
    } catch (err) {
      console.error('Google sign-in error:', err);
      showToast('Google sign-in was cancelled or failed.', 'error');
      return false;
    }
  }, [showToast]);

  const signInCustomerLocal = useCallback(
    (name: string, email: string, phone?: string) => {
      setLocalCustomer({
        uid: `local-${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        phone: phone?.trim(),
        isGoogle: false,
      });
      showToast(`Welcome, ${name.trim()}!`, 'success');
    },
    [showToast]
  );

  const signOutAccount = useCallback(async () => {
    try {
      if (firebaseUser) await signOut(auth);
    } catch {
      // ignore
    }
    setLocalCustomer(null);
    setIsAdminSessionUnlocked(false);
    showToast('Signed out successfully', 'info');
  }, [firebaseUser, showToast]);

  // Admin Password Gate
  const setupAdminPassword = useCallback(
    async (password: string): Promise<boolean> => {
      const cleaned = password.trim();
      if (cleaned.length < 4) return false;
      const salt = generateSalt();
      const passwordHash = await hashPasswordWithSalt(cleaned, salt);
      const record: AdminSecurityRecord = {
        passwordHash,
        salt,
        updatedAt: new Date().toISOString(),
      };
      setAdminSecurity(record);
      broadcastSync('adminSecurity');
      setIsAdminSessionUnlocked(true);
      if (isCloudAdmin) {
        try {
          await setDoc(doc(db, 'adminSecurity', 'config'), record);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'adminSecurity/config');
        }
      }
      showToast('Admin password configured & console unlocked.', 'success');
      return true;
    },
    [broadcastSync, isCloudAdmin, showToast]
  );

  const unlockAdminWithPassword = useCallback(
    async (password: string): Promise<boolean> => {
      const cleaned = password.trim();
      if (!adminSecurity) return false;
      const candidateHash = await hashPasswordWithSalt(cleaned, adminSecurity.salt);
      if (candidateHash === adminSecurity.passwordHash) {
        setIsAdminSessionUnlocked(true);
        return true;
      }
      return false;
    },
    [adminSecurity]
  );

  const changeAdminPassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const next = newPassword.trim();
      if (next.length < 4) {
        return { ok: false, error: 'New password must be at least 4 characters.' };
      }
      if (adminSecurity) {
        const curHash = await hashPasswordWithSalt(currentPassword.trim(), adminSecurity.salt);
        if (curHash !== adminSecurity.passwordHash) {
          return { ok: false, error: 'Current password is incorrect.' };
        }
      }
      const salt = generateSalt();
      const passwordHash = await hashPasswordWithSalt(next, salt);
      const record: AdminSecurityRecord = {
        passwordHash,
        salt,
        updatedAt: new Date().toISOString(),
      };
      setAdminSecurity(record);
      broadcastSync('adminSecurity');
      if (isCloudAdmin) {
        try {
          await setDoc(doc(db, 'adminSecurity', 'config'), record);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'adminSecurity/config');
        }
      }
      showToast('Admin password updated successfully.', 'success');
      return { ok: true };
    },
    [adminSecurity, broadcastSync, isCloudAdmin, showToast]
  );

  const lockAdminSession = useCallback(() => {
    setIsAdminSessionUnlocked(false);
  }, []);

  // Admin CRUD: Products
  const saveProduct = useCallback(
    async (
      input: Omit<Product, 'id' | 'createdAt' | 'slug'> & { id?: string; slug?: string }
    ): Promise<Product> => {
      const isEdit = Boolean(input.id);
      const existing = isEdit ? products.find((p) => p.id === input.id) : undefined;
      const id = input.id || `prod-${Date.now()}`;
      const slug = input.slug?.trim() ? sanitizeSlug(input.slug) : sanitizeSlug(input.title);
      const product: Product = {
        ...input,
        id,
        slug,
        sku: input.sku?.trim() || `ARM-${Math.floor(100 + Math.random() * 899)}`,
        images: input.images && input.images.length > 0 ? input.images : [input.image],
        createdAt: existing?.createdAt || new Date().toISOString(),
      };

      const nextProducts = isEdit
        ? products.map((p) => (p.id === id ? product : p))
        : [product, ...products];
      setProducts(nextProducts);
      writeStorage(STORAGE_KEYS.PRODUCTS, nextProducts);
      broadcastSync('products');

      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'products', product.id),
            stripUndefined(product as unknown as Record<string, unknown>)
          );
          showToast(
            isEdit ? 'Product updated live on website!' : 'Product published live to website!',
            'success'
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
          showToast('Cloud save failed — check connection.', 'error');
        }
      } else {
        showToast(
          'Saved on this device only. Connect Google Cloud Sync to update live website!',
          'info'
        );
      }
      return product;
    },
    [broadcastSync, isCloudAdmin, products, showToast]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      const nextProducts = products.filter((p) => p.id !== productId);
      const nextCart = cart.filter((i) => i.productId !== productId);
      const nextWishlist = wishlist.filter((id) => id !== productId);
      setProducts(nextProducts);
      setCart(nextCart);
      setWishlist(nextWishlist);
      writeStorage(STORAGE_KEYS.PRODUCTS, nextProducts);
      writeStorage(STORAGE_KEYS.CART, nextCart);
      writeStorage(STORAGE_KEYS.WISHLIST, nextWishlist);
      broadcastSync('products');

      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'products', productId));
          showToast('Product deleted live from website.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
          showToast('Could not delete from cloud.', 'error');
        }
      } else {
        showToast('Removed locally. Connect Google Cloud Sync to delete live!', 'info');
      }
    },
    [broadcastSync, cart, isCloudAdmin, products, showToast, wishlist]
  );

  const quickRestockProduct = useCallback(
    async (productId: string, amount = 15) => {
      const target = products.find((p) => p.id === productId);
      if (!target) return;
      const updatedProd: Product = { ...target, stock: target.stock + amount };
      const nextProducts = products.map((p) => (p.id === productId ? updatedProd : p));
      setProducts(nextProducts);
      writeStorage(STORAGE_KEYS.PRODUCTS, nextProducts);
      broadcastSync('products');
      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'products', productId),
            stripUndefined(updatedProd as unknown as Record<string, unknown>)
          );
          showToast(`Stock increased by +${amount} live!`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
        }
      } else {
        showToast(`Stock increased locally (+${amount}). Connect Cloud Sync to publish.`, 'info');
      }
    },
    [broadcastSync, isCloudAdmin, products, showToast]
  );

  // Admin CRUD: Categories
  const saveCategory = useCallback(
    async (
      input: Omit<Category, 'id' | 'slug'> & { id?: string; slug?: string }
    ): Promise<Category> => {
      const isEdit = Boolean(input.id);
      const id = input.id || `cat-${Date.now()}`;
      const slug = input.slug?.trim() ? sanitizeSlug(input.slug) : sanitizeSlug(input.name);
      const category: Category = {
        ...input,
        id,
        slug,
        order: input.order ?? categories.length + 1,
      };
      const nextCategories = (
        isEdit ? categories.map((c) => (c.id === id ? category : c)) : [...categories, category]
      ).sort((a, b) => a.order - b.order);
      setCategories(nextCategories);
      writeStorage(STORAGE_KEYS.CATEGORIES, nextCategories);
      broadcastSync('categories');

      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'categories', category.id),
            stripUndefined(category as unknown as Record<string, unknown>)
          );
          showToast(isEdit ? 'Category updated live!' : 'Category added live!', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `categories/${category.id}`);
          showToast('Cloud save failed for category.', 'error');
        }
      } else {
        showToast('Saved locally. Connect Google Cloud Sync to update website live!', 'info');
      }
      return category;
    },
    [broadcastSync, categories, isCloudAdmin, showToast]
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      const nextCategories = categories.filter((c) => c.id !== categoryId);
      setCategories(nextCategories);
      writeStorage(STORAGE_KEYS.CATEGORIES, nextCategories);
      broadcastSync('categories');
      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'categories', categoryId));
          showToast('Category removed live from website.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
          showToast('Cloud delete failed for category.', 'error');
        }
      } else {
        showToast('Removed locally. Connect Google Cloud Sync to delete live!', 'info');
      }
    },
    [broadcastSync, categories, isCloudAdmin, showToast]
  );

  const reorderCategory = useCallback(
    async (categoryId: string, direction: 'up' | 'down') => {
      const sorted = [...categories].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((c) => c.id === categoryId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;
      const temp = sorted[idx];
      sorted[idx] = sorted[swapIdx];
      sorted[swapIdx] = temp;
      const reindexed = sorted.map((c, i) => ({ ...c, order: i + 1 }));
      setCategories(reindexed);
      writeStorage(STORAGE_KEYS.CATEGORIES, reindexed);
      broadcastSync('categories');
      if (isCloudAdmin) {
        try {
          await Promise.all(
            reindexed.map((cat) =>
              setDoc(
                doc(db, 'categories', cat.id),
                stripUndefined(cat as unknown as Record<string, unknown>)
              )
            )
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'categories');
        }
      }
    },
    [broadcastSync, categories, isCloudAdmin]
  );

  // Admin CRUD: Orders
  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = new Date().toISOString();
      const updatedOrder: Order = { ...target, status, updatedAt: now };
      const nextOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
      setOrders(nextOrders);
      writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
      broadcastSync('orders');

      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'orders', orderId),
            stripUndefined(updatedOrder as unknown as Record<string, unknown>)
          );
          const tracking: OrderTrackingRecord = {
            orderNumber: updatedOrder.orderNumber,
            status: updatedOrder.status,
            courier: updatedOrder.courier,
            trackingId: updatedOrder.trackingId,
            deliveryZone: updatedOrder.deliveryZone,
            itemCount: updatedOrder.items.reduce((s, i) => s + i.quantity, 0),
            total: updatedOrder.total,
            createdAt: updatedOrder.createdAt,
            updatedAt: now,
          };
          await setDoc(doc(db, 'orderTracking', updatedOrder.orderNumber), tracking);
          showToast(`Order ${orderId} updated to ${status} live!`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      } else {
        showToast(`Order ${orderId} updated locally. Connect Cloud Sync to update live.`, 'info');
      }
    },
    [broadcastSync, isCloudAdmin, orders, showToast]
  );

  const assignOrderCourier = useCallback(
    async (orderId: string, courier: CourierPartner, trackingId: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = new Date().toISOString();
      const updatedOrder: Order = {
        ...target,
        courier,
        trackingId: trackingId.trim(),
        status:
          target.status === 'Pending' || target.status === 'Confirmed'
            ? 'Shipped'
            : target.status,
        updatedAt: now,
      };
      const nextOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
      setOrders(nextOrders);
      writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
      broadcastSync('orders');

      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'orders', orderId),
            stripUndefined(updatedOrder as unknown as Record<string, unknown>)
          );
          const tracking: OrderTrackingRecord = {
            orderNumber: updatedOrder.orderNumber,
            status: updatedOrder.status,
            courier: updatedOrder.courier,
            trackingId: updatedOrder.trackingId,
            deliveryZone: updatedOrder.deliveryZone,
            itemCount: updatedOrder.items.reduce((s, i) => s + i.quantity, 0),
            total: updatedOrder.total,
            createdAt: updatedOrder.createdAt,
            updatedAt: now,
          };
          await setDoc(doc(db, 'orderTracking', updatedOrder.orderNumber), tracking);
          showToast(`Courier ${courier} assigned live to ${orderId}!`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      } else {
        showToast(`Courier assigned locally. Connect Cloud Sync to update live.`, 'info');
      }
    },
    [broadcastSync, isCloudAdmin, orders, showToast]
  );

  const deleteOrder = useCallback(
    async (orderId: string) => {
      const target = orders.find((o) => o.id === orderId);
      const nextOrders = orders.filter((o) => o.id !== orderId);
      setOrders(nextOrders);
      writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
      knownOrderIdsRef.current.delete(orderId);
      broadcastSync('orders');
      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'orders', orderId));
          if (target) {
            await deleteDoc(doc(db, 'orderTracking', target.orderNumber));
          }
          showToast(`Order ${orderId} deleted live.`, 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
        }
      } else {
        showToast(`Order ${orderId} deleted locally. Connect Cloud Sync to delete live.`, 'info');
      }
    },
    [broadcastSync, isCloudAdmin, orders, showToast]
  );

  const syncOrdersNow = useCallback(async () => {
    if (!isCloudAdmin) {
      const localOrders = readStorage<Order[] | null>(STORAGE_KEYS.ORDERS, null);
      if (Array.isArray(localOrders)) setOrders(localOrders);
      showToast('Showing local orders. Connect Google Cloud Sync for live orders!', 'info');
      return;
    }
    try {
      const snap = await getDocs(query(collection(db, 'orders'), limit(200)));
      const cloudOrders = snap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      knownOrderIdsRef.current = new Set(cloudOrders.map((o) => o.id));
      setOrders(cloudOrders);
      writeStorage(STORAGE_KEYS.ORDERS, cloudOrders);
      showToast(`Synced ${cloudOrders.length} orders live from Cloud Firestore.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
      showToast('Cloud sync failed. Showing cached orders.', 'error');
    }
  }, [isCloudAdmin, showToast]);

  // Admin CRUD: Coupons
  const saveCoupon = useCallback(
    async (input: Omit<Coupon, 'id' | 'createdAt'> & { id?: string }): Promise<Coupon> => {
      const isEdit = Boolean(input.id);
      const id = input.id || `cpn-${Date.now()}`;
      const existing = isEdit ? coupons.find((c) => c.id === id) : undefined;
      const coupon: Coupon = {
        ...input,
        id,
        code: input.code.trim().toUpperCase(),
        createdAt: existing?.createdAt || new Date().toISOString(),
      };
      const nextCoupons = isEdit
        ? coupons.map((c) => (c.id === id ? coupon : c))
        : [coupon, ...coupons];
      setCoupons(nextCoupons);
      writeStorage(STORAGE_KEYS.COUPONS, nextCoupons);
      broadcastSync('coupons');

      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'coupons', coupon.id),
            stripUndefined(coupon as unknown as Record<string, unknown>)
          );
          showToast(isEdit ? 'Coupon updated live!' : 'Coupon created live!', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `coupons/${coupon.id}`);
        }
      } else {
        showToast('Coupon saved locally. Connect Google Cloud Sync to activate live.', 'info');
      }
      return coupon;
    },
    [broadcastSync, coupons, isCloudAdmin, showToast]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      const nextCoupons = coupons.filter((c) => c.id !== couponId);
      setCoupons(nextCoupons);
      writeStorage(STORAGE_KEYS.COUPONS, nextCoupons);
      broadcastSync('coupons');
      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'coupons', couponId));
          showToast('Coupon deleted live.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
        }
      } else {
        showToast('Coupon removed locally. Connect Cloud Sync to update live.', 'info');
      }
    },
    [broadcastSync, coupons, isCloudAdmin, showToast]
  );

  const toggleCouponActive = useCallback(
    async (couponId: string) => {
      const target = coupons.find((c) => c.id === couponId);
      if (!target) return;
      const updated: Coupon = { ...target, active: !target.active };
      const nextCoupons = coupons.map((c) => (c.id === couponId ? updated : c));
      setCoupons(nextCoupons);
      writeStorage(STORAGE_KEYS.COUPONS, nextCoupons);
      broadcastSync('coupons');
      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'coupons', couponId),
            stripUndefined(updated as unknown as Record<string, unknown>)
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `coupons/${couponId}`);
        }
      }
    },
    [broadcastSync, coupons, isCloudAdmin]
  );

  // Admin Settings
  const updateSettings = useCallback(
    async (next: Partial<StoreSettings>) => {
      const merged: StoreSettings = {
        ...settings,
        ...next,
        updatedAt: new Date().toISOString(),
      };
      setSettings(merged);
      writeStorage(STORAGE_KEYS.SETTINGS, merged);
      broadcastSync('settings');
      if (isCloudAdmin) {
        try {
          await setDoc(
            doc(db, 'storeSettings', 'main'),
            stripUndefined(merged as unknown as Record<string, unknown>)
          );
          showToast('Store settings saved live!', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'storeSettings/main');
        }
      } else {
        showToast('Settings saved locally. Connect Google Cloud Sync to publish live.', 'info');
      }
    },
    [broadcastSync, isCloudAdmin, settings, showToast]
  );

  // Push local edits up to Firestore manually
  const syncLocalToCloud = useCallback(async () => {
    if (!isCloudAdmin) {
      showToast('Please connect Google Cloud Sync first.', 'error');
      return;
    }
    try {
      const tasks: Array<Promise<unknown>> = [];
      products.forEach((p) => {
        tasks.push(
          setDoc(
            doc(db, 'products', p.id),
            stripUndefined(p as unknown as Record<string, unknown>)
          )
        );
      });
      categories.forEach((c) => {
        tasks.push(
          setDoc(
            doc(db, 'categories', c.id),
            stripUndefined(c as unknown as Record<string, unknown>)
          )
        );
      });
      coupons.forEach((c) => {
        tasks.push(
          setDoc(
            doc(db, 'coupons', c.id),
            stripUndefined(c as unknown as Record<string, unknown>)
          )
        );
      });
      tasks.push(
        setDoc(
          doc(db, 'storeSettings', 'main'),
          stripUndefined(settings as unknown as Record<string, unknown>)
        )
      );
      await Promise.all(tasks);
      await setDoc(doc(db, 'adminSecurity', 'seedState'), {
        seeded: true,
        seededAt: new Date().toISOString(),
      });
      localStorage.setItem('arostoo_cloud_seeded_v2', 'true');
      showToast('All local changes synced live to Cloud Firestore!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'syncLocalToCloud');
      showToast('Cloud sync failed. Check permissions.', 'error');
    }
  }, [categories, coupons, isCloudAdmin, products, settings, showToast]);

  // JSON Backup Export & Import
  const exportBackupJson = useCallback(() => {
    const payload: BackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      products,
      categories,
      orders,
      coupons,
      settings,
      smsLogs,
    };
    return JSON.stringify(payload, null, 2);
  }, [categories, coupons, orders, products, settings, smsLogs]);

  const importBackupJson = useCallback(
    async (jsonText: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<BackupPayload>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Invalid backup file format.' };
        }
        const tasks: Array<Promise<unknown>> = [];
        if (Array.isArray(parsed.products)) {
          setProducts(parsed.products);
          writeStorage(STORAGE_KEYS.PRODUCTS, parsed.products);
          if (isCloudAdmin) {
            parsed.products.forEach((p) => {
              tasks.push(setDoc(doc(db, 'products', p.id), stripUndefined(p as unknown as Record<string, unknown>)));
            });
          }
        }
        if (Array.isArray(parsed.categories)) {
          const sorted = [...parsed.categories].sort((a, b) => a.order - b.order);
          setCategories(sorted);
          writeStorage(STORAGE_KEYS.CATEGORIES, sorted);
          if (isCloudAdmin) {
            sorted.forEach((c) => {
              tasks.push(setDoc(doc(db, 'categories', c.id), stripUndefined(c as unknown as Record<string, unknown>)));
            });
          }
        }
        if (Array.isArray(parsed.orders)) {
          setOrders(parsed.orders);
          writeStorage(STORAGE_KEYS.ORDERS, parsed.orders);
        }
        if (Array.isArray(parsed.coupons)) {
          setCoupons(parsed.coupons);
          writeStorage(STORAGE_KEYS.COUPONS, parsed.coupons);
          if (isCloudAdmin) {
            parsed.coupons.forEach((c) => {
              tasks.push(setDoc(doc(db, 'coupons', c.id), stripUndefined(c as unknown as Record<string, unknown>)));
            });
          }
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          const merged = { ...DEFAULT_SETTINGS, ...parsed.settings };
          setSettings(merged);
          writeStorage(STORAGE_KEYS.SETTINGS, merged);
          if (isCloudAdmin) {
            tasks.push(setDoc(doc(db, 'storeSettings', 'main'), stripUndefined(merged as unknown as Record<string, unknown>)));
          }
        }
        if (Array.isArray(parsed.smsLogs)) {
          setSmsLogs(parsed.smsLogs);
          writeStorage(STORAGE_KEYS.SMS_LOGS, parsed.smsLogs);
        }
        if (tasks.length > 0) {
          await Promise.all(tasks);
        }
        broadcastSync('products');
        broadcastSync('categories');
        broadcastSync('orders');
        broadcastSync('coupons');
        broadcastSync('settings');
        broadcastSync('smsLogs');
        showToast(
          isCloudAdmin ? 'Backup restored & synced live to Cloud!' : 'Backup restored locally.',
          'success'
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup file.' };
      }
    },
    [broadcastSync, isCloudAdmin, showToast]
  );

  const value: StoreContextValue = {
    products,
    categories,
    orders,
    coupons,
    settings,
    smsLogs,
    cart,
    wishlist,
    cartCount,
    cartSubtotal,
    toasts,
    cloudConnected,
    isCloudAdmin,
    authReady,
    firebaseUser,
    customerProfile,
    isAdminSessionUnlocked,
    hasAdminPasswordConfigured: true,
    showToast,
    dismissToast,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    isInWishlist,
    validateCoupon,
    placeOrder,
    lookupOrderTracking,
    signInWithGoogle,
    signInCustomerLocal,
    signOutAccount,
    setupAdminPassword,
    unlockAdminWithPassword,
    changeAdminPassword,
    lockAdminSession,
    saveProduct,
    deleteProduct,
    quickRestockProduct,
    saveCategory,
    deleteCategory,
    reorderCategory,
    updateOrderStatus,
    assignOrderCourier,
    deleteOrder,
    syncOrdersNow,
    saveCoupon,
    deleteCoupon,
    toggleCouponActive,
    updateSettings,
    sendSmsNotification,
    exportBackupJson,
    importBackupJson,
    syncLocalToCloud,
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
