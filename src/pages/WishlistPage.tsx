import React from 'react';
import { Heart } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';

interface WishlistPageProps {
  onNavigate: (path: string) => void;
  onQuickBuy: (product: Product) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({ onNavigate, onQuickBuy }) => {
  const { products, wishlist } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Saved Wishlist ({savedProducts.length})
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Items you saved for later shopping.
        </p>
      </div>

      {savedProducts.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
          <Heart className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="font-display text-base font-bold text-slate-900">
            Your wishlist is empty
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Tap the heart icon on any product to save it here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#f85606] text-white text-xs font-bold cursor-pointer"
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {savedProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpenProduct={(slug) => onNavigate(`/product-detail/${slug}`)}
              onQuickBuy={onQuickBuy}
            />
          ))}
        </div>
      )}
    </div>
  );
};
