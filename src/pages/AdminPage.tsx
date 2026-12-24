import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Banknote,
  BarChart3,
  Clock,
  Cloud,
  CloudOff,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FolderTree,
  LayoutDashboard,
  Lock,
  Menu,
  MessageCircle,
  MessageSquare,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { AdminLoginModal } from '../components/admin/AdminLoginModal';
import { AdminOrderDetailsModal } from '../components/admin/AdminOrderDetailsModal';
import { InvoiceModal } from '../components/admin/InvoiceModal';
import { ProductEditorModal } from '../components/admin/ProductEditorModal';
import { ProductImage } from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { PRESET_IMAGE_OPTIONS } from '../data/initialData';
import {
  Category,
  Coupon,
  CourierPartner,
  Order,
  OrderStatus,
  Product,
  ProductBadge,
  StockStatus,
} from '../types';
import {
  formatBDT,
  formatDateTime,
  formatFullDateTime,
  generateTrackingId,
  getEffectivePrice,
  getStockStatus,
} from '../utils/format';
import { buildWhatsAppUrl, sanitizePhone, sanitizeSlug } from '../utils/security';

interface AdminPageProps {
  onVisitStore: () => void;
}

type AdminTab =
  | 'overview'
  | 'reports'
  | 'products'
  | 'categories'
  | 'orders'
  | 'coupons'
  | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const COURIERS: Array<Exclude<CourierPartner, ''>> = [
  'Steadfast',
  'Pathao',
  'RedX',
  'Sundarban',
];

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Processing: 'bg-sky-50 text-sky-800 border-sky-200',
  Shipped: 'bg-purple-50 text-purple-800 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const AdminPage: React.FC<AdminPageProps> = ({ onVisitStore }) => {
  const {
    products,
    categories,
    orders,
    coupons,
    settings,
    smsLogs,
    cloudConnected,
    isCloudAdmin,
    isAdminSessionUnlocked,
    lockAdminSession,
    signInWithGoogle,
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
    changeAdminPassword,
    exportBackupJson,
    importBackupJson,
    syncLocalToCloud,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Modals
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [detailsOrder, setDetailsOrder] = useState<Order | null>(null);
  const [productEditorOpen, setProductEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [courierModalOrder, setCourierModalOrder] = useState<Order | null>(null);
  const [courierChoice, setCourierChoice] = useState<Exclude<CourierPartner, ''>>('Steadfast');
  const [trackingInput, setTrackingInput] = useState('');

  // Products filters
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('All');
  const [prodStockFilter, setProdStockFilter] = useState<'all' | StockStatus>('all');
  const [prodBadgeFilter, setProdBadgeFilter] = useState<'all' | ProductBadge>('all');

  // Orders filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [orderCourierFilter, setOrderCourierFilter] = useState<'All' | string>('All');

  // Category editor state
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catImage, setCatImage] = useState(PRESET_IMAGE_OPTIONS[0].url);

  // Coupon editor state
  const [cpnEditId, setCpnEditId] = useState<string | null>(null);
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percent' | 'fixed'>('percent');
  const [cpnValue, setCpnValue] = useState('10');
  const [cpnMinOrder, setCpnMinOrder] = useState('1000');
  const [cpnDesc, setCpnDesc] = useState('');

  // Store settings form
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [testSmsPhone, setTestSmsPhone] = useState(settings.hotline);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwStatus, setPwStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync live cloud settings changes into the Settings tab form
  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  // Keep metrics derived
  const kpis = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = validOrders.reduce((s, o) => s + o.total, 0);
    const pending = orders.filter((o) => o.status === 'Pending').length;
    const shipped = orders.filter((o) => o.status === 'Shipped').length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const lowStock = products.filter((p) => getStockStatus(p) !== 'in_stock');
    return {
      revenue,
      totalOrders: orders.length,
      pending,
      shipped,
      delivered,
      lowStock,
      avgOrderValue: validOrders.length > 0 ? revenue / validOrders.length : 0,
    };
  }, [orders, products]);

  const courierStats = useMemo(() => {
    return COURIERS.map((courier) => {
      const matched = orders.filter((o) => o.courier === courier);
      const deliveredCount = matched.filter((o) => o.status === 'Delivered').length;
      const revenue = matched
        .filter((o) => o.status !== 'Cancelled')
        .reduce((s, o) => s + o.total, 0);
      return {
        courier,
        orders: matched.length,
        delivered: deliveredCount,
        revenue,
        successRate: matched.length > 0 ? Math.round((deliveredCount / matched.length) * 100) : 0,
      };
    });
  }, [orders]);

  const categorySales = useMemo(() => {
    const map = new Map<string, { revenue: number; units: number }>();
    orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        o.items.forEach((item) => {
          const prod = products.find((p) => p.id === item.productId);
          const cat = prod?.category || 'Other';
          const prev = map.get(cat) || { revenue: 0, units: 0 };
          map.set(cat, {
            revenue: prev.revenue + item.price * item.quantity,
            units: prev.units + item.quantity,
          });
        });
      });
    return Array.from(map.entries()).sort((a, b) => b[1].revenue - a[1].revenue);
  }, [orders, products]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCatFilter !== 'All' && p.category !== prodCatFilter) return false;
      if (prodStockFilter !== 'all' && getStockStatus(p) !== prodStockFilter) return false;
      if (prodBadgeFilter !== 'all' && !(p.badges || []).includes(prodBadgeFilter)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.titleBn || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
      );
    });
  }, [products, prodSearch, prodCatFilter, prodStockFilter, prodBadgeFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (orderCourierFilter !== 'All') {
        if (orderCourierFilter === 'Unassigned' && o.courier) return false;
        if (orderCourierFilter !== 'Unassigned' && o.courier !== orderCourierFilter) return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        (o.trackingId || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter, orderCourierFilter]);

  // If password gate is locked, render AdminLoginModal fullscreen
  if (!isAdminSessionUnlocked) {
    return (
      <AdminLoginModal
        onExitToStore={() => {
          lockAdminSession();
          onVisitStore();
        }}
      />
    );
  }

  const handleLockAndExit = () => {
    lockAdminSession();
    onVisitStore();
  };

  const openCourierModal = (order: Order) => {
    setCourierModalOrder(order);
    const chosen = (order.courier || 'Steadfast') as Exclude<CourierPartner, ''>;
    setCourierChoice(chosen);
    setTrackingInput(order.trackingId || generateTrackingId(chosen));
  };

  const handleAssignCourierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courierModalOrder) return;
    await assignOrderCourier(courierModalOrder.id, courierChoice, trackingInput);
    setCourierModalOrder(null);
  };

  const handleSendOrderSms = async (order: Order) => {
    const msg = `Dear ${order.customerName}, your ${settings.storeName} order ${order.orderNumber} (${formatBDT(order.total)}) is ${order.status}${order.courier ? ` via ${order.courier} [${order.trackingId}]` : ''}.`;
    await sendSmsNotification(order.phone, msg, order.orderNumber);
    showToast(`SMS queued for ${order.phone}.`, 'success');
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await saveCategory({
      id: catEditId || undefined,
      name: catName.trim(),
      nameBn: catNameBn.trim() || catName.trim(),
      slug: catSlug.trim() || sanitizeSlug(catName),
      image: catImage.trim() || PRESET_IMAGE_OPTIONS[0].url,
      order: catEditId
        ? categories.find((c) => c.id === catEditId)?.order ?? categories.length + 1
        : categories.length + 1,
    });
    setCatEditId(null);
    setCatName('');
    setCatNameBn('');
    setCatSlug('');
  };

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpnCode.trim() || Number(cpnValue) <= 0) return;
    await saveCoupon({
      id: cpnEditId || undefined,
      code: cpnCode.trim().toUpperCase(),
      type: cpnType,
      value: Number(cpnValue),
      minOrder: Math.max(0, Number(cpnMinOrder) || 0),
      active: true,
      description: cpnDesc.trim() || `${cpnType === 'percent' ? `${cpnValue}%` : `৳${cpnValue}`} discount`,
    });
    setCpnEditId(null);
    setCpnCode('');
    setCpnValue('10');
    setCpnMinOrder('1000');
    setCpnDesc('');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(settingsDraft);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwStatus('');
    const result = await changeAdminPassword(currentPw, newPw);
    if (!result.ok) {
      setPwStatus(result.error || 'Failed to update password.');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setPwStatus('Password updated successfully.');
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arostoo-mart-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exported.', 'success');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importBackupJson(text);
    if (!res.ok) {
      showToast(res.error || 'Import failed.', 'error');
    }
    e.target.value = '';
  };

  const navTabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Overview & KPIs', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'reports', label: 'Sales & Courier', icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: 'products',
      label: 'Products & Stock',
      icon: <Package className="w-4 h-4" />,
      badge: kpis.lowStock.length > 0 ? kpis.lowStock.length : undefined,
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: <FolderTree className="w-4 h-4" />,
      badge: categories.length,
    },
    {
      id: 'orders',
      label: 'Orders & Dispatch',
      icon: <ShoppingBag className="w-4 h-4" />,
      badge: kpis.pending > 0 ? kpis.pending : undefined,
    },
    {
      id: 'coupons',
      label: 'Vouchers & Coupons',
      icon: <Ticket className="w-4 h-4" />,
      badge: coupons.filter((c) => c.active).length,
    },
    { id: 'settings', label: 'Store Controls', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* Isolated Admin Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle admin sidebar"
            className="lg:hidden p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="w-9 h-9 rounded-xl bg-[#f85606] text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0">
            AP
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-bold truncate leading-tight">
              {settings.storeName} — Admin
            </p>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Isolated Management Workspace
            </p>
          </div>

          <span
            className={`hidden md:inline-flex items-center gap-1.5 ml-2 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              isCloudAdmin
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : cloudConnected
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {cloudConnected ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            <span>
              {isCloudAdmin ? 'Cloud Live' : cloudConnected ? 'Local + Cloud Read' : 'Offline Cache'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isCloudAdmin && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="sm:hidden">Cloud</span>
              <span className="hidden sm:inline">Enable Cloud Sync</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLockAndExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Visit Live Store</span>
          </button>
          <button
            type="button"
            onClick={handleLockAndExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lock / Logout</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Sidebar Drawer / Fixed Desktop Rail */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-20 bg-slate-950/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          className={`${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 fixed lg:sticky top-16 left-0 z-20 w-64 h-[calc(100vh-4rem)] bg-white border-r border-slate-200 transition-transform duration-200 flex flex-col shrink-0 overflow-y-auto`}
        >
          <nav className="p-3 space-y-1 flex-1">
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'settings') setSettingsDraft(settings);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {tab.icon}
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono-num font-bold ${
                        isActive
                          ? 'bg-[#f85606] text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {/* Cloud Sync Banner (visible on both mobile & desktop when not connected as Cloud Admin) */}
          {!isCloudAdmin && (
            <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>লাইভ ক্লাউড সিঙ্ক বন্ধ আছে (Local Mode)</span>
                </p>
                <p className="text-xs text-amber-900/80 leading-relaxed">
                  সব ডিভাইসে লাইভ প্রোডাক্ট/ক্যাটাগরি আপডেট করতে এবং নতুন অর্ডার সাথে সাথে এখানে দেখতে{' '}
                  <strong>markjuckerbark4@gmail.com</strong> দিয়ে Google অ্যাকাউন্ট কানেক্ট করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Connect Google Cloud Sync</span>
              </button>
            </div>
          )}

          {isCloudAdmin && (
            <div className="mb-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                <Cloud className="w-4 h-4 text-emerald-600" />
                <span>Live Cloud Sync চালু আছে — সব পরিবর্তন ও অর্ডার সাথে সাথে আপডেট হবে।</span>
              </span>
              <button
                type="button"
                onClick={() => void syncLocalToCloud()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Push Local to Cloud</span>
              </button>
            </div>
          )}

          {/* 1. OVERVIEW & KPIs */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Total Revenue</span>
                    <Banknote className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="font-mono-num text-2xl font-extrabold text-slate-900 mt-2">
                    {formatBDT(kpis.revenue)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Avg order: {formatBDT(kpis.avgOrderValue)}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Total Orders</span>
                    <ShoppingBag className="w-4 h-4 text-slate-700" />
                  </div>
                  <p className="font-mono-num text-2xl font-extrabold text-slate-900 mt-2">
                    {kpis.totalOrders}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{kpis.delivered} delivered</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Pending Orders</span>
                    <Clock className="w-4 h-4 text-amber-500" />
                  </div>
                  <p className="font-mono-num text-2xl font-extrabold text-amber-600 mt-2">
                    {kpis.pending}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Awaiting confirmation</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Shipped Orders</span>
                    <Truck className="w-4 h-4 text-[#f85606]" />
                  </div>
                  <p className="font-mono-num text-2xl font-extrabold text-slate-900 mt-2">
                    {kpis.shipped}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">In transit with courier</p>
                </div>
              </div>

              {/* Low Stock Alert Strip */}
              {kpis.lowStock.length > 0 && (
                <section className="bg-white border border-amber-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Low / Out-of-Stock Alerts ({kpis.lowStock.length})</span>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {kpis.lowStock.map((p) => (
                      <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                            <ProductImage src={p.image} alt={p.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{p.title}</p>
                            <p className="text-xs text-slate-500">
                              SKU: {p.sku} ·{' '}
                              <span className={p.stock <= 0 ? 'text-rose-600 font-bold' : 'text-amber-700 font-bold'}>
                                {p.stock <= 0 ? 'Out of Stock' : `Only ${p.stock} left`}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void quickRestockProduct(p.id, 15)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          Restock +15
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Recent Orders Table */}
              <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-[#f85606] hover:underline cursor-pointer"
                  >
                    View All Orders
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4 text-right">Quick Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.slice(0, 6).map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono-num font-bold text-slate-900">
                            {order.orderNumber}
                            <p className="text-[11px] font-normal text-slate-500">
                              {formatDateTime(order.createdAt)}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{order.customerName}</p>
                            <p className="font-mono-num text-slate-500">{order.phone}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-md border font-semibold ${STATUS_BADGE_CLASSES[order.status]}`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold">
                            {formatBDT(order.total)}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInvoiceOrder(order)}
                                title="Print Invoice"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={buildWhatsAppUrl(
                                  order.phone,
                                  `Hello ${order.customerName}, your ${settings.storeName} order ${order.orderNumber} (${formatBDT(order.total)}) is ${order.status}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="WhatsApp"
                                className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={`tel:${sanitizePhone(order.phone)}`}
                                title="Call Customer"
                                className="p-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 hover:bg-blue-100"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 2. SALES & COURIER REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">
                  Sales & Courier Performance Reports
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Breakdown by category revenue and courier partner dispatch success.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Courier Breakdown */}
                <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200">
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Courier Partner Breakdown
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {courierStats.map((stat) => (
                      <div key={stat.courier} className="p-4 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-bold text-slate-900">{stat.courier}</span>
                          <span className="font-mono-num text-xs font-semibold text-emerald-700">
                            {formatBDT(stat.revenue)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>
                            {stat.orders} parcel(s) · {stat.delivered} delivered
                          </span>
                          <span className="font-mono-num font-semibold">
                            {stat.successRate}% delivery rate
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-[#f85606] rounded-full transition-all"
                            style={{ width: `${stat.successRate}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Category Sales */}
                <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200">
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Revenue by Category
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {categorySales.length === 0 ? (
                      <p className="p-6 text-xs text-slate-500 text-center">No sales data yet.</p>
                    ) : (
                      categorySales.map(([cat, data]) => {
                        const share =
                          kpis.revenue > 0 ? Math.round((data.revenue / kpis.revenue) * 100) : 0;
                        return (
                          <div key={cat} className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-semibold text-slate-900">{cat}</span>
                              <span className="font-mono-num font-bold text-slate-900">
                                {formatBDT(data.revenue)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span>{data.units} unit(s) sold</span>
                              <span className="font-mono-num">{share}% share</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-emerald-600 rounded-full"
                                style={{ width: `${share}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 3. PRODUCTS & STOCK */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Products & Inventory ({filteredProducts.length})
                  </h1>
                  <p className="text-xs text-slate-500">
                    Manage bilingual names, pricing, galleries, variants, stock thresholds & badges.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
              </div>

              {/* Filter Toolbar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="English, Bangla, brand or SKU..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#f85606] focus:outline-none"
                  />
                </div>
                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="All">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={prodStockFilter}
                  onChange={(e) => setProdStockFilter(e.target.value as 'all' | StockStatus)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="all">All Stock Status</option>
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
                <select
                  value={prodBadgeFilter}
                  onChange={(e) => setProdBadgeFilter(e.target.value as 'all' | ProductBadge)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="all">All Badges</option>
                  <option value="Flash Sale">Flash Sale</option>
                  <option value="Mall Verified">Mall Verified</option>
                  <option value="Free Delivery">Free Delivery</option>
                  <option value="Best Selling">Best Selling</option>
                  <option value="New Arrival">New Arrival</option>
                  <option value="Offer">Offer</option>
                </select>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Category / Brand</th>
                        <th className="py-3 px-4 text-right">Price</th>
                        <th className="py-3 px-4 text-center">Stock</th>
                        <th className="py-3 px-4">Badges</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((p) => {
                        const status = getStockStatus(p);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 min-w-[230px]">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                  <ProductImage src={p.image} alt={p.title} className="w-full h-full object-cover" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 truncate max-w-[220px]">
                                    {p.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate max-w-[220px]">
                                    {p.titleBn}
                                  </p>
                                  <p className="text-[10px] font-mono-num text-slate-400">
                                    SKU: {p.sku}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <p className="font-medium text-slate-800">{p.category}</p>
                              <p className="text-[11px] text-slate-500">{p.brand}</p>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap font-mono-num">
                              <p className="font-bold text-slate-900">
                                {formatBDT(getEffectivePrice(p))}
                              </p>
                              {p.discountPrice && (
                                <p className="text-[11px] text-slate-400 line-through">
                                  {formatBDT(p.price)}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-md font-mono-num font-bold ${
                                  status === 'out_of_stock'
                                    ? 'bg-rose-50 text-rose-700'
                                    : status === 'low_stock'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {p.stock}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap gap-1 max-w-[180px]">
                                {(p.badges || []).map((b) => (
                                  <span
                                    key={b}
                                    className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold"
                                  >
                                    {b}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void quickRestockProduct(p.id, 15)}
                                  className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px] cursor-pointer"
                                >
                                  +15
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setProductEditorOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                  aria-label={`Edit ${p.title}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deleteProduct(p.id)}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                                  aria-label={`Delete ${p.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleCategorySubmit}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
              >
                <h2 className="font-display text-base font-bold text-slate-900">
                  {catEditId ? 'Edit Category' : 'Add Category'}
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category Name (English)*
                  </label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => {
                      setCatName(e.target.value);
                      if (!catEditId) setCatSlug(sanitizeSlug(e.target.value));
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bangla Name (বাংলা নাম)
                  </label>
                  <input
                    type="text"
                    value={catNameBn}
                    onChange={(e) => setCatNameBn(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL</label>
                  <input
                    type="text"
                    value={catImage}
                    onChange={(e) => setCatImage(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {catEditId ? 'Save Category' : 'Add Category'}
                  </button>
                  {catEditId && (
                    <button
                      type="button"
                      onClick={() => {
                        setCatEditId(null);
                        setCatName('');
                        setCatNameBn('');
                        setCatSlug('');
                      }}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Store Categories ({categories.length})
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {categories.map((cat: Category, idx) => {
                    const count = products.filter((p) => p.category === cat.name).length;
                    return (
                      <div key={cat.id} className="p-4 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <ProductImage src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900">{cat.name}</p>
                          <p className="text-xs text-slate-500">
                            {cat.nameBn} · /{cat.slug} · {count} products
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void reorderCategory(cat.id, 'up')}
                            aria-label="Move up"
                            className="p-1.5 rounded border border-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={() => void reorderCategory(cat.id, 'down')}
                            aria-label="Move down"
                            className="p-1.5 rounded border border-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCatEditId(cat.id);
                              setCatName(cat.name);
                              setCatNameBn(cat.nameBn);
                              setCatSlug(cat.slug);
                              setCatImage(cat.image);
                            }}
                            className="p-1.5 rounded border border-slate-200 text-slate-700 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteCategory(cat.id)}
                            className="p-1.5 rounded border border-slate-200 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. ORDERS & DISPATCH */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Orders & Dispatch ({filteredOrders.length})
                  </h1>
                  <p className="text-xs text-slate-500">
                    Real-time incoming orders from Quick Order & Checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void syncOrdersNow()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh / Sync</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Order #, customer, phone, tracking..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as 'All' | OrderStatus)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="All">All Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={orderCourierFilter}
                  onChange={(e) => setOrderCourierFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="All">All Couriers</option>
                  <option value="Unassigned">Unassigned</option>
                  {COURIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Order #</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Courier & Tracking</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 whitespace-nowrap align-top">
                            <p className="font-mono-num font-bold text-slate-900">
                              {order.orderNumber}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatDateTime(order.createdAt)}
                            </p>
                          </td>
                          <td className="py-3 px-4 align-top min-w-[180px]">
                            <p className="font-semibold text-slate-900">{order.customerName}</p>
                            <p className="font-mono-num text-slate-600">{order.phone}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-1 max-w-[200px]">
                              {order.address}
                            </p>
                          </td>
                          <td className="py-3 px-4 align-top whitespace-nowrap">
                            {order.courier ? (
                              <div>
                                <p className="font-semibold text-slate-900">{order.courier}</p>
                                <p className="font-mono-num text-[11px] text-slate-500">
                                  {order.trackingId}
                                </p>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openCourierModal(order)}
                                className="px-2.5 py-1 rounded-lg bg-[#f85606]/10 text-[#f85606] font-semibold hover:bg-[#f85606]/20 cursor-pointer"
                              >
                                Assign Courier
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right align-top font-mono-num font-bold whitespace-nowrap">
                            {formatBDT(order.total)}
                            <p className="text-[10px] font-normal text-slate-500">
                              {order.paymentMethod === 'cod' ? 'COD' : 'bKash/Nagad'}
                            </p>
                          </td>
                          <td className="py-3 px-4 align-top whitespace-nowrap">
                            <select
                              value={order.status}
                              onChange={(e) =>
                                void updateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer ${STATUS_BADGE_CLASSES[order.status]}`}
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4 align-top whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailsOrder(order)}
                                title="Order Details"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openCourierModal(order)}
                                title="Assign Courier"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                              >
                                <Truck className="w-3.5 h-3.5 text-[#f85606]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInvoiceOrder(order)}
                                title="Print Invoice"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSendOrderSms(order)}
                                title="Send SMS"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={buildWhatsAppUrl(
                                  order.phone,
                                  `Hello ${order.customerName}, your order ${order.orderNumber} (${formatBDT(order.total)}) is ${order.status}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="WhatsApp"
                                className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={`tel:${sanitizePhone(order.phone)}`}
                                title="Call"
                                className="p-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-800"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => void deleteOrder(order.id)}
                                title="Delete Order"
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. VOUCHERS & COUPONS */}
          {activeTab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleCouponSubmit}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
              >
                <h2 className="font-display text-base font-bold text-slate-900">
                  {cpnEditId ? 'Edit Coupon' : 'Create Voucher / Coupon'}
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Coupon Code*
                  </label>
                  <input
                    type="text"
                    required
                    value={cpnCode}
                    onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                    placeholder="EID2026"
                    className="w-full px-3 py-2 text-sm font-mono font-bold uppercase rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                    <select
                      value={cpnType}
                      onChange={(e) => setCpnType(e.target.value as 'percent' | 'fixed')}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <option value="percent">Percentage (%)</option>
                      <option value="fixed">Fixed (৳)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Value*</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={cpnValue}
                      onChange={(e) => setCpnValue(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Minimum Order (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cpnMinOrder}
                    onChange={(e) => setCpnMinOrder(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={cpnDesc}
                    onChange={(e) => setCpnDesc(e.target.value)}
                    placeholder="10% off orders above ৳2,000"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {cpnEditId ? 'Update Coupon' : 'Save Coupon'}
                </button>
              </form>

              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Active & Saved Vouchers ({coupons.length})
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {coupons.map((cpn: Coupon) => (
                    <div key={cpn.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-sm text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                            {cpn.code}
                          </span>
                          <span className="text-xs font-bold text-[#f85606]">
                            {cpn.type === 'percent' ? `${cpn.value}% OFF` : `${formatBDT(cpn.value)} OFF`}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              cpn.active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {cpn.active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {cpn.description} · Min order: {formatBDT(cpn.minOrder)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleCouponActive(cpn.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          {cpn.active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCpnEditId(cpn.id);
                            setCpnCode(cpn.code);
                            setCpnType(cpn.type);
                            setCpnValue(String(cpn.value));
                            setCpnMinOrder(String(cpn.minOrder));
                            setCpnDesc(cpn.description);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteCoupon(cpn.id)}
                          className="p-1.5 rounded-lg border border-slate-200 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. STORE CONTROLS & SECURITY */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Store Profile, Delivery & Announcement Bar
                    </h2>
                    <p className="text-xs text-slate-500">
                      Changes update Header, Footer, Quick Order, and Checkout immediately.
                    </p>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Settings
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name</label>
                    <input
                      type="text"
                      value={settingsDraft.storeName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, storeName: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.tagline}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Hotline / Phone</label>
                    <input
                      type="text"
                      value={settingsDraft.hotline}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, hotline: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.whatsapp}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={settingsDraft.email}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Office Address
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.address}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Inside Dhaka Charge (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.insideDhakaCharge}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          insideDhakaCharge: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Outside Dhaka Charge (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.outsideDhakaCharge}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          outsideDhakaCharge: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Free Delivery Threshold (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          freeDeliveryThreshold: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.announcementEnabled}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          announcementEnabled: e.target.checked,
                        })
                      }
                    />
                    <span>Show Top Announcement Bar</span>
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.announcementText}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    About Us Text
                  </label>
                  <textarea
                    rows={3}
                    value={settingsDraft.aboutUs}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, aboutUs: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Password & Security */}
                <form
                  onSubmit={handlePasswordChange}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Change Admin Password
                  </h2>
                  <input
                    type="password"
                    required
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                  />
                  <input
                    type="password"
                    required
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New password (min 4 chars)"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50"
                  />
                  {pwStatus && (
                    <p className="text-xs font-medium text-emerald-700">{pwStatus}</p>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Update Admin Password
                  </button>
                </form>

                {/* Backup Export / Import */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    JSON Backup & Restore
                  </h2>
                  <p className="text-xs text-slate-500">
                    Export all products, categories, orders, coupons, SMS logs, and store settings
                    as a single JSON snapshot.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export JSON Backup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Import JSON Backup</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {/* SMS Gateway & Logs */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      SMS Gateway & Log History
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sender ID: <span className="font-mono font-bold">{settings.smsSenderId}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="tel"
                      value={testSmsPhone}
                      onChange={(e) => setTestSmsPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="px-3 py-1.5 text-xs font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void sendSmsNotification(
                          testSmsPhone,
                          `Test SMS from ${settings.storeName} gateway verified.`
                        );
                        showToast('Test SMS logged.', 'success');
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Send Test SMS
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                  {smsLogs.map((log) => (
                    <div key={log.id} className="p-3 text-xs flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono-num font-bold text-slate-900">
                          {log.phone}{' '}
                          {log.orderNumber && (
                            <span className="text-slate-500 font-normal">· {log.orderNumber}</span>
                          )}
                        </p>
                        <p className="text-slate-600 mt-0.5">{log.message}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {formatFullDateTime(log.createdAt)} · {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Assign Courier Modal */}
      {courierModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setCourierModalOrder(null)}
        >
          <form
            onSubmit={handleAssignCourierSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Assign Courier · {courierModalOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setCourierModalOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Courier Partner
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COURIERS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCourierChoice(c);
                      setTrackingInput(generateTrackingId(c));
                    }}
                    className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      courierChoice === c
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tracking ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => setTrackingInput(generateTrackingId(courierChoice))}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Generate
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs font-semibold cursor-pointer"
            >
              Assign & Mark Shipped
            </button>
          </form>
        </div>
      )}

      <ProductEditorModal
        isOpen={productEditorOpen}
        editingProduct={editingProduct}
        categories={categories}
        onClose={() => setProductEditorOpen(false)}
        onSave={async (data) => {
          await saveProduct(data);
        }}
      />

      <AdminOrderDetailsModal
        order={detailsOrder}
        settings={settings}
        onClose={() => setDetailsOrder(null)}
        onPrintInvoice={(o) => {
          setDetailsOrder(null);
          setInvoiceOrder(o);
        }}
        onSendSms={(o) => void handleSendOrderSms(o)}
        onAssignCourier={(o) => {
          setDetailsOrder(null);
          openCourierModal(o);
        }}
      />

      <InvoiceModal
        order={invoiceOrder}
        settings={settings}
        onClose={() => setInvoiceOrder(null)}
      />
    </div>
  );
};
