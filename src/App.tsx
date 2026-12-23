import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav, PublicRouteName } from './components/MobileBottomNav';
import { OrderSuccessBusModal } from './components/OrderSuccessBusModal';
import { QuickOrderModal } from './components/QuickOrderModal';
import { ToastStack } from './components/ToastStack';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { WishlistPage } from './pages/WishlistPage';
import { Order, Product } from './types';

interface ParsedRoute {
  isAdmin: boolean;
  name: PublicRouteName;
  param?: string;
}

function getEffectivePath(): string {
  const hash = window.location.hash;
  if (hash && hash.startsWith('#/')) {
    return hash.slice(1).split('?')[0] || '/';
  }
  return window.location.pathname || '/';
}

function parseRoute(rawPath: string): ParsedRoute {
  const cleaned = rawPath.replace(/\/+$/, '') || '/';

  if (cleaned === '/admin' || cleaned.startsWith('/admin/')) {
    return { isAdmin: true, name: 'home' };
  }

  if (cleaned === '/shop' || cleaned.startsWith('/shop/')) {
    return { isAdmin: false, name: 'shop' };
  }

  if (cleaned.startsWith('/product-detail/')) {
    const slug = decodeURIComponent(cleaned.slice('/product-detail/'.length));
    return { isAdmin: false, name: 'product-detail', param: slug };
  }

  if (cleaned === '/cart') {
    return { isAdmin: false, name: 'cart' };
  }

  if (cleaned === '/checkout') {
    return { isAdmin: false, name: 'checkout' };
  }

  if (cleaned.startsWith('/order-confirmation/')) {
    const orderNumber = decodeURIComponent(cleaned.slice('/order-confirmation/'.length));
    return { isAdmin: false, name: 'order-confirmation', param: orderNumber };
  }

  if (cleaned === '/track-order') {
    return { isAdmin: false, name: 'track-order' };
  }

  if (cleaned.startsWith('/track-order/')) {
    const orderNumber = decodeURIComponent(cleaned.slice('/track-order/'.length));
    return { isAdmin: false, name: 'track-order', param: orderNumber };
  }

  if (cleaned === '/wishlist') {
    return { isAdmin: false, name: 'wishlist' };
  }

  if (cleaned === '/account') {
    return { isAdmin: false, name: 'account' };
  }

  return { isAdmin: false, name: 'home' };
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-slate-900">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-600">
              Please refresh the page to continue shopping at Arostoo Mart.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 rounded-xl bg-[#0a192f] text-white text-sm font-bold cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AppShell: React.FC = () => {
  const { lockAdminSession } = useStore();

  const [currentPath, setCurrentPath] = useState<string>(() => getEffectivePath());
  const route = useMemo(() => parseRoute(currentPath), [currentPath]);
  const prevIsAdminRef = useRef<boolean>(route.isAdmin);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [quickOrderState, setQuickOrderState] = useState<{
    product: Product;
    quantity: number;
    variant?: string;
  } | null>(null);
  const [busSuccessOrder, setBusSuccessOrder] = useState<Order | null>(null);

  // Listen to browser back/forward and hash changes (#/admin, #/shop, etc.)
  useEffect(() => {
    const syncRoute = () => {
      setCurrentPath(getEffectivePath());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Auto-lock admin session whenever leaving /admin to any public route
  useEffect(() => {
    if (prevIsAdminRef.current && !route.isAdmin) {
      lockAdminSession();
    }
    prevIsAdminRef.current = route.isAdmin;
  }, [route.isAdmin, lockAdminSession]);

  const navigate = useCallback(
    (targetPath: string) => {
      const normalized = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
      const targetIsAdmin = normalized === '/admin' || normalized.startsWith('/admin/');

      // Leaving admin explicitly clears admin session & resets URL cleanly
      if (route.isAdmin && !targetIsAdmin) {
        lockAdminSession();
      }

      if (window.location.hash && window.location.hash.startsWith('#/')) {
        window.history.pushState({}, '', normalized);
      } else if (window.location.pathname !== normalized) {
        window.history.pushState({}, '', normalized);
      }

      setCurrentPath(normalized);
      setIsCartOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [route.isAdmin, lockAdminSession]
  );

  const handleOpenProduct = useCallback(
    (slug: string) => {
      navigate(`/product-detail/${encodeURIComponent(slug)}`);
    },
    [navigate]
  );

  const handleQuickBuy = useCallback((product: Product, quantity = 1, variant?: string) => {
    setQuickOrderState({ product, quantity, variant });
  }, []);

  const handleOrderSuccess = useCallback((order: Order) => {
    setQuickOrderState(null);
    setBusSuccessOrder(order);
  }, []);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);
      if (value.trim() && route.name !== 'home' && route.name !== 'shop') {
        navigate('/shop');
      }
    },
    [route.name, navigate]
  );

  const handleCategoryChange = useCallback(
    (category: string) => {
      setSelectedCategory(category);
      if (route.name !== 'home' && route.name !== 'shop') {
        navigate('/shop');
      }
    },
    [route.name, navigate]
  );

  // Isolated full-screen Admin Workspace (hides Header, Footer, MobileBottomNav)
  if (route.isAdmin) {
    return (
      <>
        <AdminPage
          onVisitStore={() => {
            lockAdminSession();
            window.history.pushState({}, '', '/');
            setCurrentPath('/');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
        <ToastStack />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        selectedCategory={selectedCategory}
        onCategoryChange={handleCategoryChange}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1">
        {route.name === 'home' && (
          <StorefrontPage
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onClearSearch={() => setSearchQuery('')}
            onNavigate={navigate}
            onOpenProduct={handleOpenProduct}
            onQuickBuy={(p) => handleQuickBuy(p, 1)}
          />
        )}

        {route.name === 'shop' && (
          <ShopPage
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onOpenProduct={handleOpenProduct}
            onQuickBuy={(p) => handleQuickBuy(p, 1)}
          />
        )}

        {route.name === 'product-detail' && (
          <ProductDetailPage
            slug={route.param || ''}
            onNavigate={navigate}
            onQuickBuy={handleQuickBuy}
          />
        )}

        {route.name === 'cart' && <CartPage onNavigate={navigate} />}

        {route.name === 'checkout' && (
          <CheckoutPage onNavigate={navigate} onOrderSuccess={handleOrderSuccess} />
        )}

        {route.name === 'order-confirmation' && (
          <OrderConfirmationPage
            orderNumber={route.param || ''}
            onNavigate={navigate}
          />
        )}

        {route.name === 'track-order' && (
          <TrackOrderPage initialOrderNumber={route.param || ''} />
        )}

        {route.name === 'wishlist' && (
          <WishlistPage onNavigate={navigate} onQuickBuy={(p) => handleQuickBuy(p, 1)} />
        )}

        {route.name === 'account' && <AccountPage onNavigate={navigate} />}
      </main>

      <Footer
        onNavigate={navigate}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          navigate('/shop');
        }}
      />

      <MobileBottomNav
        activeRoute={route.name}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onNavigate={navigate}
      />

      <QuickOrderModal
        product={quickOrderState?.product || null}
        initialQuantity={quickOrderState?.quantity || 1}
        initialVariant={quickOrderState?.variant}
        onClose={() => setQuickOrderState(null)}
        onOrderSuccess={handleOrderSuccess}
      />

      <OrderSuccessBusModal
        order={busSuccessOrder}
        onTrackOrder={(orderNumber) => {
          setBusSuccessOrder(null);
          navigate(`/track-order/${encodeURIComponent(orderNumber)}`);
        }}
        onContinueShopping={() => {
          setBusSuccessOrder(null);
          navigate('/');
        }}
      />

      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
