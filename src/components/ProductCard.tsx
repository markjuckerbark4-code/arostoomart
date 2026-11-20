import React from 'react';
import { Check, Eye, ShoppingCart, Zap } from 'lucide-react';
import { Product } from '../types';
import { formatBDT, getDiscountPercent, getEffectivePrice } from '../utils/format';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOrderNow: (product: Product) => void;
  recentlyAddedId: string | null;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickView,
  onAddToCart,
  onOrderNow,
  recentlyAddedId,
}) => {
  const effectivePrice = getEffectivePrice(product);
  const discountPercent = getDiscountPercent(product);
  const isJustAdded = recentlyAddedId === product.id;

  return (
    <article className="group bg-white border border-slate-200/90 rounded-2xl p-3 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 hover:border-slate-300">
      {/* Product Image Frame */}
      <button
        type="button"
        onClick={() => onQuickView(product)}
        className="relative aspect-[4/3] w-full rounded-xl bg-slate-50 overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        aria-label={`Quick view ${product.title}`}
      >
        <ProductImage
          src={product.image}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />

        {discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-[11px] font-extrabold tracking-tight shadow-xs">
            -{discountPercent}% OFF
          </span>
        )}

        <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900/85 backdrop-blur-xs text-white text-[11px] font-semibold">
          <Eye className="w-3 h-3" />
          <span>Quick View</span>
        </span>
      </button>

      {/* Product Body */}
      <div className="px-1.5 pt-3.5 pb-1 flex-1 flex flex-col">
        <p className="text-[11px] font-semibold text-emerald-700 tracking-wide">
          {product.category}
        </p>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="text-left cursor-pointer focus-visible:outline-none mt-1"
        >
          <h3 className="font-display text-[15px] font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
            {product.title}
          </h3>
        </button>

        {product.subtitle && (
          <p className="text-xs text-slate-500 mt-1 line-clamp-1">{product.subtitle}</p>
        )}

        {/* Pricing */}
        <div className="mt-auto pt-3.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-lg font-extrabold text-slate-900">
              {formatBDT(effectivePrice)}
            </span>
            {discountPercent > 0 && (
              <span className="font-mono-num text-xs text-slate-400 line-through">
                {formatBDT(product.price)}
              </span>
            )}
          </div>
          {discountPercent > 0 && (
            <span className="text-[11px] font-semibold text-amber-700">
              Save {formatBDT(product.price - effectivePrice)}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              isJustAdded
                ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-900 hover:text-slate-900'
            }`}
          >
            {isJustAdded ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOrderNow(product)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Order Now</span>
          </button>
        </div>
      </div>
    </article>
  );
};
