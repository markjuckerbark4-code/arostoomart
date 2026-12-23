import React from 'react';
import { Grid, Heart, Home, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export type PublicRouteName =
  | 'home'
  | 'shop'
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'order-confirmation'
  | 'track-order'
  | 'wishlist'
  | 'account';

interface MobileBottomNavProps {
  activeRoute: PublicRouteName;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeRoute,
  onNavigate,
  onOpenCart,
}) => {
  const { cartCount, wishlist } = useStore();

  const items: Array<{
    key: string;
    label: string;
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    badge?: number;
    badgeColor?: string;
  }> = [
    {
      key: 'home',
      label: 'Home',
      active: activeRoute === 'home',
      onClick: () => onNavigate('/'),
      icon: <Home className="w-5 h-5" />,
    },
    {
      key: 'shop',
      label: 'Shop',
      active: activeRoute === 'shop' || activeRoute === 'product-detail',
      onClick: () => onNavigate('/shop'),
      icon: <Grid className="w-5 h-5" />,
    },
    {
      key: 'wishlist',
      label: 'Wishlist',
      active: activeRoute === 'wishlist',
      onClick: () => onNavigate('/wishlist'),
      icon: <Heart className="w-5 h-5" />,
      badge: wishlist.length,
      badgeColor: 'bg-rose-500 text-white',
    },
    {
      key: 'account',
      label: 'Account',
      active: activeRoute === 'account',
      onClick: () => onNavigate('/account'),
      icon: <User className="w-5 h-5" />,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 items-center h-[62px] px-1">
        {/* 1. Home */}
        <button
          type="button"
          onClick={items[0].onClick}
          className={`relative flex flex-col items-center justify-center gap-1 h-full transition-colors cursor-pointer active:scale-95 ${
            items[0].active ? 'text-[#f85606]' : 'text-slate-500'
          }`}
        >
          {items[0].active && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[#f85606]" />
          )}
          {items[0].icon}
          <span className="text-[10.5px] font-bold leading-none">{items[0].label}</span>
        </button>

        {/* 2. Shop */}
        <button
          type="button"
          onClick={items[1].onClick}
          className={`relative flex flex-col items-center justify-center gap-1 h-full transition-colors cursor-pointer active:scale-95 ${
            items[1].active ? 'text-[#f85606]' : 'text-slate-500'
          }`}
        >
          {items[1].active && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[#f85606]" />
          )}
          {items[1].icon}
          <span className="text-[10.5px] font-bold leading-none">{items[1].label}</span>
        </button>

        {/* 3. Center Elevated Cart Button */}
        <div className="flex flex-col items-center justify-end h-full pb-1.5">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open Cart, ${cartCount} items`}
            className="relative -mt-7 w-[54px] h-[54px] rounded-full bg-[#f85606] hover:bg-[#e04c04] text-white shadow-lg shadow-[#f85606]/35 border-[3.5px] border-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <ShoppingBag className="w-[22px] h-[22px]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono-num font-extrabold flex items-center justify-center border border-white tabular-nums">
                {cartCount}
              </span>
            )}
          </button>
          <span className="text-[10px] font-bold leading-none text-[#f85606] mt-0.5">Cart</span>
        </div>

        {/* 4. Wishlist */}
        <button
          type="button"
          onClick={items[2].onClick}
          className={`relative flex flex-col items-center justify-center gap-1 h-full transition-colors cursor-pointer active:scale-95 ${
            items[2].active ? 'text-[#f85606]' : 'text-slate-500'
          }`}
        >
          {items[2].active && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[#f85606]" />
          )}
          <div className="relative">
            {items[2].icon}
            {wishlist.length > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-mono-num font-bold flex items-center justify-center tabular-nums">
                {wishlist.length}
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-bold leading-none">{items[2].label}</span>
        </button>

        {/* 5. Account */}
        <button
          type="button"
          onClick={items[3].onClick}
          className={`relative flex flex-col items-center justify-center gap-1 h-full transition-colors cursor-pointer active:scale-95 ${
            items[3].active ? 'text-[#f85606]' : 'text-slate-500'
          }`}
        >
          {items[3].active && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[#f85606]" />
          )}
          {items[3].icon}
          <span className="text-[10.5px] font-bold leading-none">{items[3].label}</span>
        </button>
      </div>
    </nav>
  );
};
