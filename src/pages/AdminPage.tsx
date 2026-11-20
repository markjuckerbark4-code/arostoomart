import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Clock,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { ProductImage } from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { PRESET_IMAGE_OPTIONS } from '../data/initialData';
import { OrderStatus, ProductCategory } from '../types';
import { formatBDT, formatDateTime, getEffectivePrice } from '../utils/format';

interface AdminPageProps {
  onNavigateStorefront: () => void;
}

type AdminSection = 'overview' | 'orders' | 'products';

const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Processing', 'Delivered', 'Cancelled'];

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Winter Fashion',
  'Dates & Nuts',
  'Electronics',
  'Combo Offers',
];

function getStatusSelectClasses(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Processing':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'Pending':
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigateStorefront }) => {
  const {
    products,
    orders,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
    updateOrderStatus,
    addProduct,
    deleteProduct,
  } = useStore();

  // Login State
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Dashboard Navigation State
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Orders Filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');

  // Add Product Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Winter Fashion');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGE_OPTIONS[0].url);
  const [description, setDescription] = useState('');
  const [productMessage, setProductMessage] = useState('');

  const stats = useMemo(() => {
    const totalSales = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const totalProducts = products.length;
    return { totalSales, totalOrders, pendingOrders, totalProducts };
  }, [orders, products]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const success = loginAdmin(passwordInput);
    if (!success) {
      setLoginError('Invalid password. Try demo password: admin123');
    } else {
      setPasswordInput('');
    }
  };

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const numericDiscount = discountPrice ? Number(discountPrice) : undefined;

    if (!title.trim() || !numericPrice || numericPrice <= 0 || !description.trim()) {
      return;
    }

    addProduct({
      title,
      category,
      price: numericPrice,
      discountPrice: numericDiscount,
      image: imageUrl || PRESET_IMAGE_OPTIONS[0].url,
      description,
    });

    setTitle('');
    setPrice('');
    setDiscountPrice('');
    setDescription('');
    setProductMessage('Product added to storefront catalog.');
    window.setTimeout(() => setProductMessage(''), 3000);
  };

  /* ------------------------------------------------------------------ */
  /* Admin Login Screen                                                 */
  /* ------------------------------------------------------------------ */
  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Brand Summary Panel */}
          <div className="md:col-span-5 bg-slate-900 text-white p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-display font-extrabold text-lg mb-5">
                A
              </div>
              <h1 className="font-display text-xl font-bold tracking-tight">
                Arostoo Mart Admin
              </h1>
              <p className="text-xs text-emerald-400 font-medium mt-0.5">আরস্তু মার্ট</p>
              <p className="text-xs text-slate-300 leading-relaxed mt-4">
                Manage incoming Cash on Delivery orders, update fulfillment statuses, and publish or remove catalog items in real time.
              </p>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateStorefront();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-emerald-400 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Storefront</span>
              </a>
            </div>
          </div>

          {/* Login Form */}
          <div className="md:col-span-7 p-7 sm:p-8 flex flex-col justify-center">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Console Sign In
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your administrator password to continue.
                </p>
              </div>
              <Lock className="w-5 h-5 text-slate-400 shrink-0" />
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Demo password:{' '}
                  <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">
                    admin123
                  </code>
                </p>
              </div>

              {loginError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Sign In to Dashboard
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Authenticated Admin Dashboard                                      */
  /* ------------------------------------------------------------------ */
  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'Order Management', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'products', label: 'Product Management', icon: <Package className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile Admin Top Bar */}
      <header className="lg:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle admin navigation"
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-display font-bold text-slate-900">Arostoo Admin</span>
        </div>

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateStorefront();
          }}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          View Storefront
        </a>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-200 border-r border-slate-800 z-20 shrink-0`}
      >
        <div className="px-6 py-5 border-b border-slate-800 hidden lg:block">
          <p className="font-display text-lg font-bold text-white tracking-tight">
            Arostoo Mart
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Admin Console</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateStorefront();
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </a>
          <button
            type="button"
            onClick={logoutAdmin}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Admin /{' '}
                {activeSection === 'overview'
                  ? 'Overview'
                  : activeSection === 'orders'
                  ? 'Orders'
                  : 'Products'}
              </p>
              <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                {activeSection === 'overview' && 'Dashboard Overview'}
                {activeSection === 'orders' && 'Order Management'}
                {activeSection === 'products' && 'Product Catalog'}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSection('products')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {/* KPI Stat Grid (Always visible on Overview, compact summary) */}
          <section aria-label="Store Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Total Sales</span>
                <Banknote className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-slate-900 mt-2">
                {formatBDT(stats.totalSales)}
              </p>
              <p className="text-xs text-slate-500 mt-1">Excludes cancelled orders</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Total Orders</span>
                <ShoppingCart className="w-4 h-4 text-slate-600" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-slate-900 mt-2">
                {stats.totalOrders}
              </p>
              <p className="text-xs text-slate-500 mt-1">All recorded COD orders</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Pending Orders</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-amber-600 mt-2">
                {stats.pendingOrders}
              </p>
              <p className="text-xs text-slate-500 mt-1">Awaiting dispatch review</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Total Products</span>
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-slate-900 mt-2">
                {stats.totalProducts}
              </p>
              <p className="text-xs text-slate-500 mt-1">Active on storefront</p>
            </div>
          </section>

          {/* ------------------------------------------------------------ */}
          {/* Order Management Section (Shown on Overview and Orders tab)  */}
          {/* ------------------------------------------------------------ */}
          {(activeSection === 'overview' || activeSection === 'orders') && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {activeSection === 'overview' ? 'Recent Customer Orders' : 'All Customer Orders'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update fulfillment status directly; changes save to localStorage automatically.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {(['All', ...ORDER_STATUSES] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        orderStatusFilter === status
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No orders match the selected status filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Items & Delivery</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <span className="font-mono-num font-bold text-slate-900">
                              {order.id}
                            </span>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {formatDateTime(order.createdAt)}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top min-w-[200px]">
                            <p className="font-semibold text-slate-900">{order.customerName}</p>
                            <p className="font-mono-num text-xs text-slate-600 mt-0.5">
                              {order.phone}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2 max-w-xs">
                              {order.address}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top min-w-[220px]">
                            <ul className="space-y-1 text-xs text-slate-700">
                              {order.items.map((item) => (
                                <li key={`${order.id}-${item.productId}`} className="truncate max-w-xs">
                                  {item.title} ×{' '}
                                  <span className="font-mono-num font-semibold">
                                    {item.quantity}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <p className="text-xs text-slate-500 mt-1">
                              {order.deliveryZone === 'inside_dhaka'
                                ? 'Inside Dhaka (৳60)'
                                : 'Outside Dhaka (৳120)'}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <span className="font-mono-num font-bold text-slate-900">
                              {formatBDT(order.total)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <select
                              aria-label={`Order ${order.id} status`}
                              value={order.status}
                              onChange={(e) =>
                                updateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-600 ${getStatusSelectClasses(
                                order.status
                              )}`}
                            >
                              {ORDER_STATUSES.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {statusOption}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ------------------------------------------------------------ */}
          {/* Product Management Section                                   */}
          {/* ------------------------------------------------------------ */}
          {(activeSection === 'overview' || activeSection === 'products') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Add Product Form */}
              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Add New Product
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-5">
                  New items appear immediately on the customer storefront.
                </p>

                <form onSubmit={handleAddProductSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="prod-title"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Product Title
                    </label>
                    <input
                      id="prod-title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Kashmiri Pashmina Shawl"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prod-category"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Category
                    </label>
                    <select
                      id="prod-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ProductCategory)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="prod-price"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Price (৳)
                      </label>
                      <input
                        id="prod-price"
                        type="number"
                        min={1}
                        required
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="2500"
                        className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="prod-discount"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Discount Price (৳)
                      </label>
                      <input
                        id="prod-discount"
                        type="number"
                        min={0}
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value)}
                        placeholder="Optional"
                        className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="prod-image"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Image URL
                    </label>
                    <input
                      id="prod-image"
                      type="text"
                      required
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="/src/assets/images/..."
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PRESET_IMAGE_OPTIONS.slice(0, 6).map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setImageUrl(preset.url)}
                          className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                            imageUrl === preset.url
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="prod-desc"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Description
                    </label>
                    <textarea
                      id="prod-desc"
                      rows={3}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Key product specifications, fabric or origin details..."
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none resize-none"
                    />
                  </div>

                  {productMessage && (
                    <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                      {productMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Publish Product to Storefront
                  </button>
                </form>
              </section>

              {/* Existing Products Table */}
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Active Storefront Products
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {products.length} items currently published
                    </p>
                  </div>
                </div>

                {products.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No products in catalog. Add a product using the form.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {products.map((product) => {
                      const effective = getEffectivePrice(product);
                      const hasDiscount = effective < product.price;
                      return (
                        <div
                          key={product.id}
                          className="p-4 flex items-center gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200/60">
                            <ProductImage
                              src={product.image}
                              alt={product.title}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-500">
                              {product.category}
                            </p>
                            <h3 className="text-sm font-semibold text-slate-900 truncate">
                              {product.title}
                            </h3>
                            <div className="flex items-baseline gap-2 mt-0.5">
                              <span className="font-mono-num text-xs font-bold text-slate-900">
                                {formatBDT(effective)}
                              </span>
                              {hasDiscount && (
                                <span className="font-mono-num text-[11px] text-slate-400 line-through">
                                  {formatBDT(product.price)}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteProduct(product.id)}
                            aria-label={`Delete ${product.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
