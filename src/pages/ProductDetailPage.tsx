import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import {
  formatBDT,
  getDiscountPercent,
  getEffectivePrice,
  getStockStatus,
} from '../utils/format';
import { buildWhatsAppUrl, sanitizePhone } from '../utils/security';

interface ProductDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
  onQuickBuy: (product: Product, quantity?: number, variant?: string) => void;
}

type InfoTab = 'description' | 'specs' | 'storage' | 'reviews';

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  slug,
  onNavigate,
  onQuickBuy,
}) => {
  const { products, settings, addToCart, toggleWishlist, isInWishlist, showToast } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || products.find((p) => p.id === slug),
    [products, slug]
  );

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<InfoTab>('description');

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setActiveTab('description');
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0]);
    } else {
      setSelectedVariant('');
    }
  }, [product?.id]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCat = products.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = products.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [product, products]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Product not found</h1>
        <p className="text-sm text-slate-500 mt-2">
          The product you are looking for may have been removed or moved.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-6 px-5 py-2.5 rounded-xl bg-[#f85606] text-white text-sm font-bold cursor-pointer"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const gallery =
    product.images && product.images.length > 0 ? product.images : [product.image];
  const effectivePrice = getEffectivePrice(product);
  const discountPercent = getDiscountPercent(product);
  const savings = Math.max(0, product.price - effectivePrice);
  const stockStatus = getStockStatus(product);
  const wishlisted = isInWishlist(product.id);
  const outOfStock = stockStatus === 'out_of_stock';

  const currentUrl = `${window.location.origin}/product-detail/${product.slug}`;
  const waText = `Hello ${settings.storeName}, I want to order:\nProduct: ${product.title}\n${selectedVariant ? `Variant: ${selectedVariant}\n` : ''}Quantity: ${quantity}\nTotal Price: ${formatBDT(effectivePrice * quantity)}\nLink: ${currentUrl}`;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      showToast('Product link copied to clipboard!', 'success');
    } catch {
      showToast('Link ready to share from address bar.', 'info');
    }
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(product.id, quantity, selectedVariant || undefined);
    onNavigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#f85606] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shop</span>
        </button>

        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="font-mono-num">
            SKU: <strong className="text-slate-800">{product.sku}</strong>
          </span>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Main PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
            <ProductImage
              src={gallery[selectedImage] || product.image}
              alt={product.title}
              className="w-full h-full object-cover"
            />
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-[#f85606] text-white text-xs font-extrabold shadow-md">
                {discountPercent}% OFF
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center shadow-md cursor-pointer transition-colors ${
                wishlisted
                  ? 'bg-rose-500 text-white'
                  : 'bg-white/95 text-slate-600 hover:text-rose-500'
              }`}
            >
              <Heart className="w-5 h-5" fill={wishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    selectedImage === idx
                      ? 'border-[#f85606] ring-2 ring-[#f85606]/20'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={img} alt={`${product.title} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Info & Purchase Controls */}
        <div className="lg:col-span-6 space-y-5">
          {/* Brand, Unit & Title */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                {product.brand}
              </span>
              <span className="text-slate-500">· {product.unit}</span>
              <span className="text-slate-500">· {product.category}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {product.title}
            </h1>
            {product.titleBn && (
              <p className="text-base font-medium text-slate-600">{product.titleBn}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
              <div className="flex flex-wrap gap-1.5 text-xs text-slate-500">
                {(product.tags || []).slice(0, 4).map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Special Price Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Special Price
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-num text-3xl font-extrabold text-[#f85606]">
                {formatBDT(effectivePrice)}
              </span>
              {discountPercent > 0 && (
                <span className="font-mono-num text-base text-slate-400 line-through">
                  {formatBDT(product.price)}
                </span>
              )}
              {savings > 0 && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                  You Save: {formatBDT(savings)} ({discountPercent}%)
                </span>
              )}
            </div>

            {/* Live Stock Status */}
            <div className="pt-1 text-xs font-semibold">
              {stockStatus === 'out_of_stock' ? (
                <span className="text-rose-600">Out of Stock — Restocking soon</span>
              ) : stockStatus === 'low_stock' ? (
                <span className="text-amber-700">
                  Low Stock Warning — Only {product.stock} left in stock!
                </span>
              ) : (
                <span className="text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  In Stock ({product.stock} available)
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {/* Variants */}
          {product.variants && product.variants.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Select Option
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selectedVariant === v
                        ? 'bg-[#0a192f] text-white border-[#0a192f]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Quantity
            </span>
            <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white">
              <button
                type="button"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-10 flex items-center justify-center hover:bg-slate-50 rounded-l-xl disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-mono-num text-sm font-bold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-10 flex items-center justify-center hover:bg-slate-50 rounded-r-xl disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4 Action Buttons in 2x2 Grid on both Mobile & Desktop */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-1">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product.id, quantity, selectedVariant || undefined)}
              className="py-3 sm:py-3.5 px-2.5 sm:px-4 rounded-xl bg-[#f85606] hover:bg-[#e04c04] active:scale-[0.98] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm cursor-pointer transition-all whitespace-nowrap"
            >
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span>ADD TO CART</span>
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="py-3 sm:py-3.5 px-2.5 sm:px-4 rounded-xl bg-[#0a192f] hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm cursor-pointer transition-all whitespace-nowrap"
            >
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>BUY NOW</span>
            </button>

            <a
              href={buildWhatsAppUrl(settings.whatsapp, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 sm:py-3 px-2 sm:px-4 rounded-xl bg-[#10b981] hover:bg-emerald-600 active:scale-[0.98] text-white text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">WhatsApp</span>
              <span className="hidden sm:inline">Order On WhatsApp</span>
            </a>

            <a
              href={`tel:${sanitizePhone(settings.hotline)}`}
              className="py-2.5 sm:py-3 px-2 sm:px-4 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 active:scale-[0.98] text-white text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Call Order</span>
              <span className="hidden sm:inline">Call For Order</span>
            </a>
          </div>

          {/* 1-Click Modal Alternative */}
          {!outOfStock && (
            <button
              type="button"
              onClick={() => onQuickBuy(product, quantity, selectedVariant || undefined)}
              className="w-full py-2.5 rounded-xl border border-dashed border-[#f85606] bg-orange-50/60 hover:bg-orange-50 text-[#f85606] text-xs font-bold cursor-pointer transition-colors"
            >
              Prefer Instant Express COD? Open 1-Click Quick Order Form →
            </button>
          )}

          {/* 3 Trust / Assurance Badges */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 pt-2">
            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#f85606] mx-auto mb-1" />
              <p className="text-[10.5px] sm:text-[11px] font-bold text-slate-900 leading-tight">Express Delivery</p>
              <p className="text-[9.5px] sm:text-[10px] text-slate-500 mt-0.5">Dhaka {settings.insideDhakaEta}</p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 mx-auto mb-1" />
              <p className="text-[10.5px] sm:text-[11px] font-bold text-slate-900 leading-tight">100% Authentic</p>
              <p className="text-[9.5px] sm:text-[10px] text-slate-500 mt-0.5">Quality Verified</p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700 mx-auto mb-1" />
              <p className="text-[10.5px] sm:text-[11px] font-bold text-slate-900 leading-tight">Doorstep Check</p>
              <p className="text-[9.5px] sm:text-[10px] text-slate-500 mt-0.5">Easy Return Policy</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Information Tabs */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 bg-slate-50">
          {(
            [
              { id: 'description', label: 'Description & Origin' },
              { id: 'specs', label: 'Specifications' },
              { id: 'storage', label: 'Storage & Care' },
              { id: 'reviews', label: `Reviews (${product.reviewCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 sm:px-5 py-3 sm:py-3.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#f85606] text-[#f85606] bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-6 text-sm text-slate-700 leading-relaxed">
          {activeTab === 'description' && (
            <div className="space-y-3 max-w-3xl">
              <p>{product.description}</p>
              <p className="text-xs text-slate-600">
                <strong className="text-slate-900">Brand:</strong> {product.brand} ·{' '}
                <strong className="text-slate-900">Origin / Warranty:</strong>{' '}
                {product.origin || 'Official Store Guarantee'}
              </p>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="max-w-2xl">
              {product.specs && product.specs.length > 0 ? (
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <tbody className="divide-y divide-slate-200">
                    {product.specs.map((spec) => (
                      <tr key={spec.label}>
                        <th className="py-2.5 pr-4 font-semibold text-slate-500 w-44">
                          {spec.label}
                        </th>
                        <td className="py-2.5 text-slate-900 font-medium">{spec.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-slate-500 text-xs">
                  Standard manufacturer specifications apply. Contact our hotline for details.
                </p>
              )}
            </div>
          )}

          {activeTab === 'storage' && (
            <p className="max-w-2xl">
              {product.storageInfo ||
                'Keep in a cool, dry place away from direct sunlight. Follow included label instructions for optimal freshness and longevity.'}
            </p>
          )}

          {activeTab === 'reviews' && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center shrink-0 min-w-[160px]">
                <p className="font-mono-num text-4xl font-extrabold text-slate-900">
                  {product.rating.toFixed(1)}
                </p>
                <div className="flex justify-center gap-0.5 my-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i <= Math.round(product.rating)
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-slate-600">{product.reviewCount} verified ratings</p>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                Customers consistently praise the authenticity, packaging quality, and rapid
                nationwide dispatch of <strong>{product.title}</strong>.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      <section className="space-y-4 sm:space-y-5">
        <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900">
          Related Products
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {relatedProducts.map((rel) => (
            <ProductCard
              key={rel.id}
              product={rel}
              onOpenProduct={(s) => onNavigate(`/product-detail/${s}`)}
              onQuickBuy={(p) => onQuickBuy(p, 1, p.variants?.[0])}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
