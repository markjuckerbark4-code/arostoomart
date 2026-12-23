import React, { useState } from 'react';
import { ChevronDown, Heart, Search, ShoppingBag, Truck, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../utils/format';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onNavigate,
  onOpenCart,
}) => {
  const { categories, settings, cartCount, cartSubtotal, wishlist, customerProfile } = useStore();
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState(false);

  return (
    <>
      {settings.announcementEnabled && !dismissedAnnouncement && (
        <div className="bg-[#0a192f] text-slate-200 text-[11px] sm:text-xs py-1.5 sm:py-2 px-3 sm:px-4 border-b border-slate-800">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
            <p className="truncate flex-1 min-w-0">
              <span className="text-amber-400 font-semibold">{settings.storeName}:</span>{' '}
              <span className="text-slate-300">{settings.announcementText}</span>
            </p>
            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/track-order')}
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer whitespace-nowrap"
              >
                <Truck className="w-3.5 h-3.5" />
                <span className="sm:hidden">Track</span>
                <span className="hidden sm:inline">Track Order</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissedAnnouncement(true)}
                aria-label="Dismiss announcement"
                className="text-slate-400 hover:text-white cursor-pointer p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 sm:gap-2.5 text-left whitespace-nowrap shrink-0 group cursor-pointer"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#0a192f] flex items-center justify-center text-[#f85606] font-display font-extrabold text-sm sm:text-base group-hover:bg-[#f85606] group-hover:text-white transition-colors">
              A
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[15px] sm:text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                {settings.storeName}
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 leading-tight mt-0.5">
                {settings.storeNameBn}
              </span>
            </div>
          </button>

          {/* Desktop Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xl items-center bg-slate-50 border border-slate-200 rounded-xl focus-within:border-[#f85606] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#f85606]/10 transition-all">
            <div className="relative flex items-center border-r border-slate-200 shrink-0">
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => {
                  onCategoryChange(e.target.value);
                  onNavigate('/shop');
                }}
                className="appearance-none bg-transparent pl-3.5 pr-8 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onNavigate('/shop');
                }}
                placeholder="Search products, বাংলা নাম, brand..."
                className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="p-1.5 mr-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Public Navigation & Actions (ZERO Admin links anywhere) */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="hidden lg:inline-flex text-xs font-semibold text-slate-700 hover:text-[#f85606] px-2.5 py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              Shop All
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/wishlist')}
              aria-label={`Wishlist (${wishlist.length})`}
              className="hidden md:inline-flex relative p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/account')}
              aria-label="Account"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-4 h-4" />
              <span className="max-w-[90px] truncate">
                {customerProfile ? customerProfile.name.split(' ')[0] : 'Account'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open cart, ${cartCount} items`}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#f85606] hover:bg-[#e04c04] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">
                {cartCount > 0 ? formatBDT(cartSubtotal) : 'Cart'}
              </span>
              <span className="min-w-[19px] h-[19px] sm:min-w-[20px] sm:h-5 px-1 rounded-md bg-amber-400 text-slate-950 text-[10.5px] sm:text-[11px] font-mono-num font-extrabold flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-3 pb-2.5">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl focus-within:border-[#f85606] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#f85606]/15 transition-all">
            <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onNavigate('/shop');
              }}
              placeholder="পণ্য খুঁজুন (Search products, brand)..."
              className="w-full bg-transparent px-2.5 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="p-2 mr-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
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
