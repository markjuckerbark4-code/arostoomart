import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpDown, PackageCheck, ShieldCheck, Truck } from 'lucide-react';
import { CartCheckoutDrawer } from '../components/CartCheckoutDrawer';
import { CategoryShowcase } from '../components/CategoryShowcase';
import { Header } from '../components/Header';
import { HeroSlider } from '../components/HeroSlider';
import { ProductCard } from '../components/ProductCard';
import { ProductQuickViewModal } from '../components/ProductQuickViewModal';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/initialData';
import { CategoryFilter, Product, ProductCategory } from '../types';
import { getEffectivePrice } from '../utils/format';

interface StorefrontPageProps {
  onNavigateAdmin: () => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc';

export const StorefrontPage: React.FC<StorefrontPageProps> = ({ onNavigateAdmin }) => {
  const { products, cartCount, addToCart } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const catalogRef = useRef<HTMLElement | null>(null);

  const featuredComboProduct = useMemo(
    () =>
      products.find((p) => p.category === 'Combo Offers') || products[0],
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
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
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

  const handleAddToCart = (product: Product, quantity = 1) => {
    addToCart(product.id, quantity);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1400);
  };

  const handleOrderNow = (product: Product, quantity = 1) => {
    addToCart(product.id, quantity);
    setQuickViewProduct(null);
    setIsCartOpen(true);
  };

  const handleHeroCategoryClick = (category: ProductCategory) => {
    setSelectedCategory(category);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetHome = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSortBy('featured');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onResetHome={handleResetHome}
        onSelectComboOffers={() => handleHeroCategoryClick('Combo Offers')}
      />

      <main className="flex-1">
        {/* Asymmetric Split Hero + Curated Spotlights */}
        <HeroSlider
          onSelectCategory={handleHeroCategoryClick}
          featuredComboProduct={featuredComboProduct}
          onQuickOrderProduct={(p) => handleOrderNow(p, 1)}
        />

        {/* 4-Tile Visual Category Strip */}
        <CategoryShowcase
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* Catalog Section on Soft Slate Surface */}
        <section
          ref={catalogRef}
          aria-label="Product Catalog"
          className="mt-8 bg-slate-50/80 border-t border-slate-200/80 py-10 sm:py-12"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Filter Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {selectedCategory === 'All' ? 'All Storefront Products' : selectedCategory}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Showing {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'item' : 'items'}
                  {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {/* Category Filter Pills */}
                <div
                  role="tablist"
                  aria-label="Product categories"
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
                >
                  {CATEGORIES.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedCategory(category)}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                          isActive
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                {/* Sort Select */}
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

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 mt-8 px-4">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  No matching products found
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                  Try clearing your search keyword or switching to another product category.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Show All Products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6 mt-7">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                    onAddToCart={(p) => handleAddToCart(p, 1)}
                    onOrderNow={(p) => handleOrderNow(p, 1)}
                    recentlyAddedId={recentlyAddedId}
                  />
                ))}
              </div>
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
                  Dhaka & Nationwide Dispatch
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Flat ৳60 inside Dhaka Metro within 24 hours, and ৳120 across all 64 districts.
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
                  Verified Harvest & Craft
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Direct-sourced Royal Medjool & Ajwa dates, combed wool apparel, and tested tech.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div>
            <p className="font-display text-lg font-bold text-white">
              Arostoo Mart{' '}
              <span className="text-emerald-400 font-medium text-sm ml-1">আরস্তু মার্ট</span>
            </p>
            <p className="text-xs text-slate-400 mt-2 max-w-xs leading-relaxed">
              Modern Bangladeshi marketplace for seasonal winter wear, authentic organic dates & nuts, and everyday smart electronics.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-300">
            {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleHeroCategoryClick(cat as ProductCategory)}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="md:text-right text-xs text-slate-400 space-y-1.5">
            <p>House 18, Banani Road 11, Dhaka · +880 1700-000000</p>
            <div className="flex md:justify-end items-center gap-3">
              <span>© {new Date().getFullYear()} Arostoo Mart</span>
              <span aria-hidden="true">·</span>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateAdmin();
                }}
                className="text-slate-200 hover:text-emerald-400 underline-offset-4 hover:underline transition-colors font-semibold"
              >
                Admin
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Quick View Modal */}
      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        onDirectOrder={handleOrderNow}
      />

      {/* Slide-Over Cart & COD Checkout Drawer */}
      <CartCheckoutDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};
