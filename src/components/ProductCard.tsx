import React from 'react';
import { Check, Heart, ShoppingCart, Star, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { formatBDT, getDiscountPercent, getEffectivePrice } from '../utils/format';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onOpenProduct: (slug: string) => void;
  onQuickBuy: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpenProduct,
  onQuickBuy,
}) => {
  const { cart, addToCart, toggleWishlist, isInWishlist } = useStore();

  const effectivePrice = getEffectivePrice(product);
  const discountPercent = getDiscountPercent(product);
  const wishlisted = isInWishlist(product.id);
  const inCart = cart.some((item) => item.productId === product.id);
  const outOfStock = product.stock <= 0;

  const displayBadge = product.badges?.find((b) =>
    ['Best Selling', 'New Arrival', 'Offer', 'Flash Sale'].includes(b)
  );

  return (
    <article className="group bg-white border border-slate-200/90 rounded-2xl p-2 sm:p-3 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 hover:border-slate-300">
      {/* Image Area */}
      <div className="relative aspect-square w-full rounded-xl bg-slate-50 overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f85606]"
          aria-label={`View ${product.title}`}
        >
          <ProductImage
            src={product.image}
            alt={product.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </button>

        {/* Discount & Status Badges */}
        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 flex flex-col gap-1 pointer-events-none">
          {discountPercent > 0 && (
            <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-[#f85606] text-white text-[9.5px] sm:text-[10px] font-extrabold shadow-xs leading-tight w-fit">
              -{discountPercent}%
            </span>
          )}
          {displayBadge && (
            <span
              className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold shadow-xs leading-tight w-fit ${
                displayBadge === 'Best Selling'
                  ? 'bg-amber-400 text-slate-950'
                  : displayBadge === 'New Arrival'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0a192f] text-white'
              }`}
            >
              {displayBadge}
            </span>
          )}
        </div>

        {/* Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-90 ${
            wishlisted
              ? 'bg-rose-500 text-white'
              : 'bg-white/92 text-slate-500 hover:text-rose-500 hover:bg-white'
          }`}
        >
          <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        {outOfStock && (
          <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center pointer-events-none">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Product Body */}
      <div className="px-0.5 sm:px-1 pt-2.5 sm:pt-3 pb-0.5 flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-[13px] sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#f85606] transition-colors">
            {product.title}
          </h3>
          {product.titleBn && (
            <p className="text-[10.5px] sm:text-[11px] text-slate-500 mt-0.5 line-clamp-1">
              {product.titleBn}
            </p>
          )}
        </button>

        {/* Rating Row */}
        <div className="mt-1 sm:mt-1.5 flex items-center gap-1 text-[10.5px] sm:text-[11px] text-slate-500">
          <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 fill-amber-400 shrink-0" />
          <span className="font-mono-num font-semibold text-slate-700 tabular-nums">
            {product.rating.toFixed(1)}
          </span>
          <span className="tabular-nums">({product.reviewCount})</span>
        </div>

        {/* Price Row */}
        <div className="mt-auto pt-2 sm:pt-2.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
          <span className="font-mono-num text-[15px] sm:text-lg font-extrabold text-[#f85606] tabular-nums leading-tight">
            {formatBDT(effectivePrice)}
          </span>
          {discountPercent > 0 && (
            <span className="font-mono-num text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
              {formatBDT(product.price)}
            </span>
          )}
        </div>

        {/* Responsive Buttons: crisp non-overflowing layout on 360px 2-col mobile */}
        <div className="mt-2 sm:mt-2.5 flex flex-col sm:grid sm:grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickBuy(product)}
            className="sm:order-2 w-full min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1.5 sm:py-2 rounded-lg bg-[#0a192f] hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3 h-3 text-amber-400 shrink-0" />
            <span>Buy Now</span>
          </button>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product.id, 1, product.variants?.[0])}
            className={`sm:order-1 w-full min-h-[32px] sm:min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1.5 sm:py-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
              inCart
                ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-900 hover:bg-white'
            }`}
          >
            {inCart ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Add to Cart</span>
                <span className="hidden sm:inline">Add To Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
