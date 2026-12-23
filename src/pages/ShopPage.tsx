import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { Product, ProductBadge } from '../types';
import { getEffectivePrice, getStockStatus } from '../utils/format';

interface ShopPageProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickBuy: (product: Product) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'newest';
type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

const BADGE_OPTIONS: ProductBadge[] = [
  'Flash Sale',
  'Mall Verified',
  'Free Delivery',
  'Best Selling',
  'New Arrival',
  'Offer',
];

export const ShopPage: React.FC<ShopPageProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onOpenProduct,
  onQuickBuy,
}) => {
  const { products, categories } = useStore();

  const [selectedBadge, setSelectedBadge] = useState<'all' | ProductBadge>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const orderedCategories = useMemo(
    () => ['All', ...[...categories].sort((a, b) => a.order - b.order).map((c) => c.name)],
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }

      if (selectedBadge !== 'all' && !product.badges?.includes(selectedBadge)) {
        return false;
      }

      if (stockFilter !== 'all') {
        const status = getStockStatus(product);
        if (status !== stockFilter) return false;
      }

      if (!query) return true;
      return (
        product.title.toLowerCase().includes(query) ||
        (product.titleBn && product.titleBn.toLowerCase().includes(query)) ||
        (product.brand && product.brand.toLowerCase().includes(query)) ||
        (product.sku && product.sku.toLowerCase().includes(query)) ||
        product.category.toLowerCase().includes(query) ||
        (product.subtitle && product.subtitle.toLowerCase().includes(query)) ||
        (product.tags && product.tags.some((tag) => tag.toLowerCase().includes(query)))
      );
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    } else if (sortBy === 'rating_desc') {
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
    return sorted;
  }, [products, searchQuery, selectedCategory, selectedBadge, stockFilter, sortBy]);

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedBadge !== 'all' ? 1 : 0) +
    (stockFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const resetAllFilters = () => {
    onSearchChange('');
    onCategoryChange('All');
    setSelectedBadge('all');
    setStockFilter('all');
    setSortBy('featured');
  };

  return (
    <div className="bg-slate-50/80 min-h-[70vh] py-4 sm:py-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
        {/* Top Heading + Search Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              All Products · সকল পণ্য
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
              {selectedCategory === 'All' ? 'Shop Catalog' : selectedCategory}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 tabular-nums">
              Showing {filteredProducts.length} of {products.length} products
              {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search English, বাংলা, brand, SKU..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#f85606]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFiltersMobile((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              </button>

              <div className="relative flex-1 sm:flex-none inline-flex items-center">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full sm:w-auto pl-8 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#f85606] cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating_desc">Top Rated</option>
                  <option value="newest">Newest Arrivals</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {orderedCategories.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onCategoryChange(category)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0a192f] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Layout: Filter Sidebar + Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Filters */}
          <aside
            className={`lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 space-y-6 ${
              showFiltersMobile ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#f85606]" />
                <h2 className="font-display text-sm font-bold text-slate-900">Filter Products</h2>
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#f85606] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Badges Filter */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Highlights &amp; Offers
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBadge('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    selectedBadge === 'all'
                      ? 'bg-[#f85606] text-white border-[#f85606]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                  }`}
                >
                  All Offers
                </button>
                {BADGE_OPTIONS.map((badge) => (
                  <button
                    key={badge}
                    type="button"
                    onClick={() => setSelectedBadge(selectedBadge === badge ? 'all' : badge)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedBadge === badge
                        ? 'bg-[#f85606] text-white border-[#f85606]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                    }`}
                  >
                    {badge}
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Stock Status
              </p>
              <div className="space-y-1.5">
                {(
                  [
                    { key: 'all', label: 'All Availability' },
                    { key: 'in_stock', label: 'In Stock' },
                    { key: 'low_stock', label: 'Low Stock (Limited)' },
                    { key: 'out_of_stock', label: 'Out of Stock' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setStockFilter(opt.key)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      stockFilter === opt.key
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 py-16 px-4 text-center">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  No products match your filters
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                  Try clearing your search or switching category, badge, or availability filters.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#0a192f] text-white text-sm font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpenProduct={onOpenProduct}
                    onQuickBuy={onQuickBuy}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
