import React, { useState } from 'react';
import { ChevronDown, Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/initialData';
import { CategoryFilter } from '../types';
import { formatBDT } from '../utils/format';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  cartCount: number;
  onOpenCart: () => void;
  onResetHome: () => void;
  onSelectComboOffers: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  cartCount,
  onOpenCart,
  onResetHome,
  onSelectComboOffers,
}) => {
  const { cartSubtotal } = useStore();
  const [showPromoBar, setShowPromoBar] = useState(true);

  return (
    <>
      {/* Slim Non-Sticky Announcement Strip */}
      {showPromoBar && (
        <div className="bg-slate-900 text-slate-200 text-xs py-2 px-4 border-b border-slate-800">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 mx-auto sm:mx-0 truncate">
              <span className="text-amber-400 font-semibold shrink-0">Winter & Harvest Offer</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="truncate text-slate-300">
                Cash on Delivery across Bangladesh (Dhaka ৳60 · Nationwide ৳120)
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={onSelectComboOffers}
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>View Combo Deals</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPromoBar(false)}
                aria-label="Dismiss announcement"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Mark & Wordmark */}
          <button
            type="button"
            onClick={onResetHome}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg whitespace-nowrap shrink-0 group cursor-pointer"
            aria-label="Arostoo Mart Home"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-emerald-400 font-display font-extrabold text-base tracking-tighter group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              A
            </div>
            <div className="flex flex-col">
              <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                Arostoo Mart
              </span>
              <span className="text-[11px] font-medium text-emerald-700 leading-tight mt-0.5">
                আরস্তু মার্ট
              </span>
            </div>
          </button>

          {/* Zone 2: Live Search + Category Dropdown (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-xl items-center bg-slate-50 border border-slate-200 rounded-xl focus-within:border-emerald-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-600/10 transition-all">
            <div className="relative flex items-center border-r border-slate-200 shrink-0">
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value as CategoryFilter)}
                className="appearance-none bg-transparent pl-3.5 pr-8 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category === 'All' ? 'All Categories' : category}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
            </div>

            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search wool jackets, Medjool dates, headphones..."
                className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="p-1.5 mr-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Zone 3: Cart Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 shadow-xs"
              aria-label={`Open shopping cart, ${cartCount} items`}
            >
              <ShoppingBag className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">
                {cartCount > 0 ? formatBDT(cartSubtotal) : 'Cart'}
              </span>
              <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-lg bg-emerald-600 text-white text-xs font-mono-num font-bold">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Compact Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl focus-within:border-emerald-600 focus-within:bg-white transition-colors">
            <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products, dates, electronics..."
              className="w-full bg-transparent px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="p-1.5 mr-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
};
