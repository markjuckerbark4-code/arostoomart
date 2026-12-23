import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Flame,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { CategoryShowcase } from '../components/CategoryShowcase';
import { HeroSlider } from '../components/HeroSlider';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { getEffectivePrice } from '../utils/format';

interface StorefrontPageProps {
  searchQuery: string;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onClearSearch: () => void;
  onNavigate: (path: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickBuy: (product: Product) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc';

export const StorefrontPage: React.FC<StorefrontPageProps> = ({
  searchQuery,
  selectedCategory,
  onSelectCategory,
  onClearSearch,
  onNavigate,
  onOpenProduct,
  onQuickBuy,
}) => {
  const { products, categories, settings } = useStore();
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const catalogRef = useRef<HTMLElement | null>(null);

  const orderedCategories = useMemo(
    () => ['All', ...[...categories].sort((a, b) => a.order - b.order).map((c) => c.name)],
    [categories]
  );

  const featuredComboProduct = useMemo(
    () => products.find((p) => p.category === 'Combo Offers') || products[0],
    [products]
  );

  const flashSaleProducts = useMemo(
    () =>
      products
        .filter((p) => p.badges?.includes('Flash Sale') || p.badges?.includes('Offer'))
        .slice(0, 4),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' || product.category === selectedCategory;
      if (!matchesCategory) return false;

      if (!query) return true;
      return (
        product.title.toLowerCase().includes(query) ||
        (product.titleBn && product.titleBn.toLowerCase().includes(query)) ||
        (product.brand && product.brand.toLowerCase().includes(query)) ||
        product.category.toLowerCase().includes(query) ||
        (product.subtitle && product.subtitle.toLowerCase().includes(query))
      );
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleHeroCategoryClick = (category: string) => {
    onSelectCategory(category);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-white text-slate-900">
      {/* Asymmetric Split Hero + Curated Spotlights */}
      <HeroSlider
        onSelectCategory={handleHeroCategoryClick}
        featuredComboProduct={featuredComboProduct}
        onQuickOrderProduct={onQuickBuy}
        onOpenProduct={onOpenProduct}
      />

      {/* Dynamic Category Showcase Strip */}
      <CategoryShowcase
        products={products}
        selectedCategory={selectedCategory}
        onSelectCategory={handleHeroCategoryClick}
      />

      {/* Flash Sale / Hot Offers Strip */}
      {flashSaleProducts.length > 0 && selectedCategory === 'All' && !searchQuery.trim() && (
        <section
          aria-label="Flash Sale & Offers"
          className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-2"
        >
          <div className="rounded-2xl bg-gradient-to-r from-[#0a192f] via-slate-900 to-[#122645] p-3.5 sm:p-6 text-white">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#f85606] flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-xl font-extrabold leading-tight truncate">
                    Flash Sale &amp; Hot Deals
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                    ফ্ল্যাশ সেল ও সীমিত সময়ের স্পেশাল অফার
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/shop')}
                className="inline-flex items-center gap-1 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] sm:text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
              {flashSaleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpenProduct={onOpenProduct}
                  onQuickBuy={onQuickBuy}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Main Storefront Product Catalog */}
      <section
        ref={catalogRef}
        aria-label="Product Catalog"
        className="mt-6 sm:mt-8 bg-slate-50/80 border-t border-slate-200/80 py-7 sm:py-12"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-6 border-b border-slate-200">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700 mb-0.5 sm:mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Featured Collection</span>
              </div>
              <h2 className="font-display text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {selectedCategory === 'All' ? 'All Storefront Products' : selectedCategory}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 sm:mt-1 tabular-nums">
                Showing {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'item' : 'items'}
                {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
              <div
                role="tablist"
                aria-label="Product categories"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 -mx-1 px-1"
              >
                {orderedCategories.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onSelectCategory(category)}
                      className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#0a192f] text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="relative inline-flex items-center self-start sm:self-auto shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="pl-8 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-14 text-center bg-white rounded-2xl border border-slate-200 mt-6 px-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                No matching products found
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Try clearing your search keyword or switching to another product category.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClearSearch();
                  onSelectCategory('All');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#0a192f] text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-5 mt-5 sm:mt-7">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpenProduct={onOpenProduct}
                    onQuickBuy={onQuickBuy}
                  />
                ))}
              </div>

              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => onNavigate('/shop')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 hover:border-[#f85606] hover:text-[#f85606] text-sm font-bold text-slate-900 transition-colors cursor-pointer shadow-xs"
                >
                  <span>Browse Full Shop &amp; Filters</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Service Commitments */}
      <section className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Dhaka &amp; Nationwide Dispatch
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Flat ৳{settings.insideDhakaCharge} inside Dhaka ({settings.insideDhakaEta}), and ৳
                {settings.outsideDhakaCharge} across all 64 districts ({settings.outsideDhakaEta}).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
              <PackageCheck className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Cash on Delivery Included
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Order in seconds with your phone number and address—pay cash upon parcel arrival.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-slate-800" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Verified Harvest &amp; Craft
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Direct-sourced Royal Medjool &amp; Ajwa dates, combed wool apparel, and tested tech.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
